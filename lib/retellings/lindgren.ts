import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "lindgren",
  figureName: "Astrid Lindgren",
  title: "Room in the Bag",
  summary: "On an imagined day before a change in her son's care, a mother finds that packing his things is not the same as knowing how to say goodbye.",
  topics: ["care-and-family", "asking-for-help", "uncertainty"],
  contentNote: "A young child's change of caregivers, separation and the strain of combining paid work with care. No illness scenes or promise that separation becomes painless.",
  inventionNote: "The packing day, bag, mended pocket, child's choices, note, gestures and Astrid's private thoughts are invented. They are not taken from a diary or a witnessed farewell. The documented care arrangements supply the background; the story does not claim that help erased the child's distress or caused Lindgren's later writing.",
  background: [
    { text: "In 1930, Lars lived for several months with Astrid Lindgren in her rented room in Stockholm after his foster mother's illness ended his earlier care arrangement.", sourceIds: ["lasse"] },
    { text: "The family estate's account says Lindgren could not sustain both her son's care and her secretarial work. In May 1930, she brought him to her parents' farm after her mother proposed sharing his care.", sourceIds: ["youth"] },
    { text: "Lars subsequently lived with his grandparents for more than a year.", sourceIds: ["lasse"] },
  ],
  sources: [
    { id: "lasse", title: "Om Lasse — The Astrid Lindgren Company", url: "https://www.astridlindgren.com/se/om-astrid-lindgren/ungdomen/lasse", note: "Family-estate chronology, opening two paragraphs. Supports the sequence of care arrangements, not the invented packing scene." },
    { id: "youth", title: "Ungdomen — The Astrid Lindgren Company", url: "https://www.astridlindgren.com/se/om-astrid-lindgren/ungdomen", note: "The section Lasse kommer till Stockholm describes practical caregiving difficulties and the move to the grandparents. This is later estate narration, not a contemporaneous diary." },
  ],
  pages: [
    {
      role: "scene",
      title: "On the Coverlet",
      paragraphs: [
        "In this imagined room, Astrid has laid a small coat beside an open bag. She has already folded it once. Now she unfolds it to check the pocket. There is nothing in it but a seam that has begun to come loose.",
        "Her son sits nearby, arranging two socks so their toes point in the same direction. He has made a task out of it. Astrid gives him another pair. Together they are preparing his things for the journey to her parents.",
      ],
    },
    {
      role: "dark_moment",
      title: "What Cannot Be Packed",
      paragraphs: [
        "The bag is not large, but it is taking a long time to fill. Each thing asks another question. What will he want first? What might she forget to explain? She puts a folded shirt in, then takes it out so the coat can lie beneath it.",
        "Work and care have not fitted together as she needed them to. Her parents' help is real, and so is the approaching separation. She wishes those two facts would settle into a single feeling. They refuse to do it.",
      ],
    },
    {
      role: "response",
      title: "A Small Repair",
      paragraphs: [
        "She finds a needle and begins closing the loose pocket. This is something she can finish before they leave. Her son watches the thread move. When he reaches toward it, she puts the needle down and shows him the little opening with her finger.",
        "He loses interest before the seam is mended. Astrid finishes the last stitch, ties off the thread and puts the needle safely out of reach. One stitch shows. She rubs it once with her thumb, then lays the coat in the bag.",
      ],
    },
    {
      role: "struggle",
      title: "The Wrong Order",
      paragraphs: [
        "She puts the shirt back over the coat. He takes it out. She puts it back. He takes it out again, annoyed now, and she nearly tells him they have no time. Yet the room seems full of it. The journey ahead, the days after it, these few minutes she keeps rearranging.",
        "She sits on the floor beside the bag. For a little while neither of them packs. His socks have become separated. One lies beneath the chair, just beyond her hand. She leaves it there until he goes to fetch it.",
      ],
    },
    {
      role: "turning_point",
      title: "His Part of the Bag",
      paragraphs: [
        "When he returns, she holds the bag open instead of taking the sock. He places it inside. Then its partner. She asks which shirt he wants on top. He chooses the one she has been moving, and she leaves it where he puts it.",
        "Until now, he has been watching his things disappear into the bag. Astrid keeps her hands on the handles while he smooths the shirt. The sleeves stick out a little. She waits.",
      ],
    },
    {
      role: "became",
      title: "Not Everything Alone",
      paragraphs: [
        "She writes a short note to her parents. When she comes to the coat, she mentions the mended pocket. There are other things to tell them in person, and things they will all learn only by caring for him.",
        "She tucks in the ends of the sleeves and fastens the bag. Her son has gone back to the chair. For the first time all afternoon there is nothing left to arrange. She goes over and sits down beside him.",
      ],
    },
    {
      role: "bridge",
      title: "Without a Neat Ending",
      paragraphs: [
        "The bag, the shirt and the quiet beside the chair belong to this fiction. The record of the change in Lars's care cannot tell us what those minutes might have felt like to him.",
        "You can be grateful for the hands that will help and sad about the days apart. In this room, there is still a little time to sit together.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
