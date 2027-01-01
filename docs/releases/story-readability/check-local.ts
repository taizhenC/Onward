// Offline only. Create the minimal local auth fixtures and exercise the real
// insert permissions, lifecycle triggers, backup and restore with this packet.
import "../../../scripts/_smoke-bootstrap";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { FIGURE_STAGES } from "../../../lib/figures-data";
import { loadRevisions, planInserts } from "./revisions";

type Stored = ReturnType<typeof planInserts>[number] & {
  created_at: string; published_at: string | null; retired_at: string | null;
};

assert([3, 4].includes(process.argv.length), "Expected <packet> [new dump file]");
const packet = resolve(process.argv[2]);
async function local() {
  const drafts = loadRevisions(packet).pairs.map(pair => pair.draft);
  const rows = planInserts(drafts, []);
  const db = new PGlite();
  const sql = (file: string) => readFileSync("supabase/migrations/" + file + ".sql", "utf8");
  // PostgREST serializes timestamps to strings. PGlite returns Date objects by default.
  const select = `select story_spec_id, figure_key, stage_id, version, schema_version,
    status, spec, created_at::text, published_at::text, retired_at::text from story_specs`;
  try {
    await db.exec(`
      create role anon noinherit;
      create role authenticated noinherit;
      create role service_role noinherit bypassrls;
      create role authenticator noinherit;
      create role supabase_storage_admin noinherit createrole login;
      grant service_role to authenticator;
      grant service_role to postgres;
      grant authenticator to supabase_storage_admin;
      create schema auth;
      create table auth.users (id uuid primary key);
    `);
    await db.exec(sql("0001_sessions_and_library"));
    await db.exec(sql("0004_story_specs"));
    await db.exec(sql("0005_story_artifacts"));
    await db.transaction(async tx => { await tx.exec(sql("0023_story_spec_publication_cas")); });
    await db.transaction(async tx => {
      for (const row of rows) {
        const stage = FIGURE_STAGES.find(x => x.figureKey === row.figure_key && x.stageId === row.stage_id);
        assert(stage);
        await tx.query("insert into figures(key,display_name,birth_year,death_year) values ($1,$2,$3,$4)",
          [stage.figureKey,stage.displayName,stage.birthYear??null,stage.deathYear??null]);
        await tx.query(`insert into figure_stages(figure_key,stage_id,stage_label,age_min,age_max,
          shape_sentences,facets,biographical_facts,themes,anti_themes,beats,sources)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [stage.figureKey,stage.stageId,stage.stageLabel,
          stage.ageMin,stage.ageMax,stage.shapeSentences,JSON.stringify(stage.facets),stage.biographicalFacts,
          stage.themes,stage.antiThemes,JSON.stringify(stage.beats),stage.sources]);
      }
      await tx.exec("set local role service_role");
      await tx.query(`insert into story_specs (story_spec_id,figure_key,stage_id,version,schema_version,status,spec)
        select story_spec_id,figure_key,stage_id,version,schema_version,status,spec
        from jsonb_populate_recordset(null::story_specs,$1::jsonb)`,[JSON.stringify(rows)]);
      const stored = (await tx.query<Stored>(select)).rows;
      assert.equal(planInserts(drafts, stored).length, 0);
    });
    const dump = await db.dumpDataDir("gzip");
    const restored = new PGlite({loadDataDir:dump});
    try {
      const persisted = (await restored.query<Stored>(select)).rows;
      assert.equal(persisted.length, drafts.length);
      const health = await restored.query<{ok:boolean}>("select ok from story_spec_publication_schema_health_v1()");
      assert.equal(health.rows[0].ok, true);
      assert.equal(planInserts(drafts, persisted).length, 0);
      const different = structuredClone(persisted);
      different[0].spec.arc[0].canonicalText += " changed";
      assert.throws(() => planInserts(drafts, different));
      assert.equal(planInserts(drafts, persisted.slice(1)).length, 1);
      if (process.argv[3]) {
        writeFileSync(process.argv[3], new Uint8Array(await dump.arrayBuffer()), {mode: 0o600, flag: "wx"});
      }
      return {
        database: "local PGlite",
        draftsRestored: persisted.length,
        publicationSchemaHealthy: health.rows[0].ok,
        repeatPending: planInserts(drafts, persisted).length,
        changedDraftRejected: true,
      };
    } finally { await restored.close(); }
  } finally { await db.close(); }
}

local().then(result => console.log(JSON.stringify(result, null, 2))).catch(error => {
  console.error(error instanceof Error ? error.message : "Local restore failed");
  process.exitCode = 1;
});
