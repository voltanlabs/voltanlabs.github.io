# Three.js Runtime Ownership Map v1.0

Status: storage, Download, status, battle lifecycle, encounter and primary screen ownership consolidated from the Phase 6.3 baseline; other responsibilities remain an observed audit, not a certification of architectural compliance.
Audited source: d64acf818dfc328d26a6e6070848d688ba672cd8
Gameplay authority: [THREE-BATTLE-RULEBOOK.md](./THREE-BATTLE-RULEBOOK.md).
Production entry: `three-battle/index.html`. The original v4 runtime is a separate historical architecture. Preserve its documentation and save namespace.

## Ownership contracts

| Responsibility | Observed implementation / API | Status |
|---|---|---|
| Battle coordination | main.js / DataByteBattle | executes one accepted move, switch or item and delegates the lifecycle, domain effects and persistence |
| Damage and configuration | battle-rules.js / playerDamage, enemyDamage, configurationMatchup | confirmed exports |
| Enemy decisions | battle-ai.js / chooseEnemyMove | imported by main |
| Battle state and transaction lifecycle | battle-state.js / createBattleState.transaction | sole lifecycle flag writer, one-use action token, cancellable response, terminal and replacement transitions |
| Battle status | status-effects.js / DataByteStatusRuntime | canonical definitions, application, modifiers, duration, stacks, action blocking and HP ticks; renderer reads snapshots |
| Primary screen and OS panel routing | os-nav.js / DataByteScreen | sole starter/scanner/discovery/arena/control visibility owner; closes auxiliary panels and encounter-bound switch/map dialogs on route transitions; main requests routes after accepted transactions |
| Battle rendering | battle-render.js / renderBattleView | imported by main |
| Sprite animation presentation | sprite-animation.js / createSpriteAnimationCore | imported by main; registry-driven canvas atlas frame playback, presentation-only; static fallback; no battle mutations |
| Profile boundary | session.js / DataByteSession | profile services and save export; instance APIs installed by instance-storage.js |
| Instance persistence and stats | instance-storage.js / instance API installation | active implementation; refresh species metadata by stable ID; authored species bases with persistent offsets, starter-origin combat stage gates, migrate derived stats and HP fraction once; preserve UID and numeric progression |
| Individual Byte accumulation | instance-storage.js / addSpriteBytes, byteProgress; addSpriteXp compatibility alias | active owner; total in xp, per-Configuration origins in byteOrigins, unknown derived; battle settlement supplies canonical source species ID |
| Canonical Version classification and wild ADMIN gating | species-progression.js / DataByteProgressionData.stageFor, wildMinAdminLevel | active; roster identity owns stage; explicit graph remains separate; unchained higher tiers use existing family gates |
| Version Upgrade timing and eligibility | species-progression.js / DataByteProgressionData.ownedUpgradeFor | retains XP thresholds; routes Landline to the repository combination; material and Configuration branch plans implemented but draft rules disabled |
| Version Upgrade transaction | evolution-gate.js / evolutionPreview, evolve | exact UID and explicit branch selection; delegates repository eligibility and journaled combination/branch/material persistence to instance-storage.js / previewCombination, commitVersionUpgrade |
| Party handoff | instance-storage.js / setStarter, setLead | exact UID or unique species; validates HP and capacity before handoff |
| Slot reconciliation | instance-storage.js / slots | preserves five positions; only persists changed mirrors |
| Profile cleanup | instance-storage.js / startup reconciliation | removes repository copies of active mirror UIDs |
| Recovery and save import/reset | instance-storage.js / recoverAll, importSave, resetInstances; session.js / profile import and reset; inventory.js / replace | one instance mutation owner; version 1 retained; exported profile fields restored |
| Encounter selection | region-encounters.js / DataByteEncounters.prepare | sole composition owner for regular and exact-code scans; regional membership, stage weights, rarity fallback, level bands and stability floor; both enforce region/ADMIN gates; session aliases only. |
| Region selection | regions.js / DataByteRegions.select | region access and selected-profile mutation; world-map.js renders and delegates. |
| Encounter presentation | environment.js / sync; battle-levels.js / sync | read composed region and actual enemy level, no name hash or encounter globals. |
| Permanent Discovery Codes | discovery-codes.js | Immutable V28-seeded species-ID mapping, profile queue and completed-code history; main.js redeems only at scanner handoff. |
| Material inventory | inventory.js / DataByteInventory | shared item save owner; materials cannot be used as battle items; journaled consumption delegated to instance-storage.js; imported/exported with saves |
| Reward settlement | battle-rewards.js / DataByteBattleRewards | active; encounter source snapshot and exact recipient UID locked on first settlement, victory and successful Download each settle once; delegates Bytes to instance-storage.js and defeat-only material drops to inventory.js |
| Reward attribution display/history | main.js / showRewardScreen; reward-history.js / record | displays and records actual Byte awards separately from ADMIN XP and material loot; no independent reward calculation for new entries |
| Reward presentation | main.js / showRewardScreen; battle-rewards.js / summary | reads settled results only; no polling or markup replacement |
| Download chance, eligibility, pressure and transaction | capture-control.js / DataByteDownload | encounter-bound one-use attempt; calls session.spendCoin, instance-storage.capture and battle-rewards.settle once; no wrapper |
| Currency and containers | session.js / coins, spendCoin, addCoins, bytecoins, addBytecoins, buyDataByteCoin | sole balance owner; scanner-only purchases; Download controls spending |
| Species data | data/runtime-data.js + roster-loader.js + data/species.json | catalog metadata wins; bundled sprite/color retained; V28 reconciliation script owns authored metadata projection; Phase 6.3 battleStats are authored in the production catalog |
| Move data | data/moves.json, authored-moves.js, move-catalog.js | measured precedence: Signal Strike, specific catalog assignments, authored runtime assignments, eligible Configuration pool, first four unique names; learnVersion enforced |
| Species gameplay coverage | ../studio/tools/audit-species-gameplay.mjs → ../studio/databytesprites/species-gameplay-audit.json | deterministic read-only measurement of selected production data owners; not a second gameplay catalog or live battle certification |
| Configuration chart | studio/databytesprites/type-chart.json; data/type-chart.generated.js | documented source and offline fallback |
| Public Dex | ../assets/public-dex.js | separate read-only consumer of species.json; compare effective game sprites |
| Offline deployment | pwa.js, sw.js, manifest.json | release 115 / PWA 0.1.35; exact HTML and roster request precache URL regression coverage; live offline upgrade not yet verified |

