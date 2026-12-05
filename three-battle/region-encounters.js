(function () {
  const rarityByRegion = {
    grove: [['Common', 65], ['Uncommon', 28], ['Rare', 7]],
    rift: [['Common', 35], ['Uncommon', 40], ['Rare', 25]],
    cavern: [['Common', 25], ['Uncommon', 40], ['Rare', 35]],
    bay: [['Common', 45], ['Uncommon', 35], ['Rare', 20]]
  };
  const regionByConfiguration = {
    Voltricity: 'grove', Organic: 'grove', Torrent: 'bay', Aether: 'bay',
    Financial: 'bay', Analog: 'bay', Thermal: 'rift', Seismic: 'rift',
    Alloy: 'rift', Mystic: 'cavern', Spectral: 'cavern', Malware: 'rift',
    Spam: 'rift', Technoblin: 'rift'
  };
  const regionOrder = ['grove', 'rift', 'cavern', 'bay'];
  // Curated clean/stable signals that belong in Pristine Grove even when their
  // configuration is normally associated with another region.
  const pristineSpecies = new Set(['kindlekid', 'coincalf', 'clockadile', 'gem-n-eye', 'pixelpup', 'aquobit']);
  const levelBands = {
    grove: [1, 15],
    rift: [10, 35],
    cavern: [25, 60],
    bay: [45, 85]
  };
  const stageWeights = { 1: 50, 2: 30, 3: 20 };
  let regionBySpecies = {};
  let pools = {};
  function rarity(region) {
    let roll = Math.random() * 100;
    for (const [name, weight] of rarityByRegion[region] || rarityByRegion.bay) {
      if ((roll -= weight) < 0) return name;
    }
    return 'Common';
  }
  function encounterLevel(region, adminLevel) {
    const [minimum, maximum] = levelBands[region] || levelBands.grove;
    return minimum + Math.floor(Math.random() * (maximum - minimum + 1));
  }
  function assignRegion(sprite) {
    // Explicit audited production assignments keep regional access stable during metadata reconciliation.
    if (regionOrder.includes(sprite.encounterRegion)) return sprite.encounterRegion;
    if (pristineSpecies.has(sprite.id)) return 'grove';
    if (sprite.alignment === 'Pristine') return 'grove';
    if (sprite.alignment === 'Stained') return 'rift';
    if (sprite.alignment === 'Null') return 'cavern';
    for (const value of [sprite.primaryConfiguration, ...(sprite.configurations || [])]) {
      if (regionByConfiguration[value]) return regionByConfiguration[value];
    }
    return 'bay';
  }
  function buildPools() {
    const roster = window.DataByteSession?.roster?.() || [];
    regionBySpecies = {};
    pools = Object.fromEntries(regionOrder.map(region => [region, []]));
    roster.forEach(sprite => {
      const region = assignRegion(sprite);
      regionBySpecies[sprite.id] = region;
      pools[region].push(sprite);
    });
    if (window.DataByteRegions) window.DataByteRegions.speciesByRegion = { ...pools };
  }
  function pickEncounter(region, adminLevel, playerId, currentId) {
    const eligible = (pools[region] || []).filter(sprite => sprite.id !== playerId && sprite.id !== currentId);
    const unlocked = eligible.filter(sprite => window.DataByteProgressionData?.wildEligible?.(sprite, window.DataByteProgression?.xp?.() || 0) ?? ((window.DataByteProgressionData?.stageFor?.(sprite) || 1) === 1));
    const available = unlocked.length ? unlocked : eligible.filter(sprite => (window.DataByteProgressionData?.stageFor?.(sprite) || 1) === 1);
    if (!available.length) return null;
    const weighted = available.map(sprite => ({ sprite, weight: stageWeights[window.DataByteProgressionData?.stageFor?.(sprite) || 1] || 1 }));
    const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * total;
    return weighted.find(entry => (roll -= entry.weight) < 0)?.sprite || available[0];
  }
  function makeEncounter(selected, region, level) {
    const stability = Math.max(100, Number(selected.runtime?.stability) || 100);
    const scanCode = window.DataByteDiscoveryCodes?.codeFor?.(selected.id) || '';
    return {
      ...selected,
      captureChance: Number(selected.runtime?.captureChance) || undefined,
      maxStability: stability,
      stability,
      rarity: selected.rarity || rarity(region),
      region,
      evolutionStage: window.DataByteProgressionData?.stageFor?.(selected) || 1,
      level,
      scanCode
    };
  }
  function createCodeEncounter(code) {
    const result = window.DataByteDiscoveryCodes?.resolve(code);
    if (!result?.ok) return result || { ok: false, message: 'Discovery Code registry unavailable.' };
    const region = window.DataByteRegions?.current?.();
    const target = assignRegion(result.species);
    if (!region || region.id !== target) {
      const name = window.DataByteRegions?.regions?.find(item => item.id === target)?.name || target;
      return { ok: false, message: `This signal belongs to ${name}. Change region and retry, or clear the code.` };
    }
    if (!window.DataByteRegions?.access?.(region)?.allowed) return { ok: false, message: 'This region is locked. Meet its discovery and lead-level requirements first.' };
    const progression = window.DataByteProgressionData;
    const xp = window.DataByteProgression?.xp?.() || 0;
    if (!progression?.wildEligible?.(result.species, xp)) {
      const minimum = progression?.wildMinAdminLevel?.(result.species);
      return { ok: false, message: minimum ? `This signal requires ADMIN level ${minimum}. Clear the code or retry after leveling up.` : 'Species progression data unavailable.' };
    }
    const adminLevel = progression.adminLevel(xp);
    const encounter = makeEncounter(result.species, target, encounterLevel(target, adminLevel));
    return { ok: true, encounter };
  }
  function install() {
    const session = window.DataByteSession;
    if (!session || session.createCodeEncounter === createCodeEncounter) return;
    const original = session.createEncounter;
    buildPools();
    const wrapped = function (playerId, currentId) {
      const region = session.profileGet?.('vl_three_battle_region', 'grove') || 'grove';
      if (!pools[region]?.length) buildPools();
      const base = original(playerId, currentId);
      const adminLevel = window.DataByteProgressionData?.adminLevel?.(window.DataByteProgression?.xp?.() || 0) || window.__threeBattleAdminLevel || 1;
      const selected = pickEncounter(region, adminLevel, playerId, currentId) ||
        (window.DataByteSession?.roster?.() || []).find(sprite => sprite.id !== playerId && sprite.id !== currentId &&
          (window.DataByteProgressionData?.stageFor?.(sprite) || 1) === 1);
      const level = encounterLevel(region, adminLevel);
      window.__threeBattleEncounterLevel = level;
      const encounter = !selected ? { ...base, region, rarity: rarity(region), level } : makeEncounter(selected, region, level);
      window.__threeBattleEncounterCode = encounter.scanCode || '';
      return encounter;
    };
    wrapped.__regionAware = true;
    session.createEncounter = wrapped;
    session.createCodeEncounter = createCodeEncounter;
  }
  install();
  window.addEventListener('DOMContentLoaded', install);
})();
