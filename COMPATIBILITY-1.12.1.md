# Hoop Land 1.12.1 compatibility audit — 2026-11-11

## Verdict

The 2135 inbox save is compatible with the unchanged parser and merger. Baseline: archived 2134, build 1.09.75; new save: build 1.12.1, phase 11, championship complete.

- Parsed 36 teams, 2,733 players, 90 coaches, 696 game results, and 1,330 nonzero news events.
- Assertions verified raw/normalized team and unique-player counts, game/news counts, team-season PTS/W/L values, finite numbers, and merged current-season standings/detail counts.
- Merged with all 17 existing extracts in a temporary directory: 18 snapshots and 110 seasons (2026–2135). Champion team ID 28.
- Full isolated Astro build with publishedThroughYear=2135 succeeded: 8,421 pages, including dist/seasons/2135/index.html. This is build verification, not browser/UI verification or a live deployment.
- Compared observed property paths and types separately for pro and college leagues, excluding redundant currentGame/starTeams copies. Pro league: no previously observed paths absent and no new value types. Array observations are not a formal game schema; absence can mean an empty array, not removal.
- No inbox files, preserved snapshots/extracts, production data/, or publication cutoff were changed. No push or deployment.

## Newly observed fields and recommended use

| Fields | Historical value | Recommendation |
| --- | --- | --- |
| Player/staff awards[].team; awards catalog coach/teams; news.data.awardTeam | Supports award-team/group designations and coach eligibility | Highest priority: preserve raw metadata first. Do not interpret team as a franchise ID without verifying semantics; observed award team=0 and catalog teams=3 do not establish that meaning. Keep existing year-specific franchise attribution separate. |
| frontOffice.staff/coaches history.league and history.id | Potential bridge from former players to coaching careers | Preserve identifiers, then verify positive IDs resolve to people before adding career links. Zero IDs are not meaningful links. |
| Player history.yearDeclared and history.yrs | Draft declaration and college-career context | Preserve when populated; do not label yrs as eligibility/experience until its meaning is confirmed. Sample pro values are zero. |
| team.season conf, autoBid, confChamp, prestige, budget, budgetTier; team campusGoals, prestigePoints, tier | College conference bids/titles and program development | Useful for a future college archive. Save year-indexed values, not a current prestige number copied across past seasons. Pro prestige/budget values in this file are defaults (-1/0). |
| contract.nil, news.data.contract.nil | Potential college financial history | Preserve per snapshot or transaction if used. All observed pro player contract.nil values are zero. Do not invent historical NIL data. |
| season draftEligibility, signingDays, tierBudgets, dynamicPrestige, randomizePrestige | Rules context for comparing eras | Preserve as snapshot-year rules; never backfill current settings into earlier seasons. |
| championships.team | New championship metadata | Preserve raw value and establish meaning before surfacing it. |

These are newly observed versus the preserved baseline, not claims about exactly which release introduced them. Unknown enum semantics remain unverified.

## Existing omissions (not new update features)

- News types 1, 12, 13, 22 and 28 still receive generic labels. All five also occur in 2134; this is not an update regression. Retain generic labels until decoded with evidence.
- Possession counts (POS), game-winners (GW), DNP/INJ counts, TOP25 results, fuller playoff/finals team statistics, ratings/contracts and some award position metadata already existed but are not all normalized. Possessions/efficiency and availability histories would be useful separate enhancements after verifying the game's units and denominators.
- College teams are currently only a name/ID lookup; this importer does not create a full college season archive.
- Raw snapshots already preserve omitted fields, so future extraction can recover them from each preserved season, but cannot recover seasons never saved.

## Repeatable non-publishing check

Run from the repository:

```powershell
npm run check-save -- "C:/Users/drift/OneDrive/hoop_land/archive/inbox/HL_COMMISSIONER_Y110_2135_SAVE_FILE_04" "C:/Users/drift/OneDrive/hoop_land/archive/snapshots/HL_2134.json.gz"
```

The new check-save command invokes the actual parser and merger, validates counts/selected values, and copies extracts into a unique OS temporary directory. It prints its report and sandbox path. It does not ingest, consume the inbox, rebuild production data, or publish. Baseline argument is optional; provide it for schema-drift output. Run a sandbox site build separately for rendering compatibility.

Continue dropping end-of-season saves in the existing inbox. Run this check after game updates, review changes, then use the existing explicitly approved publication flow. No format migration is required for this file.

## Other findings

- Existing typecheck failed at src/lib/data.ts:113 because ImportMeta.env lacks included Astro ambient types; this predates the audit changes and is independent of save compatibility. Static build succeeds.
- Existing processInbox implementation removes successfully ingested files, despite OPENCLAW.md saying never delete inbox files. It also quarantines failures. Neither path was invoked during this audit. Resolve retention policy before changing that behavior; compatibility checks never touch those paths.

## Local evidence

Sandbox: C:/Users/drift/AppData/Local/Temp/hoopland-check-PNgpRb

- report.json — validation counts and per-league shape diff
- build.log — successful isolated build
- data/ and dist/ — merged history and generated pages
