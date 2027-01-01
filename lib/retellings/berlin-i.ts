import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "berlin-i",
  figureName: "Irving Berlin",
  title: "The Song Beside the Coins",
  summary: "A young songwriter counts a disappointing return, then finds a different reason to keep the sheet music.",
  topics: ["creative-work", "recognition-and-money", "working-together"],
  contentNote: "Disappointment about money and creative work.",
  inventionNote: "The after-hours café scenes, coins on the table, discarded verse, gestures, thoughts and final exchange are invented. They are not memories or quotations from Berlin. The historical background establishes a first collaboration and a small return, not this evening or its emotional resolution.",
  background: [
    { text: "Berlin's first published song, Marie from Sunny Italy, appeared in 1907; the score credits I. Berlin with words and M. Nicholson with music.", sourceIds: ["biography", "score"] },
    { text: "In a retrospective interview, Berlin recalled collaborating with the café pianist after a rival café produced a hit; their own song brought a small profit.", sourceIds: ["interview"] },
  ],
  sources: [
    { id: "biography", title: "Irving Berlin — Concise Biography", url: "https://www.irvingberlin.com/biography", note: "Official biography; identifies the 1907 song as his first publication. It does not document the invented café evening." },
    { id: "score", title: "Marie from Sunny Italy — original score catalog", url: "https://levysheetmusic.mse.jhu.edu/collection/077/181", note: "Johns Hopkins University's Lester S. Levy Sheet Music Collection; publication and credited contributions." },
    { id: "interview", title: "Love Songs for Sale — Radio Stars, August 1934", url: "https://www.worldradiohistory.com/Archive-Radio-Stars/Radio-Stars-1934-08.pdf", note: "Bland Mulholland's attributed interview, printed page 33; retrospective account, not a transcript of the invented scenes." },
  ],
  pages: [
    {
      role: "scene",
      title: "After the last table",
      paragraphs: [
        "The café had gone quiet enough for Irving to hear a chair leg scrape across the floor. He wiped the last table twice, though it was already clean. Beneath his folded jacket lay a sheet of music, with his words printed where strangers could read them.",
        "All evening he had wanted a moment alone with it. Now he had that moment, and beside the paper he arranged the coins from their song. He nudged them into a straight line. Spread out, they occupied rather more of the table.",
      ],
    },
    {
      role: "dark_moment",
      title: "A very small sound",
      paragraphs: [
        "He counted again. The answer remained inconveniently faithful. Across the street, somebody was whistling a tune that was not theirs. Irving had carried trays to other people's music for so long that he had imagined publication would sound different from an ordinary night.",
        "He tapped a coin against the wood. So that was the sound of it. Tomorrow there would still be orders to remember and trays to carry. He folded the music until his own name disappeared inside it.",
      ],
    },
    {
      role: "response",
      title: "The folded corner",
      paragraphs: [
        "The pianist came back for something he had left by the keyboard. Irving almost slipped the paper into his pocket. Instead he opened it, smoothing the crease with the edge of his hand. There was the other man's name beside his.",
        "He pointed to a line in the second verse. It still bothered him. There were too many words crowding the end, as though the singer had to catch a departing train. He hummed the phrase badly. The pianist sat down, coat still on.",
      ],
    },
    {
      role: "struggle",
      title: "Too many words",
      paragraphs: [
        "They tried taking a word away. Now the line meant almost nothing. Irving replaced it with another and discovered that a shorter word could be just as clumsy. The pianist played the passage again. Somewhere behind them a bucket knocked against a door.",
        "By now Irving was heartily sick of the tune. He was on the point of saying so when he heard himself asking for the beginning once more, slower this time. He wanted to catch the exact spot where he started to rush.",
      ],
    },
    {
      role: "turning_point",
      title: "Room for a breath",
      paragraphs: [
        "He left a little space where he had been forcing another word. The melody passed through it without trouble. When they reached the end, neither man hurried to start again. Irving made a small mark on the printed sheet where he had taken a breath.",
        "It did not improve the evening's earnings. It might never interest anyone beyond this table. But the line was easier to sing, and they both knew why. For the first time that night, he was looking at the song instead of measuring the coins.",
      ],
    },
    {
      role: "became",
      title: "Separate pockets",
      paragraphs: [
        "Before leaving, he gathered the coins, one by one, from the long line he had made. They went into one pocket. He folded the music along the old crease and slipped it into the other.",
        "At the door he tried the line under his breath. He forgot the change halfway through and started again. Behind him, the pianist supplied the opening notes. Irving waited for them. This time he had breath to spare.",
      ],
    },
    {
      role: "bridge",
      title: "What the page can hold",
      paragraphs: [
        "Irving Berlin recalled a small profit on that first song. The evening in the café is invented, down to the tap of the coin and the sound of the piano at closing time.",
        "Perhaps you know what it costs to spend an evening working on something that pays so little. And perhaps you know the pleasure of getting one stubborn line to sing. Both can come home with you.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
