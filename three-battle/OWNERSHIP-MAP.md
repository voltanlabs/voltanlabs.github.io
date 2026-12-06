# Three.js Runtime Ownership Map v1.0

Status: storage and Download ownership consolidated from the Phase 6.3 baseline; other responsibilities remain an observed audit, not a certification of architectural compliance.
Audited source: 7b380b2e8361495d7fc59892a6f6aee45647355e
Gameplay authority: [THREE-BATTLE-RULEBOOK.md](./THREE-BATTLE-RULEBOOK.md).
Production entry: `three-battle/index.html`. The original v4 runtime is a separate historical architecture. Preserve its documentation and save namespace.

## Ownership contracts

| Responsibility | Observed implementation / API | Status |
|---|---|---|
| Battle coordination | main.js / DataByteBattle | confirmed entry; inspect turn callers |
| Damage and configuration | battle-rules.js / playerDamage, enemyDamage, configurationMatchup | confirmed exports |
| Enemy decisions | battle-ai.js / chooseEnemyMove | imported by main |
| Battle state | battle-state.js / createBattleState | imported by main |
| Battle status | battle-status.js; status-effects.js | boundary requires audit |
| Battle rendering | battle-render.js / renderBattleView | imported by main |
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
| Encounter selection | region-encounters.js; session.js random base; encounter-levels.js adapter | Regional owner selects species and applies authored metadata; explicit code encounters share its metadata builder and enforce region/ADMIN gates. |
| Permanent Discovery Codes | discovery-codes.js | Immutable V28-seeded species-ID mapping, profile queue and completed-code history; main.js redeems only at scanner handoff. |
| Material inventory | inventory.js / DataByteInventory | shared item save owner; materials cannot be used as battle items; journaled consumption delegated to instance-storage.js; imported/exported with saves |
| Reward settlement | battle-rewards.js / DataByteBattleRewards | active; encounter source snapshot and exact recipient UID locked on first settlement, victory and successful Download each settle once; delegates Bytes to instance-storage.js and defeat-only material drops to inventory.js |
| Reward attribution display/history | main.js / showRewardScreen; reward-history.js / record | displays and records actual Byte awards separately from ADMIN XP and material loot; no independent reward calculation for new entries |
| Reward presentation | main.js / showRewardScreen; battle-rewards.js / summary | reads settled results only; no polling or markup replacement |
| Download chance, eligibility, pressure and transaction | capture-control.js / DataByteDownload | encounter-bound one-use attempt; calls session.spendCoin, instance-storage.capture and battle-rewards.settle once; no wrapper |
| Coin balance | session.js / coins, spendCoin, addCoins | profile currency owner; Download controls invocation |
| Species data | data/runtime-data.js + roster-loader.js + data/species.json | catalog metadata wins; bundled sprite/color retained; V28 reconciliation script owns authored metadata projection; Phase 6.3 battleStats are authored in the production catalog |
| Move data | data/moves.json, authored-moves.js, move-catalog.js | measured precedence: Signal Strike, specific catalog assignments, authored runtime assignments, primary Configuration pool, generic fallback, first four unique names; learnVersion not enforced |
| Species gameplay coverage | ../studio/tools/audit-species-gameplay.mjs → ../studio/databytesprites/species-gameplay-audit.json | deterministic read-only measurement of selected production data owners; not a second gameplay catalog or live battle certification |
| Configuration chart | studio/databytesprites/type-chart.json; data/type-chart.generated.js | documented source and offline fallback |
| Public Dex | ../assets/public-dex.js | separate read-only consumer of species.json; compare effective game sprites |
| Offline deployment | pwa.js, sw.js, manifest.json | release 97 / PWA 0.1.17; exact HTML and roster request precache URL regression coverage; live offline upgrade not yet verified |

## Confirmed architecture risks

