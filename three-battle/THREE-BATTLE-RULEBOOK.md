# VoltanLabs Three.js Data Discovery Rulebook

This is the working rulebook for the standalone `three-battle` game. It is the source of truth for implemented behavior unless a rule is explicitly marked **Open decision**. The original Data Discovery game is outside this document and must not be changed by Three.js work.

## 1. Product boundary

- The Three.js game lives in `three-battle/`.
- It owns its own battle loop, scanner, party, repository, Dex, regions, inventory, rewards, progression, and save namespace.
- Persistence keys use the `vl_three_battle_*` prefix.
- `resetSave()` may clear that namespace only; it must not clear or modify the original game.
- The browser must load the page through a static server so ES modules and textures resolve correctly.

## Phase 6 gameplay data audit

- The deterministic [species gameplay audit](../studio/databytesprites/species-gameplay-audit.json) evaluates the 83 active catalog species in isolated production data-owner fixtures (no real profile or battle turns).
- All 83 have authored species-specific battle stats and effective move sets; none has declared abilities. Zero use the default stat profile; 13 have an explicitly species-assigned move; all 83 use at least one generated fallback move.
- Phase 6.2 corrected 17 canonical Megabyte/Gigabyte forms previously treated as runtime stage 1 outside active chains. All 83 now match their authored Version (24 Kilobyte, 29 Megabyte, 30 Gigabyte); 15 still have a selected move labeled for a later Version. Classification does not create an upgrade route or enforce move unlocks.
- 16 have a non-Signal-Strike move outside their authored Configurations (including generic fallback). All selected move status IDs are defined; this does not prove their effects execute correctly. Three have multi-alignment metadata; one lacks an active combined-alignment policy (Gem-N-Eye).
- All 83 retain catalog rarity and legacy capture parameters, but only Leovolt has a canon rarity declaration. All legacy stability values normalize to 100. At full HP, zero pressure and full stability, code encounter samples at regional level bounds range from 24% to 88%; 82 species reach the 95% cap at both bounds in the 1 HP / 35 pressure sample. Regional selection uses stage weights, not rarity weights.
- Exact permanent code encounter composition passed for every playable species with an unlocked fixture profile. This does not certify fresh-profile accessibility, live battle behavior or balance. No draft species was activated. Phase 6.3 adds authored species bases and starter-specific combat bonus thresholds; live balance is not yet certified.

## 2. Identity and storage

- `species ID` identifies the species definition: moves, lore, sprite, alignment, rarity, family, and configuration.
- V28 authored metadata is projected onto the existing 83 playable species by `scripts/reconcile-species-v28.mjs`; Dex numbers, display names, lore, classification, configurations and Version labels follow the registry. Stable IDs, instance UID, numeric upgrade state, rarity, authored capture parameters and sprite paths are unchanged. The 45 unactivated records remain draft.
- Multi-alignment definitions retain all authored alignments. Scorpytwo and Scorpyus retain their existing Stained active alignment; Gem-N-Eye remains Unassigned in combat until its dual-alignment rule is defined. Dex views display the authored set.
- Existing regional membership is preserved in each catalog record's encounterRegion (audited from the pre-V28 active loader), not inferred again from corrected alignment. New regional design and further Version Upgrade mechanics remain separate audits. Where no specialized move pool exists, the existing generic Signal moves fill the available slots; no authored move is replaced.
- `uid` identifies one owned instance and is the preferred key for HP, XP, stats, crit, switching, deleting, upgrading, and storage operations.
- A species may be caught multiple times. Each catch receives a new UID and independent rolls.
- The party has five active slots. Extra catches go to the repository.
- The lead is the first active party slot and cannot be a fainted instance.
- Repository instances retain their own HP, XP, level, stats, crit, form, and UID.
- A delete operation permanently removes that one instance from party or repository.
- Deleting a nonexistent UID returns failure and changes nothing. Exact UID takes precedence globally; a legacy species ID may resolve only when exactly one instance matches. An ambiguous request cannot mutate any instance.
- Instance storage owns slot, party and repository mirrors, lead selection, HP recovery and instance import. Signal Reboot restores all owned instances without compacting slot holes. Version 1 exports preserve the same namespace and restore exported profile and inventory fields.

