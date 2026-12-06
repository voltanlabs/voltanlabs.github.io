# Three.js Runtime Ownership Map v1.0

Status: observed baseline; not a certification of architectural compliance.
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
| Profile boundary | session.js / DataByteSession | documented owner; overrides below |
| Instance persistence and stats | instance-storage.js / session overrides | active implementation; refresh species metadata by stable ID; authored species bases with persistent offsets, starter-origin combat stage gates, migrate derived stats and HP fraction once; preserve UID and numeric progression |
| Individual Byte accumulation | instance-storage.js / addSpriteBytes, byteProgress; addSpriteXp compatibility alias | active owner; total in xp, per-Configuration origins in byteOrigins, unknown derived; battle settlement supplies canonical source species ID |
| Canonical Version classification and wild ADMIN gating | species-progression.js / DataByteProgressionData.stageFor, wildMinAdminLevel | active; roster identity owns stage; explicit graph remains separate; unchained higher tiers use existing family gates |
| Version Upgrade timing and eligibility | species-progression.js / DataByteProgressionData.ownedUpgradeFor | retains XP thresholds; routes Landline to the repository combination; material and Configuration branch plans implemented but draft rules disabled |
| Version Upgrade transaction | evolution-gate.js / evolutionPreview, evolve | exact UID and explicit branch selection; delegates repository eligibility and journaled combination/branch/material persistence to instance-storage.js / previewCombination, commitVersionUpgrade |
| Party handoff | party-handoff.js / setStarter | compatibility override; direct writes |
| Slot reconciliation | storage-sync.js / slots | compatibility override; read writes storage |
| Profile cleanup | profile-normalizer.js | startup direct repository write |
| Encounter selection | region-encounters.js; session.js random base; encounter-levels.js adapter | Regional owner selects species and applies authored metadata; explicit code encounters share its metadata builder and enforce region/ADMIN gates. |
| Permanent Discovery Codes | discovery-codes.js | Immutable V28-seeded species-ID mapping, profile queue and completed-code history; main.js redeems only at scanner handoff. |
| Material inventory | inventory.js / DataByteInventory | shared item save owner; materials cannot be used as battle items; journaled consumption delegated to instance-storage.js; imported/exported with saves |
| Reward settlement | battle-rewards.js / DataByteBattleRewards | active; encounter source snapshot and exact recipient UID locked on first settlement, victory and successful Download each settle once; delegates Bytes to instance-storage.js and defeat-only material drops to inventory.js |
| Reward attribution display/history | main.js / showRewardScreen; reward-history.js / record | displays and records actual Byte awards separately from ADMIN XP and material loot; no independent reward calculation for new entries |
| Reward presentation | reward-flow.js | polling compatibility layer; conflict |
| Coin spending | capture-coins.js / spendCoin wrapper | compatibility guard plus modal observer |
| Species data | data/runtime-data.js + roster-loader.js + data/species.json | catalog metadata wins; bundled sprite/color retained; V28 reconciliation script owns authored metadata projection; Phase 6.3 battleStats are authored in the production catalog |
| Move data | data/moves.json, authored-moves.js, move-catalog.js | measured precedence: Signal Strike, specific catalog assignments, authored runtime assignments, primary Configuration pool, generic fallback, first four unique names; learnVersion not enforced |
| Species gameplay coverage | ../studio/tools/audit-species-gameplay.mjs → ../studio/databytesprites/species-gameplay-audit.json | deterministic read-only measurement of selected production data owners; not a second gameplay catalog or live battle certification |
| Configuration chart | studio/databytesprites/type-chart.json; data/type-chart.generated.js | documented source and offline fallback |
| Public Dex | ../assets/public-dex.js | separate read-only consumer of species.json; compare effective game sprites |
| Offline deployment | pwa.js, sw.js, manifest.json | release 95 / PWA 0.1.15; exact HTML and roster request precache URL regression coverage; live offline upgrade not yet verified |

## Confirmed architecture risks

