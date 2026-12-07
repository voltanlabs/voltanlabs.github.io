(function () {
  let switchMode = false;
  let selected = null;

  const session = () => window.DataByteSession;
  const list = () => document.getElementById('partyList');
  const partyEditable = () => window.DataByteBattle?.partyEditable?.() !== false;
  function guardPartyEdit() {
    if (partyEditable()) return true;
    const status = document.getElementById('partySwitchStatus');
    if (status) status.textContent = 'Return to the scanner before changing your team. Use Battle Switch during an encounter.';
    return false;
  }

  function ensureModal() {
    let modal = document.getElementById('partyInfoModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'partyInfoModal';
      modal.className = 'capture-modal';
      document.body.appendChild(modal);
    }
    return modal;
  }

  function closeModal() {
    document.getElementById('partyInfoModal')?.classList.remove('is-open');
  }

  function spriteDetails(item, location) {
    const roster = session()?.roster?.() || [];
    const source = roster.find(entry => entry.id === item.id) || item;
    const hp = Number(item.hp ?? 100);
    const maxHp = Number(item.maxHp ?? 100);
    const version = source.version || item.canonicalVersion || ['','Kilobyte','Megabyte','Gigabyte'][window.DataByteProgressionData?.stageFor?.(item) || 1];
    const progress = session()?.spriteProgress?.(item) || { xp: 0, level: 1, nextXp: 100 };
    return {
      ...source,
      ...item,
      location,
      hp,
      maxHp,
      version,
      xp: progress.xp,
      level: progress.level,
      nextXp: progress.nextXp,
      stats: item.stats || source.stats || {},
      sprite: item.sprite || `./data/sprites/${source.sprite || 'placeholder.png'}`,
      description: source.description || source.lore || 'Signal record pending.'
    };
  }
  function spriteUrl(item) {
    const source = (session()?.roster?.() || []).find(entry => entry.id === item?.id) || item || {};
    return item?.sprite || `./data/sprites/${source.sprite || 'placeholder.png'}`;
  }

  function openInfo(item, location, slotIndex = null) {
    const modal = ensureModal();
    const detail = spriteDetails(item, location);
    const upgradePlan = session().evolutionPreview?.(detail.uid || detail.id);
    const canUpgrade = Boolean(upgradePlan?.branches?.length || (upgradePlan?.next && (!upgradePlan.combination || upgradePlan.ok)));
    const isLead = location === 'party' && slotIndex === 0;
    const isFainted = detail.hp <= 0;
    modal.innerHTML = `<div class="capture-card party-info-card">
      <button class="party-info-close ghost" data-party-close type="button">CLOSE</button>
      <span class="eyebrow">${detail.location === 'party' ? 'ACTIVE PARTY SIGNAL' : 'SPRITE REPOSITORY'}</span>
      <div class="party-visual-row"><img class="party-info-sprite" src="${detail.sprite}" alt="${detail.name}"><div class="party-combat-stats"><span>ATTACK <b>${detail.stats?.attack ?? '—'}</b></span><span>DEFENSE <b>${detail.stats?.defense ?? '—'}</b></span><span>SPEED <b>${detail.stats?.speed ?? '—'}</b></span><span>CRIT <b>${detail.stats?.crit ?? '—'}%</b></span></div></div>
      <h2>${detail.name}</h2>
      <p>${detail.description}</p>
      <div class="party-info-stats">
        <span>HEALTH ${healthIndicator(detail)}</span>
        <span>TYPE <b>${detail.configurations?.join(' / ') || detail.primaryConfiguration || detail.type || detail.configuration || 'Unassigned'}</b></span>
        <span>ALIGNMENT <b>${detail.alignment || 'Unassigned'}</b></span>
        <span>VERSION <b>${detail.version}</b></span>
        <span>LEVEL <b>${detail.level}</b></span>
        <span>EXPERIENCE <b>${detail.xp}${detail.nextXp === null ? ' XP · MAX' : ` / ${detail.nextXp} XP`}</b></span>
      </div>
      <div class="party-info-actions">
        <button class="ghost" data-advanced-bytes type="button">ADVANCED BYTES</button>
        ${detail.location === 'party' ? `<button class="ghost" data-party-lead type="button" ${isFainted ? 'disabled' : ''}>${isFainted ? 'FAINTED CANNOT LEAD' : session().starter() === (detail.uid || detail.id) ? 'CURRENT LEAD' : 'SET AS LEAD'}</button><button class="ghost" data-party-store type="button" ${isLead ? 'disabled' : ''}>${isLead ? 'LEAD CANNOT BE STORED' : 'SEND TO REPOSITORY'}</button>` : '<button class="scan-button" data-party-deploy type="button">SEND TO TEAM</button>'}<button class="ghost danger-action" data-party-delete type="button">DELETE</button>
        ${canUpgrade ? '<button class="scan-button" data-party-upgrade type="button">'+(upgradePlan.combination?'COMBINE':upgradePlan.branches?'CHOOSE UPGRADE':'UPGRADE')+'</button>' : ''}
      </div>
    </div>`;
    modal.classList.add('is-open');
    modal.querySelector('[data-party-close]').onclick = closeModal;
    modal.querySelector('[data-advanced-bytes]').onclick = () => openAdvancedBytes(detail.uid, location, slotIndex);
    modal.querySelector('[data-party-lead]')?.addEventListener('click', () => {
      if (!guardPartyEdit()) return;
      const slots = session().slots();
      const index = slots.findIndex(entry => entry && (entry.uid || entry.id) === (detail.uid || detail.id));
      if (index > 0) session().swapSlots(0, index);
      else session().setLead(detail.uid || detail.id);
      closeModal();
      render();
    });
    modal.querySelector('[data-party-store]')?.addEventListener('click', () => {
      if (!guardPartyEdit()) return;
      if (isLead || slotIndex === null) return;
      session().storeSlot(slotIndex);
      closeModal();
      render();
    });
    modal.querySelector('[data-party-delete]')?.addEventListener('click', () => {
      if (!guardPartyEdit()) return;
      if (!window.confirm(`Delete ${detail.name} permanently?`)) return;
      if (session().deleteInstance?.(detail.uid || detail.id)) { closeModal(); render(); }
    });
    modal.querySelector('[data-party-deploy]')?.addEventListener('click', () => {
      if (!guardPartyEdit()) return;
      const emptyIndex = session().slots().findIndex(entry => !entry);
      if (emptyIndex < 0) {
        modal.querySelector('.party-info-actions').insertAdjacentHTML('afterend', '<p class="party-info-message">Your team is full. Use Switch DataBytes to replace a team slot.</p>');
        return;
      }
      session().assignSlot(emptyIndex, detail.uid || detail.id);
      closeModal();
      render();
    });
    modal.querySelector('[data-party-upgrade]')?.addEventListener('click', () => openUpgrade(detail, location));
  }

  // Read the selected instance's canonical ledger and eligibility; never award or infer Bytes.
  function openAdvancedBytes(uid, location, slotIndex) {
    const item = session().findInstance(uid);
    if (!item || item.uid !== uid) { closeModal(); return; }
    const progress = session().byteProgress(item), level = session().spriteProgress(item);
    const plan = session().evolutionPreview(uid);
    const modal = ensureModal();
    modal.innerHTML = '<div class="capture-card party-info-card advanced-bytes-card"><div class="advanced-bytes-header"><button class="party-info-close ghost" data-bytes-back type="button">BACK</button><span class="eyebrow">DATABYTE // ADVANCED BYTES</span><h2 data-bytes-name></h2></div><div class="advanced-bytes-body"><p data-bytes-total></p><p data-bytes-type></p><div class="party-info-stats" data-byte-origins></div><h3>VersionUpgrade progress</h3><div data-byte-upgrades></div></div></div>';
    modal.querySelector('[data-bytes-name]').textContent = item.name;
    modal.querySelector('[data-bytes-total]').textContent = 'Total: ' + progress.total + ' Bytes · Level ' + level.level + (level.nextXp === null ? ' · MAX LEVEL' : ' · Next level: ' + level.nextXp + ' Bytes');
    modal.querySelector('[data-bytes-type]').textContent = 'Creature Configuration: ' + (item.configurations?.join(' / ') || 'Unassigned') + '. Earned Configuration Bytes reflect encounter sources, not your creature type.';
    const ledger = modal.querySelector('[data-byte-origins]');
    const configurations = [...new Set([...session().roster().flatMap(source => source.configurations || []), ...Object.keys(progress.origins)])].sort();
    for (const configuration of configurations) {
      const row = document.createElement('span'), value = document.createElement('b');
      row.textContent = configuration + ' '; value.textContent = String(progress.origins[configuration] || 0);
      row.appendChild(value); ledger.appendChild(row);
    }
    const unknown = document.createElement('p'); unknown.textContent = 'Unknown origin: ' + progress.unknown + ' Bytes'; ledger.appendChild(unknown);
    const upgrades = modal.querySelector('[data-byte-upgrades]');
    const add = text => { const line = document.createElement('p'); line.textContent = text; upgrades.appendChild(line); };
    if (plan.branches?.length) for (const branch of plan.branches) add(branch.next.name + ': ' + branch.bytes + ' / ' + branch.minimumBytes + ' ' + branch.configuration + ' Bytes · ' + (branch.ok ? 'Ready' : 'Locked'));
    else if (plan.material) add(plan.next.name + ': ' + plan.available + ' / ' + plan.quantity + ' ' + plan.materialName + ' · ' + (plan.ok ? 'Ready' : 'Locked'));
    else if (plan.combination) add(plan.next.name + ': stored combination · ' + (plan.ok ? 'Ready' : 'Requirements not met'));
    else if (plan.next && Number.isFinite(plan.required)) add(plan.next.name + ': ' + plan.xp + ' / ' + plan.required + ' total Bytes · ' + (plan.ok ? 'Ready' : 'Locked'));
    else add('No available VersionUpgrade.');
    modal.querySelector('[data-bytes-back]').onclick = () => { const current = session().findInstance(uid); if (current?.uid === uid) openInfo(current, location, slotIndex); else closeModal(); };
    modal.classList.add('is-open');
  }

  function openBranchChoices(detail, location, plan) {
    if (!plan?.branches?.length) { document.getElementById('upgradeModal')?.classList.remove('is-open'); return; }
    let modal = document.getElementById('upgradeModal');
    if (!modal) { modal = document.createElement('div'); modal.id = 'upgradeModal'; modal.className = 'capture-modal'; document.body.appendChild(modal); }
    modal.innerHTML = '<div class="capture-card upgrade-card"><button class="party-info-close ghost" data-upgrade-close type="button">CLOSE</button><span class="eyebrow">DATABYTE UPGRADE // CHOOSE PATH</span><h2>Configuration VersionUpgrade</h2><p>Only Bytes earned from the required Configuration count. Choose one form to retain this sprite and its progression.</p><div data-branch-choices></div></div>';
    const choices = modal.querySelector('[data-branch-choices]');
    for (const branch of plan.branches) {
      const section = document.createElement('div'), label = document.createElement('p'), button = document.createElement('button');
      label.textContent = branch.next.name + ' · ' + branch.configuration + ' Bytes: ' + branch.bytes + ' / ' + branch.minimumBytes;
      button.type = 'button'; button.className = 'scan-button'; button.textContent = branch.ok ? 'CHOOSE ' + branch.next.name : 'LOCKED';
      button.disabled = !branch.ok;
      button.addEventListener('click', () => openUpgrade(detail, location, branch.nextId));
      section.appendChild(label); section.appendChild(button); choices.appendChild(section);
    }
    modal.querySelector('[data-upgrade-close]').onclick = () => modal.classList.remove('is-open');
    modal.classList.add('is-open');
  }

  function openUpgrade(detail, location, targetId) {
    if (!guardPartyEdit()) return;
    const plan = session().evolutionPreview?.(detail.uid || detail.id, targetId);
    if (!targetId && plan?.branches?.length) return openBranchChoices(detail, location, plan);
    if (targetId && !plan?.ok) return openBranchChoices(detail, location, session().evolutionPreview(detail.uid || detail.id));
    if (!plan?.next || (plan.combination && !plan.ok)) return;
    let modal = document.getElementById('upgradeModal');
    if (!modal) { modal = document.createElement('div'); modal.id = 'upgradeModal'; modal.className = 'capture-modal'; document.body.appendChild(modal); }
    const nextSprite = `./data/sprites/${plan.next.sprite || 'placeholder.png'}`;
    const ready = plan.ok;
    const message = plan.material ? (ready ? 'Consume exactly '+plan.quantity+' '+plan.materialName+' to permanently upgrade this sprite? Its identity and Bytes are retained.' : plan.available+' / '+plan.quantity+' '+plan.materialName+' collected. Defeat FrigiDjinn for a chance to find coolant.') : plan.branch ? ('Confirm your chosen form: '+plan.bytes+' / '+plan.minimumBytes+' '+plan.configuration+' Bytes. This is a permanent VersionUpgrade, and all accumulated Bytes are retained.') : plan.combination ? 'Combine this Landline with seven additional stored Landlines? The seven listed below will be permanently destroyed, including their Bytes. The selected Landline retains its identity and progression. Lowest-Byte copies are selected first.' : ready ? `Upgrade ${detail.name} to its next form?` : `Earn ${Math.max(0, plan.required - plan.xp)} more XP before this upgrade is ready.`;
    modal.innerHTML = `<div class="capture-card upgrade-card"><button class="party-info-close ghost" data-upgrade-close type="button">CLOSE</button><span class="eyebrow">DATABYTE UPGRADE // ${ready ? 'READY' : 'LOCKED'}</span><div class="upgrade-stage"><img class="upgrade-old-sprite" src="${detail.sprite}" alt="${detail.name}"><div class="upgrade-particle-field" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div><img class="upgrade-new-sprite" src="${nextSprite}" alt="${plan.next.name}"></div><h2>${detail.name} <span>→</span> ${plan.next.name}</h2><p>${message}</p><div data-combination-details></div><p data-upgrade-error role="status"></p><div class="outcome-actions"><button class="ghost" data-upgrade-close type="button">CANCEL</button>${ready?'<button class="scan-button" data-upgrade-confirm type="button">CONFIRM UPGRADE</button>':''}</div></div>`;
    if (plan.combination) {
      const list = document.createElement('ol');
      Object.assign(list.style, { maxHeight: '9rem', overflowY: 'auto', overflowWrap: 'anywhere', textAlign: 'left', fontSize: '0.8rem' });
      for (const copy of plan.consumed) {
        const row = document.createElement('li');
        row.textContent = 'Landline · Lv ' + copy.level + ' · ' + copy.xp + ' Bytes · ' + copy.uid;
        list.appendChild(row);
      }
      modal.querySelector('[data-combination-details]').appendChild(list);
      modal.querySelector('[data-upgrade-confirm]').textContent = 'CONFIRM · CONSUME 7';
    }
    if (plan.material && ready) modal.querySelector('[data-upgrade-confirm]').textContent = 'CONFIRM · CONSUME '+plan.quantity;
    modal.classList.add('is-open');
    modal.querySelectorAll('[data-upgrade-close]').forEach(button => button.onclick = () => modal.classList.remove('is-open'));
    modal.querySelector('[data-upgrade-confirm]')?.addEventListener('click', () => {
      if (!guardPartyEdit()) return;
      const result = session().evolve?.(plan.id, plan.current.id, plan.confirmation, plan.branch ? plan.nextId : undefined);
      if (!result?.ok) {
        modal.querySelector('[data-upgrade-error]').textContent = result?.reason === 'upgrade-recovery-pending' ? 'Upgrade saved; reload to complete recovery.' : 'Upgrade could not be completed. Close and reopen this signal to refresh eligibility.';
        modal.querySelector('[data-upgrade-confirm]').disabled = true;
        return;
      }
      modal.querySelector('.upgrade-card')?.classList.add('is-upgrading');
      modal.querySelector('[data-upgrade-confirm]').disabled = true;
      setTimeout(() => { modal.classList.remove('is-open'); render(); const upgraded = (session().party?.()||[]).concat(session().repository?.()||[]).find(item => (item.uid || item.id) === result.to); if (upgraded) openInfo(upgraded, location); }, 1350);
    });
  }

  function describeSelection() {
    const button = document.getElementById('partySwitchToggle');
    if (!button) return;
    button.textContent = switchMode ? 'EXIT SWITCH MODE' : 'SWITCH DATABYTES';
    button.classList.toggle('is-active', switchMode);
    const status = document.getElementById('partySwitchStatus');
    if (status) status.textContent = switchMode
      ? selected ? 'Select another slot or repository signal to swap.' : 'Select the first signal to swap.'
      : 'Tap a signal to view its overview.';
  }

  function swapSelection(next) {
    if (!guardPartyEdit()) return;
    if (!selected) {
      selected = next;
      render();
      return;
    }
    const first = selected;
    const second = next;
    if (first.kind === 'slot' && second.kind === 'slot') session().swapSlots(first.index, second.index);
    else if (first.kind === 'slot' && second.kind === 'repo') session().assignSlot(first.index, second.id);
    else if (first.kind === 'repo' && second.kind === 'slot') session().assignSlot(second.index, first.id);
    else if (first.kind === 'slot' && second.kind === 'repo-empty') session().storeSlot(first.index);
    else if (first.kind === 'repo-empty' && second.kind === 'slot') session().storeSlot(second.index);
    selected = null;
    switchMode = false;
    render();
  }

  function healthIndicator(item) {
    const max = Number(item.maxHp), hp = Number(item.hp);
    if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(hp)) return '<small>HP unavailable</small>';
    const current = Math.max(0, Math.min(max, hp)), percent = current / max * 100;
    const status = current === 0 ? 'fainted' : percent <= 25 ? 'critical' : percent <= 50 ? 'injured' : 'healthy';
    return `<small class="party-health ${status}">HP ${current} / ${max} · ${status.toUpperCase()}<span class="party-health-track" aria-hidden="true"><i style="width:${percent}%"></i></span></small>`;
  }
  function card(item, location, index) {
    const key = location === 'party' ? `slot-${index}` : `repo-${item.uid || item.id}`;
    const isSelected = selected?.key === key;
    const lead = location === 'party' && index === 0;
    return `<button class="party-card ${lead ? 'is-lead' : ''} ${isSelected ? 'is-selected' : ''}" data-party-key="${key}" type="button">
      <img src="${spriteUrl(item)}" alt="${item.name}"><span><b>${item.name}</b><small>${lead ? 'LEAD · ' : ''}LV ${session()?.spriteProgress?.(item)?.level || item.level || 1} · ${location === 'party' ? `SLOT ${index + 1}` : 'STORED SIGNAL'}</small>${healthIndicator(item)}</span>
    </button>`;
  }

  function render() {
    const host = list();
    if (!host || !session()) return;
    const slots = session().slots();
    const repo = session().repository();
    host.innerHTML = `<div class="party-switch-tools"><button id="partySwitchToggle" class="ghost" type="button">${switchMode ? 'EXIT SWITCH MODE' : 'SWITCH DATABYTES'}</button><small id="partySwitchStatus"></small></div>`
      + slots.map((item, index) => item ? card(item, 'party', index) : `<button class="party-card party-empty-slot" data-party-key="slot-${index}" type="button"><span><b>Empty Slot ${index + 1}</b><small>${index === 0 ? 'Lead slot · choose a signal' : 'Available team slot'}</small></span></button>`).join('')
      + `<span class="repository-label">Repository (${repo.length})</span>`
      + (repo.length ? repo.map(item => card(item, 'repo')).join('') : '<span class="party-empty">No stored signals yet.</span>')
      + '<button class="party-card party-empty-slot" data-party-key="repo-empty" type="button"><span><b>Empty Repository Slot</b><small>Use switch mode to deposit a team signal</small></span></button>';
    describeSelection();
    host.querySelector('#partySwitchToggle').onclick = () => { if (!guardPartyEdit()) return; switchMode = !switchMode; selected = null; render(); };
    host.querySelectorAll('[data-party-key]').forEach(button => button.onclick = () => {
      const key = button.dataset.partyKey;
      const isRepo = key.startsWith('repo-') && key !== 'repo-empty';
      const index = isRepo ? null : Number(key.slice(5));
      const item = isRepo ? repo.find(entry => `repo-${entry.uid || entry.id}` === key) : slots[index];
      const target = key === 'repo-empty' ? { kind: 'repo-empty', key } : isRepo ? { kind: 'repo', id: item?.uid || item?.id, key } : { kind: 'slot', index, key };
      if (switchMode && (target.kind === 'slot' || target.kind === 'repo' || target.kind === 'repo-empty')) swapSelection(target);
      else if (item) openInfo(item, isRepo ? 'repository' : 'party', isRepo ? null : index);
    });
  }

  window.renderParty = render;
  window.addEventListener('databyte:party-updated', () => setTimeout(render, 0));
  window.addEventListener('load', render);
  setTimeout(render, 0);
})();