## 3. Capture and wild instances

- A wild signal is generated at the active region’s level band.
- Wild instances enter battle at full current HP.
- Wild level, XP, HP roll, max HP, stats, stat rolls, crit, rarity, alignment, form, and region are preserved when captured.
- Capture does not reset a wild instance to level 1 or reroll its stats.
- A defeated wild instance can be captured at 0 HP; it must be recovered before becoming lead.
- Capture chance is based on rarity, wild level, evolution stage, remaining HP, capture pressure, and stability.
- Regional species replacement uses the selected species' authored runtime capture chance, or the rarity fallback when absent. Only region and level are retained; the scan code is derived from the selected species ID; stability retains the existing minimum of 100.
- Base rarity chances are Common 85%, Uncommon 76%, Rare 66%, Epic 56%, Legendary 46%, and Mythic 36%, before modifiers and final bounds.
- Final capture chance is bounded between 5% and 95%.
- A Download attempt spends one DataByteCoin, only after a valid encounter-bound reservation commits. Failed attempts reduce stability by 15 and pressure by 5; zero stability closes the signal and prohibits further attempts. Active battle failures allow the enemy to act; discovery and post-victory failures may retry if coins and stability remain. No attempt is allowed before scanner handoff, during another action, after return/escape, or while the active player is fainted. A healthy player may Download a defeated enemy at 0 HP.
- The Download owner (capture-control.js) calculates odds and mutates pressure. Accepted nonterminal move actions add 4 pressure, authored move effects add their existing amount, and Signal Boost adds 12; pressure is bounded to 0–35. Raw/rejected clicks do not award pressure. Existing chance formula and reward amounts remain unchanged.
- A successful capture is added to the first empty party slot; if full, it goes to the repository.

## 4. XP and level progression

- XP is cumulative total XP, not XP only within the current level.
- The level threshold is `50 × (level - 1) × level`.

| Level | Total XP required |
|---:|---:|
| 1 | 0 |
| 2 | 100 |
| 3 | 300 |
| 4 | 600 |
| 5 | 1,000 |
| 10 | 4,500 |
| 30 | 43,500 |
| 50 | 122,500 |
| 65 | 208,000 |
| 78 | 300,300 |
| 100 | 495,000 |

- Level is capped at 100.
- Bytes are the individual sprite experience; the existing saved `xp` field remains the sole cumulative total and source of truth for level. Player profile XP remains separate.
- Saved level fields are display/cache fields and are repaired from XP; they must never inflate XP.
- Imported and legacy instances are normalized immediately on import; level, XP, HP, and stats are not left in a partially normalized state.
- XP rewards are added to both the player profile and the active instance when appropriate.
- A level-up preserves the current HP percentage while recalculating max HP and combat stats.

## 5. HP rules

- There is no hard max-HP cap for owned instances.
- Wild capture HP rolls are stage-based: base forms 60–100, second forms 90–140, and third forms 120–180.
- Level growth adds `0.85 HP per level` after level 1, rounded to the nearest whole HP.
- Each effective combat stage above stage 1 adds a flat `+50 max HP` bonus.
- The controlled formula is: `capture HP + round((level - 1) × 0.85) + ((combat stage - 1) × 50)`.
- For an instance with a 60–100 initial HP roll, this creates approximate level-100 bands of 144–184 HP at combat stage 1, 194–234 at stage 2, and 244–284 at stage 3. Higher-stage wild captures start with larger HP rolls.
- These are progression bands, not hard ceilings; the individual capture roll and future rule changes may move the final value outside a displayed example band.
- Leveling and upgrading preserve the current HP ratio; they do not grant a free full heal.
- Current HP can change through battle damage, healing items, status effects, and explicit Signal Reboot.

