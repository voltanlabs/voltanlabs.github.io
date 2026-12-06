(function () {
  // Download owns chance, pressure, attempt eligibility and exactly-once settlement.
  // Each reservation is bound to its encounter, player and wild UID; timers are UI only.
  const reservations = new WeakMap();
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const identity = item => item?.uid || item?.id || '';
  const coins = session => session?.coins?.() ?? 0;
  function chance(state, enemy) {
    const caps = { Starter: 100, Common: 85, Uncommon: 76, Rare: 66, Epic: 56, Legendary: 46, Mythic: 36 };
    const authored = Number(enemy?.captureChance), cap = Number.isFinite(authored) && authored > 0 ? authored : (caps[enemy?.rarity] ?? 76);
    const level = Math.max(1, Number(enemy?.level) || 1), stage = window.DataByteProgressionData?.stageFor?.(enemy) || Number(enemy?.evolutionStage) || 1;
    const pressure = clamp(Number(state?.capturePressure) || 0, 0, 35);
    const stability = Math.max(0, state?.stability ?? 100), maxStability = Math.max(1, Number(state?.maxStability || 100));
    const healthBonus = clamp((1 - (Number(enemy?.hp) || 0) / Math.max(1, Number(enemy?.maxHp) || 100)) * 25, 0, 25);
    return clamp(Math.round(cap + healthBonus + pressure - Math.floor(level / 10) - (stage - 1) * 5 - (maxStability - stability) * 3), 5, 95);
  }
  function addPressure(state, amount) {
    if (!state || state.over || reservations.has(state)) return state?.capturePressure || 0;
    state.capturePressure = clamp((Number(state.capturePressure) || 0) + (Number(amount) || 0), 0, 35);
    return state.capturePressure;
  }
  function eligibility(state, player, enemy, session, reserved = false) {
    if (!state || state.encounterReady !== true || !identity(enemy)) return 'no-encounter';
    if (state.captureSucceeded) return 'already-downloaded';
    if (state.downloadClosed || (state.stability ?? 100) <= 0 || state.rewardGranted) return 'signal-closed';
    if (!identity(player) || !(Number(player.hp) > 0)) return 'player-fainted';
    if (state.over && state.outcome !== 'victory') return 'battle-over';
    if (!reserved && (state.busy || reservations.has(state))) return 'busy';
    if (!session?.capture || !session?.spendCoin || !window.DataByteBattleRewards?.settle) return 'owner-unavailable';
    if (coins(session) < 1) return 'no-coins';
    return null;
  }
  function begin(state, player, enemy, session) {
    const reason = eligibility(state, player, enemy, session);
    if (reason) return { ok: false, reason };
    const token = state.transaction?.begin('download');
    if (!token) return { ok: false, reason: 'busy' };
    reservations.set(state, { token, player: identity(player), enemy: identity(enemy), committing: false });
    return { ok: true, token };
  }
  function cancel(state) {
    if (!state) return;
    const reservation = reservations.get(state);
    if (reservation && !reservation.committing) {
      reservations.delete(state); state.transaction.release(reservation.token);
    }
    state.transaction?.close();
  }
  function attempt(state, player, enemy, session, token) {
    if (state?.captureSucceeded) return { ok: false, reason: 'already-downloaded' };
    const reservation = state && reservations.get(state);
    if (!reservation || reservation.token !== token || reservation.committing || !state.transaction?.current(token)) return { ok: false, reason: 'invalid-attempt' };
    const release = () => { reservations.delete(state); state.transaction.release(reservation.token); };
    const reason = eligibility(state, player, enemy, session, true);
    if (reason || reservation.player !== identity(player) || reservation.enemy !== identity(enemy)) {
      release(); return { ok: false, reason: reason || 'stale-attempt' };
    }
    reservation.committing = true;
    const probability = chance(state, enemy);
    try {
      if (!session.spendCoin()) return { ok: false, reason: 'no-coins', chance: probability, coins: coins(session) };
      if (Math.random() * 100 >= probability) {
        state.stability = Math.max(0, (state.stability ?? 100) - 15);
        state.capturePressure = Math.max(0, clamp(Number(state.capturePressure) || 0, 0, 35) - 5);
        if (!state.stability) {
          state.downloadClosed = true; state.transaction.finish('escaped', token);
        }
        return { ok: false, reason: state.stability ? 'signal-broke-free' : 'signal-collapsed', chance: probability, coins: coins(session), stability: state.stability };
      }
      const result = session.capture(enemy);
      if (!result?.ok) {
        state.downloadClosed = true; state.transaction.finish('interrupted', token);
        return { ok: false, reason: 'storage-failed' };
      }
      state.captureSucceeded = true;
      state.captureLocation = result.location || 'party';
      state.transaction.finish('captured', token);
      session.markCaptured?.(enemy.id);
      window.DataByteBattleRewards.settle(state, 'captured');
      return { ...result, chance: probability, coins: coins(session), stability: state.stability };
    } catch (error) {
      // An interrupted persistent write cannot safely be replayed as another attempt.
      state.downloadClosed = true; state.transaction.finish('interrupted', token);
      console.error('Download transaction could not complete.', error);
      return { ok: false, reason: 'storage-failed' };
    } finally { release(); }
  }
  window.DataByteDownload = Object.freeze({ chance, addPressure, eligibility, begin, attempt, cancel });
})();
