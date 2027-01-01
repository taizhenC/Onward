import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "rudolph",
  figureName: "Wilma Rudolph",
  title: "The Other Side of the Court",
  summary: "A young basketball player tries a different afternoon without knowing whether it will become anything more.",
  topics: ["learning", "changing-direction", "uncertainty"],
  contentNote: "Limited playing time and frustration about being on the sidelines. No illness, treatment-defiance or cure narrative.",
  inventionNote: "The particular game, teammate, rolled socks, first running exercise, thoughts and walk home are invented. The story gives no exact age or school year because the reviewed account does not establish that chronology. Its modest running experience is fictional, not a reconstruction of a documented tryout or an explanation of later Olympic results.",
  background: [
    { text: "A scholarly account describes Rudolph making a school basketball team, spending her first season on the bench, and receiving only limited playing time the following year.", sourceIds: ["school-account"] },
    { text: "The same account describes a coach inviting basketball players to try track, and Rudolph initially participating to remain active and fit for basketball. Exact school-grade calendar years and an exact tryout age are not established in that account.", sourceIds: ["school-account"] },
  ],
  sources: [
    { id: "school-account", title: "Foxes, not oxes: an excerpt from A Spectacular Leap", url: "https://www.uapress.com/2015/06/23/foxes-not-oxes-an-excerpt-from-a-spectacular-leap/", note: "University of Arkansas Press, June 23, 2015. The basketball and track-tryout passages are biographical narration; nearby memoir quotations do not turn every passage into Rudolph's own testimony." },
  ],
  pages: [
    {
      role: "scene",
      title: "Following the ball",
      paragraphs: [
        "Wilma followed the ball from the bench, her shoulders turning before she remembered to sit still. A pass crossed the court. She saw the opening, then saw it close. Her fingers pressed briefly against her knees as though they, too, had something to contribute.",
        "When she was called in near the end, the game seemed to speed up. By the time she found its rhythm, it was over. She untied her shoes slowly afterward, unwilling to admit how much of the afternoon she still had left in her.",
      ],
    },
    {
      role: "dark_moment",
      title: "The unused afternoon",
      paragraphs: [
        "At home, she rolled her socks together, unrolled them, and rolled them again. There was nothing remarkable to report. She had gone, watched, played a little, and come back. Wanting more had not made the minutes on the court any longer.",
        "She thought about leaving the shoes under the chair tomorrow. She still wanted to play basketball. It was the prospect of sitting through another game with her hands on her knees that made her hesitate.",
      ],
    },
    {
      role: "response",
      title: "A different invitation",
      paragraphs: [
        "When a coach invited the basketball players to try running, Wilma's first thought was still about basketball. It might help her stay in shape for the game. And it would give her somewhere to go after school.",
        "A teammate said she was going and asked whether Wilma wanted to walk over with her. Wilma picked up the rolled socks. The question was small enough to answer. They would go together, and she would see what the afternoon was like.",
      ],
    },
    {
      role: "struggle",
      title: "Without the ball",
      paragraphs: [
        "The first exercise felt unfamiliar. On the court she watched other players, passing lanes, the ball. Here she had to listen for instructions and learn where to stand. She started too soon, stopped, and returned to the place she had just left.",
        "The second time she made herself wait. Her teammate was waiting too. On the bench she could spend an hour listening for someone to call her name. Here the wait was over in a breath.",
      ],
    },
    {
      role: "turning_point",
      title: "Across the line",
      paragraphs: [
        "Later, at the end of a short run, she slowed a few steps beyond the line and bent over, breathing hard. Her palms came to rest on her knees, just where they had been on the bench.",
        "She walked back beside her teammate and asked what they would do next time. Only after asking did she notice that she had said next time.",
      ],
    },
    {
      role: "became",
      title: "Two possibilities",
      paragraphs: [
        "On the walk home they got to talking about a basketball play they still wanted to try. Wilma could see the pass crossing the court. She knew where she wanted to be when it came.",
        "At home she rolled her socks together and tucked them into her shoes. She left the shoes by the chair, just where she could reach them.",
      ],
    },
    {
      role: "bridge",
      title: "Before a future is known",
      paragraphs: [
        "The game and the afternoon on the track are fiction. Wilma Rudolph did take up running with basketball in mind. How she felt at the end of any particular run is hers to know.",
        "An afternoon spent trying something can be just that. There is no demand here to turn disappointment into an achievement, or to leave behind a game you still love.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
