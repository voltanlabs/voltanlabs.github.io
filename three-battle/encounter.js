(function(){
  const arena=document.getElementById('arenaView');
  const encounter=document.getElementById('encounterView');
  if(!arena||!encounter)return;
  function spriteUrl(value){
    const sprite=String(value||'').trim();
    if(!sprite||/(^|\/)placeholder\.png(?:[?#].*)?$/i.test(sprite))return './data/sprites/placeholder.png';
    if(/^(?:\.\.\/|\.\/|\/|https?:\/\/|data:|blob:)/i.test(sprite))return sprite;
    return `./data/sprites/${sprite}`;
  }
  function renderDiscovery(){
    const name=document.getElementById('enemyName')?.textContent||'Wild Signal';
    const battleEnemy=window.DataByteBattle?.creatures?.enemy;
    const enemy= battleEnemy || window.DataByteSession?.roster().find(item=>item.name.toUpperCase()===name.toUpperCase());
    if(!enemy)return;
    encounter.querySelector('h2').textContent=enemy.name;
    encounter.querySelector('p').textContent=`A wild signal has entered the field. ${enemy.rarity||'Common'} signal · Scan code ${enemy.scanCode||window.DataByteDiscoveryCodes?.codeFor?.(enemy.id)||'unavailable'}.`;
    document.getElementById('encounterType').textContent=enemy.configurations?.length?enemy.configurations.join(' / '):enemy.alignment||'Wild Signal';
    document.getElementById('encounterRarity').textContent=enemy.rarity||'Common';
    document.getElementById('encounterAlignment').textContent=enemy.alignment||'Unknown';
    document.getElementById('encounterHp').textContent=`${Math.max(0,Number(enemy.hp??100))} / ${Math.max(1,Number(enemy.maxHp??100))}`;
    const battleState=window.DataByteBattle?.getState?.(),chance=window.DataByteBattle?.captureChance?.()??'—';
    document.getElementById('encounterDetail').textContent=`Configuration ${enemy.configurations?.join(' / ')||'Unassigned'} · ${enemy.description||enemy.lore||'Signal record pending.'} Download window ${chance}% · Signal stability ${battleState?.stability??100}%.`;
    const image=document.getElementById('enemyPreviewSprite');
    const owned=(window.DataByteSession?.party?.()||[]).concat(window.DataByteSession?.repository?.()||[]).some(item=>item.id===enemy.id);
    const hasSprite=Boolean(enemy.sprite)&&!/(^|\/)placeholder\.png(?:[?#].*)?$/i.test(String(enemy.sprite));
    image.src=spriteUrl(enemy.sprite);
    image.onerror=()=>{image.onerror=null;image.src='./data/sprites/placeholder.png';image.classList.add('is-placeholder')};
    image.alt=owned?enemy.name:'Unscanned DataByte';
    image.classList.toggle('is-pixelated',!owned);
    image.classList.toggle('is-placeholder',!hasSprite);
  }
  const observer=new MutationObserver(()=>{
    if(!arena.classList.contains('hidden')&&!encounter.dataset.seen){
      renderDiscovery();
      arena.classList.add('hidden'); document.getElementById('controlView')?.classList.add('hidden'); encounter.classList.remove('hidden'); encounter.dataset.seen='true';
    }
  });
  observer.observe(arena,{attributes:true,attributeFilter:['class']});
  window.addEventListener('databyte:encounter-ready',()=>{renderDiscovery();encounter.classList.remove('hidden');encounter.dataset.seen='true'});
  document.getElementById('battleBtn')?.addEventListener('click',()=>{if(!window.DataByteBattle?.enterBattle?.())return;encounter.classList.add('hidden');arena.classList.remove('hidden');document.getElementById('controlView').classList.remove('hidden');});
  function returnToScanner(){encounter.classList.add('hidden');encounter.dataset.seen='';arena.classList.add('hidden');document.getElementById('controlView')?.classList.add('hidden');const scanner=document.getElementById('scannerView');scanner.classList.remove('hidden');document.getElementById('scanBtn').disabled=false;document.getElementById('scanProgress').style.width='0%';document.getElementById('scannerStatus').textContent='No active signal locked. Start a scan to discover a DataByte.';}
  document.getElementById('captureBtn')?.addEventListener('click',()=>{const result=window.DataByteBattle?.showCapturePrompt?.('discovery');if(result?.ok)encounter.classList.add('hidden')});
})();
