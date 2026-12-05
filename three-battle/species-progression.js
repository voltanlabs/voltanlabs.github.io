(function () {
  const chains = [
    ['leovolt', 'leothor', 'leozues'],
    ['crabician', 'crabizard', 'crabzaster'],
    ['scorpyone', 'scorpytwo', 'scorpyus'],
    ['kindlekid', 'gaseousgoat', 'reactorram'],
    ['swimpig', 'diveswine', 'porkfloat'],
    ['coincalf', 'cash-cow', 'bankerbull'],
    ['crowupt', 'crowuption', 'crowtastrophe'],
    ['doughdawg', 'moneymutt', 'hundredhound'],
    ['primateicore', 'primateican', 'primateicon'],
    ['clockadile', 'aligatorithm', 'technogatorus'],
    ['fiscalfish', 'loanshark', 'afkwhale'],
    ['landline', 'octocable', 'fiberoptopus'],
    ['technoblin', 'technomoly', 'technareality'],
    ['pixelpup', 'wireframewolf', 'lupinfinity'],
    ['centaurcher', 'quiverandcolt', 'kernel-coltquiver'],
    ['aquobit', 'aquomid', 'aquomead'],
    ['leorust', 'leowreck', 'leoruin'],
    ['leonot', 'leonill', 'leonone'],
    ['cranurse', 'cradocter', 'crasurgen'],
    ['cralyric', 'crachorus', 'crasymphony'],
    ['scorpbegin', 'scorprocess', 'scorpyend']
  ];
  const stageBySpecies = {};
  chains.forEach(chain => chain.forEach((id, index) => { stageBySpecies[id] = index + 1; }));
  const timingByFamily = {
    early: new Set(['kindlekid', 'coincalf', 'pixelpup', 'aquobit', 'clockadile', 'fiscalfish']),
    standard: new Set(['leovolt', 'crabician', 'scorpyone', 'crowupt', 'doughdawg', 'landline', 'technoblin', 'leorust', 'leonot', 'cranurse', 'cralyric', 'scorpbegin']),
    late: new Set(['swimpig', 'primateicore', 'centaurcher']),
    endgame: new Set(['gem-n-eye'])
  };
  const evolutionLevels = { early: [22, 50], standard: [30, 65], late: [40, 78], endgame: [50, 88] };
  function familyTiming(id) {
    const match = Object.entries(timingByFamily).find(([, ids]) => ids.has(id));
    return match?.[0] || 'standard';
  }
  function evolutionLevelFor(id, from) { return evolutionLevels[familyTiming(id)]?.[from] || evolutionLevels.standard[from]; }
  function evolutionXpFor(id, from) { const level = evolutionLevelFor(id, from); return 50 * (level - 1) * level; }
  function chainFor(itemOrId) {
    const id = typeof itemOrId === 'string' ? itemOrId : itemOrId?.id;
    return chains.find(chain => chain.includes(id)) || null;
  }
  // V31 combination supersedes the old single-instance XP transition.
  // Keep the historical chain for wild ADMIN gating and existing stage bonuses.
  const combination = Object.freeze({ ruleId: 'landline-octocable', storedSpeciesId: 'landline', storedQuantity: 7 });
  // Provisional balancing fixtures only. Explicit activation AND production endpoints
  // are required; membership in the canonical draft registry never makes a sprite playable.
  const configurationBranches = Object.freeze([
    Object.freeze({ ruleId: 'chickandidate-rooster', sourceId: 'chickandidate', nextId: 'rockooster', configuration: 'Acoustic', minimumBytes: 5000, fromStage: 1, targetStage: 3, executionEnabled: false }),
    Object.freeze({ ruleId: 'chickandidate-hen', sourceId: 'chickandidate', nextId: 'hypehen', configuration: 'Spam', minimumBytes: 5000, fromStage: 1, targetStage: 3, executionEnabled: false })
  ]);
  const simultaneousPathEligibility = 'explicit-player-choice';
  function configurationBranchPlans(id, progress, roster) {
    if (!Array.isArray(roster)) return [];
    const endpoint = (speciesId, version) => {
      const matches = roster.filter(entry => entry.id === speciesId);
      const entry = matches[0];
      return matches.length === 1 && ['canon-roster', 'sheet-addition', 'playable'].includes(entry.status) && entry.version === version && typeof entry.sprite === 'string' && entry.sprite.length > 0 && !entry.sprite.includes('placeholder') ? entry : null;
    };
    return configurationBranches.filter(rule => rule.sourceId === id && rule.executionEnabled === true)
      .map(rule => {
        const current = endpoint(rule.sourceId, 'Kilobyte'), next = endpoint(rule.nextId, 'Gigabyte');
        if (!current || !next) return null;
        // Only the validated per-instance origin ledger counts, never total or unknown Bytes.
        const credited = progress?.origins?.[rule.configuration];
        const bytes = Number.isFinite(credited) && credited >= 0 ? credited : 0;
        return { ...rule, next, bytes, ok: bytes >= rule.minimumBytes, reason: bytes >= rule.minimumBytes ? null : 'requires-configuration-bytes' };
      }).filter(Boolean);
  }
  function branchConfirmation(instanceId, rule) {
    return JSON.stringify(['configuration-branch', instanceId, rule.sourceId, rule.ruleId, rule.nextId, rule.targetStage, rule.minimumBytes]);
  }
  function ownedUpgradeFor(id) {
    const chain = chainFor(id), from = chain?.indexOf(id) ?? -1;
    if (!chain || from < 0 || from >= chain.length - 1) return { reason: chain ? 'max-version' : 'no-evolution-data' };
    const nextId = chain[from + 1];
    if (id === 'landline' && nextId === 'octocable') return { from, nextId, combination };
    return { from, nextId, required: evolutionXpFor(chain[0], from), requiredLevel: evolutionLevelFor(chain[0], from) };
  }
  function stageFor(item) {
    if (Number(item?.version) >= 1) return Math.min(3, Number(item.version));
    return stageBySpecies[item?.id] || configurationBranches.find(rule => rule.executionEnabled && rule.nextId === item?.id)?.targetStage || 1;
  }
  function adminLevel(xp) {
    const value = Math.max(0, Number(xp) || 0);
    let level = 1;
    while (level < 100 && value >= 50 * level * (level + 1)) level += 1;
    return level;
  }
  function wildMinAdminLevel(item) {
    const chain = chainFor(item);
    const stage = stageFor(item);
    const branch = configurationBranches.find(rule => rule.executionEnabled && rule.nextId === item?.id);
    if (branch) return evolutionLevelFor(branch.sourceId, branch.targetStage - 2);
    if (!chain || stage <= 1) return 1;
    return evolutionLevelFor(chain[0], stage - 2) || 1;
  }
  function wildEligible(item, profileXp) {
    return adminLevel(profileXp) >= wildMinAdminLevel(item);
  }
  window.DataByteProgressionData = { chains, stageBySpecies, stageFor, adminLevel, timingByFamily, evolutionLevels, familyTiming, evolutionLevelFor, evolutionXpFor, chainFor, ownedUpgradeFor, configurationBranches, configurationBranchPlans, branchConfirmation, simultaneousPathEligibility, wildMinAdminLevel, wildEligible };
})();
