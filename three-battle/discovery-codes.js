(function () {
  const KEY = 'vl_three_battle_discovery_codes';
  const PENDING = 'vl_three_battle_pending_code';
  // Permanent assignments seeded from V28. Never renumber or reuse a code,
  // even if the species is reordered, renamed, retired or not yet playable.
  const codesBySpecies = Object.freeze({
    'leovolt': 'VL-DB001',
    'leothor': 'VL-DB002',
    'leozues': 'VL-DB003',
    'crabician': 'VL-DB004',
    'crabizard': 'VL-DB005',
    'crabzaster': 'VL-DB006',
    'scorpyone': 'VL-DB007',
    'scorpytwo': 'VL-DB008',
    'scorpyus': 'VL-DB009',
    'kindlekid': 'VL-DB010',
    'gaseousgoat': 'VL-DB011',
    'reactorram': 'VL-DB012',
    'swimpig': 'VL-DB013',
    'diveswine': 'VL-DB014',
    'porkfloat': 'VL-DB015',
    'coincalf': 'VL-DB016',
    'cash-cow': 'VL-DB017',
    'bankerbull': 'VL-DB018',
    'crowupt': 'VL-DB019',
    'crowuption': 'VL-DB020',
    'crowtastrophe': 'VL-DB021',
    'doughdawg': 'VL-DB022',
    'moneymutt': 'VL-DB023',
    'hundredhound': 'VL-DB024',
    'primateicore': 'VL-DB025',
    'primateican': 'VL-DB026',
    'primateicon': 'VL-DB027',
    'clockadile': 'VL-DB028',
    'aligatorithm': 'VL-DB029',
    'technogatorus': 'VL-DB030',
    'fiscalfish': 'VL-DB031',
    'loanshark': 'VL-DB032',
    'afkwhale': 'VL-DB033',
    'prankcaller': 'VL-DB034',
    'keyboardwarrior': 'VL-DB035',
    'troll': 'VL-DB036',
    'landline': 'VL-DB037',
    'octocable': 'VL-DB038',
    'fiberoptopus': 'VL-DB039',
    'cassettekid': 'VL-DB040',
    'diskdaddy': 'VL-DB041',
    'technoblin': 'VL-DB042',
    'technomoly': 'VL-DB043',
    'technareality': 'VL-DB044',
    'glitchwyrm': 'VL-DB045',
    'screensavior': 'VL-DB046',
    'monitorman': 'VL-DB047',
    'displaydevil': 'VL-DB048',
    'mirrormaster': 'VL-DB049',
    'compressaur': 'VL-DB050',
    'pixelpigeon': 'VL-DB051',
    'binarybear': 'VL-DB052',
    'proxentity': 'VL-DB053',
    'proxsentience': 'VL-DB054',
    'gem-n-eye': 'VL-DB055',
    '6-ela': 'VL-DB056',
    'pixelpup': 'VL-DB057',
    'wireframewolf': 'VL-DB058',
    'lupinfinity': 'VL-DB059',
    'centaurcher': 'VL-DB060',
    'quiverandcolt': 'VL-DB061',
    'kernel-coltquiver': 'VL-DB062',
    'aquobit': 'VL-DB063',
    'aquomid': 'VL-DB064',
    'aquomead': 'VL-DB065',
    'nullbot': 'VL-DB066',
    'wifly': 'VL-DB067',
    'wikiwitch': 'VL-DB068',
    'byteviper': 'VL-DB069',
    'codebra': 'VL-DB070',
    'teraconda': 'VL-DB071',
    'printeger': 'VL-DB072',
    'gigraph': 'VL-DB073',
    'hdmmime': 'VL-DB074',
    'chickandidate': 'VL-DB075',
    'rockooster': 'VL-DB076',
    'hypehen': 'VL-DB077',
    'originowl': 'VL-DB078',
    'typeinktortoise': 'VL-DB079',
    'graphiend': 'VL-DB080',
    'motormouse': 'VL-DB081',
    'ratracer': 'VL-DB082',
    'wreckroadent': 'VL-DB083',
    'rawbyte': 'VL-DB084',
    'batterybunny': 'VL-DB085',
    'bloxen': 'VL-DB086',
    'courtfoal': 'VL-DB087',
    'equeenien': 'VL-DB088',
    'kingcolt': 'VL-DB089',
    'capricore': 'VL-DB090',
    'rampage': 'VL-DB091',
    'ibexabyte': 'VL-DB092',
    'scamra': 'VL-DB093',
    'scamcorder': 'VL-DB094',
    'the-scameraman': 'VL-DB095',
    'sweetsleet': 'VL-DB096',
    'icescream': 'VL-DB097',
    'frigidjinn': 'VL-DB098',
    'refrigidjinn': 'VL-DB099',
    'hyperboreant': 'VL-DB100',
    'snowskiito': 'VL-DB101',
    'laysirzard': 'VL-DB102',
    'blinkulb': 'VL-DB103',
    'bulblink': 'VL-DB104',
    'bulblight': 'VL-DB105',
    'satellamp': 'VL-DB106',
    'satellantern': 'VL-DB107',
    'satellighthouse': 'VL-DB108',
    'impyrewalrus': 'VL-DB109',
    'stopwatcher': 'VL-DB110',
    'timepeacemen': 'VL-DB111',
    'sizemolegraph': 'VL-DB112',
    'gatewaiter': 'VL-DB113',
    'scorpbegin': 'VL-DB114',
    'scorprocess': 'VL-DB115',
    'scorpyend': 'VL-DB116',
    'cranurse': 'VL-DB117',
    'cradocter': 'VL-DB118',
    'crasurgen': 'VL-DB119',
    'cralyric': 'VL-DB120',
    'crachorus': 'VL-DB121',
    'crasymphony': 'VL-DB122',
    'leorust': 'VL-DB123',
    'leowreck': 'VL-DB124',
    'leoruin': 'VL-DB125',
    'leonot': 'VL-DB126',
    'leonill': 'VL-DB127',
    'leonone': 'VL-DB128'
  });
  const speciesByCode = new Map(Object.entries(codesBySpecies).map(([id, code]) => [code, id]));
  function normalize(value) { return typeof value === 'string' ? value.trim().toUpperCase() : ''; }
  function codeFor(id) { return Object.hasOwn(codesBySpecies, id) ? codesBySpecies[id] : ''; }
  function read() { const codes = window.DataByteSession?.profileGet?.(KEY, []); return Array.isArray(codes) ? codes : []; }
  function pending() { return normalize(window.DataByteSession?.profileGet?.(PENDING, '')); }
  function resolve(value) {
    const code = normalize(value);
    const id = speciesByCode.get(code);
    if (!id) return { ok: false, message: 'Unknown permanent Discovery Code. Use a code from a scanned species record (e.g. VL-DB001).' };
    const species = window.DataByteSession?.roster?.().find(item => item.id === id);
    if (!species) {
      return { ok: false, message: 'This species is registered but not currently available to scan.' };
    }
    return { ok: true, code, species };
  }
  function queue(value) {
    const result = resolve(value);
    if (result.ok) window.DataByteSession.profileSet(PENDING, result.code);
    return result;
  }
  function clear() { window.DataByteSession?.profileRemove?.(PENDING); }
  function complete(value, speciesId) {
    const code = normalize(value);
    if (!code || code !== codeFor(speciesId)) return false;
    const codes = read();
    if (!codes.includes(code)) window.DataByteSession.profileSet(KEY, [...codes, code]);
    if (pending() === code) {
      clear();
      const input = document.getElementById('discoveryCode');
      if (input && normalize(input.value) === code) input.value = '';
    }
    return true;
  }
  function discover() {
    const input = document.getElementById('discoveryCode');
    const status = document.getElementById('scannerStatus');
    if (document.getElementById('scannerView')?.classList.contains('is-scanning')) return;
    const result = queue(input?.value);
    if (status) status.textContent = result.ok ? `Code ${result.code} queued. Start a scan in its eligible region.` : result.message + (pending() ? ` Previous code ${pending()} is still queued; clear it or enter a valid code.` : '');
  }
  function install() {
    const scanner = document.getElementById('scannerView'); if (!scanner || document.getElementById('discoveryCode')) return;
    const row = document.createElement('div'); row.className = 'discovery-code-row';
    row.innerHTML = '<input id="discoveryCode" class="discovery-code" placeholder="VL-DB001" maxlength="15" aria-label="Discovery code"><button id="discoverCodeBtn" class="ghost" type="button">DISCOVER CODE</button><button id="clearDiscoveryCodeBtn" class="ghost" type="button" aria-label="Clear queued Discovery Code">CLEAR</button>';
    (scanner.querySelector('#scannerTools') || scanner).appendChild(row);
    const input = document.getElementById('discoveryCode');
    input.value = pending();
    input.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); discover(); } });
    document.getElementById('discoverCodeBtn').onclick = discover;
    document.getElementById('clearDiscoveryCodeBtn').onclick = () => {
      if (scanner.classList.contains('is-scanning')) return;
      clear(); input.value = '';
      const status = document.getElementById('scannerStatus');
      if (status) status.textContent = 'Discovery Code cleared. Start a regular scan.';
    };
  }
  window.DataByteDiscoveryCodes = { owner: 'discovery-codes.js', version: '2', read, discover, codeFor, resolve, queue, pending, clear, complete };
  install(); window.addEventListener('DOMContentLoaded', install);
})();
