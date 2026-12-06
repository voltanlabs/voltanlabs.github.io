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
  let pools = {};
  function rarity(region) {
    let roll = Math.random() * 100;
    for (const [name, weight] of rarityByRegion[region] || rarityByRegion.bay) {
      if ((roll -= weight) < 0) return name;
    }
    return 'Common';
  }
  function encounterLevel(region) {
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
    pools = Object.fromEntries(regionOrder.map(region => [region, []]));
    roster.forEach(sprite => {
      const region = assignRegion(sprite);
      pools[region].push(sprite);
    });
    if (window.DataByteRegions) window.DataByteRegions.speciesByRegion = { ...pools };
  }
  function pickEncounter(region, xp, playerId, currentId) {
    const progression = window.DataByteProgressionData;
    const eligible = (pools[region] || []).filter(sprite =>
      sprite.id !== playerId && progression.wildEligible(sprite, xp));
    const distinct = eligible.filter(sprite => sprite.id !== currentId);
    // Prefer a new species, but repeat an eligible regional signal if necessary.
    const available = distinct.length ? distinct : eligible;
    if (!available.length) return null;
    const weighted = available.map(sprite => ({ sprite, weight: stageWeights[progression.stageFor(sprite)] || 1 }));
    const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * total;
    return weighted.find(entry => (roll -= entry.weight) < 0)?.sprite || available[0];
  }
  function makeEncounter(selected, region, level) {
    const authored = Number(selected.runtime?.stability);
    const stability = Number.isFinite(authored) ? Math.max(100, authored) : 100;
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
  // Composition has no persistence, UI or global encounter-state side effects.
  // Both entry paths share region access, progression, metadata and level policy.
  function prepare({ playerId, currentId, code } = {}) {
    const regions = window.DataByteRegions, progression = window.DataByteProgressionData;
    const region = regions?.current?.();
    if (!region || !progression?.wildEligible || !window.DataByteDiscoveryCodes)
      return { ok: false, message: 'Encounter owners unavailable. Reload and retry.' };
    const xp = window.DataByteProgression?.xp?.() || 0;
    let selected;
    if (code) {
      const result = window.DataByteDiscoveryCodes.resolve(code);
      if (!result.ok) return result;
      const target = assignRegion(result.species);
      if (region.id !== target) {
        const name = regions.regions.find(item => item.id === target)?.name || target;
        return { ok: false, message: `This signal belongs to ${name}. Change region and retry, or clear the code.` };
      }
      selected = result.species;
    }
    if (!regions.access(region).allowed)
      return { ok: false, message: 'This region is locked. Meet its discovery and lead-level requirements first.' };
    if (selected && !progression.wildEligible(selected, xp))
      return { ok: false, message: `This signal requires ADMIN level ${progression.wildMinAdminLevel(selected)}. Clear the code or retry after leveling up.` };
    if (!selected) {
      buildPools();
      selected = pickEncounter(region.id, xp, playerId, currentId);
    }
    if (!selected) return { ok: false, message: 'No eligible wild signals in this region. Change your lead or region and retry.' };
    return { ok: true, encounter: makeEncounter(selected, region.id, encounterLevel(region.id)) };
  }
  function createEncounter(playerId, currentId) {
    return prepare({ playerId, currentId }).encounter || null;
  }
  function createCodeEncounter(code) {
    return prepare({ code });
  }
  buildPools();
  window.DataByteEncounters = Object.freeze({ owner: 'region-encounters.js', version: '2', prepare, createEncounter, createCodeEncounter });
  // Compatibility views delegate to the same owner, never wrap or reroll.
  const session = window.DataByteSession;
  session.createEncounter = createEncounter;
  session.createCodeEncounter = createCodeEncounter;
})();