## 6. Combat stats

- Phase 6.3: each of the 83 playable species has an authored Attack/Defense/Speed base totaling 180 in `three-battle/data/species.json`. Individual offsets of -6 to +6 persist across capture and upgrades; target species bases replace source bases on upgrade. Legacy version-3 offsets are recovered from the previous Configuration base when valid, otherwise deterministically derived from identity. Crit and capture HP remain separate. Studio indexes and audits are generated projections, not independent balance owners.

- Attack, defense, and speed start from the authored species base plus the persistent individual offset; Configuration bases are a compatibility fallback only.
- Level growth adds `0.85` to attack, defense, and speed per level, rounded for battle/display.
- Each effective combat stage above stage 1 adds `+18` to attack, defense, and speed. The two Gigabyte Zodiac starters unlock these bonuses at owned levels 30 and 65.
- Crit chance is rolled independently on capture from 0–50%.
- Crit chance never increases from leveling or evolution.
- A critical hit multiplies damage by `1.5` and is labeled `CRITICAL` in the battle log.
- **Wild stat ceiling:** wild stat generation currently uses a temporary ceiling of 160 for attack, defense, and speed.
- The 160 value is an implementation tuning constant named `WILD_STAT_CEILING`; it did not come from the lore sheet.
- Owned instances have no 160 ceiling. Leveling and evolution may raise owned stats above 160.

## 7. Evolution and upgrade

