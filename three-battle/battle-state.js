// Owns the encounter lifecycle and its single, one-use action reservation.
// Gameplay owners calculate effects; the shell executes them under this lock.
export function createBattleState({ maxStability = 100, message = '', setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const state = {
    encounterReady: false, battleStarted: false, busy: false, over: false,
    resultShown: false, outcome: null, rewardGranted: false,
    guarding: false, enemyGuarding: false, playerStatus: [], enemyStatus: [], status: null,
    capturePressure: 0, stability: Math.max(1, Number(maxStability) || 100),
    maxStability: Math.max(1, Number(maxStability) || 100), message
  };
  let closed = false, active = null, sequence = 0, pending = null;
  function clearPending() {
    if (pending) { const timer = pending; pending = null; clearTimer(timer.handle); }
  }
  function release(token) {
    if (active !== token || !token) return false;
    clearPending(); active = null; state.busy = false; return true;
  }
  function begin(kind) {
    if (closed || !state.encounterReady || state.busy || active) return null;
    if (kind === 'download') {
      if (state.over && state.outcome !== 'victory') return null;
    } else if (kind === 'replacement') {
      if (!state.battleStarted || !state.over || state.outcome !== 'defeat' || state.stability <= 0) return null;
    } else if (!['move','item','switch','retaliation'].includes(kind) || !state.battleStarted || state.over) return null;
    active = Object.freeze({ id: ++sequence, kind }); state.busy = true; return active;
  }
  function current(token) { return !closed && token != null && active === token; }
  function later(token, callback, delay) {
    if (!current(token) || pending || typeof callback !== 'function') return false;
    const timer = {}; pending = timer;
    timer.handle = setTimer(() => {
      if (pending !== timer || !current(token)) return;
      pending = null; callback(token);
    }, delay);
    return true;
  }
  function finish(kind, token = active) {
    if (closed || !state.encounterReady || !current(token)) return false;
    if (!['victory','defeat','escaped','captured','interrupted'].includes(kind)) return false;
    if (state.over && !(state.outcome === 'victory' && token.kind === 'download' && ['captured','escaped','interrupted'].includes(kind)) && !(state.outcome === 'defeat' && token.kind === 'replacement' && kind === 'interrupted')) return false;
    if (active) release(active);
    // Retain victory attribution if a subsequent Download succeeds or collapses.
    if (state.outcome !== 'victory') state.outcome = kind;
    state.over = true; state.resultShown = true; state.busy = false;
    return true;
  }
  function resume(token) {
    if (!current(token) || token.kind !== 'replacement' || state.outcome !== 'defeat') return false;
    state.over = false; state.outcome = null; state.resultShown = false; return release(token);
  }
  function ready() {
    if (closed || state.encounterReady || state.over) return false;
    state.encounterReady = true; return true;
  }
  function enter() {
    if (closed || !state.encounterReady || state.battleStarted || state.busy || state.over) return false;
    state.battleStarted = true; return true;
  }
  function close() {
    closed = true; clearPending(); active = null; state.busy = false; state.encounterReady = false;
  }
  Object.defineProperty(state, 'transaction', { value: Object.freeze({ begin, current, later, release, finish, resume, ready, enter, close }) });
  return state;
}
