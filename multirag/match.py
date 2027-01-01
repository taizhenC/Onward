"""Local research matcher. Reads JSON on stdin. Only --live enables one provider call."""

import argparse
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

from common import bridge, categories
from dense import Library
from extension import Federated, expand, pool
from graph import build, select


class Matcher:
    def __init__(self, *, expanded=False, live=False):
        if expanded and live:
            raise ValueError("Draft profiles cannot enter live selection")
        self.expanded = expanded
        self.live = live
        self.library = None

    def load(self):
        catalog = bridge("catalog")
        groups = categories()
        if self.expanded:
            original = catalog
            catalog, groups = expand(original)
            library = Federated(original, catalog, groups)
        else:
            library = Library(catalog, groups)
        self.graph = build(library.groups)
        self.by_id = {s["id"]: s for s in catalog}
        self.people = catalog
        self.library = library

    def match(self, request):
        checked = bridge("intake", request)
        if "input" not in checked:
            return checked
        if self.library is None:
            self.load()
        age, feeling = checked["input"]["age"], checked["input"]["feeling"]
        indices, distances = checked["eligible"], checked["distance"]
        if self.expanded:
            indices, distances = pool(self.people, age)
        q = next(self.library.prepare([(feeling, indices, distances)]))
        result = select(self.graph, q)
        if self.live:
            # The judge receives only eligible original IDs in rank order.
            # No retrieval text, routes, scores, draft profiles or labels enter its prompt.
            return bridge("pick", {**checked["input"], "ids": result["ids"]})
        return {
            "mode": "offline-retrieval",
            "people": len(self.people),
            "specialists": result["routes"],
            "shortlist": [
                {
                    "id": key,
                    "name": self.by_id[key]["name"],
                    "unverifiedExtension": "batch" in self.by_id[key],
                }
                for key in result["ids"]
            ],
            "real_cerebras": None,
        }


def respond(matcher, raw):
    try:
        request = json.loads(raw)
        return matcher.match(request)
    except (UnicodeError, json.JSONDecodeError):
        return {"error": "Invalid JSON"}
    except Exception:  # noqa: BLE001 - privacy boundary for the local research client
        # Never echo an exception containing reader text, prompts or credentials.
        return {"error": "Could not securely complete this match."}


def serve(matcher, port):
    """Single-process local research endpoint. No browser origins, storage or request logging."""

    class Handler(BaseHTTPRequestHandler):
        timeout = 30

        def log_message(self, *args):
            pass

        def reply(self, status, payload):
            body = json.dumps(payload).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):
            if (
                self.headers.get("Host") != f"127.0.0.1:{port}"
                or self.path != "/match"
                or "Origin" in self.headers
                or "Transfer-Encoding" in self.headers
                or self.headers.get_content_type() != "application/json"
            ):
                return self.reply(403, {"error": "Local JSON requests only"})
            length = self.headers.get("Content-Length", "")
            if not length.isdecimal() or len(length) > 5 or not 0 < int(length) <= 65536:
                return self.reply(400, {"error": "Invalid content length"})
            result = respond(matcher, self.rfile.read(int(length)))
            return self.reply(400 if "error" in result else 200, result)

    with HTTPServer(("127.0.0.1", port), Handler) as server:
        print(f"Local retrieval listening on 127.0.0.1:{port}", file=sys.stderr, flush=True)
        server.serve_forever()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument(
        "--live", action="store_true", help="Select original story using real Cerebras"
    )
    modes.add_argument(
        "--expanded", action="store_true", help="Include unpublished profiles for research"
    )
    parser.add_argument(
        "--serve", type=int, metavar="PORT", help="Offline-only loopback HTTP server"
    )
    args = parser.parse_args()
    matcher = Matcher(expanded=args.expanded, live=args.live)
    if args.serve is not None:
        if args.live:
            parser.error("Only a single local CLI request can use live selection")
        serve(matcher, args.serve)
        return
    raw = sys.stdin.buffer.read(65537)
    result = respond(matcher, raw) if len(raw) <= 65536 else {"error": "Request too large"}
    print(json.dumps(result, ensure_ascii=False))
    if "error" in result:
        sys.exit(1)


if __name__ == "__main__":
    main()
