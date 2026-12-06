# Phase 6.3 — Status lifecycle ownership consolidation

Baseline: Download consolidation merge `baecac1517b1a7eff32bde724f5f17b102e0d15e`. Scope: active Three.js production runtime only; historical Data Discovery files and saves remain intact.

| Previous responsibility | Canonical owner after transfer |
|---|---|
| Status definitions and tick damage | status-effects.js / DataByteStatusRuntime |
| Application, target, chance, duration, stack limits, expiry and status mirrors | DataByteStatusRuntime |
| Attack, incoming damage, speed, accuracy, freeze and charge consumption | DataByteStatusRuntime |
| Guard response and glitch leak | DataByteStatusRuntime |
| Turn coordination and exact active UID persistence | main.js calls owner and instance-storage API |
| HUD status badges and move accuracy | battle-render.js, read-only snapshots |
| Initialization | battle-state.js factory |

`move-effects.js` and `battle-status.js` remain unchanged, unloaded and uncached for retirement evidence. The 150ms status polling loop and log mutation have been removed from the active load path. No fallback owner remains.

Lifecycle corrections: self-effects skip the application boundary; opposing effects start at the target's next completed action; frozen enemies now expire statuses like frozen players. Consumed battle items and failed active-battle Downloads complete the player action boundary. Status damage is clamped to actual remaining HP and persisted through the existing active-instance route, never a first matching species. Glitch mirrors remain tied to the player, even during enemy turns. The existing charge, guard, accuracy, speed and damage multipliers and one-time drain penalty remain unchanged. Dormant corruption defense and recurring drained stability fields stay inactive. No authored numeric balance or save schema changes.

Release: PWA 0.1.18 / cache 98; 40 direct script entries. The reconciled Studio source graph preserves its earlier observed baseline; a fresh public deployment and offline upgrade test are separate validation gates.

Validation: six regression tests cover stacking/turn boundary, modifiers and read-only queries, enemy freeze, exact UID/fainting, HUD snapshots and retirement. Run the full runtime regression suite, production game-data descriptor check, species gameplay audit and public shared loader/header workflows. GitHub CI is the complete repository check; reduced scratch fixtures do not contain assets/vendor files. Further battle transaction/timer ownership, encounter composition and remaining UI mutation audits are separate milestones.

Follow-up: [battle transaction ownership](BATTLE-TRANSACTION-CONSOLIDATION.md) gives the existing battle-state module ownership of action admission, outcome transitions and timer invalidation. Status definitions and numeric effects remain unchanged.
