# Phase 6.3 — Encounter composition ownership

Baseline: `faab868b4f048d84acbb026967e398505e164439` (battle transaction consolidation, PWA 0.1.19).
Production entry: `three-battle/index.html`. This transfer targets release 100 / PWA 0.1.20.

## Ownership and retirement

- `region-encounters.js / DataByteEncounters.prepare({playerId,currentId,code})` returns a structured result; the same composition path serves regular and exact-code encounters. `DataByteSession.createEncounter` and `createCodeEncounter` remain compatibility aliases, not wrappers.
- `regions.js / DataByteRegions.select` owns region selection and revalidates access at selection time; World Map only renders and delegates. `species-progression.js` remains the wild ADMIN gate authority. `discovery-codes.js` retains permanent mapping, queue and redemption; main redeems only at completed scanner handoff, never on preview/reset.
- `instance-storage.js / createWildInstance` continues to roll instance HP/stats from composed species and level. Main coordinates creation and installs the battle transaction; it no longer rolls a separate species or publishes separate encounter-level/code globals.
- `environment.js` and `battle-levels.js` read actual encounter region/instance level, not a name hash, duplicate level calculation or polling.
- `encounter-code.js`, `encounter-levels.js` and `stability-normalizer.js` are unloaded and uncached; retained at their historical paths for retirement evidence, not executable production owners. No files or historical records are deleted.

## Deliberate behavior corrections

Normal scans now enforce the same region access check as code scans, including if a previously selected region becomes locked after changing lead. No cross-region, locked-form or synthetic fallback is generated when the eligible pool is empty. Prefer a different species, but permit repeating the previous eligible species when necessary; exclude the active lead for random scans. Codes remain exact and may target the lead species. The arena now correctly reflects the selected/composed region, including startup with a saved region.

Regional counts (grove 16, rift 12, cavern 10, bay 45), level bands, 50/30/20 stage weights, authored rarity, missing-rarity fallback, capture chance, stability floor 100, permanent code identities and upgrade gates are preserved. Regional rarity weights do not override the catalog's authored rarity. No catalog/registry, save schema, archive or F: source edits.

## Validation

The unchanged species gameplay audit verifies all 83 exact code encounters and regional level bounds; 45 draft species remain unavailable. The production descriptor check passes without regeneration. Added regressions for empty pools, repeat fallback, region access, owner identity, preserved stage weighting and arena region/instance level. The partial local snapshot lacks vendor/sprite/CSS assets; complete dependency and asset validation must run in GitHub CI. Graph reconciliation removes three direct HTML entries (37 entries expected, 44 reachable scripts, 9 import edges); fresh deployed verification is separate.

Remaining: UI state/routing mutation ownership, full vertical slice and offline upgrade playtesting, and broader balance/data findings in the rulebook.
