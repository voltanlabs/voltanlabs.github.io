# Three.js Download ownership consolidation

Approved scope: second milestone of the one-owner review, following storage consolidation (main baseline 55df55ae429b26d365933a97f20842f5754e7dd1).

## Transfer register

| Former layer | Canonical replacement | Disposition |
|---|---|---|
| capture-pressure.js | capture-control.js / addPressure; accepted action in main.js | retained historical source, unloaded and uncached |
| capture-coins.js | capture-control.js / begin, attempt; session.js / spendCoin | retained source, unloaded and uncached |
| battle-guards.js | capture-control.js / eligibility | retained source, unloaded and uncached |
| reward-flow.js | main.js / showOutcome, showRewardScreen; battle-rewards.js / summary | retained source, unloaded and uncached |
| main.js chance and spend logic | capture-control.js / DataByteDownload | direct delegation |
| move-effects.js and Signal Boost pressure writes | capture-control.js / addPressure | direct delegation |

No v4 archive or retained compatibility file is modified or reactivated. No alternate capture chance, reward, or storage implementation is introduced. The canonical Download owner binds one-use reservations to a ready encounter, wild UID, and player identity; moving to a new encounter invalidates delayed attempts. Reservation, not a timer or disabled button, guards duplicate currency spend. A successful attempt delegates storage, Dex, and reward settlement to their existing owners; the presentation reads a settled reward summary. A storage/reward exception closes the Download path rather than retrying an uncertain write. No claim of general atomic multi-tab or crash-recoverable Download transactions is made.

The capture formula and pressure limits remain unchanged; raw rejected clicks no longer grant pressure. Discovery and victory retries remain available while stability and coins permit; battle failure returns an enemy response. Zero stability explicitly closes the signal. The battle/discovery mode is determined by the encounter coordinator rather than callers' strings. Rendering and feedback do not own capture success or spend.

## Validation

Run Three.js runtime regression, static species gameplay audit and production data descriptor generation checks, and public shared loader/header workflows. The static audit executes the actual Download chance API; all 83 species samples should remain unchanged. Verify deployed 0.1.17, cache 97, and a fresh live master report. Browser playtest direct Download, mid-battle failure, victory Download, no coins, stale reset and offline upgrade independently; VM/CI tests do not certify rendering or device-specific offline behavior.

Remaining sequence: status effects, broader battle turn transactions, encounter composition, remaining presentation layers, and final Studio/ownership gates. Currency naming/balance, encounter stability during battle and status effects are separate gameplay decisions.

Next completed source transfer: [status lifecycle consolidation](STATUS-OWNERSHIP-CONSOLIDATION.md). The historical move-effects pressure adapter referenced above is now retired; the battle coordinator delegates authored pressure directly to the Download owner.
