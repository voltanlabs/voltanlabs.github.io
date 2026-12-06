# Phase 6.3 — Battle transaction and timer consolidation

Baseline: status merge `5c6ba90fb1ebf69e1c82967d8058f860d24162b5`. This is an active Three.js architecture transfer, not a change to archived v4 or persistent save data.

| Concern | Owner |
|---|---|
| Encounter readiness, battle admission, busy/over/result/outcome flags, action tokens and response timer | battle-state.js / createBattleState.transaction |
| Single action execution, selecting an enemy move, calling domain owners and presenting result | main.js / DataByteBattle |
| Damage math, status transitions, Download probability/settlement, inventory and rewards | Existing separate owners; unchanged authored values |
| Scanner navigation | main.js / returnToScanner (os-nav delegates) |
| Party switching | main.js admits exact UID and expected encounter before calling storage owner; switch-ui delegates |
| Generic team edits during a locked encounter | slots-ui rejects mutations; use battle switching or scanner |

The pipeline is action admission → synchronous effect resolution → at most one scheduled enemy response → terminal outcome or unlock. A stale or manually replayed callback cannot execute, even when a browser timer was already queued before clearTimeout. Download reservations use the same lifecycle token without moving odds, currency, capture storage or rewards into the lifecycle. Failed active-battle Download consumes a status boundary and schedules one response; success/collapse closes the transaction. Item spending occurs only after admission and before applying the effect. An interrupted write fails closed instead of permitting replay.

The old shell had two enemy delays, stale unguarded scanner routing, multiple outcome flag writers, a UI-first lead mutation, an unused legacy render-side faint callback, and duplicate startup reset. These paths now delegate or are removed. The combined enemy-response delay retains the approximate previous total delay. Direct lethal hit and signal escape resolve before subsequent actor-end ticks to prevent contradictory outcomes. Forced replacement may only reopen actual defeat, not victory or escape. The prior numeric balance, save schema, UID and reward distinction are preserved. Version 0.1.19 / cache 99; no added scripts or deleted evidence.

Validation: prior runtime suite plus six lifecycle/ordering/replay/switch/ownership tests. Full GitHub CI required; scratch lacks binary assets and vendor files. Live deployment, full browser playtests, encounter composition and remaining presentation state audits are separate gates.
