(function () {
  function enemyFor(state) { return state?.rewardEnemy || state?.enemy || {}; }
  function encounterLevel(state) {
    return Math.min(100, Math.max(1, Number(enemyFor(state).level) || 1));
  }
  function xpForEnemy(state) {
    const level = encounterLevel(state);
    const enemy = enemyFor(state);
    const rarityMultiplier = { Common: 1, Uncommon: 1.15, Rare: 1.35, Epic: 1.6, Legendary: 1.9, Mythic: 2.2 }[enemy.rarity] || 1;
    const stage = window.DataByteProgressionData?.stageFor?.(enemy) || Number(enemy.evolutionStage) || 1;
    const stageMultiplier = [1, 1.2, 1.45][Math.max(0, Math.min(2, stage - 1))] || 1;
    return Math.max(12, Math.round((18 + Math.floor(level * 1.5)) * rarityMultiplier * stageMultiplier));
  }
  function captureBonusFor(state) { return Math.max(5, Math.round((state?.__rewardContext?.baseXp ?? xpForEnemy(state)) * 0.25)); }
  function leadFor() {
    const session = window.DataByteSession;
    const party = session?.party?.() || [], active = session?.starter?.();
    if (!active) return null;
    const exact = party.filter(item => item.uid === active);
    const matches = exact.length ? exact : party.filter(item => item.id === active);
    return matches.length === 1 ? matches[0] : null;
  }
  // Lock the source and recipient at the first settlement. A later party switch or
  // encounter reset cannot redirect the Download bonus or change the reward formula.
  function rewardContext(state) {
    if (state.__rewardContext) return state.__rewardContext;
    const enemy = enemyFor(state), lead = leadFor();
    return state.__rewardContext = Object.freeze({
      sourceSpeciesId: typeof enemy.id === 'string' ? enemy.id : null,
      sourceName: enemy.name || 'Unknown Signal',
      lead: lead?.uid || null, leadName: lead?.name || '',
      baseXp: xpForEnemy(state)
    });
  }
  function applyXp(context, xp) {
    const session = window.DataByteSession;
    window.DataByteProgression?.addXp?.(xp);
    const award = context.lead ? session?.addSpriteBytes?.(context.lead, xp, context.sourceSpeciesId) : null;
    return { spriteBytes: award?.ok ? xp : 0, byteOrigins: award?.ok ? award.awardedOrigins : {},
      unknownBytes: award?.ok ? award.awardedUnknown : 0,
      byteAwardReason: award?.ok ? null : award?.reason || (context.lead ? 'byte-owner-unavailable' : 'no-recipient') };
  }
  function settleVictory(state) {
    if (!state || state.__victoryRewardSettled) return state?.__victoryRewardDetails || null;
    if (state.outcome !== 'victory' && state.captureSucceeded !== true) return null;
    const context = rewardContext(state);
    state.__victoryRewardSettled = true;
    const xp = context.baseXp, attribution = applyXp(context, xp);
    const defeated = state.outcome === 'victory';
    const bytecoins = defeated ? Math.max(10, Math.floor(xp / 2)) : 0;
    const item = ['patch', 'repair', 'boost'][Math.floor(Math.random() * 3)];
    window.DataByteInventory?.add?.(item, 1);
    let material = null;
    const rule = window.DataByteProgressionData?.materialRuleFor?.(context.sourceSpeciesId, window.DataByteSession?.roster?.());
    if (state.outcome === 'victory' && rule?.sourceEvent === 'defeat' && Math.random() < rule.dropProbability && window.DataByteInventory?.awardMaterial?.(rule.materialId)) {
      material = { id: rule.materialId, name: rule.materialName, quantity: 1 };
    }
    const coins = defeated && Math.random() < 0.10 ? 1 : 0;
    if (bytecoins) window.DataByteSession?.addBytecoins?.(bytecoins);
    if (coins) window.DataByteSession?.addCoins?.(coins);
    const details = { ...context, ...attribution, xp, coins, bytecoins, item, ...(material ? { material } : {}), outcome: defeated ? 'defeat' : 'captured' };
    state.__victoryRewardDetails = details;
    window.DataByteRewardHistory?.record?.(defeated ? 'Victory' : 'Captured', xp, details);
    window.dispatchEvent(new CustomEvent('databyte:battle-rewarded', { detail: details }));
    return details;
  }
  function settleCaptureBonus(state) {
    if (!state || state.__captureBonusSettled) return state?.__captureBonusDetails || null;
    if (state.captureSucceeded !== true || !state.__victoryRewardDetails) return null;
    const context = rewardContext(state);
    state.__captureBonusSettled = true;
    const xp = captureBonusFor(state), attribution = applyXp(context, xp);
    const details = { ...context, ...attribution, xp, coins: 0, item: '', outcome: 'captured' };
    state.__captureBonusDetails = details;
    window.DataByteRewardHistory?.record?.('Capture Bonus', xp, details);
    window.dispatchEvent(new CustomEvent('databyte:capture-bonus-awarded', { detail: details }));
    return details;
  }
  // Presentation can read settled rewards without initiating a second settlement.
  function summary(state, outcome = 'defeat') {
    if (!state || (outcome === 'captured' && state.captureSucceeded !== true)) return null;
    const victory = state.__victoryRewardDetails;
    if (!victory || outcome !== 'captured') return victory || null;
    const bonus = state.__captureBonusDetails;
    if (!bonus) return null;
    const byteOrigins = { ...victory.byteOrigins };
    for (const [key, amount] of Object.entries(bonus.byteOrigins)) byteOrigins[key] = (byteOrigins[key] || 0) + amount;
    return { ...victory, bonusXp: bonus.xp, xp: victory.xp + bonus.xp, spriteBytes: victory.spriteBytes + bonus.spriteBytes,
      byteOrigins, unknownBytes: victory.unknownBytes + bonus.unknownBytes,
      byteAwardReason: victory.byteAwardReason || bonus.byteAwardReason, outcome: 'captured' };
  }
  function settle(state, outcome = 'defeat') {
    if (!state || (outcome === 'captured' && state.captureSucceeded !== true)) return null;
    if (!settleVictory(state)) return null;
    if (outcome === 'captured') settleCaptureBonus(state);
    return summary(state, outcome);
  }
  function awardDefeat(state) { return settleVictory(state); }
  window.DataByteBattleRewards = { awardDefeat, settle, settleVictory, settleCaptureBonus, summary, captureBonusFor, xpForEnemy };
})();

