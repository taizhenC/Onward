"use strict";

// Local editorial export only. Read the in-repo openings and citations,
// without loading reader sessions, provider output or database content.
async function main() {
  if (process.env.PERSISTENCE !== "memory") throw new Error("Use the local catalog");
  const { listAll } = await import("../../lib/figures.ts");
  const stages = await listAll();
  const openings = Object.fromEntries(stages.map(stage => [
    stage.figureKey,
    { opening: stage.beats[0].text, sources: stage.sources },
  ]));
  process.stdout.write(JSON.stringify(openings));
}

main().catch(() => {
  console.error("Could not read Onward's local story openings.");
  process.exitCode = 1;
});
