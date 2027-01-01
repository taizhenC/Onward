# Historical story revisions

This is an editorial batch of 38 draft versions based on the checked-in release copies. The private reading packet holds the new prose, the 377 changes, evidence mappings and candidate hashes. The release checks pin that packet by digest. They never change the installed matching library or publish a story.

The [first-wave receipt](../2026-09-05-story-first-publication.md) lists nine more publications. Their original candidate files stayed outside Git. Earlier offline versions are for comparison only. An authorized export is needed to review the current wording and bind edits to its evidence.

## Check the packet

Use Node 22 in the repository root after installing the locked dependencies. Set PACKET to the extracted private directory.

```bash
PACKET=/workspace/onward-story-edition
TOOLS=docs/releases/story-readability
node --import tsx "$TOOLS/check-guards.ts"
node --import tsx "$TOOLS/stage.ts" --check "$PACKET"
node --import tsx "$TOOLS/check-local.ts" "$PACKET"
```

The first command uses a checked-in fixture. The second verifies input hashes, replays the exact edits and checks the retained links and quotations. It also runs the canonical artifact, playback, sentence-break and publication simulation checks. The third writes the drafts to a temporary PGlite database under the service role, reloads a backup and checks that no draft would be inserted twice. An optional second argument to check-local saves the backup to a new file. Keep exported data private.

## Read and stage in Supabase

Configure the release project's NEXT_PUBLIC_SUPABASE_URL and server-only SUPABASE_SERVICE_ROLE_KEY through the environment. Keep secrets out of commands and files. The first two operations are read-only in Supabase.

```bash
node --import tsx "$TOOLS/stage.ts" --export-nine
node --import tsx "$TOOLS/stage.ts" --preflight "$PACKET"
```

The export reads only the nine receipt IDs and checks the published documents before saving a private snapshot under the ignored scripts/drafts directory. PostgreSQL JSONB does not preserve the byte formatting of the original files. Use the live snapshot as the baseline for a new, independently reviewed change list. The current batch deliberately excludes those IDs.

To insert the 38 revisions as drafts after the checks pass, use the following command.

```bash
node --import tsx "$TOOLS/stage.ts" --insert-drafts "$PACKET"
```

This repeats the checks, compares each published document to its release copy apart from lifecycle status and reviewer metadata, and saves a private snapshot before writing. The only write is one insert of missing draft rows. It skips exact matches and stops on conflicting versions. The reads and insert are separate requests. The command reads back the drafts and the original publications. If confirmation fails, run preflight again before retrying. Named historical, research, tone and content-profile review and the existing publication process remain separate.
