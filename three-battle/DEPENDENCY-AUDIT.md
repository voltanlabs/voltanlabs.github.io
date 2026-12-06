# Three.js dependency and regression audit

Baseline: 3358dfc22a29a1250b77161c2b9e4e758f08156f

Run `node --test tests/three-battle-runtime.test.mjs` from repository root. The new CI workflow runs independently of legacy runtime tests.

Coverage: HTML entry references, recursive static relative imports, module syntax, canonical species IDs and sprite existence, service worker precache existence, isolated reward settlement and UID dispatch. Static import matching is heuristic, not a full JavaScript parser. Dynamic URLs, CSS references, browser event ordering and actual persistence are not covered yet.

Confirmed source findings in sw.js: activation deletes all caches except its own current cache, including unrelated origin caches; failed asset requests can fall back to HTML; precache query versions differ from HTML (dex-ui, dex-details, pwa, styles). pwa badge and registration versions also differ. Do not change caches until scope and offline regression tests exist.

Next: test actual instance storage with duplicate species, save namespace isolation, capture spending and reward UI transitions; then consolidate owners. No runtime behavior changed by this milestone.

## Storage ownership follow-up

The three storage wrappers are no longer HTML entries or precache dependencies. Regression tests cover exact UID precedence, ambiguity rejection, slot holes, repository handoff, recovery and full version 1 save round trips. Historical findings above are not current certification. See [storage consolidation](STORAGE-OWNERSHIP-CONSOLIDATION.md).

## Download ownership follow-up

Four Download/reward wrappers are no longer entry or precache scripts. Regression coverage includes duplicate and stale reservations, fainted and busy player, defeated enemy eligibility, no coins, stability collapse, pressure bounds, read-only reward summary and delayed UI success. See [Download consolidation](DOWNLOAD-OWNERSHIP-CONSOLIDATION.md).

### Status lifecycle ownership transfer (Phase 6.3)

The status effects owner is `status-effects.js / DataByteStatusRuntime`; `main.js` coordinates action boundaries and exact-instance HP persistence, and `battle-render.js` renders snapshots. `move-effects.js` and `battle-status.js` are retained as retirement evidence, not loaded, imported or precached. See [the consolidation record](STATUS-OWNERSHIP-CONSOLIDATION.md). Release 98 (PWA 0.1.18) contains 40 direct script entries. The prior deployed source graph remains historical until a fresh live report is obtained.

### Battle transaction ownership transfer (Phase 6.3)

The existing imported `battle-state.js` now owns one-use action reservations, lifecycle transitions and battle callback cancellation. `main.js` invokes the owner and resolves a single action with the existing damage, status, Download, inventory and reward owners; scanner progress timers and cosmetic animation timers are not battle responses. `os-nav.js`, `switch-ui.js`, `slots-ui.js` and `inventory.js` delegate or guard their actions. Release 99 / PWA 0.1.19 retains 40 HTML entries and the same static dependency edges. See [battle transaction record](BATTLE-TRANSACTION-CONSOLIDATION.md).

### Encounter ownership transfer (Phase 6.3)

`region-encounters.js / DataByteEncounters.prepare` composes both scan paths; `regions.js / select` validates and persists region choice, and instance-storage retains HP/stat creation. Three former patch scripts are retained but removed from production HTML and precache. Release 100 / PWA 0.1.20 has 37 direct entries, three fewer than release 99; prior observed deployment baseline remains historical. See [encounter ownership record](ENCOUNTER-OWNERSHIP-CONSOLIDATION.md).

## Phase 6.3 — primary screen ownership

Release 101 / PWA 0.1.21 transfers primary routing to `os-nav.js / DataByteScreen`. The 37 direct entries remain; OS navigation loads before starter. No retired script is reactivated. See [screen ownership record](SCREEN-OWNERSHIP-CONSOLIDATION.md).
