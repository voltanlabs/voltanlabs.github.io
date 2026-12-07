(function () {
  const KEY = 'vl_three_battle_reward_history';
  function read() { return window.DataByteSession?.profileGet?.(KEY, []) || []; }
  function record(text, xpOverride, reward = {}) {
    const history = read();
    const name = reward.sourceName || document.getElementById('enemyName')?.textContent?.trim() || 'Unknown Signal';
    const captured = /captured/i.test(text), bonus = /capture bonus/i.test(text), coins = Number(reward.coins ?? 0), item = reward.item || '';
    const xp = Number.isFinite(Number(xpOverride)) ? Number(xpOverride) : (window.DataByteBattleRewards?.xpForEnemy?.(window.DataByteBattle?.getState?.(), captured ? 'captured' : 'defeat') ?? (captured ? 50 : 25));
    const entry = { name, result: bonus ? 'Capture Bonus' : (captured ? 'Captured' : 'Victory'), xp, coins, bytecoins: Number(reward.bytecoins ?? 0), item, at: new Date().toISOString() };
    if (Object.hasOwn(reward, 'spriteBytes')) Object.assign(entry, { sourceSpeciesId: reward.sourceSpeciesId, lead: reward.lead,
      leadName: reward.leadName, spriteBytes: reward.spriteBytes, byteOrigins: reward.byteOrigins, unknownBytes: reward.unknownBytes,
      byteAwardReason: reward.byteAwardReason });
    if(reward.material) entry.material = reward.material;
    history.unshift(entry); window.DataByteSession?.profileSet?.(KEY, history.slice(0, 20)); render();
  }
  function render() {
    const panel = document.getElementById('missionView'); if (!panel) return;
    let host = document.getElementById('rewardHistory');
    if (!host) { host = document.createElement('div'); host.id = 'rewardHistory'; panel.appendChild(host); }
    const history = read();
    host.innerHTML = '<span class="eyebrow">REWARD HISTORY</span>';
    if (!history.length) { const empty = document.createElement('p'); empty.textContent = 'No completed battles yet.'; host.appendChild(empty); return; }
    for (const item of history.slice(0, 5)) {
      const line = document.createElement('p'), label = document.createElement('strong');
      label.textContent = item.result; line.appendChild(label);
      let copy = ` · ${item.name} · +${item.xp} ${Object.hasOwn(item, 'spriteBytes')?'ADMIN XP':'XP'}`;
      if (Object.hasOwn(item, 'spriteBytes')) {
        const origins = Object.entries(item.byteOrigins || {}).map(([key, value]) => `${value} ${key}`);
        if (item.unknownBytes > 0) origins.push(`${item.unknownBytes} unknown origin`);
        copy += ` · +${item.spriteBytes} Bytes${item.leadName?` to ${item.leadName}`:''}${origins.length?` (${origins.join(' / ')})`:''}`;
      }
      if (item.bytecoins) copy += ` · +${item.bytecoins} Bytecoins`;
      if (item.coins) copy += ` · +${item.coins} DataByteCoin`;
      if (item.item) copy += ` · ${item.item}`;
      if (item.material) copy += ` · ${item.material.name} ×${item.material.quantity}`;
      line.appendChild(document.createTextNode(copy)); host.appendChild(line);
    }
  }
  window.DataByteRewardHistory = { read, record, render };
  window.addEventListener('DOMContentLoaded', render);
})();