- Download wrappers are unloaded and uncached, retained for retirement evidence. See [Download consolidation record](DOWNLOAD-OWNERSHIP-CONSOLIDATION.md).
- Storage compatibility wrappers are now unloaded and uncached, retained in place for retirement evidence. See [storage consolidation record](STORAGE-OWNERSHIP-CONSOLIDATION.md).
- Storage mutations resolve exact UID first, then only a unique species ID. Presentation consumers and other subsystems still need independent identity audits.
- Battle status, turn timers, and encounter composition still require independent audits. Download failure/animation callbacks guard against replacement encounters; other battle timers are outside this transfer.
- roster-loader.js uses synchronous requests and prefers bundled sprite values over catalog sprite values. Public Dex may differ from effective game art. Do not replace art until F: source comparison.
- Phase 6.3 aligns the PWA badge, registration query and entry/precache URLs. Browser offline transition and fresh install still require playtesting.
- Legacy Studio runtime manifest describes v4, not this entry point. Do not activate v4 modules to satisfy its diagnostics.

## Observed HTML script order

1. `data/runtime-data.js` (classic)
2. `status-effects.js?v=status-runtime-2` (classic)
3. `authored-moves.js?v=authored-family-moves-1` (classic)
4. `move-catalog.js?v=v28-move-fallback-1` (classic)
5. `move-effects.js?v=download-owner-1` (classic)
6. `roster-loader.js?v=v28-species-stats-1` (classic)
7. `session.js?v=storage-owner-1` (classic)
8. `species-progression.js?v=version-stage-1` (classic)
9. `instance-storage.js?v=storage-owner-1` (classic)
10. `evolution-gate.js?v=material-upgrade-1` (classic)
11. `progression.js?v=progression-balance-1` (classic)
12. `inventory.js?v=material-upgrade-1` (classic)
13. `environment.js?v=signal-environments` (classic)
14. `combat-effects.js?v=combat-motion-3` (classic)
15. `feedback.js?v=download-owner-1` (classic)
16. `capture-control.js?v=download-owner-1` (classic)
17. `encounter-code.js?v=code-identity-1` (classic)
18. `stability-normalizer.js?v=stability-floor-1` (classic)
19. `encounter-levels.js?v=admin-signal-level-1` (classic)
20. `battle-levels.js?v=admin-signal-level-2` (classic)
21. `battle-rewards.js?v=download-owner-1` (classic)
22. `missions.js?v=profile-missions-1` (classic)
23. `main.js?v=download-owner-1` (module)
24. `move-info.js?v=long-press-info-3` (classic)
25. `recovery.js?v=signal-reboot-3` (classic)
26. `encounter.js?v=download-owner-1` (classic)
27. `dex-ui.js?v=dex-instance-count-1` (classic)
28. `dex-details.js?v=v28-metadata-1` (classic)
29. `regions.js?v=region-level-gates-1` (classic)
30. `region-encounters.js?v=v28-regions-1` (classic)
31. `events.js?v=profile-events-1` (classic)
32. `reward-history.js?v=material-upgrade-1` (classic)
33. `world-map.js?v=region-level-gates-1` (classic)
34. `discovery-codes.js?v=permanent-species-codes-1` (classic)
35. `starter.js?v=starter-preview-1` (classic)
36. `slots-ui.js?v=version-stage-1` (classic)
37. `switch-ui.js?v=switch-instance-4` (classic)
38. `os-nav.js?v=items-popup` (classic)
39. `save-tools.js?v=save-safety-1` (classic)
40. `pwa.js?v=release-0.1.17` (classic)
41. `scanner-effect.js?v=particle-portal-9` (module)

This is document order, not guaranteed execution order: module scripts defer, and callbacks can install overrides later. Imported dependencies and dynamic requests require a separate graph audit.

## Change gates

Retain one owner per responsibility, separate presentation and calculations, avoid polling-based layout fixes, preserve save namespace and UID, update rulebook with gameplay changes. Before refactoring, test duplicate-species XP/HP/evolution, capture spending, reward settlement, forced switching, recovery, import/export, and offline cache upgrades. Do not alter authored balance while transferring ownership without approval.