- A 40 ms interval in reward-flow.js rewrites the capture modal based on visible text and changes multiple screen hosts. Conflicts with original architecture rules 3–6. Replace only after tracing the canonical reward presentation path and adding regression coverage.
- storage-sync.js writes party and slot data from a read method. party-handoff.js and profile-normalizer.js write profile keys outside the documented session boundary. Consolidation must preserve existing saves and UID identity.
- instance-storage.js has other species ID fallbacks; Version Upgrade and Byte awards resolve exact UID first and reject ambiguous species IDs. Other duplicate-species operations remain a separate audit.
- capture-coins.js wraps spending and polls installation every 250 ms, plus observes modal mutations. Verify single-spend transaction ownership before retirement.
- roster-loader.js uses synchronous requests and prefers bundled sprite values over catalog sprite values. Public Dex may differ from effective game art. Do not replace art until F: source comparison.
- Phase 6.3 aligns the PWA badge, registration query and entry/precache URLs. Browser offline transition and fresh install still require playtesting.
- Legacy Studio runtime manifest describes v4, not this entry point. Do not activate v4 modules to satisfy its diagnostics.

## Observed HTML script order

1. `data/runtime-data.js` (classic)
2. `status-effects.js?v=status-runtime-2` (classic)
3. `authored-moves.js?v=authored-family-moves-1` (classic)
4. `move-catalog.js?v=v28-move-fallback-1` (classic)
5. `move-effects.js?v=battle-flow-2` (classic)
6. `battle-guards.js?v=fainted-capture-1` (classic)
7. `reward-flow.js?v=reward-flow-1` (classic)
8. `roster-loader.js?v=v28-species-stats-1` (classic)
9. `session.js?v=material-upgrade-1` (classic)
10. `species-progression.js?v=version-stage-1` (classic)
11. `instance-storage.js?v=species-stats-1` (classic)
12. `evolution-gate.js?v=material-upgrade-1` (classic)
13. `party-handoff.js?v=preserve-hp-handoff-1` (classic)
14. `storage-sync.js?v=party-xp-merge-2` (classic)
15. `profile-normalizer.js?v=profile-normalizer-1` (classic)
16. `progression.js?v=progression-balance-1` (classic)
17. `inventory.js?v=material-upgrade-1` (classic)
18. `capture-pressure.js?v=pressure-loop-3` (classic)
19. `environment.js?v=signal-environments` (classic)
20. `combat-effects.js?v=combat-motion-3` (classic)
21. `feedback.js?v=feedback-1` (classic)
22. `capture-control.js?v=live-capture-2` (classic)
23. `capture-coins.js?v=capture-balance-1` (classic)
24. `encounter-code.js?v=code-identity-1` (classic)
25. `stability-normalizer.js?v=stability-floor-1` (classic)
26. `encounter-levels.js?v=admin-signal-level-1` (classic)
27. `battle-levels.js?v=admin-signal-level-2` (classic)
28. `battle-rewards.js?v=material-upgrade-1` (classic)
29. `missions.js?v=profile-missions-1` (classic)
30. `main.js?v=material-upgrade-1` (module)
31. `move-info.js?v=long-press-info-3` (classic)
32. `recovery.js?v=signal-reboot-3` (classic)
33. `encounter.js?v=permanent-species-codes-1` (classic)
34. `dex-ui.js?v=dex-instance-count-1` (classic)
35. `dex-details.js?v=v28-metadata-1` (classic)
36. `regions.js?v=region-level-gates-1` (classic)
37. `region-encounters.js?v=v28-regions-1` (classic)
38. `events.js?v=profile-events-1` (classic)
39. `reward-history.js?v=material-upgrade-1` (classic)
40. `world-map.js?v=region-level-gates-1` (classic)
41. `discovery-codes.js?v=permanent-species-codes-1` (classic)
42. `starter.js?v=starter-preview-1` (classic)
43. `slots-ui.js?v=version-stage-1` (classic)
44. `switch-ui.js?v=switch-instance-4` (classic)
45. `os-nav.js?v=items-popup` (classic)
46. `save-tools.js?v=save-safety-1` (classic)
47. `pwa.js?v=release-0.1.15` (classic)
48. `scanner-effect.js?v=particle-portal-9` (module)

This is document order, not guaranteed execution order: module scripts defer, and callbacks can install overrides later. Imported dependencies and dynamic requests require a separate graph audit.

## Change gates

Retain one owner per responsibility, separate presentation and calculations, avoid polling-based layout fixes, preserve save namespace and UID, update rulebook with gameplay changes. Before refactoring, test duplicate-species XP/HP/evolution, capture spending, reward settlement, forced switching, recovery, import/export, and offline cache upgrades. No gameplay changes in this documentation milestone.
