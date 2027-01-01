import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "carver",
  figureName: "George Washington Carver",
  title: "A Place on the Washing Line",
  summary: "A student trying to pay his way finds that accepting help does not erase the work already in his hands.",
  topics: ["asking-for-help", "learning", "recognition-and-money"],
  contentNote: "Food insecurity, financial pressure and reluctance to disclose need.",
  inventionNote: "The washing-line scenes, unnamed student, meal, laundry list, sketch and private thoughts are invented. The story compresses a period of community support into fictional encounters; it does not identify a single rescuer or reconstruct an actual day in Carver's life.",
  background: [
    { text: "Carver studied art and piano at Simpson College in 1890–1891, before transferring to Iowa Agricultural College.", sourceIds: ["simpson"] },
    { text: "In an autobiographical fragment, he recalled supporting himself through laundry work, having insufficient food, hesitating to tell strangers and receiving help from faculty, students and townspeople.", sourceIds: ["fragment"] },
  ],
  sources: [
    { id: "fragment", title: "Carver's autobiographical fragment — National Park Service", url: "https://www.nps.gov/gwca/learn/historyculture/index.htm", note: "Institutional transcription of his incomplete retrospective recollections; supports hardship and collective help, not the invented encounters." },
    { id: "simpson", title: "George Washington Carver Collection — Simpson College", url: "https://www.simpson.edu/academics-programs/dunn-library/archives-special-collections/george-washington-carver-collection/", note: "College archive context for art and piano study and the subsequent transfer." },
  ],
  pages: [
    {
      role: "scene",
      title: "Before the lesson",
      paragraphs: [
        "George held a wet sleeve away from the ground and reached for another peg. The washing line sagged toward him. He shifted a sheet, making room for the shirt, then stood back to see whether anything touched the dirt. There was always another small adjustment.",
        "His drawing paper waited indoors beneath a book. He had chosen a leaf for the day's study, one with an edge that curled instead of lying politely flat. He wanted time to look at it. First the clothes had to dry, and then somebody had to pay.",
      ],
    },
    {
      role: "dark_moment",
      title: "The empty shelf",
      paragraphs: [
        "Inside, he opened the cupboard as though checking a familiar sum. What remained would not stretch very far. He closed it gently. Outside, people crossed toward their lessons, carrying the ordinary things a student needed. He had become a student, but admission had not filled the shelf.",
        "He rehearsed a sentence about needing more laundry customers. Each version seemed to ask for something larger than he meant. By the time he reached the door, he had reduced it to a greeting, useful for passing someone in a corridor and useless for explaining hunger.",
      ],
    },
    {
      role: "response",
      title: "A plain list",
      paragraphs: [
        "He took a scrap of paper and wrote down the work he could accept. Shirts. Sheets. Ordinary washing. The list was easier than the speech. He put his name beneath it and carried it with his drawing paper, trying not to rub the two sheets together.",
        "A fellow student noticed the list. George let him read it instead of turning the page over. When the student asked whether he could mention the laundry to others, George said yes. The word came out quietly, but there was no need to say it twice.",
      ],
    },
    {
      role: "struggle",
      title: "Not enough hours",
      paragraphs: [
        "Over the following days, more washing arrived. This brought money and also wet cuffs, tired hands and calculations about daylight. Some evenings his leaf drawing advanced by hardly a line. An overflowing basket did not create another hour.",
        "When an invitation to share a meal came, he nearly answered that he was busy. He was busy. He was also hungry. He stood with a shirt half folded, one sleeve across the other, trying to find a way to say yes.",
      ],
    },
    {
      role: "turning_point",
      title: "Another chair",
      paragraphs: [
        "At the table, someone moved a chair. Someone asked what he was drawing. George started to describe the leaf. By the time the food reached him, he had both hands in the air, one curved over the other.",
        "He had given so much thought to how he might explain his hunger. What took him half the meal to explain was the way one edge of a leaf turned back on itself.",
      ],
    },
    {
      role: "became",
      title: "The unfinished leaf",
      paragraphs: [
        "The next morning there was laundry again. George sorted it, leaving space on the line for the heavier pieces. Indoors, he drew the paper out from under the book. He traced the curve in the air once, as he had at supper, then tried it with the pencil.",
        "Later, the student who had read his list came by with another customer's bundle. George took it and asked how he was getting on. There was time for an answer before George went back to the washing.",
      ],
    },
    {
      role: "bridge",
      title: "Still his hands",
      paragraphs: [
        "George Washington Carver recalled the help he received from faculty, students and townspeople. The chair, the meal and the leaf are inventions. For one evening in this story, we get to see what else those tired hands could do.",
        "If the words for asking are hard to find, perhaps that chair can be yours for a moment. There is a place at this table where you can come hungry and talk about a leaf.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
