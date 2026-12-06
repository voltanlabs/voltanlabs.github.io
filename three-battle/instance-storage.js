(function () {
  const session = window.DataByteSession;
  if (!session || session.__instanceStorage) return;
  const PARTY_KEY = 'vl_three_battle_party', SLOTS_KEY = 'vl_three_battle_slots', REPO_KEY = 'vl_three_battle_repository';
  const INVENTORY_KEY = 'vl_three_battle_inventory';
  const UPGRADE_JOURNAL = 'vl_three_battle_upgrade_journal';
  // Replay a confirmed special VersionUpgrade after an interrupted mirror write.
  function recoverUpgrade() {
    const raw = localStorage.getItem(UPGRADE_JOURNAL);
    if (raw === null) return;
    const journal = JSON.parse(raw);
    if (journal.version !== 1 || !Array.isArray(journal.slots) || journal.slots.length !== 5 || !Array.isArray(journal.repository)
        || (journal.starter !== null && typeof journal.starter !== 'string')) throw Error('Invalid upgrade journal');
    if (journal.inventory !== undefined && (!journal.inventory || typeof journal.inventory !== 'object' || Array.isArray(journal.inventory) || !Object.values(journal.inventory).every(n => Number.isSafeInteger(n) && n >= 0))) throw Error('Invalid upgrade inventory journal');
    localStorage.setItem(SLOTS_KEY, JSON.stringify(journal.slots));
    localStorage.setItem(PARTY_KEY, JSON.stringify(journal.slots.filter(Boolean)));
    localStorage.setItem(REPO_KEY, JSON.stringify(journal.repository));
    if (journal.starter !== null) localStorage.setItem('vl_three_battle_starter', journal.starter);
    if (journal.inventory !== undefined) localStorage.setItem(INVENTORY_KEY, JSON.stringify(journal.inventory));
    localStorage.removeItem(UPGRADE_JOURNAL);
  }
  // Temporary ceiling for wild stat generation only. Owned instances may grow beyond it.
  const WILD_STAT_CEILING = 160;
  const uid = item => item?.uid || item?.id || '';
  const makeUid = id => `${id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const statBases = { Voltricity: [68, 48, 72], Mystic: [62, 56, 62], Alloy: [56, 74, 48], Thermal: [72, 48, 58], Seismic: [64, 70, 42], Organic: [58, 62, 56], Aquatic: [54, 58, 68], Default: [60, 60, 60] };
  const stageFor = item => window.DataByteProgressionData?.stageFor?.(item) || 1;
  const HP_LEVEL_GROWTH = 0.85, HP_FORM_BONUS = 50;
  const captureHpRange = item => ({ 1: [60, 100], 2: [90, 140], 3: [120, 180] }[stageFor(item)] || [60, 100]);
  const levelFor = item => Math.max(1, Math.min(100, Number(item?.level) || 1));
  // Starter origin is persistent; selecting a captured Gigabyte as lead does not restrict it.
  const combatStageFor = item => {
    const stage = stageFor(item);
    if (item?.starterOrigin !== true || !['gem-n-eye', '6-ela'].includes(item.id)) return stage;
    const level = levelFor(item);
    return Math.min(stage, level >= 65 ? 3 : level >= 30 ? 2 : 1);
  };
  const hpFor = item => { const base = Math.max(1, Number(item?.captureHp) || 60), levelGrowth = Math.round((levelFor(item) - 1) * HP_LEVEL_GROWTH), formBonus = Math.max(0, combatStageFor(item) - 1) * HP_FORM_BONUS; return Math.max(1, Math.round(base + levelGrowth + formBonus)); };
  const statKeys = ['attack', 'defense', 'speed'];
  const baseStatsFor = item => {
    const source = session.roster?.().find(entry => entry.id === item?.id);
    const authored = source?.battleStats || item?.battleStats;
    if (statKeys.every(key => Number.isInteger(authored?.[key]) && authored[key] > 0) && statKeys.reduce((sum, key) => sum + authored[key], 0) === 180) return authored;
    const configuration = item?.primaryConfiguration || item?.configurations?.[0] || item?.configuration || 'Default';
    return Object.fromEntries(statKeys.map((key, i) => [key, (statBases[configuration] || statBases.Default)[i]]));
  };
  const statOffsetsFor = item => {
    if (statKeys.every(key => Number.isInteger(item?.statOffsets?.[key]) && Math.abs(item.statOffsets[key]) <= 6)) return { ...item.statOffsets };
    // Recover legacy variation against the original Configuration base when it is valid.
    if (item?.statsVersion === 3) {
      const configuration = item.primaryConfiguration || item.configurations?.[0] || item.configuration || 'Default';
      const base = statBases[configuration] || statBases.Default;
      const offsets = Object.fromEntries(statKeys.map((key, i) => [key, item.statRolls?.[key] - base[i]]));
      if (statKeys.every(key => Number.isInteger(offsets[key]) && Math.abs(offsets[key]) <= 6)) return offsets;
    }
    const text = `${item?.id || ''}:${item?.uid || ''}`; let seed = 0;
    for (const char of text) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
    return { attack: seed % 13 - 6, defense: ((seed >>> 4) % 13) - 6, speed: ((seed >>> 8) % 13) - 6 };
  };
  const statRollsFor = item => {
    const base = baseStatsFor(item), offsets = statOffsetsFor(item);
    return Object.fromEntries(statKeys.map(key => [key, base[key] + offsets[key]]));
  };
  const statsFor = item => { const rolls = statRollsFor(item), stageBonus = (combatStageFor(item) - 1) * 18, growth = (levelFor(item) - 1) * 0.85, wildCap = item?.wildInstance === true ? value => Math.min(WILD_STAT_CEILING, value) : value => value; return { attack: Math.max(1, wildCap(Math.round(rolls.attack + stageBonus + growth))), defense: Math.max(1, wildCap(Math.round(rolls.defense + stageBonus + growth))), speed: Math.max(1, wildCap(Math.round(rolls.speed + stageBonus + growth))), crit: Math.max(0, Math.min(50, Number(item?.stats?.crit ?? item?.crit ?? Math.floor(Math.random() * 51)))) }; };
  const progressionFor = item => { const current = Math.max(1, Number(item?.captureHp) || Math.min(100, Number(item?.maxHp) || 100)), maxHp = hpFor({ ...item, captureHp: current }); return { maxHp, hp: Math.min(maxHp, Math.max(0, Number(item?.hp ?? maxHp))) }; };
  const createWildInstance = source => { const level = Math.max(1, Math.min(100, Number(source?.level) || 1)), [minimumHp, maximumHp] = captureHpRange(source), captureHp = minimumHp + Math.floor(Math.random() * (maximumHp - minimumHp + 1)), xp = Math.max(Number(source?.xp) || 0, 50 * (level - 1) * level), wild = normalizeInstance({ ...source, uid: `wild-${source?.id || 'signal'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, captureHp, maxHp: captureHp, hp: captureHp, level, xp, byteOrigins: {}, wildInstance: true }); wild.hp = wild.maxHp; return wild; };
  const syncSpeciesMetadata = item => {
    const source = session.roster?.().find(entry => entry.id === item.id);
    if (!source?.metadataSource) return item;
    const next = { ...item };
    for (const key of ['dex','name','alignments','configurations','primaryConfiguration','secondaryConfiguration','configurationStatus','classification','lore','description','encounterRegion','metadataSource','battleStats']) next[key] = source[key];
    if (source.alignments.length === 1 || !source.alignments.includes(next.alignment)) next.alignment = source.alignment;
    // Numeric versions are saved progression state, not the authored label.
    if (!(Number(next.version) >= 1)) next.version = source.version;
    next.canonicalVersion = source.version;
    return next;
  };
  // xp remains the single cumulative Bytes total. Configuration origins are a subset;
  // legacy or unresolved Bytes are the remainder, never assigned to the recipient's Configuration.
  const totalBytes = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
  const byteOriginsFor = item => {
    const raw = item?.byteOrigins;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const entries = Object.entries(raw);
    // Invalid or over-attributed ledgers have no reliable origin; preserve total, not invented attribution.
    if (entries.some(([key, value]) => !/^[A-Z][A-Za-z]*$/.test(key) || typeof value !== 'number' || !Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value * 2))) return {};
    const sum = entries.reduce((total, [, value]) => total + value, 0);
    if (sum > totalBytes(item?.xp)) return {};
    return Object.fromEntries(entries.filter(([, value]) => value > 0));
  };
  const byteProgress = item => {
    const total = totalBytes(item?.xp), origins = byteOriginsFor(item);
    return { total, origins, unknown: total - Object.values(origins).reduce((sum, value) => sum + value, 0) };
  };
  const sourceConfigurations = speciesId => {
    const source = session.roster?.().find(entry => entry.id === speciesId);
    const configs = source?.configurations;
    // Do not use fallback battle defaults or accept recipient-provided Configuration labels.
    if (source?.configurationStatus !== 'assigned' || !Array.isArray(configs) || configs.length < 1 || configs.length > 2
      || new Set(configs).size !== configs.length || configs.some(key => typeof key !== 'string' || !/^[A-Z][A-Za-z]*$/.test(key))) return [];
    return configs;
  };
  const normalizeInstance = item => {
    const next = { ...item };
    next.xp = totalBytes(next.xp);
    next.byteOrigins = byteOriginsFor(next);
    next.level = session.spriteProgress?.(next)?.level || 1;
    next.captureHp = Math.max(1, Number(next.captureHp) || Math.min(100, Number(next.maxHp) || 100));
    const previousStage = next.appliedVersionStage ?? (next.statsVersion === 3 ? window.DataByteProgressionData?.legacyStageFor?.(next) : null);
    const currentStage = combatStageFor(next);
    const oldMaxHp = Number(next.maxHp), oldHp = Number(next.hp);
    next.maxHp = progressionFor(next).maxHp;
    // Migrate only instances whose applied stage changed; preserve HP fraction,
    // including a fainted sprite, and never heal again on repeat refresh.
    const stageChanged = previousStage != null && previousStage !== currentStage;
    if (stageChanged && oldMaxHp > 0 && Number.isFinite(oldHp)) {
      next.hp = Math.round(next.maxHp * Math.max(0, Math.min(1, oldHp / oldMaxHp)));
    } else {
      next.hp = Math.min(next.maxHp, Math.max(0, Number(next.hp ?? next.maxHp)));
    }
    next.statOffsets = statOffsetsFor(next);
    next.statRolls = statRollsFor(next);
    next.stats = statsFor(next);
    next.statsVersion = 4;
    next.appliedVersionStage = currentStage;
    return syncSpeciesMetadata(next);
  };
  const read = (key, prefix) => {
    recoverUpgrade();
    let list; try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch { list = []; }
    if (!Array.isArray(list)) list = [];
    let changed = false; const used = new Set(list.filter(item => item?.uid).map(item => item.uid));
    list = list.filter(Boolean).map((item, index) => {
      const next = { ...item };
      if (!next.uid) { const base = `${next.id || 'databyte'}-${prefix}-${index + 1}`; next.uid = base; let suffix = 1; while (used.has(next.uid)) next.uid = base + '-' + suffix++; changed = true; }
      const normalized = normalizeInstance(next); if (JSON.stringify(normalized) !== JSON.stringify(next)) changed = true;
      Object.assign(next, normalized);
      used.add(next.uid); return next;
    });
    if (changed) localStorage.setItem(key, JSON.stringify(list));
    return list;
  };
  const party = () => read(PARTY_KEY, 'party');
  const repository = () => read(REPO_KEY, 'repo');
  const slots = () => {
    recoverUpgrade();
    let list; try { list = JSON.parse(localStorage.getItem(SLOTS_KEY) || 'null'); } catch { list = null; }
    const legacy = party();
    if (!Array.isArray(list)) list = legacy;
    else {
      const present = new Set(list.filter(item => item?.uid).map(item => item.uid));
      // Old slot mirrors may predate UIDs. Match each to one existing party instance before filling holes.
      list = list.map(item => {
        if (!item || item.uid) return item;
        const match = legacy.find(entry => entry.id === item.id && !present.has(entry.uid));
        if (!match) return item;
        present.add(match.uid);
        return match;
      });
      for (const item of legacy) {
        if (present.has(uid(item))) continue;
        const open = list.findIndex(entry => !entry);
        if (open < 0) break;
        list[open] = item;
        present.add(uid(item));
      }
    }
    list = Array.from({ length: 5 }, (_, index) => list[index] || null);
    const latest = new Map();
    for (const item of legacy) latest.set(uid(item), latest.has(uid(item)) ? null : item);
    const normalized = list.map((item, index) => item ? normalizeInstance({ ...item, ...latest.get(uid(item)), uid: item.uid || `${item.id || 'databyte'}-slot-${index + 1}` }) : null);
    const mirror = JSON.stringify(normalized), compact = JSON.stringify(normalized.filter(Boolean));
    if (localStorage.getItem(SLOTS_KEY) !== mirror) localStorage.setItem(SLOTS_KEY, mirror);
    if (localStorage.getItem(PARTY_KEY) !== compact) localStorage.setItem(PARTY_KEY, compact);
    return normalized;
  };
  const save = (active, stored) => {
    recoverUpgrade();
    const normalized = Array.from({ length: 5 }, (_, index) => active[index] || null);
    localStorage.setItem(SLOTS_KEY, JSON.stringify(normalized));
    localStorage.setItem(PARTY_KEY, JSON.stringify(normalized.filter(Boolean)));
    localStorage.setItem(REPO_KEY, JSON.stringify(stored.filter(Boolean)));
  };
  // Resolve globally before filtering by location. Exact UID wins; ambiguous IDs fail closed.
  function resolveInstance(id, active, stored) {
    const all = [...active, ...stored].filter(Boolean);
    if (!id) return { item: null, reason: 'not-found' };
    const exact = all.filter(item => uid(item) === id), matches = exact.length ? exact : all.filter(item => item.id === id);
    return matches.length === 1 ? { item: matches[0] } : { item: null, reason: matches.length ? 'ambiguous-instance' : 'not-found' };
  }
  const changed = () => window.dispatchEvent(new CustomEvent('databyte:party-updated'));
  function starter() { return localStorage.getItem('vl_three_battle_starter') || ''; }
  function publishLead(active) {
    const item = active[0];
    if (item) localStorage.setItem('vl_three_battle_starter', uid(item));
    else localStorage.removeItem('vl_three_battle_starter');
    window.dispatchEvent(new CustomEvent('databyte:starter-updated', { detail: { id: item?.id || '', uid: uid(item) } }));
    changed();
  }
  function setStarter(id, allowCreate = true) {
    const active = slots(), stored = repository(), result = resolveInstance(id, active, stored);
    let item = result.item;
    if (!item) {
      if (!allowCreate || result.reason !== 'not-found') return false;
      const source = session.roster?.().find(entry => entry.id === id);
      if (!source || active.every(Boolean)) return false;
      const captureHp = 60 + Math.floor(Math.random() * 41);
      item = normalizeInstance({ ...source, starterOrigin: true, uid: makeUid(source.id), sprite: './data/sprites/' + (source.sprite || 'placeholder.png'), hp: captureHp, captureHp, maxHp: captureHp, xp: 0, byteOrigins: {}, level: 1, stats: { crit: Math.floor(Math.random() * 51) } });
      item.hp = item.maxHp;
      active[active.findIndex(entry => !entry)] = item;
      session.markSeen?.(source);
    } else {
      if (Number(item.hp ?? 100) <= 0) return false;
      const repoIndex = stored.indexOf(item);
      if (repoIndex >= 0) {
        const empty = active.findIndex(entry => !entry);
        if (empty < 0) return false;
        active[empty] = stored.splice(repoIndex, 1)[0];
      }
    }
    const index = active.indexOf(item);
    if (index > 0) [active[0], active[index]] = [active[index], active[0]];
    save(active, stored); publishLead(active);
    return true;
  }
  function setLead(id) { return setStarter(id, false); }
  function updateHp(id, hp) {
    const active = slots(), stored = repository(), { item } = resolveInstance(id, active, stored);
    if (!item) return false;
    item.hp = Math.min(item.maxHp, Math.max(0, Number(hp) || 0));
    if (item.hp > 0) item.recoveryRounds = 0;
    save(active, stored); changed(); return true;
  }
  function recoverAll() {
    const active = slots(), stored = repository();
    for (const item of [...active, ...stored].filter(Boolean)) { item.hp = item.maxHp; item.recoveryRounds = 0; }
    save(active, stored); changed(); return true;
  }
  function addSpriteBytes(id, amount, sourceSpeciesId) {
    const gain = Number(amount);
    if (!Number.isSafeInteger(gain) || gain <= 0) return { ok: false, reason: 'invalid-xp' };
    const active = slots(), stored = repository(), { item, reason } = resolveInstance(id, active, stored);
    if (!item) return { ok: false, reason };
    const before = session.spriteProgress(item), progress = byteProgress(item);
    const total = progress.total + gain;
    // Half-Bytes from odd dual-Configuration awards are represented exactly in the safe range.
    if (total > Number.MAX_SAFE_INTEGER / 2 || total - progress.total <= 0) return { ok: false, reason: 'xp-overflow' };
    const configurations = sourceConfigurations(sourceSpeciesId), awardedOrigins = Object.fromEntries(configurations.map(key => [key, gain / configurations.length]));
    const origins = { ...progress.origins };
    for (const [key, share] of Object.entries(awardedOrigins)) origins[key] = (origins[key] || 0) + share;
    const hpRatio = Number(item.maxHp) > 0 ? Math.max(0, Math.min(1, Number(item.hp || 0) / Number(item.maxHp))) : 1;
    const refreshed = normalizeInstance({ ...item, xp: total, byteOrigins: origins });
    refreshed.hp = Math.round(refreshed.maxHp * hpRatio);
    Object.assign(item, refreshed);
    save(active, stored);
    const result = { ok: true, id: uid(item), xp: item.xp, level: item.level, previousLevel: before.level, leveledUp: item.level > before.level,
      bytes: byteProgress(item), awardedOrigins, awardedUnknown: configurations.length ? 0 : gain };
    window.dispatchEvent(new CustomEvent('databyte:party-updated', { detail: { id: uid(item), xp: item.xp, level: item.level } }));
    return result;
  }
  function capture(sprite) { const active = slots(), stored = repository(), instanceUid = makeUid(sprite.id), captureHp = Math.max(1, Number(sprite?.captureHp) || Math.min(100, Number(sprite?.maxHp) || 100)), currentHp = Math.max(0, Number(sprite?.hp ?? sprite?.maxHp ?? captureHp)), item = normalizeInstance({ ...sprite, uid: instanceUid, id: sprite.id, name: sprite.name, sprite: sprite.sprite, hp: currentHp, captureHp, maxHp: Number(sprite?.maxHp) || captureHp, stats: { ...(sprite?.stats || {}) }, statOffsets: sprite?.statOffsets ? { ...sprite.statOffsets } : undefined, statRolls: sprite?.statRolls ? { ...sprite.statRolls } : undefined, wildInstance: false, byteOrigins: {} }); const empty = active.findIndex(entry => !entry); if (empty < 0) { stored.push(item); save(active, stored); window.dispatchEvent(new CustomEvent('databyte:party-updated')); return { ok: true, location: 'repository', items: active.filter(Boolean), repository: stored, uid: item.uid }; } const next = active; next[empty] = item; save(next, stored); window.dispatchEvent(new CustomEvent('databyte:party-updated')); return { ok: true, location: 'party', items: next.filter(Boolean), uid: item.uid }; }
  const validSlot = index => Number.isInteger(index) && index >= 0 && index < 5;
  function store(id) {
    const active = slots(), stored = repository(), { item } = resolveInstance(id, active, stored), index = active.indexOf(item);
    if (!item || index <= 0) return false;
    stored.push(item); active[index] = null; save(active, stored); changed(); return true;
  }
  function storeSlot(index) {
    if (!validSlot(index) || index === 0) return false;
    const active = slots(), stored = repository(), item = active[index];
    if (!item || resolveInstance(uid(item), active, stored).item !== item) return false;
    stored.push(item); active[index] = null; save(active, stored); changed(); return true;
  }
  function deploy(id) {
    const active = slots(), stored = repository(), { item } = resolveInstance(id, active, stored), index = stored.indexOf(item), empty = active.findIndex(entry => !entry);
    if (!item || index < 0 || empty < 0 || (empty === 0 && item.hp <= 0)) return false;
    active[empty] = stored.splice(index, 1)[0]; save(active, stored);
    if (empty === 0) publishLead(active); else changed();
    return true;
  }
  function swapSlots(a, b) {
    if (!validSlot(a) || !validSlot(b) || a === b) return false;
    const active = slots(), stored = repository();
    if (!active[a] && !active[b]) return false;
    if ((a === 0 && (!active[b] || active[b].hp <= 0)) || (b === 0 && (!active[a] || active[a].hp <= 0))) return false;
    [active[a], active[b]] = [active[b], active[a]]; save(active, stored);
    if (a === 0 || b === 0) publishLead(active); else changed();
    return true;
  }
  function assignSlot(index, id) {
    if (!validSlot(index)) return false;
    const active = slots(), stored = repository(), { item } = resolveInstance(id, active, stored), repoIndex = stored.indexOf(item);
    if (!item || repoIndex < 0 || (index === 0 && item.hp <= 0)) return false;
    const old = active[index]; active[index] = stored.splice(repoIndex, 1)[0];
    if (old) stored.push(old); save(active, stored);
    if (index === 0) publishLead(active); else changed();
    return true;
  }
  function deleteInstance(id) {
    const active = slots(), stored = repository(), { item } = resolveInstance(id, active, stored);
    if (!item) return false;
    const index = active.indexOf(item), wasLead = index === 0 || starter() === uid(item);
    if (index >= 0) active[index] = null; else stored.splice(stored.indexOf(item), 1);
    if (wasLead) {
      const replacement = active.findIndex(entry => entry && entry.hp > 0);
      if (replacement > 0) [active[0], active[replacement]] = [active[replacement], active[0]];
    }
    save(active, stored);
    if (wasLead) publishLead(active); else changed();
    return true;
  }
  // Only distinct, additional repository instances qualify; lowest Bytes first, then UID.
  function combinationPlan(instanceId, active, stored, rule) {
    const all = [...active, ...stored].filter(Boolean), counts = new Map();
    for (const item of all) counts.set(uid(item), (counts.get(uid(item)) || 0) + 1);
    const selected = all.find(item => uid(item) === instanceId);
    if (!selected || counts.get(instanceId) !== 1) return { ok: false, reason: 'ambiguous-instance' };
    const eligible = stored.filter(item => uid(item) !== instanceId && item.id === rule.storedSpeciesId && counts.get(uid(item)) === 1)
      .sort((a, b) => a.xp - b.xp || (uid(a) < uid(b) ? -1 : uid(a) > uid(b) ? 1 : 0));
    const consumed = eligible.slice(0, rule.storedQuantity).map(item => ({ uid: uid(item), xp: item.xp, level: item.level }));
    const ready = consumed.length === rule.storedQuantity;
    const confirmation = ready ? JSON.stringify([rule.ruleId, instanceId, active.some(item => uid(item) === instanceId), consumed]) : null;
    return { ok: ready, reason: ready ? null : 'requires-stored-landlines', available: eligible.length, consumed, confirmation };
  }
  function previewCombination(instanceId) {
    const active = session.slots(), stored = repository();
    const item = [...active, ...stored].find(entry => uid(entry) === instanceId);
    const rule = window.DataByteProgressionData?.ownedUpgradeFor?.(item?.id)?.combination;
    return rule ? combinationPlan(instanceId, active, stored, rule) : { ok: false, reason: 'no-combination' };
  }
  // Persistence owner: revalidate the live rule and confirmation before any destructive write.
  function commitVersionUpgrade(instanceId, expectedSpeciesId, source, stage, confirmation) {
    const active = session.slots(), stored = repository();
    const matches = [...active, ...stored].filter(item => item && uid(item) === instanceId);
    if (matches.length !== 1 || matches[0].id !== expectedSpeciesId || !source?.id || !source.sprite) return { ok: false, reason: 'stale-upgrade' };
    const owner = window.DataByteProgressionData, roster = session.roster?.() || [];
    const branch = owner?.configurationBranchPlans?.(expectedSpeciesId, byteProgress(matches[0]), roster)?.find(plan => plan.nextId === source.id);
    const rule = owner?.ownedUpgradeFor?.(expectedSpeciesId);
    const material = owner?.materialRuleFor?.(expectedSpeciesId, roster);
    const canonicalSource = branch?.next || material?.next || roster.find(entry => entry.id === rule?.nextId);
    if (!canonicalSource?.sprite || source.id !== canonicalSource.id) return { ok: false, reason: 'stale-upgrade' };
    if (branch) {
      if (stage !== branch.targetStage || stageFor(matches[0]) !== branch.fromStage) return { ok: false, reason: 'stale-upgrade' };
      if (!branch.ok) return { ok: false, reason: branch.reason };
      if (confirmation !== owner.branchConfirmation(instanceId, branch)) return { ok: false, reason: 'stale-confirmation' };
    } else if (material) {
      if (stage !== material.targetStage || stageFor(matches[0]) !== material.fromStage) return { ok: false, reason: 'stale-upgrade' };
      const available = window.DataByteInventory?.count?.(material.materialId) || 0;
      if (available < material.quantity) return { ok: false, reason: 'requires-material' };
      if (confirmation !== owner.materialConfirmation(instanceId, material, available)) return { ok: false, reason: 'stale-confirmation' };
    } else if (source.id !== rule?.nextId || stage !== rule.from + 2 || rule.reason) return { ok: false, reason: 'stale-upgrade' };
    source = canonicalSource;
    const combination = !branch && !material && rule.combination ? combinationPlan(instanceId, active, stored, rule.combination) : null;
    if (combination && (!combination.ok || !confirmation || confirmation !== combination.confirmation)) return { ok: false, reason: combination.ok ? 'stale-confirmation' : combination.reason };
    const inventory = material ? window.DataByteInventory?.prepareMaterialConsumption?.(material.materialId, material.quantity) : null;
    if (material && !inventory) return { ok: false, reason: 'requires-material' };
    if (!combination && !branch && !material && confirmation != null) return { ok: false, reason: 'stale-confirmation' };
    if (!combination && !branch && !material && session.spriteProgress(matches[0]).xp < rule.required) return { ok: false, reason: 'requires-xp' };
    const item = matches[0], wasLead = starter() === instanceId || (starter() === expectedSpeciesId && uid(active[0]) === instanceId);
    const hpRatio = Number(item.maxHp) > 0 ? Math.max(0, Math.min(1, Number(item.hp || 0) / Number(item.maxHp))) : 1;
    const upgraded = normalizeInstance({ ...item, ...source, uid: item.uid, sprite: source.sprite.startsWith('./') ? source.sprite : './data/sprites/' + source.sprite,
      xp: item.xp, byteOrigins: item.byteOrigins, captureHp: item.captureHp, hp: item.hp, statOffsets: item.statOffsets, statRolls: item.statRolls, stats: item.stats, scanCode: session.scanCode(source.id),
      wildInstance: false, upgrade: stage, version: stage });
    upgraded.hp = Math.round(upgraded.maxHp * hpRatio);
    Object.assign(item, upgraded);
    if (combination || branch || material) {
      const consumedIds = new Set((combination?.consumed || []).map(entry => entry.uid));
      const journal = { version: 1, slots: active, repository: stored.filter(entry => !consumedIds.has(uid(entry))), starter: wasLead ? instanceId : null, ...(material ? { inventory } : {}) };
      try { localStorage.setItem(UPGRADE_JOURNAL, JSON.stringify(journal)); }
      catch { return { ok: false, reason: 'storage-unavailable' }; }
      try { recoverUpgrade(); }
      catch { return { ok: false, reason: 'upgrade-recovery-pending' }; }
    } else {
      save(active, stored);
      if (wasLead) localStorage.setItem('vl_three_battle_starter', instanceId);
    }
    if (material) window.dispatchEvent(new CustomEvent('databyte:inventory-updated'));
    if (wasLead) window.dispatchEvent(new CustomEvent('databyte:starter-updated', { detail: { id: upgraded.id, uid: instanceId } }));
    window.dispatchEvent(new CustomEvent('databyte:evolved', { detail: { from: instanceId, to: upgraded.id } }));
    window.dispatchEvent(new CustomEvent('databyte:party-updated'));
    return { ok: true, from: expectedSpeciesId, to: instanceId, speciesTo: upgraded.id, xp: upgraded.xp, upgrade: stage, ruleId: branch?.ruleId || material?.ruleId || rule?.combination?.ruleId || null, ...(material ? { consumedMaterial: { id: material.materialId, quantity: material.quantity } } : {}), consumed: combination?.consumed.map(entry => entry.uid) || [] };
  }
  function importSave(payload) {
    let data = payload;
    try { if (typeof payload === 'string') data = JSON.parse(payload); } catch { return { ok: false, reason: 'invalid-json' }; }
    if (!data || (data.version !== undefined && data.version !== 1) || !Array.isArray(data.party) || !Array.isArray(data.repository) || data.party.length > 5) return { ok: false, reason: 'invalid-save' };
    const valid = new Set(session.roster().map(item => item.id)), all = [...data.party, ...data.repository].filter(Boolean);
    if (all.some(item => typeof item !== 'object' || !valid.has(item.id) || (item.uid !== undefined && (typeof item.uid !== 'string' || !item.uid)))) return { ok: false, reason: 'invalid-instance' };
    const explicit = all.filter(item => item.uid).map(item => item.uid);
    if (new Set(explicit).size !== explicit.length) return { ok: false, reason: 'ambiguous-instance' };
    const profile = session.prepareProfileImport(data);
    if (!profile) return { ok: false, reason: 'invalid-profile' };
    if (data.inventory !== undefined && (!data.inventory || typeof data.inventory !== 'object' || Array.isArray(data.inventory))) return { ok: false, reason: 'invalid-inventory' };
    const used = new Set(explicit);
    const normalize = (list, prefix) => list.filter(Boolean).map((item, index) => {
      let id = item.uid;
      if (!id) { const base = item.id + '-' + prefix + '-' + (index + 1); id = base; let suffix = 1; while (used.has(id)) id = base + '-' + suffix++; used.add(id); }
      return normalizeInstance({ ...item, uid: id });
    });
    const active = normalize(data.party, 'import-party'), stored = normalize(data.repository, 'import-repo'), placement = Array(5).fill(null), placed = new Set();
    if (Array.isArray(data.slots)) for (let i = 0; i < 5; i++) {
      const slot = data.slots[i];
      if (!slot) continue;
      const match = active.find(item => item.uid === slot.uid && !placed.has(item.uid)) || (!slot.uid && active.find(item => item.id === slot.id && !placed.has(item.uid)));
      if (match) { placement[i] = match; placed.add(match.uid); }
    }
    for (const item of active) if (!placed.has(item.uid)) placement[placement.indexOf(null)] = item;
    const { item: lead } = resolveInstance(data.starter, placement, stored);
    if (lead && placement.includes(lead) && placement[0] !== lead) {
      const index = placement.indexOf(lead); [placement[0], placement[index]] = [placement[index], placement[0]];
    }
    save(placement, stored);
    session.commitProfileImport(profile);
    if (data.inventory !== undefined) window.DataByteInventory?.replace?.(data.inventory);
    publishLead(placement);
    for (const name of ['dex','coins','progression','inventory']) window.dispatchEvent(new CustomEvent('databyte:' + name + '-updated'));
    return { ok: true };
  }
  function resetInstances() { [UPGRADE_JOURNAL, PARTY_KEY, SLOTS_KEY, REPO_KEY, 'vl_three_battle_starter'].forEach(key => localStorage.removeItem(key)); }
  function reconcileProfile() {
    const active = slots(), occupied = new Set(active.filter(Boolean).map(uid)), stored = repository(), clean = stored.filter(item => !occupied.has(uid(item)));
    if (clean.length !== stored.length) save(active, clean);
  }
    session.party = party; session.repository = repository; session.slots = slots; session.starter = starter; session.setStarter = setStarter; session.setLead = setLead; session.updateHp = updateHp; session.addSpriteBytes = addSpriteBytes; session.addSpriteXp = addSpriteBytes; session.byteProgress = byteProgress; session.capture = capture; session.store = store; session.storeSlot = storeSlot; session.deploy = deploy; session.swapSlots = swapSlots; session.assignSlot = assignSlot; session.deleteInstance = deleteInstance; session.importSave = importSave; session.identity = uid; session.createInstanceStats = statsFor; session.createWildInstance = createWildInstance; session.refreshInstance = normalizeInstance; session.previewCombination = previewCombination; session.recoverVersionUpgrade = recoverUpgrade; session.commitVersionUpgrade = commitVersionUpgrade; session.recoverAll = recoverAll; session.resetInstances = resetInstances; session.findInstance = (id, includeRepository = true) => { const active = slots(), { item } = resolveInstance(id, active, repository()); return item && (includeRepository || active.includes(item)) ? item : null; }; session.__instanceStorage = true;
  recoverUpgrade();
  reconcileProfile();
})();