- Version Upgrade is manually confirmed from the instance details window. The progression owner determines available XP paths, the gate verifies exact UID and eligibility, and instance-storage commits party, slots and repository together.
- V31 confirms the selected Landline needs seven additional Landlines in repository storage; only then should the VersionUpgrade option appear. Confirmation permanently consumes exactly seven stored Landlines and upgrades the selected instance to Octocable, retaining its UID. Implemented: the selected instance may be in party or repository; only seven additional distinct repository UIDs qualify. Lowest-Byte copies are selected first (UID tie-break), listed before explicit confirmation, and never silently substituted. The selected instance keeps its Bytes, origin ledger, individual stat offsets, crit, capture HP, HP ratio, identity and location. A persisted post-image journal replays interrupted writes on the next storage read or startup; reset clears the journal. Concurrent writes from multiple game tabs are not supported. The former one-Landline XP transition remains disabled; existing Octocable and Fiberoptopus and wild ADMIN thresholds are unchanged.
- The other five explicit V31 upgrade rules remain non-executable. FrigiDjinn (#098) → ReFrigiDjinn (#099) material mechanics are implemented but disabled. Trial: each actual FrigiDjinn defeat rolls independently for one coolant at 10%; direct Downloads, losses, other species and repeated settlement do not grant coolant. Ten coolant are consumed only after explicit confirmation, with exact UID, stage, inventory count and target revalidated; no extra XP requirement is invented. Material counts share the existing item inventory and are journaled with the upgrade. The final chance, consumption policy and any additional requirements are pending; both endpoints remain draft. Chickandidate branching mechanics are implemented but both rules and all three endpoints remain disabled/draft. The trial requirement is 5,000 attributed Acoustic Bytes for Rockooster or 5,000 attributed Spam Bytes for HypeHen, not spent on upgrade; unknown or unrelated Bytes never qualify. The authored final thresholds remain unset until playtesting. Both outcomes are canonically Gigabyte (direct stage 1 to stage 3), and wild ADMIN eligibility would use the existing standard Gigabyte gate (65). When both paths qualify the player explicitly chooses one; no automatic or random selection. The chosen target and instance UID are bound to confirmation, checked again by the storage owner, and committed using the existing recovery journal. The selected sprite keeps its UID, all Bytes/origins, HP ratio and individual stat offsets; base stats follow the target species. The trial values do not imply equal encounter effort: most current Acoustic sources are in Signal Bay (lead level 45), while Spam has a Stained Rift source (lead level 10); source access, encounter frequency, reward rate and direct Gigabyte power must be balanced before activation. MotorMouse branch requirements remain undecided. FrigiDjinn requires 10 coolant from rare defeat drops; probability, consumption and other requirements are not yet specified. Pair separation and special-form relationships do not automatically create new upgrades.
- Static Version Upgrade audit: `studio/databytesprites/version-upgrade-audit.json`, generated from the V31 canonical registry (stable legacy filename `species-registry.v28.json`), production catalog and progression owner by `node studio/tools/audit-version-upgrades.mjs --check`. Existing linear runtime paths are retained, not canon-certified by this audit.
- V31 canon: Bytecoins are currency; DataByteCoins are sprite Download/storage containers; Bytes are individual sprite experience. Single-Configuration sources award 100% of Bytes to that Configuration; dual sources split 50/50 without duplicating the total. Legacy XP origin is unknown, not inferred. Fractional handling, reward amounts/events, Version-specific rates remain pending. Simultaneously eligible branches require explicit player choice. The Byte accumulation owner is now implemented in instance-storage.js: `addSpriteBytes(instanceUid, amount, sourceSpeciesId)` (also exposed as the legacy `addSpriteXp` alias). The source species ID resolves to its assigned production Configurations; missing or unresolved sources contribute unknown Bytes. Only positive whole-number awards are accepted; odd dual awards use exact half-Bytes in storage, displayed exactly in Advanced Bytes. `byteOrigins` tracks attributed subtotals; `byteProgress` derives unknown as total minus attributed Bytes. Invalid or over-attributed ledgers retain the total but lose unreliable attribution. The ledger survives storage, export/import and Version Upgrade. Battle settlement now supplies the canonical encounter source species ID for victory and successful Download rewards. The existing reward formula and rates are retained pending the separate balancing pass; other thresholds and upgrade availability are unchanged.
- For enabled XP paths, a base form may upgrade to its second form when its family threshold is reached.
- For enabled XP paths, a second form may upgrade to its third form when its family threshold is reached.
- XP is not spent when upgrading; the instance keeps its cumulative XP.
- UID, crit, individual stat offsets, HP ratio, and individual identity are preserved.
- Species ID, name, sprite, form/version, stage bonus, and form HP bonus change to the next form.
- Evolution timing varies by family:

| Timing family | First upgrade | Second upgrade |
|---|---:|---:|
| Early | Level 22 / 23,100 XP | Level 50 / 122,500 XP |
| Standard | Level 30 / 43,500 XP | Level 65 / 208,000 XP |
| Late | Level 40 / 78,000 XP | Level 78 / 300,300 XP |
| Endgame | Level 50 / 122,500 XP | Level 88 / 382,800 XP |

## 8. Regions and wild encounter levels

Regions are selected through the World Map and live inside the map system.

| Region | Discoveries required | Lead level required | Wild level band |
|---|---:|---:|---:|
| Pristine Grove | 0 | 1 | 1–15 |
| Stained Rift | 8 | 10 | 10–35 |
| Null Cavern | 18 | 25 | 25–60 |
| Signal Bay | 32 | 45 | 45–85 |

- A region requires both its unique discovery count and the active lead level.
- The map shows which requirement is still missing.
- Explicit catalog encounterRegion is authoritative; alignment/configuration rules supply fallback assignments for unassigned records.
- Pristine Grove also includes the curated clean/stable families KindleKid, CoinCalf, Clockadile, Gem-N-Eye, PixelPup, and AquoBit because their lore fits a stable discovery environment even when their configuration would otherwise map elsewhere.
- Regular and code scans use the same region and ADMIN eligibility checks and metadata composition. Regular scans exclude the lead and prefer not to repeat the previous species; if only the previous eligible species remains it may repeat. Empty eligible regional pools fail visibly rather than borrowing from another region or bypassing a gate. Rarity remains authored where present; the regional rarity table is only a missing-rarity fallback. The arena theme and displayed level read the composed encounter.
- Base forms have the highest stage weighting: base 50, second form 30, third form 20, subject to wild-form profile XP gates.
- The player profile’s admin/progression XP gates each canonical wild Version, including unchained species. Kilobyte opens at ADMIN 1; Megabyte/Gigabyte use existing family timing (default 30/65; Gem-N-Eye uses its existing endgame timing, 88). Zodiac starter choice is independent of wild eligibility; Gem-N-Eye and 6.ela remain selectable at level 1 with the existing starter capture-HP roll of 60–100. Starter-origin instances unlock stage 2 combat bonuses at owned level 30 and stage 3 at level 65, without changing canonical Gigabyte identity.
- Individual DataByte XP gates owned-instance evolution on explicit routes only; these are separate systems. An owned Version is never inferred from its Bytes or shared family membership. Saved numeric version and upgrade counters are retained for compatibility, but current species identity determines effective Version and derived stats. The storage owner records appliedVersionStage; on a stage change it recalculates stats from authored species bases and persistent offsets, and max HP from capture HP, retaining HP fraction (including zero HP), UID, level, Bytes, and origins. Repeat refresh does not rescale HP again. The owned detail panel displays the canonical Version.

## 9. Moves and accuracy

- Each species family receives four authored moves.
- Moves have a name, configuration, type, power, accuracy, description, and optional status effect.
- Move cards show name, damage/healing, and current accuracy.
- Accuracy is a move property modified by active accuracy effects; a 100-accuracy move is guaranteed to hit unless a future rule explicitly changes that.
- A move can miss only when its effective accuracy is below 100% and the random accuracy roll fails.
- Move selection is locked during the enemy response so repeated clicks cannot create extra attacks.
- Items and switching consume the player’s turn and allow an enemy response.

## 10. Damage and alignment

- Configuration relationships (strength, weakness, immunity, and capture bonuses) target configurations only, never alignments (Null, Stained, Pristine). Any future cross-system mechanic requires explicit approval and a rulebook update.
- Authored capture bonus targets: Spectral → Temporal; Celestial → Quantum. The chart retains its capture bonus value of 3; calculation and gameplay integration remain pending.

- Base damage uses `move power × 0.65 × sqrt(attack / defense)`.
- Level difference uses `clamp(1.03 ^ (attacker level - defender level), 0.45, 2.10)`.
- Alignment interactions, attack/defense modifiers, guard, status modifiers, and critical hits are applied after the base calculation.
- Player and enemy use the same core damage model.
- Enemy attacks use authored family moves when available and alignment fallback moves otherwise.
- Signal, Volt, and Mirror interactions are the current alignment interaction categories.

## 11. Status effects

- Positive and negative effects can exist on both the player and enemy.
- Multiple different effects can be active at the same time.
- Reapplying an existing effect refreshes duration and increases stacks up to that effect’s stack limit.
- Damage-over-time effects tick at the end of the affected actor’s completed action and can defeat that actor. A self-applied effect skips its application boundary; an opposing effect first ticks at the target’s next completed action. Frozen blocked actions, consumed items and failed active-battle Downloads complete that actor’s turn; switching or ending the encounter does not create an extra tick.
- Charged is consumed on a successful damaging attack. Guard’s one-response stability protection is separate from its duration-based damage reduction. Status definitions and state transitions belong to `DataByteStatusRuntime`; the HUD only displays snapshots. Declared but previously unused corruption defense and recurring drained stability modifiers remain inactive pending an explicit balance decision.
- Tick moves report their effect application after the attack, then report later tick damage; application does not also tick immediately.
- Tick effects stack only up to their definition's maximum and refresh duration when reapplied.
- Current effects include burn, freeze, shock, corruption, shield, boost, charged, guarded, misdirected, bound, infected, glitched, focused, and drained.
- Positive effects are color-coded green; negative effects are color-coded red/pink.
- Status badges expose a tooltip/description in the battle UI.

## 12. Battle flow

- A battle begins after the discovery record is opened and the player chooses Battle Signal.
- Each turn is player action → enemy response, except when a battle ends or a Download succeeds. A blocked move still consumes the actor’s action boundary. The encounter lifecycle admits one player action at a time; its token licenses exactly one delayed response and is invalidated on return to scanner or replacement encounter.
- A direct lethal hit or zero-stability escape resolves before any additional actor-end status tick, so the same action cannot produce contradictory victory and defeat outcomes. Forced replacement resumes only a genuine defeat with a surviving signal; a victory can optionally transition through Download without re-awarding base rewards.
- Battle items consume inventory inside the accepted action. Voluntary switching acquires the same lock before changing the active UID. Party management mutations are unavailable once a signal is locked; use Battle Switch or return to the scanner.
- If the enemy reaches 0 HP, victory rewards are settled once.
- If the player reaches 0 HP, the player must choose a healthy replacement.
- If no healthy party replacement exists, the battle ends and returns to the scanner.
- Defeat never automatically heals or revives the party.
- Signal Reboot is the explicit scanner recovery action for restoring party and repository HP.
- A fainted DataByte cannot be selected as lead or deployed as the active lead.

## 13. Rewards

- The existing base reward scales with enemy level, rarity, and evolution stage. No amount or multiplier changes in this integration.
- Victory immediately grants base ADMIN XP to the profile and the same amount of Bytes to the active owned DataByte. A successful direct Download retains the existing base reward plus Download bonus behavior. Reward history records its base settlement as Captured, not Victory; a post-victory Download retains the original Victory and separate Capture Bonus records.
- Fresh profiles start with 3 DataByteCoins and 0 Bytecoins. Actual battle victory grants Bytecoins equal to max(10, floor(base XP / 2)), a 10% chance of one additional DataByteCoin, and the existing field item. Direct Download does not grant currency or refund its container. A DataByteCoin costs 25 Bytecoins; purchases are scanner-only. session.js owns both balances; battle-rewards.js owns settlement. These economy values are provisional approved balancing values.
- A successful Download adds a 25% bonus (rounded as before, minimum 5) to the profile and the original recipient, not a later selected lead.
- Each encounter snapshots its source species ID and reward inputs. First settlement locks the exact recipient UID and base amount. The Byte owner resolves source Configurations from the production catalog, never the recipient or move Configuration.
- A failed Download does not award a bonus or duplicate an already settled base reward, coins, or items. Player defeat grants no battle rewards.
- Victory and successful Download bonus settlement are individually guarded against repeat settlement in the encounter. The successful Download commits rewards before presentation; a stale or repeated animation callback cannot commit against a new encounter. The reward screen reads the settled summary without initiating another reward settlement.
- The reward screen and history distinguish ADMIN XP from actual awarded sprite Bytes, with Configuration shares and unknown origin where applicable. Old history is not retroactively attributed. Missing or ambiguous recipient does not redirect Bytes to a different owned instance.

## 14. Items and recovery

- Repair Patch restores 25 HP.
- Repair Pulse restores 35 HP.
- Signal Boost increases capture pressure.
- Battle item use consumes the player’s turn.
- Scanner item use can target a damaged party or repository instance.
- Signal Reboot restores all party and repository instances to their max HP and is not passive.

## 15. Dex, discovery, and scanner

- Scanning marks a species as seen and creates its Dex record.
- Capturing marks the Dex record as captured.
- Discovery records use species IDs; owned party operations use UIDs.
- Permanent Discovery Codes (`VL-DB001` through `VL-DB128`) are assigned explicitly to stable V28 species IDs in `discovery-codes.js`. Never renumber or reuse them; reserve new codes for new species. This registry does not activate draft species. A currently playable record with placeholder artwork retains its own identity and existing placeholder presentation.
- Regular encounters and unlocked Dex records display the species' permanent code. A queued code resolves exactly that species, requires its assigned region (including discovery and lead-level requirements) and ADMIN wild-form gate, and does not substitute another species or bypass locks. The code is consumed and recorded only after the scan completes; resets or region changes do not consume it. Clear a queued code to resume normal scans.
- Legacy randomly generated codes are not globally resolvable and cannot be redeemed; historical Dex records remain intact. Existing seen species display their new permanent code in the Dex.
- The scanner resets its encounter state when returning from battle or changing regions.
- A scanner cannot begin a new scan while its current scan timer is active.
- A 0-HP active lead is blocked from scanning until Signal Reboot or a healthy replacement is selected.

## 16. Deployment and cache

- JavaScript syntax checks must pass before deployment.
- Generated sprite paths must resolve from `data/sprites/` with case-consistent filenames.
- The service-worker cache release and script query versions must change when behavior changes.
- Deployment should be verified through the live page after the hosting provider finishes publishing.
- Users should receive updated scripts through the versioned service-worker release without manually clearing browser cache.

## 17. Known open decisions

- Whether the current wild stat ceiling should remain 160 after more balance playtesting.
- Whether the third-form +18 bonus should remain additive without an owned-stat ceiling; current rule says yes.

When any open decision is resolved, update this rulebook and the relevant implementation in the same change.

### V32 authored metadata and moves

V32 retains 128 permanent IDs and all V31 progression requirements. Nine lore descriptions updated; #036 ConTroll retains ID `troll`, sprite and code VL-DB036. The canonical registry preserves the exact source Moves fields, including blank reservations for Octocable, Fiberoptopus and DiskDaddy. ConTroller, DialUp, TapeSpin, Rewind, DoublePeck, Reshell, RockandCrow, RiffSpur, PartyPopper and Hendrance are authored names; not executable definitions until power, accuracy, Configuration, timing and effects are validated. DoublePeck hits twice, Reshell blocks the next attack, and Rewind allows an additional attack; these require deliberate lifecycle testing before implementation. Prior fallback move coverage remains unchanged. No draft activation.

### Chickandidate family readiness (2026-12-08)

Status: draft preparation; no runtime activation or balance changes. Canonical IDs and permanent codes are reserved: Chickandidate #075 (Pristine / Organic / Kilobyte), Rockooster #076 (Stained / Acoustic / Gigabyte), HypeHen #077 (Pristine / Spam / Gigabyte). Both branches remain explicit-choice, non-consuming 5,000 attributed Byte trials in the existing progression owner.

Measured static reward comparison: evaluated the current battle-rewards.js xpForEnemy function over every integer wild level in each source region, using production rarity, canonical stage and equal Configuration attribution. Victory only; no Download bonus, losses, random scan frequency, travel, or battle duration. The last column is ceil(5000 / mean credited Bytes), an estimate of targeted wins, not an exact expected stopping time.

| Source | Region | Minimum ADMIN | Credited Configuration | Bytes per win | Mean | Targeted wins |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| CraChorus #121 | Rift | 30 | Acoustic (half) | 26.5–56.5 | 41.7 | 120 |
| KeyboardWarrior #035 | Rift | 30 | Spam (full) | 40–84 | 61.8 | 81 |
| Crowupt #019 / Primatichord #025 | Bay | 1 | Acoustic (full) | 85–145 | 115.2 | 44 |
| PrankCaller #034 | Bay | 30 | Spam (full) | 102–174 | 138.3 | 37 |

Rift requires eight discoveries and lead level 10; Bay requires 32 discoveries and lead level 45. ADMIN gates are additional. Permanent codes still require the correct unlocked region and ADMIN gate. The earliest existing sources for both branches are in Rift at ADMIN 30, correcting the implication that Acoustic cannot be earned until Bay. Equal Byte thresholds do not imply equal effort: early targeted Acoustic wins are about 48% more numerous than Spam wins. Do not change attribution shares or reward formulas just to compensate for one branch.

Recommended trial readiness sequence:
1. Keep both 5,000 thresholds disabled while validating comparable source access and battle effort. Consider a comparable early full-Acoustic source only after regional and roster review; do not relocate existing species implicitly.
2. Prepare the three species together: reviewed battle-stat bases totaling 180 each, rarity, capture parameters, region, move coverage and approved sprite assets. No placeholder promotion or inferred canon. Validate both target forms under the existing Gigabyte timing/power rules and assess whether the direct owned stage jump needs an explicit additional requirement.
3. Exercise exact-instance Byte attribution, simultaneous choice, cancelled/stale confirmation, retained UID and HP ratio, and journal recovery with isolated fixtures. Then perform a fresh-profile playtest, including early and later source access, before finalizing thresholds or toggling activation.
4. Preserve the one-owner boundaries: species-progression.js owns eligibility; battle-rewards.js owns reward calculation; instance-storage.js owns Byte persistence and transaction commits; evolution-gate.js owns confirmation; region-encounters.js owns encounter composition; the canonical registry records authored rules only. No parallel runtime catalog or new owner.

#### Draft gameplay preparation — trial profiles

The following are proposed test values only, not additional canonical or runtime records. Attack/Defense/Speed each sum to 180; both branches use equal Epic rarity and capture chance for comparison. Existing canonical alignment and Configuration are unchanged.

| Species | Attack | Defense | Speed | Rarity | Base Download chance | Proposed region |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| Chickandidate #075 | 45 | 60 | 75 | Common | 88 | Grove |
| Rockooster #076 | 85 | 40 | 55 | Epic | 62 | Rift |
| HypeHen #077 | 55 | 55 | 70 | Epic | 62 | Bay |

Rockooster is the offensive branch; HypeHen favors speed and resilience. Wild targets retain the ADMIN 65 gate. Region suggestions are for testing, not approved encounter assignments. Both Gigabyte targets may become owned before wild access via the existing provisional branch rules; evaluate stage bonus and move power before final approval.

Actual existing move-catalog selection in an isolated fixture (no authored species moves added):
- Chickandidate: Signal Strike, Vine Lash, Verdant Rush, Thorn Volley (all Kilobyte).
- Rockooster: Signal Strike, Overtone Break, Final Cadence, Feedback Roar (Kilobyte, Gigabyte, Gigabyte, Megabyte).
- HypeHen: Signal Strike, Viral Loop, System Flood, Thread Swarm (Kilobyte, Gigabyte, Gigabyte, Megabyte).
- Both targets have matching fallback attack powers 52, 56 and 40 plus Signal Strike 35. These are coverage checks, not final signature-move approval.

Isolated eligibility fixture checks passed: production flags disabled even with playable-looking fixture endpoints; 4,999.5 Acoustic below threshold versus 5,000 Spam eligible; both at 5,000 eligible simultaneously; unallocated total Bytes alone never qualify; absent HypeHen endpoint removes only that path. Fixture-only execution flags were enabled in memory, not in repository files. No transaction, recovery or live battle certification is implied.

Artwork approval remains a release gate: two young chicks for Chickandidate, guitar-playing rock rooster for Rockooster, party-promoter hen for HypeHen. Require individual approved battle portraits and case-consistent asset paths; no placeholder activation. Final signature moves, accessibility, balance and full transaction testing remain pending.

This is a static readiness assessment, not live playtest certification. The 83 production species and 45 draft records remain unchanged.

### Screen transition contract

Starter, scanner, discovery, and battle are exclusive primary routes; battle includes the arena and command deck together. Only the screen owner changes primary visibility. Scan handoff and battle entry request a route only after lifecycle acceptance. Direct Download keeps the discovery visible beneath the prompt; returning to scanner cancels pending encounter work and closes auxiliary panels. Forced replacement and terminal outcomes close auxiliary panels without independently settling rewards. No combat, progression, or storage balance changes.
