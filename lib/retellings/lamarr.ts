import type { Retelling } from "../retelling-types";

const story = {
  kind: "fictionalized-retelling-v1",
  slug: "lamarr",
  figureName: "Hedy Lamarr",
  title: "The Name on the Form",
  summary: "An inventor who thought the paperwork was finished has to return to it, one carefully checked line at a time.",
  topics: ["uncertainty", "creative-work", "working-together"],
  contentNote: "Deadline pressure and frustration with administrative work.",
  inventionNote: "The desk, pen, imagined reading and signing moments, envelope, private thoughts and closing gesture are invented. The surviving letters document requests and attorneys' reports, not Lamarr's feelings or the exact time she handled a form. This is not a story of technological deployment or vindication against unnamed detractors.",
  background: [
    { text: "In April 1942, Lamarr's attorneys warned that an affidavit and payment were needed before a patent deadline; subsequent correspondence reported a signature-name mismatch and then a properly executed replacement form.", sourceIds: ["deadline-letter", "mismatch-telegram", "correction-letter"] },
    { text: "Patent 2,292,387 was granted to Hedy Kiesler Markey and George Antheil on August 11, 1942, for a proposed communication system that changed transmitter and receiver frequencies together to impede interference.", sourceIds: ["patent"] },
  ],
  sources: [
    { id: "deadline-letter", title: "Lyon & Lyon to Hedy Lamarr, April 13, 1942", url: "https://ids.si.edu/ids/deliveryService?max_w=1400&id=NMAH-AC1590-0000025-01", note: "Smithsonian Hedy Lamarr Papers; opening page of the two-page deadline warning reviewed in the source packet." },
    { id: "mismatch-telegram", title: "Bacon & Thomas to Lyon & Lyon, April 18, 1942", url: "https://ids.si.edu/ids/deliveryService?max_w=1400&id=NMAH-AC1590-0000033-01", note: "Smithsonian original telegram reporting a name mismatch and requesting a corrected form." },
    { id: "correction-letter", title: "Lyon & Lyon to Bacon & Thomas, April 18, 1942", url: "https://ids.si.edu/ids/deliveryService?max_w=1400&id=NMAH-AC1590-0000028", note: "Attorneys' report that a properly executed form was enclosed; not a separately inspected replacement affidavit." },
    { id: "patent", title: "United States patent 2,292,387 — Secret Communication System", url: "https://patents.google.com/patent/US2292387A/en", note: "Original patent front matter and description; confirms the grant and proposal, not adoption or successful deployment." },
  ],
  pages: [
    {
      role: "scene",
      title: "The cleared corner",
      paragraphs: [
        "Hedy had cleared a corner of the desk for the papers, moving everything else into a less convincing arrangement along the far edge. A pen lay ready beside them. She wanted the business finished properly, not merely shifted from one pile to another until it became urgent again.",
        "In the drawings, a transmitter and a receiver could change frequencies together. She liked following the changes, seeing how the two would keep in step. Her eyes wandered back to the drawings twice before she got through the first page of instructions.",
      ],
    },
    {
      role: "dark_moment",
      title: "Before the deadline",
      paragraphs: [
        "The warning from the attorneys was plain enough. Without the affidavit and the payment in time, the patent application could be lost. Hedy put a finger under the sentence about the deadline.",
        "She had to read it again. There was so much work in the drawings, hers and her collaborator's. It was a disagreeable surprise to find how much of it could hang on getting a piece of paper from one desk to another.",
      ],
    },
    {
      role: "response",
      title: "Ready to send",
      paragraphs: [
        "In the scene we imagine, she signed the form, checked the payment and slipped both into an envelope. Several people would have to handle the papers before the business was finished. For now she could put the pen away.",
        "She let the other things on the desk spread back into the cleared corner. It was a relief to have the space again.",
      ],
    },
    {
      role: "struggle",
      title: "One name, two forms",
      paragraphs: [
        "Then came the mismatch. The name used for the signature did not agree with the name on the application. Another correctly signed form was needed. Hedy read the message twice, the second time looking for some larger complication hidden behind the plain explanation.",
        "She cleared the corner again. For a moment she felt a quite unreasonable irritation with the pen. She left it capped.",
      ],
    },
    {
      role: "turning_point",
      title: "Line by line",
      paragraphs: [
        "Hedy put the new form beside the application. Her finger went along the name on the application, letter by letter. It felt peculiar to read her own name so slowly. Then she uncapped the pen.",
        "She signed, laid the pen down and compared the two lines once more. They matched. Now the papers could go back to the attorneys.",
      ],
    },
    {
      role: "became",
      title: "A place in the file",
      paragraphs: [
        "The patent was later granted in both inventors' names. In our imagined closing scene, Hedy slips the patent into a folder with the earlier papers. The request, the mismatch and the correction are all still there.",
        "The patent leaves open the question of whether anyone will use the system. Hedy runs a hand over the folder to flatten it, then leaves it where she can find it again. The desk is still crowded, but this part has a place.",
      ],
    },
    {
      role: "bridge",
      title: "A small correction",
      paragraphs: [
        "Hedy Lamarr's attorneys reported a mismatch and a correction. The crowded desk, the delay in uncapping the pen and the feelings we gave her are fiction.",
        "It can be wearying to start over on a task you thought was done. There's a little relief in knowing just how far this correction goes. It ends at the edge of the page.",
      ],
    },
  ],
} satisfies Retelling;

export default story;
