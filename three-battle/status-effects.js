(function () {
  // Canonical status lifecycle; no DOM, timers, persistence or battle orchestration.
  const definitions = Object.freeze(Object.fromEntries(Object.entries({
    burn: { duration: 3, maxStacks: 3, tickDamage: 2, label: 'Burn', description: 'Deals damage over time.' },
    freeze: { duration: 2, maxStacks: 1, actionBlockChance: 55, speedMultiplier: 0.65, label: 'Freeze', description: 'There is a chance you cannot act, and speed is reduced.' },
    shock: { duration: 2, maxStacks: 2, accuracyMultiplier: 0.82, speedMultiplier: 0.8, label: 'Shock', description: 'Move accuracy and speed are reduced.' },
    corruption: { duration: 4, maxStacks: 3, tickDamage: 1, attackMultiplier: 0.9, defenseMultiplier: 0.9, label: 'Corruption', description: 'Deals damage over time and reduces attack.' },
    shield: { duration: 3, maxStacks: 2, damageTakenMultiplier: 0.72, positive: true, label: 'Shield', description: 'Incoming damage is reduced.' },
    boost: { duration: 3, maxStacks: 2, attackMultiplier: 1.18, speedMultiplier: 1.12, positive: true, label: 'Boost', description: 'Attack power and speed are increased.' },
    charged: { duration: 2, maxStacks: 2, attackMultiplier: 1.25, positive: true, label: 'Charge', description: 'Your next successful attack deals increased damage.' },
    guarded: { duration: 2, maxStacks: 1, damageTakenMultiplier: 0.55, positive: true, label: 'Guard', description: 'Incoming damage is greatly reduced.' },
    misdirected: { duration: 2, maxStacks: 1, accuracyMultiplier: 0.72, label: 'Misdirection', description: 'Move accuracy is reduced.' },
    bound: { duration: 2, maxStacks: 1, attackMultiplier: 0.8, speedMultiplier: 0.75, label: 'Bind', description: 'Attack power and speed are reduced.' },
    infected: { duration: 3, maxStacks: 3, tickDamage: 2, attackMultiplier: 0.9, label: 'Infection', description: 'Deals damage over time and weakens attacks.' },
    glitched: { duration: 2, maxStacks: 1, damageTakenMultiplier: 1.2, label: 'Glitch', description: 'Incoming damage is increased; the player also suffers signal leakage.' },
    focused: { duration: 2, maxStacks: 1, damageTakenMultiplier: 1.15, label: 'Focus', description: 'Damage taken is increased by 15%.' },
    drained: { duration: 2, maxStacks: 1, attackMultiplier: 0.9, stabilityLoss: 3, label: 'Drain', description: 'Attack power is reduced; applying to the player drains signal stability.' }
  }).map(([id, value]) => [id, Object.freeze(value)])));
  const validKey = key => key === 'playerStatus' || key === 'enemyStatus';
  const definition = id => Object.hasOwn(definitions, String(id || '').toLowerCase()) ? definitions[String(id).toLowerCase()] : null;
  const list = (state, key) => !state || !validKey(key) ? [] : Array.isArray(state[key]) ? state[key] : state[key] ? [state[key]] : [];
  const has = (state, key, id) => list(state, key).some(status => status.id === id);
  const stackCount = (status, config) => Math.max(1, Math.min(config.maxStacks, Math.floor(Number(status.stacks) || 1)));
  function syncMirrors(state) {
    if (!has(state, 'playerStatus', 'guarded')) state.guarding = false;
    if (!has(state, 'enemyStatus', 'guarded')) state.enemyGuarding = false;
    state.status = has(state, 'playerStatus', 'glitched') ? 'Glitched' : null;
  }
  function apply(state, key, effect, { actorKey } = {}) {
    const id = String(effect?.id || '').toLowerCase(), config = definition(id);
    if (!state || state.over || !validKey(key) || !config) return null;
    const statuses = [...list(state, key)], existing = statuses.find(status => status.id === id);
    const raw = Number(effect.durationTurns ?? effect.duration ?? config.duration);
    const duration = Number.isFinite(raw) && raw > 0 ? Math.max(1, Math.floor(raw)) : config.duration;
    // Only a self-application can reach the same actor's turn-end boundary.
    // An opponent effect ticks at the opponent's next completed turn, not at application.
    const status = { id, duration, stacks: existing ? Math.min(config.maxStacks, stackCount(existing, config) + 1) : 1,
      skipTick: actorKey === key };
    if (existing) statuses[statuses.indexOf(existing)] = status; else statuses.push(status);
    state[key] = statuses;
    if (id === 'guarded' && actorKey === key) state[key === 'playerStatus' ? 'guarding' : 'enemyGuarding'] = true;
    // Retain the implemented one-time -5 penalty; declared stabilityLoss:3 is not a recurring tick.
    if (id === 'drained' && key === 'playerStatus') state.stability = Math.max(0, Number(state.stability || 0) - 5);
    syncMirrors(state);
    return status;
  }
  function applyMove(state, actor, effect, random = Math.random) {
    if (!effect || !['player','enemy'].includes(actor) || !definition(effect.id)) return { applied: false };
    const actorKey = actor === 'player' ? 'playerStatus' : 'enemyStatus';
    const target = effect.target === 'self' ? actorKey : actorKey === 'playerStatus' ? 'enemyStatus' : 'playerStatus';
    const chance = Math.max(0, Math.min(100, Number(effect.chance ?? 100) || 0));
    if (random() * 100 >= chance) return { applied: false };
    const status = apply(state, target, effect, { actorKey });
    return status ? { applied: true, id: status.id, target, message: definition(status.id).label + ' applied.' } : { applied: false };
  }
  function advanceTurn(state, key, creature) {
    const empty = { damage: 0, defeated: false, effects: [], expired: [] };
    if (!state || state.over || !validKey(key) || !creature) return empty;
    if (Number(creature.hp) <= 0) return { ...empty, defeated: true };
    let damage = 0; const effects = [], expired = [], kept = [];
    for (const status of list(state, key)) {
      const config = definition(status.id);
      if (!config || !(Number(status.duration) > 0)) continue;
      const normalized = { ...status, stacks: stackCount(status, config) };
      if (normalized.skipTick) { kept.push({ ...normalized, skipTick: false }); continue; }
      const amount = (config.tickDamage || 0) * normalized.stacks;
      if (amount) { damage += amount; effects.push(normalized.id); }
      normalized.duration -= 1;
      if (normalized.duration > 0) kept.push(normalized); else expired.push(normalized.id);
    }
    const hp = Math.max(0, Number(creature.hp) || 0), actual = Math.min(hp, damage);
    if (actual > 0) creature.hp = hp - actual;
    state[key] = kept; syncMirrors(state);
    return { damage: actual, defeated: Number(creature.hp) <= 0, effects, expired };
  }
  function clear(state, key) {
    if (!state || !validKey(key)) return;
    state[key] = []; syncMirrors(state);
  }
  function consume(state, key, id) {
    if (!state || !validKey(key)) return false;
    const statuses = list(state, key), next = statuses.filter(status => status.id !== id);
    if (next.length === statuses.length) return false;
    state[key] = next; syncMirrors(state); return true;
  }
  function multiplier(state, key, field, ids) {
    return ids.reduce((product, id) => {
      const status = list(state, key).find(item => item.id === id), config = definition(id), value = Number(config?.[field]);
      return status && Number.isFinite(value) && value > 0 ? product * Math.pow(value, stackCount(status, config)) : product;
    }, 1);
  }
  function attackMultiplier(state, key) {
    const value = multiplier(state, key, 'attackMultiplier', ['bound','drained','corruption','infected','charged','boost']);
    consume(state, key, 'charged'); return value; // Charged only consumed by a successful damaging attack.
  }
  const incomingMultiplier = (state, key) => multiplier(state, key, 'damageTakenMultiplier', ['glitched','focused','shield','guarded']);
  const speed = (state, key, base) => Math.max(20, Math.round((Number(base) || 60) * multiplier(state, key, 'speedMultiplier', ['bound','shock','freeze','boost'])));
  const accuracy = (state, key, move) => Math.max(1, Math.min(100, Math.min(100, Math.max(1, Number(move?.accuracy ?? 100) || 100)) * multiplier(state, key, 'accuracyMultiplier', ['shock','misdirected'])));
  const blocksAction = (state, key, random = Math.random) => has(state, key, 'freeze') && random() * 100 < definitions.freeze.actionBlockChance;
  const playerLeak = state => has(state, 'playerStatus', 'glitched') ? 4 : 0;
  function consumePlayerGuard(state) {
    const guarded = Boolean(state?.guarding);
    if (state) state.guarding = false; // One enemy response's stability protection; damage reduction remains a status.
    return guarded;
  }
  const badges = (state, key) => list(state, key).flatMap(status => {
    const config = definition(status.id);
    return config ? [{ id: status.id, positive: Boolean(config.positive), stacks: stackCount(status, config), duration: status.duration, description: config.description }] : [];
  });
  window.DataByteStatusRuntime = Object.freeze({ definitions, definition, has, apply, applyMove, advanceTurn, clear, consume, attackMultiplier, incomingMultiplier, speed, accuracy, blocksAction, playerLeak, consumePlayerGuard, badges });
})();
