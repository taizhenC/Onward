"""LangGraph routing and parallel, bounded LangChain tool-using specialists.

The controller is an explicit local decision policy over dense evidence. It never
simulates a provider. The only generative decision is Onward's real final judge.
"""

import json
import math
import operator
from dataclasses import dataclass
from typing import Annotated, TypedDict

from langchain.agents import create_agent
from langchain.tools import ToolRuntime, tool
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatResult
from langgraph.graph import END, START, StateGraph
from langgraph.types import Send
from langsmith import tracing_context

from dense import Evidence, Query

K = 6


@dataclass(frozen=True)
class Search:
    candidates: dict[str, Evidence]


def ranked(candidates, compare=False):
    # Bound the influence of a single event similarity outlier on a close decision.
    scores = {
        key: value.score + (0.015 * math.tanh(value.contrast) if compare else 0)
        for key, value in candidates.items()
    }
    order = sorted(scores, key=lambda key: (-scores[key], key))
    return [(key, scores[key]) for key in order[:K]]


@tool
def search_stories(runtime: ToolRuntime[Search]) -> list:
    """Find the best semantic matches inside this specialist's age-eligible collection."""
    return ranked(runtime.context.candidates)


@tool
def compare_events(runtime: ToolRuntime[Search]) -> list:
    """Resolve a close choice using similarity of triggering events and decisions."""
    return ranked(runtime.context.candidates, compare=True)


class EvidencePolicy(BaseChatModel):
    """Non-generative LangChain tool policy. Only sees category IDs and tool results."""

    @property
    def _llm_type(self):
        return "local-embedding-action-policy"

    def bind_tools(self, tools, **kwargs):
        if {t.name for t in tools} != {"search_stories", "compare_events"}:
            raise ValueError("Unexpected specialist tools")
        return self

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):
        observation = messages[-1]
        calls, content = [], ""
        if not isinstance(observation, ToolMessage):
            calls.append({"name": "search_stories", "args": {}, "id": "search"})
        else:
            if observation.status != "success":
                raise RuntimeError("Specialist lookup failed")
            hits = json.loads(observation.content)
            if not hits:
                raise ValueError("Empty specialist")
            if (
                observation.name == "search_stories"
                and len(hits) > 1
                and hits[0][1] - hits[1][1] < 0.65
            ):
                calls.append({"name": "compare_events", "args": {}, "id": "compare"})
            else:
                content = json.dumps(hits)
        answer = AIMessage(content=content, tool_calls=calls)
        return ChatResult(generations=[ChatGeneration(message=answer)])


class Vote(TypedDict):
    group: str
    hits: list
    actions: list[str]


class State(TypedDict):
    query: Query
    routes: list[str]
    votes: Annotated[list[Vote], operator.add]
    ids: list[str]


def choose_routes(q, groups, *, rescue=True):
    """Route mixed disclosures across collections, with sparse-pool protection."""
    available = {name: members & q.evidence.keys() for name, members in groups.items()}
    available = {k: v for k, v in available.items() if v}
    if not available:
        raise ValueError("No covered candidates")
    by_route = sorted(available, key=lambda name: (-q.routes[name], name))
    selected = by_route[:1]
    if len(by_route) > 1 and q.routes[by_route[0]] - q.routes[by_route[1]] < 1.6:
        selected.append(by_route[1])
    covered = set().union(*(available[k] for k in selected))
    # Routing by abstract emotion can miss a concrete life event. Use the
    # strongest age-eligible signals to request a second opinion where needed.
    if rescue:
        for key, _ in ranked(q.evidence)[:2]:
            if key not in covered:
                group = next(name for name in by_route if key in available[name])
                selected.append(group)
                covered.update(available[group])
    for name in by_route:
        if len(covered) >= min(K, len(q.evidence)):
            break
        if available[name] - covered:
            selected.append(name)
            covered.update(available[name])
    return selected


def select(graph, query):
    # The user text is never in graph state. Treat the scores as private, too.
    with tracing_context(enabled=False):
        return graph.invoke({"query": query})


def build(groups, *, rescue=True):
    specialists = {
        name: create_agent(
            model=EvidencePolicy(),
            tools=[search_stories, compare_events],
            name=name,
            context_schema=Search,
        )
        for name in groups
    }

    def route(state: State):
        return {"routes": choose_routes(state["query"], groups, rescue=rescue)}

    def dispatch(state: State):
        q = state["query"]
        return [
            Send(
                "specialist",
                {
                    "group": name,
                    "pool": {k: v for k, v in q.evidence.items() if k in groups[name]},
                },
            )
            for name in state["routes"]
        ]

    def specialist(job):
        name, pool = job["group"], job["pool"]
        result = specialists[name].invoke(
            {"messages": [("human", name)]},
            context=Search(pool),
            config={"recursion_limit": 8},
        )
        messages = result["messages"]
        actions = [m.name for m in messages if isinstance(m, ToolMessage)]
        hits = json.loads(messages[-1].content)
        if any(key not in pool for key, score in hits):
            raise ValueError("Specialist returned a candidate outside its collection")
        return {"votes": [{"group": name, "hits": hits, "actions": actions}]}

    def merge(state: State):
        # Repeated nominations do not earn a popularity bonus. Average across
        # the independent comparisons in a fixed order to make fan-in stable.
        nominations = {}
        for vote in sorted(state["votes"], key=lambda v: v["group"]):
            for key, score in vote["hits"]:
                nominations.setdefault(key, []).append(score)
        ordered = sorted(nominations, key=lambda k: (-sum(nominations[k]) / len(nominations[k]), k))
        ids = ordered[:K]
        if len(ids) != min(K, len(state["query"].evidence)):
            raise ValueError("Incomplete shortlist")
        return {"ids": ids}

    graph = StateGraph(State)
    graph.add_node("route", route)
    graph.add_node("specialist", specialist)
    graph.add_node("merge", merge)
    graph.add_edge(START, "route")
    graph.add_conditional_edges("route", dispatch, ["specialist"])
    graph.add_edge("specialist", "merge")
    graph.add_edge("merge", END)
    return graph.compile()
