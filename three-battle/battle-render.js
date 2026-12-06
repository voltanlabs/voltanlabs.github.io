// Battle HUD renderer. It receives state and dependencies instead of owning battle rules.
export function renderBattleView({ state, creatures, getElement, documentRef = document, statusBadges = () => [], moveAccuracy = null }) {
  if (!state || !creatures) return;
  for (const side of ['player', 'enemy']) {
    const creature = creatures[side], hp = Math.max(0, Number(creature.hp) || 0), maxHp = Math.max(1, Number(creature.maxHp) || 1);
    const meter = getElement(`${side}Hp`), text = getElement(`${side}HpText`);
    if (meter) meter.style.width = `${Math.max(0, hp / maxHp * 100)}%`;
    if (text) text.textContent = `${hp} / ${maxHp} HP`;
  }
  const turn = getElement('turnText'), log = getElement('battleLog');
  if (turn) turn.textContent = state.over ? 'BATTLE COMPLETE' : state.busy ? 'ENEMY TURN' : 'YOUR TURN';
  if (log) log.textContent = `${state.message || ''}`.trim();
  const stabilityValue = getElement('stabilityValue'), stabilityFill = getElement('stabilityFill');
  if (stabilityValue) stabilityValue.textContent = `${state.stability}%`;
  if (stabilityFill) stabilityFill.style.width = `${state.stability}%`;
  for (const key of ['playerStatus','enemyStatus']) {
    const host = getElement(key); if (!host) continue;
    const badges = statusBadges(key), signature = JSON.stringify(badges);
    if (host.dataset.statusSignature === signature) continue;
    host.dataset.statusSignature = signature;
    host.replaceChildren(...badges.map(badge => {
      const node = documentRef.createElement('span');
      const label = badge.id + (badge.stacks > 1 ? ' x' + badge.stacks : '') + ' - ' + badge.duration;
      node.className = badge.positive ? 'status-positive' : 'status-negative';
      node.dataset.statusId = badge.id; node.dataset.statusTip = badge.description;
      node.tabIndex = 0; node.title = badge.description;
      node.setAttribute('aria-label', label + '. ' + badge.description); node.textContent = label;
      return node;
    }));
  }
  if (moveAccuracy) documentRef.querySelectorAll('[data-move-accuracy]').forEach(node => {
    node.textContent = Math.round(moveAccuracy(Number(node.dataset.moveAccuracy))) + '%';
  });
  documentRef.querySelectorAll('.action').forEach(button => { button.disabled = Boolean(state.busy || state.over); });
}
