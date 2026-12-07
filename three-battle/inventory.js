(function () {
  const KEY = 'vl_three_battle_inventory';
  const defaults = { patch: 3, boost: 2, repair: 1 };
  const materials = () => window.DataByteProgressionData?.materialRules || [];
  const validCount = value => Number.isSafeInteger(value) && value >= 0;
  function normalize(value) {
    const next = {...defaults};
    // Retain valid legacy inventory entries without allowing them to act as materials.
    if (value && typeof value === 'object' && !Array.isArray(value)) for (const [id,count] of Object.entries(value)) {
      if (validCount(count) && !['__proto__','constructor','prototype'].includes(id)) next[id] = count;
    }
    return next;
  }
  function read() {
    window.DataByteSession?.recoverVersionUpgrade?.();
    return normalize(window.DataByteSession?.profileGet?.(KEY, {}));
  }
  function replace(value) { window.DataByteSession?.profileSet?.(KEY, normalize(value)); }
  function materialRule(id) {
    return materials().map(rule => window.DataByteProgressionData.materialRuleFor(rule.sourceId, window.DataByteSession?.roster?.())).find(rule => rule?.materialId === id);
  }
  function prepareMaterialConsumption(id, quantity) {
    const rule = materialRule(id), next = read();
    if (!rule || quantity !== rule.quantity || (next[id] || 0) < quantity) return null;
    next[id] -= quantity;
    return next;
  }
  function awardMaterial(id) {
    const next = read();
    if (!materialRule(id) || !Number.isSafeInteger((next[id] || 0) + 1)) return false;
    next[id] = (next[id] || 0) + 1;
    save(next); return true;
  }
  function save(value, used = false) { window.DataByteSession?.profileSet?.(KEY, value); if (used) window.DataByteSession?.profileSet?.('vl_three_battle_items_used', Number(window.DataByteSession?.profileGet?.('vl_three_battle_items_used', 0) || 0) + 1); window.dispatchEvent(new CustomEvent('databyte:inventory-updated')); return value; }
  function count(id = 'patch') { return Math.max(0, Number(read()[id] || 0)); }
  function add(id, amount = 1) { const next = read(); if (!Object.hasOwn(defaults,id) || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(next[id] + amount)) return false; next[id] += amount; return save(next); }
  function use(id = 'patch') { const next = read(); if (!Object.hasOwn(defaults,id) || !next[id]) return false; next[id] -= 1; save(next, true); return true; }
  function render() {
    const list = document.getElementById('itemsList'); if (!list) return;
    const session = window.DataByteSession, coins = session?.coins?.() ?? 0, bytecoins = session?.bytecoins?.() ?? 0, price = session?.containerPrice;
    list.innerHTML = `<div class="coin-balance"><span><strong>DATABYTECOINS</strong><small>Download containers</small></span><b>◈ ${coins}</b></div><div class="coin-balance"><span><strong>BYTECOINS</strong><small>Battle currency</small></span><b>${bytecoins}</b></div><button class="ghost" data-buy-container type="button" ${bytecoins<price||window.DataByteScreen?.current()!=='scanner'?'disabled':''}>BUY DATABYTECOIN · ${price} BYTECOINS</button>` + [['patch', 'REPAIR PATCH', 'Restore 25 HP'], ['boost', 'SIGNAL BOOST', 'Increase capture pressure'], ['repair', 'REPAIR PULSE', 'Restore 35 HP']].map(([id, name, copy]) => `<button class="ghost" data-item-id="${id}"><span><strong>${name}</strong><small>${copy}</small></span><b>×${count(id)}</b></button>`).join('');
    const buy=list.querySelector('[data-buy-container]');if(buy)buy.onclick=()=>{session.buyDataByteCoin();render()};
    for (const rule of materials()) {
      if (!materialRule(rule.materialId)) continue;
      const line = document.createElement('p');
      line.textContent = rule.materialName + ' ×' + count(rule.materialId) + ' · VersionUpgrade material (not a battle item)';
      list.appendChild(line);
    }
    list.querySelectorAll('[data-item-id]').forEach(button => button.onclick = () => { const id = button.dataset.itemId; const inBattle = !document.getElementById('arenaView')?.classList.contains('hidden'); if (!inBattle) { if (id === 'boost') return; const active = window.DataByteSession?.starter?.(); const item = window.DataByteSession?.party?.().find(entry => (entry.uid || entry.id) === active || entry.id === active); if (!item) return; if (!use(id)) return; const amount = id === 'patch' ? 25 : 35; window.DataByteSession.updateHp(item.uid || item.id, Math.min(item.maxHp ?? 100, Number(item.hp ?? 100) + amount)); render(); return; } const battle = window.DataByteBattle; battle?.useItem?.(id); });
    const mission = document.getElementById('missionProgress'); if (mission && window.DataByteProgression) mission.textContent = `${window.DataByteProgression.snapshot().rank} · ${window.DataByteProgression.xp()} XP · Signal Boosts: ${count('boost')} · Repair Pulses: ${count('repair')}`;
  }
  function install() { if (document.getElementById('itemsList')) render(); }
  window.DataByteInventory = { read, count, add, use, render, replace, awardMaterial, prepareMaterialConsumption };
  install(); window.addEventListener('DOMContentLoaded', install); window.addEventListener('databyte:progression-updated', render); window.addEventListener('databyte:coins-updated', render); window.addEventListener('databyte:currency-updated', render); window.addEventListener('databyte:dex-updated', render); window.addEventListener('databyte:mission-rewarded', render); window.addEventListener('databyte:inventory-updated', render);
})();
(function(){
  function closePicker(){document.getElementById('healPicker')?.remove()}
  function openPicker(itemId,amount,label){
    const session=window.DataByteSession;
    const targets=[...(session?.party?.()||[]),...(session?.repository?.()||[])].filter(item=>item&&Number(item.hp??100)<Number(item.maxHp??100));
    if(!targets.length){window.DataByteInventory?.render?.();return}
    const modal=document.createElement('div');modal.id='healPicker';modal.className='capture-modal is-open';
    modal.innerHTML=`<div class="capture-card"><span class="eyebrow">ITEM CACHE // TARGET</span><h2>${label}</h2><p>Choose a DataByte to restore.</p><div class="outcome-actions">${targets.map(item=>`<button class="ghost" data-heal-target="${item.uid||item.id}"><span>${item.name}</span><small>${Math.max(0,Number(item.hp??100))} / ${item.maxHp??100} HP</small></button>`).join('')}</div><button class="ghost" data-heal-cancel>CANCEL</button></div>`;
    document.body.appendChild(modal);
    modal.querySelector('[data-heal-cancel]').onclick=closePicker;
    modal.querySelectorAll('[data-heal-target]').forEach(button=>button.onclick=()=>{if(!session||!window.DataByteInventory?.use(itemId))return;const target=session.party?.().concat(session.repository?.()||[]).find(item=>(item.uid||item.id)===button.dataset.healTarget);if(target)session.updateHp(target.uid||target.id,Math.min(target.maxHp??100,Number(target.hp??100)+amount));closePicker();window.DataByteInventory?.render?.()});
  }
  document.addEventListener('click',event=>{const button=event.target.closest?.('[data-item-id]');if(!button||document.getElementById('arenaView')?.classList.contains('hidden')===false)return;const id=button.dataset.itemId;if(id!=='patch'&&id!=='repair')return;event.preventDefault();event.stopImmediatePropagation();openPicker(id,id==='patch'?25:35,id==='patch'?'REPAIR PATCH':'REPAIR PULSE')},true);
})();
