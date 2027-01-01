import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "lewis-e",
  figureName: "Edmonia Lewis",
  title: "Something She Could Work With",
  summary: "An imagined encounter at a sculptor's worktable turns polite admiration into a smaller, more useful conversation about one unfinished head.",
  topics: ["creative-work", "learning", "finding-a-voice"],
  contentNote: "Fiction about artistic uncertainty and wanting substantive feedback. The historical background mentions racially condescending praise; no slurs or violence.",
  inventionNote: "The visitor is an invented character, not Lydia Maria Child or Edward Brackett. The studio visit, clay study, uneven ear, discussion, revisions and private thoughts are invented. The source records Lewis requesting criticism, not receiving this critique or improving a work because of it.",
  background: [
    { text: "In a letter published in 1864, Lydia Maria Child reported meeting Edmonia Lewis and discussing her work as a young sculptor.", sourceIds: ["child"] },
    { text: "Child reported that Lewis objected to praise based on her race and asked for faults in her work to be identified so she could learn.", sourceIds: ["child"] },
  ],
  sources: [
    { id: "child", title: "Letter from L. Maria Child — The Liberator, February 19, 1864", url: "https://fair-use.org/the-liberator/1864/02/19/the-liberator-34-08.pdf", note: "Printed page 31, column 3: the reported reception conversation and invitation to inspect a bust. It does not establish that a later studio visit or critique took place." },
  ],
  pages: [
    {
      role: "scene",
      title: "The Head on the Table",
      paragraphs: [
        "In this imagined visit, Edmonia has turned a small clay head toward the window. Its face looks different from this side. She turns it back. By the time her visitor arrives, she has moved it three times and brushed the same patch of table clean twice.",
        "The visitor bends to look and smiles. It is lovely, she says. Edmonia thanks her. Then they both stand quietly, as if the required part of the visit has already happened and neither knows what should follow it.",
      ],
    },
    {
      role: "dark_moment",
      title: "After the Compliment",
      paragraphs: [
        "Edmonia can feel the conversation moving away from the head. Soon they will discuss the weather, the walk, the hour. The visitor will leave with the pleasant sense of having encouraged her. Edmonia will still be here, turning the clay toward the window.",
        "She does not want to punish someone for being kind. She wants to know what the kindness has left untouched. The head troubles her, and admiration has given her nothing she can put her hands to.",
      ],
    },
    {
      role: "response",
      title: "Staying With the Work",
      paragraphs: [
        "Before the visitor reaches for her gloves, Edmonia asks her to stay beside the table a little longer. Would she look at the head from the other side? Edmonia moves a chair out of the way.",
        "The visitor hesitates. She is no sculptor. Edmonia says that is all right. She would like to know what the other woman sees. The visitor leans down again, this time with her attention on the clay.",
      ],
    },
    {
      role: "struggle",
      title: "One Difference",
      paragraphs: [
        "At first the visitor can name only things she likes. Edmonia listens, impatient with herself for feeling impatient. Then the visitor points toward one ear. Does it sit a little higher than the other? Perhaps it is the light. She is not sure.",
        "Edmonia crouches beside her. Now that someone has pointed, she cannot stop seeing it. For a sharp instant she wishes she had accepted the compliment and ended the visit. The unevenness feels much larger with another person looking.",
      ],
    },
    {
      role: "turning_point",
      title: "A Question of Shape",
      paragraphs: [
        "She asks the visitor to keep pointing while she moves around the table. From here Edmonia can follow the slope of the head all the way down to the fingertip. The two sides begin to differ well above the ear.",
        "Her thumb sinks into a spare lump of clay. She leaves the study alone for the moment. If the visitor moves round to this side, can she see where the slope begins to change?",
      ],
    },
    {
      role: "became",
      title: "After the Door Closes",
      paragraphs: [
        "When the visitor leaves, Edmonia draws the head from the troublesome side. Her first drawing exaggerates the slope. She tries again. The second does not solve it either, but she can place the two sketches together and see what changed.",
        "She covers the clay for the evening and leaves the drawings beside it. In the morning, when she turns the head toward the window, she knows which side she wants to see first.",
      ],
    },
    {
      role: "bridge",
      title: "No Verdict",
      paragraphs: [
        "Lydia Maria Child reported that Edmonia Lewis asked to hear where her work fell short. The visitor, the clay head and the sting of having someone point to one uneven ear are inventions.",
        "Having someone look closely at your work can be exactly what you wanted. It can also be uncomfortable. Here the visitor stays a little longer, and the two women get to look together.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
