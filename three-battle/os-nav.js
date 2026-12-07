(function () {
  const app = document.getElementById('app');
  if (!app) return;

  const nav = document.createElement('nav');
  nav.className = 'os-nav';
  nav.innerHTML = '<button data-os="scanner">⌖<small>SCAN</small></button><button data-os="party">◈<small>PARTY</small></button><button data-os="dex">▣<small>DEX</small></button><button data-os="items">◈<small>ITEMS</small></button><button data-os="mission">★<small>MISSIONS</small></button>';
  document.body.appendChild(nav);

  const modal = document.createElement('div');
  modal.className = 'os-modal hidden';
  modal.innerHTML = '<div class="os-modal-card"><button class="os-close">CLOSE</button><div class="os-modal-body"></div></div>';
  document.body.appendChild(modal);

  const body = modal.querySelector('.os-modal-body');
  const screens = {starter:["starterView"],scanner:["scannerView"],discovery:["encounterView"],battle:["arenaView","controlView"]};
  let current = null;
  const footer = () => app.querySelector('footer');
  const restorePanels = () => [...body.children].forEach(panel => app.insertBefore(panel, footer()));

  function close() {
    restorePanels();
    modal.classList.add('hidden');
    body.replaceChildren();
  }

  function closeAuxiliary() {
    close();
    window.DataByteSwitchUI?.close();
    window.DataByteWorldMap?.close();
  }

  // Only this owner writes primary view visibility. Gameplay requests a route
  // after its transaction succeeds; this module never mutates battle state.
  function show(screen) {
    if (!Object.hasOwn(screens, screen)) return false;
    if (screen !== 'starter' && !window.DataByteSession?.starter?.()) return false;
    closeAuxiliary();
    document.body.classList.toggle('starter-active', screen === 'starter');
    for (const id of Object.values(screens).flat()) {
      document.getElementById(id).classList.toggle('hidden', !screens[screen].includes(id));
    }
    document.getElementById('scannerView').style.display = screen === 'scanner' ? 'block' : '';
    current = screen;
    return true;
  }
  window.DataByteScreen = Object.freeze({owner:'os-nav.js',version:1,show,current:()=>current,closeAuxiliary});
  show(window.DataByteSession?.starter?.() ? 'scanner' : 'starter');

  function showScanner() {
    window.DataByteBattle?.returnToScanner?.();
  }

  function open(id) {
    if (current === 'starter') return;
    if (id === 'scanner') return showScanner();
    if (!['party','dex','items','mission'].includes(id)) return;
    const source = document.getElementById(id + 'View');
    if (!source || document.getElementById('captureModal')?.classList.contains('is-open')) return;
    closeAuxiliary();
    body.appendChild(source);
    if(id==='items')window.DataByteInventory?.render?.();
    modal.classList.remove('hidden');
  }

  nav.onclick = event => {
    const button = event.target.closest('[data-os]');
    if (button) open(button.dataset.os);
  };
  modal.querySelector('.os-close').onclick = close;
})();
