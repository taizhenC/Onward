import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "coltrane",
  figureName: "John Coltrane",
  title: "The Passage Between Them",
  summary: "An experienced saxophonist brings a question back to the piano and discovers another way into a difficult passage.",
  topics: ["learning", "asking-for-help", "working-together"],
  contentNote: "Creative frustration and uncertainty during performance.",
  inventionNote: "The single rehearsal, gestures, private embarrassment, exact mistakes and later performance sequence are invented composites. No dialogue is quoted. Thelonious Monk's documented musical help is background, not proof of these scenes or of a single transformative lesson.",
  background: [
    { text: "Coltrane described asking Thelonious Monk to learn a tune, making repeated rehearsal visits, and using repetition and written music when passages were difficult.", sourceIds: ["jazz-review"] },
    { text: "In his retrospective DownBeat essay, he described learning by asking Monk questions and watching answers played on the piano, during their work together in 1957.", sourceIds: ["downbeat"] },
    { text: "Coltrane recalled feeling lonesome when the piano stopped during performances and relying on bassist Wilbur Ware.", sourceIds: ["jazz-review"] },
  ],
  sources: [
    { id: "jazz-review", title: "An Interview with John Coltrane — The Jazz Review, January 1959", url: "https://www.jazzstudiesonline.org/files/jso/resources/pdf/JREVTwo1.pdf", note: "August Blume's interview, printed page 25; rehearsal and performance recollections. Only the legible passages retained in the reviewed source packet support this background." },
    { id: "downbeat", title: "Coltrane on Coltrane — DownBeat", url: "https://downbeat.com/microsites/prestige/trane-interview.html", note: "Coltrane with Don DeMicheal, September 1960; retrospective account of learning with Monk, not this invented rehearsal." },
  ],
  pages: [
    {
      role: "scene",
      title: "Before playing",
      paragraphs: [
        "John took the saxophone from its case and held it across his knees while the piano finished a phrase. He knew the tune well enough to anticipate where it would go. Knowing that did not mean his fingers would agree when it was his turn to enter.",
        "He adjusted the reed, although the reed was not the problem. In the small pause before they began, he could hear his own breath and a faint movement somewhere beyond the room. Then the piano offered the beginning, and he lifted the horn to join it.",
      ],
    },
    {
      role: "dark_moment",
      title: "The same corner",
      paragraphs: [
        "He came in too soon. For a few notes he tried to put it right while he played. The phrase in his head went one way and the sound coming out of the horn went another. He stopped.",
        "For a moment he considered playing something else, something quick and familiar that his hands already understood. It would fill the room. It would also leave the question untouched. He lowered the instrument and looked at the place on the keyboard where he had become confused.",
      ],
    },
    {
      role: "response",
      title: "A smaller question",
      paragraphs: [
        "He asked to hear the few notes on either side of the spot where he kept getting ahead. Monk played them. For once John could listen all the way through without having to get ready to come in.",
        "Then he tried it slowly. The first notes arrived where he meant them to. The next came early. This time he could point to the very note. He asked Monk what the piano was doing just before it.",
      ],
    },
    {
      role: "struggle",
      title: "Again is not the same",
      paragraphs: [
        "They went over the passage until the familiar notes began to sound strange. John rubbed his thumb against the horn. Somewhere along the way he had begun listening for his mistake. He could almost hear it coming, even when Monk played alone.",
        "With the written music in front of him, he could follow the piano right up to his entrance. He looked from the page to Monk's hands and back again. There was a little more time there than he had been giving himself.",
      ],
    },
    {
      role: "turning_point",
      title: "Enough to continue",
      paragraphs: [
        "On the next attempt he made it past the difficult spot and nearly stopped from surprise. The piano kept moving. John went on, a little raggedly, until they reached a place where both could pause.",
        "He glanced back at the page. There was the same note in the same place. He asked if they could begin a little farther back this time, then lifted the horn.",
      ],
    },
    {
      role: "became",
      title: "When the piano rests",
      paragraphs: [
        "Later, in a performance imagined for this story, the piano fell quiet while John was still playing. For a beat the room felt wider than it had before. He missed those few notes that told him when to come in.",
        "Then he heard the bass. He followed its movement and found his place. When the piano came back in, John was still listening to the bass.",
      ],
    },
    {
      role: "bridge",
      title: "Not alone in the music",
      paragraphs: [
        "The mistimed entrance and the later performance are invented. John Coltrane did describe asking Monk questions and watching him play the answers. He also recalled relying on the bass when the piano fell silent.",
        "Sometimes it takes a practiced ear to hear exactly where you're lost. There is something companionable about the end of this rehearsal. John wants to start a little farther back, and somebody is there to play it with him.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
