(function () {
  // Presentation reads the composed encounter region, never hashes a species name.
  function sync(regionId) {
    const arena = document.getElementById('arenaView');
    const regions = window.DataByteRegions;
    const region = regions?.regions.find(item => item.id === regionId) || regions?.current();
    if (!arena || !region) return;
    arena.dataset.environment = region.environment;
    arena.setAttribute('aria-label', `Three dimensional battle arena · ${region.name.toUpperCase()}`);
  }
  window.DataByteEnvironment = { sync };
  window.addEventListener('DOMContentLoaded', () => sync());
})();
