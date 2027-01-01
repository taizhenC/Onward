import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "rustin",
  figureName: "Bayard Rustin",
  title: "A Place to Ask",
  summary: "At an imagined gathering inspired by the work of organizing a march, a question from a volunteer changes the shape of a plan.",
  topics: ["working-together", "asking-for-help", "uncertainty"],
  contentNote: "The responsibility of collective organizing and an incomplete plan. No violence or invented allegations against movement colleagues.",
  inventionNote: "The volunteer, information table, lost meeting place, handwritten sign and every interaction in this story are invented. The gathering is an imagined organizing scene, not a reconstruction of an incident at the March on Washington. Sources support Rustin's collaborative logistical work and his recognition of unfinished work, not the fictional problem or its solution.",
  background: [
    { text: "In a 1979 interview, Rustin described organizing logistics and nonviolence for the 1963 March on Washington with representatives of participating organizations.", sourceIds: ["organizing-interview"] },
    { text: "In October 1963, he wrote that preparation for the coalition's next steps had been inadequate. The successful gathering had not completed the movement's work.", sourceIds: ["next-steps"] },
  ],
  sources: [
    { id: "organizing-interview", title: "Interview with Bayard Rustin, 1979", url: "https://americanarchive.org/catalog/cpb-aacip_151-rr1pg1jj76", note: "Washington University interview preserved by AAPB. Answers about his march role, funding and management; retrospective testimony, not evidence of this fictional scene." },
    { id: "next-steps", title: "The Meaning of the March on Washington", url: "https://crmvet.lib.duke.edu/info/mowrust.html", note: "Rustin's October 1963 Liberation article, transcribed by Civil Rights Movement Veterans and hosted by Duke. Opening and numbered sections 1–2 address unfinished preparation and coalition work." },
  ],
  pages: [
    {
      role: "scene",
      title: "Before the tables fill",
      paragraphs: [
        "Bayard stood beside a table while a volunteer read through the plan. Around them, people carried bundles, straightened signs and checked the places where arriving groups would gather. Each task had acquired another small task since breakfast.",
        "The volunteer traced a route on the paper, then stopped. What happened if someone arrived apart from their group and did not know its meeting place? Bayard glanced toward the signs. They answered several questions, but not that one.",
      ],
    },
    {
      role: "dark_moment",
      title: "A gap with people in it",
      paragraphs: [
        "He wanted, briefly, to be asked something already settled. He could have taken the volunteer straight to her meeting place. But anyone depending on him for directions would have to find him first.",
        "He pictured a person standing among strangers, holding the name of a group that everyone else appeared to understand. On the plan, the missing instruction was a little white space. For that person it would be the entire difficulty of the morning.",
      ],
    },
    {
      role: "response",
      title: "Who knows this part?",
      paragraphs: [
        "Bayard asked the volunteer how she would handle it. She suggested a place where people could ask without first knowing whom to ask. A table, perhaps, with someone who could contact the representatives of the different groups.",
        "They brought over two people who knew the arrival arrangements. A table would need a sign. The person behind it would need a list of the groups and their meeting places. Between them they had the information. Now they had to get it all onto one sheet of paper.",
      ],
    },
    {
      role: "struggle",
      title: "Working out the ordinary",
      paragraphs: [
        "One suggested location was easy to see but too close to the busiest route. Another was quieter and almost invisible. They carried the table a short distance, stood back, and carried it again. The volunteer kept the unfinished sign under one arm.",
        "Bayard checked his arrival notes while a colleague went to fetch the rest. For a few minutes, as the list took shape, he lost track of what was happening at the other tables.",
      ],
    },
    {
      role: "turning_point",
      title: "The first question",
      paragraphs: [
        "The sign was still under the volunteer's arm when someone came up to ask where a group was meeting. She found the name on the list and checked the place with the representative beside her. They pointed the way.",
        "Bayard had been standing close enough to hear every word. He watched the visitor set off in the right direction. Nobody had needed to find him first.",
      ],
    },
    {
      role: "became",
      title: "Leave room at the table",
      paragraphs: [
        "They fixed the sign in place. The volunteer asked for a spare pencil, and Bayard found one among his papers. The table looked ordinary. Anyone passing might have assumed it had always been part of the arrangements.",
        "Bayard went on to the next task. Behind him he heard somebody pull up another chair.",
      ],
    },
    {
      role: "bridge",
      title: "One table, not the whole work",
      paragraphs: [
        "Bayard Rustin worked with many people to organize the March on Washington. The table, the volunteer and the visitor are invented. The work of the movement went on long after the march.",
        "Perhaps you know the wish to be asked, just once, about something already settled. There is a moment here when a question comes within earshot and someone else knows the answer.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