## Confirmed architecture risks

- Download wrappers are unloaded and uncached, retained for retirement evidence. See [Download consolidation record](DOWNLOAD-OWNERSHIP-CONSOLIDATION.md).
- Storage compatibility wrappers are now unloaded and uncached, retained in place for retirement evidence. See [storage consolidation record](STORAGE-OWNERSHIP-CONSOLIDATION.md).
- Storage mutations resolve exact UID first, then only a unique species ID. Presentation consumers and other subsystems still need independent identity audits.
- Status wrappers are unloaded and uncached; see [status consolidation record](STATUS-OWNERSHIP-CONSOLIDATION.md). Battle lifecycle and timers are consolidated; see [battle transaction record](BATTLE-TRANSACTION-CONSOLIDATION.md). Encounter composition is consolidated; see [encounter ownership record](ENCOUNTER-OWNERSHIP-CONSOLIDATION.md). Download failure/animation callbacks guard against replacement encounters; other battle timers are outside this transfer.
- roster-loader.js uses synchronous requests and prefers bundled sprite values over catalog sprite values. Public Dex may differ from effective game art. Do not replace art until F: source comparison.
- Phase 6.3 aligns the PWA badge, registration query and entry/precache URLs. Browser offline transition and fresh install still require playtesting.
- Legacy Studio runtime manifest describes v4, not this entry point. Do not activate v4 modules to satisfy its diagnostics.

## Observed HTML script order

1. `data/runtime-data.js` (classic)
2. `status-effects.js?v=status-owner-1` (classic)
3. `authored-moves.js?v=authored-family-moves-2` (classic)
4. `move-catalog.js?v=move-details-1` (classic)
5. `roster-loader.js?v=v28-species-stats-1` (classic)
6. `session.js?v=economy-1` (classic)
7. `species-progression.js?v=version-stage-1` (classic)
8. `instance-storage.js?v=storage-owner-1` (classic)
9. `evolution-gate.js?v=material-upgrade-1` (classic)
10. `progression.js?v=progression-balance-1` (classic)
11. `inventory.js?v=economy-1` (classic)
12. `environment.js?v=encounter-owner-1` (classic)
13. `combat-effects.js?v=combat-motion-3` (classic)
14. `feedback.js?v=download-owner-1` (classic)
15. `capture-control.js?v=turn-owner-1` (classic)
16. `battle-levels.js?v=encounter-owner-1` (classic)
17. `battle-rewards.js?v=reward-attribution-1` (classic)
18. `missions.js?v=profile-missions-1` (classic)
19. `main.js?v=move-details-1` (module)
20. `move-info.js?v=long-press-info-3` (classic)
21. `recovery.js?v=signal-reboot-3` (classic)
22. `encounter.js?v=screen-owner-1` (classic)
23. `dex-ui.js?v=dex-instance-count-1` (classic)
24. `dex-details.js?v=v28-metadata-1` (classic)
25. `regions.js?v=encounter-owner-1` (classic)
26. `region-encounters.js?v=encounter-owner-1` (classic)
27. `events.js?v=profile-events-1` (classic)
28. `reward-history.js?v=economy-1` (classic)
29. `world-map.js?v=screen-owner-1` (classic)
30. `discovery-codes.js?v=permanent-species-codes-1` (classic)
31. `os-nav.js?v=economy-1` (classic)
32. `starter.js?v=startup-ready-1` (classic)
33. `slots-ui.js?v=party-health-1` (classic)
34. `switch-ui.js?v=screen-owner-1` (classic)
35. `save-tools.js?v=save-safety-1` (classic)
36. `pwa.js?v=release-0.1.31` (classic)
37. `scanner-effect.js?v=particle-portal-10` (module)

Primary routing transfer: [screen ownership record](SCREEN-OWNERSHIP-CONSOLIDATION.md).

## Change gates

Retain one owner per responsibility, separate presentation and calculations, avoid polling-based layout fixes, preserve save namespace and UID, update rulebook with gameplay changes. Before refactoring, test duplicate-species XP/HP/evolution, capture spending, reward settlement, forced switching, recovery, import/export, and offline cache upgrades. Do not alter authored balance while transferring ownership without approval.


Advanced Bytes: slots-ui.js renders the exact owned UID’s read-only byteProgress and spriteProgress from the existing instance/session owners, plus evolutionPreview eligibility. No new progression storage or mutation path. Advanced Bytes uses a viewport-bound card with a persistent header and internally scrollable body (v0.1.31).


Move details: main.js renders one command deck using catalog descriptions and status-effects.js definitions; desktop shows inline descriptions; at widths up to 650px the intentional four-button compact layout hides inline descriptions while long-press retains complete details. No attack balance change.
