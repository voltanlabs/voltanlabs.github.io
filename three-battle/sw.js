const CACHE = 'databyte-three-release-106';
const CORE = [
  './sprite-animation.js?v=animation-core-1', './data/animation-registry.json', '../assets/spritesheets/leovolt-gameplay/Leovolt_Gameplay_Atlas.json', '../assets/spritesheets/leovolt-gameplay/Leovolt_Gameplay_Atlas.png', '../assets/spritesheets/leovolt-gameplay/Leovolt_Gameplay_FX.png', '../assets/spritesheets/leothor-gameplay/Leothor_Gameplay_Atlas.json', '../assets/spritesheets/leothor-gameplay/Leothor_Gameplay_Atlas.png', '../assets/spritesheets/leothor-gameplay/Leothor_Gameplay_FX.png', '../assets/spritesheets/leozeus-gameplay/Leozeus_Gameplay_Atlas.json', '../assets/spritesheets/leozeus-gameplay/Leozeus_Gameplay_Atlas.png', '../assets/spritesheets/leozeus-gameplay/Leozeus_Gameplay_FX.png',
  './data/sprites/leovolt.png', './data/sprites/leothor.png', './data/sprites/leozues.png',
  './starter.js?v=startup-ready-1',
  './', './index.html', './styles.css', './styles.css?v=status-badges-1', './scanner-effect.js?v=particle-portal-10', './status-tooltips.css?v=status-tooltips-1', './manifest.json',
  './data/runtime-data.js', './data/species.json', './data/species.json?v=v28-species-stats-1', './data/moves.json', './data/moves.json?v=moves-catalog-1', './data/type-chart.generated.js',
  './vendor/three.module.js', './vendor/three.core.js', './battle-rules.js?v=battle-balance-5', '../studio/databytesprites/type-chart.json', './battle-state.js?v=turn-owner-1', './battle-render.js?v=status-owner-1',
  './status-effects.js?v=status-owner-1', './authored-moves.js?v=authored-family-moves-2', './move-catalog.js?v=version-move-eligibility-1', './battle-ai.js?v=battle-balance-2', './roster-loader.js?v=v28-species-stats-1', './session.js?v=encounter-owner-1', './species-progression.js?v=version-stage-1', './instance-storage.js?v=storage-owner-1', './evolution-gate.js?v=material-upgrade-1', './progression.js?v=progression-balance-1', './inventory.js?v=turn-owner-1', './environment.js?v=encounter-owner-1', './combat-effects.js?v=combat-motion-3', './move-info.js?v=long-press-info-3',
  './feedback.js?v=download-owner-1', './capture-control.js?v=turn-owner-1', './battle-levels.js?v=encounter-owner-1', './battle-rewards.js?v=download-owner-1',
  './missions.js?v=profile-missions-1', './recovery.js?v=signal-reboot-3', './encounter.js?v=screen-owner-1', './dex-ui.js?v=dex-instance-count-1', './dex-details.js?v=v28-metadata-1', './regions.js?v=encounter-owner-1', './region-encounters.js?v=encounter-owner-1', './events.js?v=profile-events-1', './reward-history.js?v=material-upgrade-1', './world-map.js?v=screen-owner-1', './discovery-codes.js?v=permanent-species-codes-1', './slots-ui.js?v=turn-owner-1', './switch-ui.js?v=screen-owner-1', './os-nav.js?v=screen-owner-1', './save-tools.js?v=save-safety-1', './pwa.js?v=release-0.1.26', './main.js?v=animation-core-1'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const networkFirst = event.request.destination === 'document' || event.request.destination === 'script' || event.request.url.includes('/main.js');
  event.respondWith((networkFirst ? fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match(event.request)) : caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }))).catch(() => caches.match('./index.html')));
});
