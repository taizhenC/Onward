import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "wang",
  figureName: "Vera Wang",
  title: "When the Dress Moved",
  summary: "During an invented early design session, a beautiful sketch meets the ordinary business of sitting down and crossing a room.",
  topics: ["creative-work", "changing-direction", "working-together"],
  contentNote: "An imperfect design and the uncertainty of trying a new direction. No body criticism or claims about private relationships, finances or workplace mistreatment.",
  inventionNote: "The sample dress, unnamed fit model and colleague, studio session, dialogue conveyed indirectly, thoughts and revisions are invented. They are a benign fictional design exercise, not claims about Vera Wang's actual conduct or a real customer. The sources support only her prior fashion experience, bridal concept and first-store chronology below.",
  background: [
    { text: "Wang described bringing years of editorial and design experience to a bridal business focused on simpler, modern wedding clothes.", sourceIds: ["design-interview"] },
    { text: "Her official brand history dates the opening of the first flagship bridal store to 1990. This was a change of direction with accumulated experience, not a start from no resources or skills.", sourceIds: ["brand-history", "design-interview"] },
  ],
  sources: [
    { id: "design-interview", title: "Meet Vera Wang, the Bride Maker", url: "https://www.vogue.in/content/meet-vera-wang-bride-maker", note: "Interview by Bandana Tewari, Vogue India, June 5, 2010. First two answers cover editorial experience, the 1987 accessories design role, and the bridal-market concept." },
    { id: "brand-history", title: "Vera Wang: The Brand", url: "https://www.verawang.com/pages/the-brand", note: "Official company history, founding and first flagship store account. It supplies the 1990 background, not the invented design-session details." },
  ],
  pages: [
    {
      role: "scene",
      title: "The still version",
      paragraphs: [
        "On the drawing, the dress had done exactly what Vera wanted. A clean line, an unexpected fold, nothing asking to be admired twice. The sample on the fitting stand looked promising too. She circled it, moving a lamp so she could see the fabric without a deep shadow.",
        "Then the fit model put it on and crossed the room. The fold pulled in a direction the drawing had never suggested. Vera watched the hem hesitate at each step. Her lovely still version had acquired a problem as soon as somebody moved.",
      ],
    },
    {
      role: "dark_moment",
      title: "The drawing looks back",
      paragraphs: [
        "She glanced between the sketch and the dress. It would be easy to keep looking at the sketch. There, every decision still appeared to have been the right one, and the person inside the clothes had no need to sit down.",
        "She had wanted to make a simpler kind of wedding dress. On paper she could see just how to do it. Here in the room she was beginning to wonder what would happen to that beautiful fold the minute the wearer pulled up a chair.",
      ],
    },
    {
      role: "response",
      title: "Try the chair",
      paragraphs: [
        "Vera asked the model to try sitting. A colleague brought a chair away from the wall. Halfway down, the model put a hand on the spot where the fabric caught. Vera crouched beside the chair to see what was happening to the fold.",
        "She loosened the pinned fold and stepped back. The line changed. Some of what she had liked disappeared with it, which was irritating, but the model stood and sat more easily. Vera asked how that felt, then watched her cross the room again.",
      ],
    },
    {
      role: "struggle",
      title: "Neither version",
      paragraphs: [
        "Now the shape was too loose in another place. They tried a smaller adjustment, then undid it. A pin went back into the cushion. Another came out.",
        "Vera could see what was wrong sooner than she could see what would work. While the model rested, Vera and her colleague put the dress back on the stand. There, infuriatingly, it looked lovely again.",
      ],
    },
    {
      role: "turning_point",
      title: "Follow the movement",
      paragraphs: [
        "Her colleague held the fabric while Vera shifted the fold a little to one side. She stepped back. From here the line was quite different from the one in the drawing. They asked the model to try it once more.",
        "She walked across the room. The hem went with her at every step. She turned, sat down and let the fabric settle. Vera was still watching the fold when she noticed where the model's hands were. Both rested in her lap.",
      ],
    },
    {
      role: "became",
      title: "A useful revision",
      paragraphs: [
        "There were still questions about the finish. Vera marked them, thanked the model and checked the changes with her colleague. Then she drew the dress again, with the fold in its unfamiliar place.",
        "She laid the drawings side by side. Only a little distance on the paper separated the two folds. It had taken three people and most of an afternoon to get from one to the other.",
      ],
    },
    {
      role: "bridge",
      title: "Not an origin myth",
      paragraphs: [
        "Vera Wang brought years of experience to her bridal business. This fitting is fiction, down to the two drawings and the afternoon it took to get the hem to move.",
        "Perhaps you've had a good idea change shape in someone else's hands. There is room on this table for both drawings, including the one you loved at the start.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
