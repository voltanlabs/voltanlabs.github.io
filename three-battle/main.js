import * as THREE from './vendor/three.module.js';
import { configurationMatchup, enemyDamage, enemyProfile, loadConfigurationChart, playerDamage } from './battle-rules.js?v=battle-balance-5';
import { chooseEnemyMove } from './battle-ai.js?v=battle-balance-2';
import { createBattleState } from './battle-state.js?v=turn-owner-1';
import { renderBattleView } from './battle-render.js?v=status-owner-1';
import { createSpriteAnimationCore, moveAnimation } from './sprite-animation.js?v=animation-core-1';
const animationCore=createSpriteAnimationCore({THREE});
loadConfigurationChart();
let loadedSprites=0;
const data=window.THREE_BATTLE_DATA||{moves:[],species:[]}; const starterKey=window.DataByteSession?.starter?.(); const starterRecord=window.DataByteSession?.findInstance?.(starterKey,false); const starterId=starterRecord?.id||starterKey; const starterAliases={kindlekid:{id:'kindlekid',name:'KindleKid',sprite:'placeholder.png',color:0xff9f43},coincalf:{id:'coincalf',name:'CoinCalf',sprite:'placeholder.png',color:0xffd166},gemneye:{id:'gemneye',name:'Gem-N-Eye',sprite:'gem-n-eye.png',color:0xc084fc},sixela:{id:'sixela',name:'6.ela',sprite:'6-ela.png',color:0x8bd450},pixelpup:{id:'pixelpup',name:'PixelPup',sprite:'placeholder.png',color:0x60a5fa},centaurcher:{id:'centaurcher',name:'Centaurcher',sprite:'placeholder.png',color:0xd97706},clockadile:{id:'clockadile',name:'Clockadile',sprite:'placeholder.png',color:0x84cc16},aquobit:{id:'aquobit',name:'AquoBit',sprite:'placeholder.png',color:0x22d3ee}}; const ps={...(data.species.find(s=>s.id===starterId)||starterAliases[starterId]||data.species[0]||{name:'Leovolt',sprite:'leovolt.png',color:0x45d8ff}),...(starterRecord||{})}; const es={id:'placeholder',name:'Unknown Signal',sprite:'placeholder.png',color:0xff6689}; const creatures={player:{...ps,sprite:starterRecord?.sprite||'./data/sprites/'+ps.sprite,hp:starterRecord?.hp??100,maxHp:starterRecord?.maxHp??100},enemy:{...es,sprite:'./data/sprites/'+es.sprite,hp:100,maxHp:100}};
window.DataByteBattle={canonicalLoop:true,getState:()=>state,useItem:consumeItemTurn,healPlayer:()=>consumeItemTurn('patch'),boost:()=>consumeItemTurn('boost'),repair:()=>consumeItemTurn('repair'),returnToScanner,partyEditable:()=>!state?.encounterReady,message(text){if(state){state.message=text;render()}}};
window.DataByteBattleAI={chooseEnemyMove};
window.addEventListener('databyte:starter-updated',event=>{const next=session?.party?.().find(item=>event.detail?.uid?item.uid===event.detail.uid:item.id===event.detail?.id);if(!next)return;if(state&&creatures.player.uid!==next.uid)Status.clear(state,'playerStatus');Object.assign(creatures.player,next,{sprite:next.sprite,hp:next.hp??100,maxHp:next.maxHp??100});$('playerName')?.replaceChildren(document.createTextNode(next.name.toUpperCase()));renderMoves();if(scene&&playerMesh&&playerMesh.userData.key!==fighterKey(next)){removeFighter(playerMesh);const source=data.species.find(s=>s.id===next.id)||next;playerMesh=makeFighter({...source,...next},-3);scene.add(playerMesh);resize();if(window.DataByteScreen?.current()==='battle')visual('player','encounter-in')}if(state){state.message=`${next.name} entered the battle.`;render()}});
const session=window.DataByteSession; const moveElements={'Signal Strike':'Signal','Volt Pounce':'Volt','Mirror Feint':'Mirror','Screen Guard':'Shield'}; const moveInteractions={'Signal Strike':{Pristine:0,Stained:0,Null:0},'Volt Pounce':{Pristine:2,Stained:0,Null:-1},'Mirror Feint':{Pristine:0,Stained:1,Null:1},'Screen Guard':{Pristine:2,Stained:0,Null:-1}}; let moves=[]; const mapMove=m=>({id:m.id,name:m.name,moveType:m.moveType||((Number(m.power)||0)>0?'attack':'defense'),configuration:m.configuration||'Unassigned',power:Number(m.power)||0,accuracy:m.accuracy,downloadEffect:m.downloadEffect,stabilityEffect:m.stabilityEffect||0,statusEffect:m.statusEffect||null,element:moveElements[m.name]||m.configuration||'Signal',alignmentInteractions:m.alignmentInteractions||moveInteractions[m.name]||{},copy:m.description}); function resolveMoves(id){const species=session?.roster?.().find(item=>item.id===id)||data.species.find(item=>item.id===id)||{};const raw=window.THREE_BATTLE_MOVE_FOR_SPECIES?.(id,species)||data.moves;return raw.map(mapMove).slice(0,4)} function renderMoves(){moves=resolveMoves(creatures.player.id);$('actions').innerHTML=moves.map((m,i)=>`<button class="action" data-move="${i}"><b>${m.name}</b><span><em class="move-config">${m.configuration}</em> ${m.copy} · ${m.power<0?'+'+(-m.power)+' HP':m.power+' DMG'}</span></button>`).join('')}
const $=id=>document.getElementById(id); let state, reset, act, scanTimer=null, scanHandoffTimer=null;
function currentPlayerRecord(){const active=session?.starter?.();return session?.findInstance?.(active,false)}
function currentPlayerHp(){const record=currentPlayerRecord();return Math.max(0,Math.min(Number(record?.maxHp??100),Number(record?.hp??100)))}
function persistPlayerHp(){const record=session?.findInstance?.(creatures.player.uid||session?.starter?.(),false);if(session?.updateHp&&record)session.updateHp(record.uid||record.id,creatures.player.hp)}
function runTurn(token, action){
  if(!state?.transaction.current(token))return false;
  try { return action() !== false; }
  catch(error){
    console.error('Battle transaction interrupted.',error);
    state.transaction.finish('interrupted',token);
    state.message='Battle interrupted. Return to the scanner before retrying.';
    render();showBattleResult('interrupted');return false;
  }
}
function queueEnemyResponse(token){
  const encounterState=state;
  render();
  return state.transaction.later(token,()=>{if(state===encounterState)canonicalEnemyTurn(token)},2*battleTurnDelay());
}
function consumeItemTurn(id){
  if(!['patch','boost','repair'].includes(id)||creatures.player.hp<=0)return false;
  const token=state?.transaction.begin('item');if(!token)return false;
  return runTurn(token,()=>{
    if(!window.DataByteInventory.use(id)){state.transaction.release(token);render();return false;}
    if(id==='boost'){
      window.DataByteDownload.addPressure(state,12);state.message=`Signal Boost raised capture pressure to ${state.capturePressure}%.`;
    }else{
      const before=creatures.player.hp;creatures.player.hp=Math.min(creatures.player.maxHp,creatures.player.hp+(id==='patch'?25:35));
      persistPlayerHp();state.message=`${creatures.player.name} recovered ${creatures.player.hp-before} HP.`;
    }
    if(!tickTurnEnd('playerStatus').defeated)queueEnemyResponse(token);
  });
}
let scene,camera,renderer,playerMesh,enemyMesh,clock={getElapsedTime:()=>Date.now()/1000},pulse=0;

function setup3D(){scene=new THREE.Scene();scene.fog=new THREE.Fog(0x061221,12,30);camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,5.8,14);camera.lookAt(0,.8,0);renderer=new THREE.WebGLRenderer({canvas:$('battleCanvas'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;scene.add(new THREE.HemisphereLight(0x9de8ff,0x06101c,2));const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(-5,8,8);scene.add(key);const floor=new THREE.Mesh(new THREE.CircleGeometry(7,64),new THREE.MeshStandardMaterial({color:0x092b40,metalness:.5,roughness:.45,transparent:true,opacity:.8}));floor.rotation.x=-Math.PI/2;floor.position.y=-.05;scene.add(floor);const ring=new THREE.Mesh(new THREE.TorusGeometry(4.5,.025,8,96),new THREE.MeshBasicMaterial({color:0x3bcfff}));ring.rotation.x=Math.PI/2;ring.position.y=.02;scene.add(ring);playerMesh=makeFighter(creatures.player,-3);enemyMesh=makeFighter(creatures.enemy,3);scene.add(playerMesh,enemyMesh);resize();window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(arenaView);requestAnimationFrame(loop)}
function fighterKey(data){return [data.uid||'',data.id,data.sprite].join('|')}
function makeFighter(data,x){const group=new THREE.Group();group.position.set(x,.55,0);const glow=new THREE.Mesh(new THREE.SphereGeometry(1.45,32,20),new THREE.MeshBasicMaterial({color:data.color,transparent:true,opacity:.06}));group.add(glow);const tex=new THREE.TextureLoader().load(data.sprite,()=>{loadedSprites+=1;if(loadedSprites>=2&&renderer)arenaView.classList.add('sprites-ready')});tex.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2.8),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));sprite.position.y=.08;sprite.position.z=1;if(x<0)sprite.scale.x=-1;sprite.renderOrder=10;sprite.material.depthTest=false;group.add(sprite);const halo=new THREE.Mesh(new THREE.TorusGeometry(1.48,.035,8,48),new THREE.MeshBasicMaterial({color:data.color,transparent:true,opacity:.75}));halo.rotation.x=Math.PI/2;halo.position.y=-.9;group.add(halo);group.userData={key:fighterKey(data),sprite,glow,halo,animation:animationCore.attach(data.id,sprite.material)};return group}
function removeFighter(mesh){mesh.userData.animation?.dispose();scene.remove(mesh);mesh.traverse(node=>{node.geometry?.dispose();if(node.material){node.material.map?.dispose();node.material.dispose()}})}
function visual(side,clip){try{(side==='player'?playerMesh:enemyMesh)?.userData.animation?.play(clip)}catch(error){console.warn('Animation cue ignored',error)}}
function resize(){const box=$('battleCanvas').getBoundingClientRect();if(!box.width||!box.height)return;renderer.setSize(box.width,box.height,false);camera.aspect=box.width/box.height;camera.updateProjectionMatrix();const fit=Math.min(1,Math.max(.58,box.width/560));if(playerMesh){playerMesh.scale.setScalar(fit);playerMesh.position.x=-3*fit}if(enemyMesh){enemyMesh.scale.setScalar(fit);enemyMesh.position.x=3*fit}}
function loop(){const t=clock.getElapsedTime();pulse=t;[playerMesh,enemyMesh].forEach((m,i)=>{m.position.y=.55+Math.sin(t*1.8+i)*.08;m.rotation.y=Math.sin(t*.55+i)*.08;m.userData.halo.rotation.z=t*(i?-.45:.45);if(window.DataByteScreen?.current()==='battle')m.userData.animation?.update(performance.now())});renderer.render(scene,camera);arenaView.classList.add('webgl-ready');requestAnimationFrame(loop)}
let render=()=>{};
function activateBattlePlayer(id){const record=session.party?.().find(item=>(item.uid||item.id)===id);if(!record)return false;const source=data.species.find(item=>item.id===record.id)||record;Object.assign(creatures.player,source,record,{sprite:record.sprite||'./data/sprites/'+source.sprite,hp:Math.max(0,Math.min(Number(record.maxHp??100),Number(record.hp??100))),maxHp:Number(record.maxHp??100),stats:record.stats||session.createInstanceStats?.(source)||source.stats||{attack:60,defense:60,speed:60}});renderMoves();if(scene&&playerMesh){removeFighter(playerMesh);playerMesh=makeFighter(creatures.player,-3);scene.add(playerMesh);resize()}return true}
function showBattleResult(kind='defeat'){window.DataByteScreen.closeAuxiliary();const modal=$('captureModal')||document.createElement('div');if(!modal.id){modal.id='captureModal';modal.className='capture-modal';document.body.appendChild(modal)}const encounterState=state,escaped=kind==='escaped',active=session.starter(),choices=session.party().filter(item=>(item.uid||item.id)!==active&&Number(item.hp??100)>0);if(kind==='defeat'&&choices.length){modal.innerHTML=`<div class="capture-card"><span class="eyebrow">SIGNAL LOST</span><h2>Deploy a replacement</h2><p>Your active DataByte fainted. Choose a healthy team member.</p><div class="switch-list">${choices.map(item=>`<button class="ghost" data-replace-key="${item.uid||item.id}">${item.name}<small>${item.hp??100} HP</small></button>`).join('')}</div></div>`;modal.classList.add('is-open');modal.querySelectorAll('[data-replace-key]').forEach(button=>button.addEventListener('click',()=>{const key=button.dataset.replaceKey,record=session.party().find(item=>(item.uid||item.id)===key);if(state!==encounterState||!record||Number(record.hp)<=0)return;const token=state.transaction.begin('replacement');if(!token)return;runTurn(token,()=>{if(!session.setStarter(key)){state.transaction.release(token);return}Status.clear(state,'playerStatus');state.transaction.resume(token);modal.classList.remove('is-open');state.message=`${creatures.player.name} entered the battle.`;render()})}));return}modal.innerHTML=`<div class="capture-card"><span class="eyebrow">${escaped?'SIGNAL LOST':'BATTLE OVER'}</span><h2>${kind==='interrupted'?'Battle interrupted':escaped?'Encounter escaped':'DataByte fainted'}</h2><p>${kind==='interrupted'?'Return to the scanner before trying a new encounter.':escaped?'The signal collapsed before it could be captured.':'Your full team needs Signal Reboot before another battle.'}</p><div class="outcome-actions"><button class="ghost" data-capture-close>RETURN TO SCANNER</button></div></div>`;modal.classList.add('is-open');modal.querySelector('[data-capture-close]')?.addEventListener('click',()=>{if(state===encounterState)returnToScanner()})}
const Status = window.DataByteStatusRuntime;
function playerAttackMultiplier(){return Status.attackMultiplier(state,'playerStatus')}
function enemyAttackMultiplier(){return Status.attackMultiplier(state,'enemyStatus')}
function playerIncomingMultiplier(){return Status.incomingMultiplier(state,'playerStatus')}
function enemyIncomingMultiplier(){return Status.incomingMultiplier(state,'enemyStatus')}
function playerSpeed(){return Status.speed(state,'playerStatus',creatures.player.stats?.speed)}
function enemySpeed(){return Status.speed(state,'enemyStatus',creatures.enemy.stats?.speed)}
function playerMoveAccuracy(move){return Status.accuracy(state,'playerStatus',move)}
function enemyMoveAccuracy(move){return Status.accuracy(state,'enemyStatus',move)}
function applyMoveEffects(move,actor){
  if(actor==='player'){
    const stability=Number(move.stabilityEffect)||0;
    if(stability)state.stability=Math.min(100,Math.max(0,Number(state.stability||0)+stability));
    const pressure=Number(move.downloadEffect)||0;
    if(pressure)window.DataByteDownload.addPressure(state,pressure);
  }
  const effect=Status.applyMove(state,actor,move.statusEffect);
  if(effect.applied)state.message += ' '+effect.message;
  return effect;
}
function tickTurnEnd(key){
  const creature=key==='playerStatus'?creatures.player:creatures.enemy;
  const tick=Status.advanceTurn(state,key,creature);
  if(tick.damage){
    state.message += ` ${creature.name} suffered ${tick.damage} ${tick.effects.join(' and ')} damage.`;
    if(key==='playerStatus')persistPlayerHp();
  }
  if(tick.defeated)key==='playerStatus'?battlePlayerFainted():battleEnemyFainted();
  return tick;
}
function battleTurnDelay(){return Math.max(750,1450-Math.max(playerSpeed(),enemySpeed())*4)}
function battleFeedback(move,defender,damage,critical){const matchup=configurationMatchup(move,defender?.configurations||defender?.primaryConfiguration||[]),effect=matchup.label==='NEUTRAL'?'':` · ${matchup.label}`;return `${move.name} for ${damage}${effect}${critical?' CRITICAL':''} damage.`}
function showRewardScreen(kind){
  if(!state||state.rewardGranted)return;
  const encounterState=state;
  const modal=$('captureModal');if(!modal)return;
  const captured=kind==='captured'&&state.captureSucceeded===true;
  const reward=window.DataByteBattleRewards?.summary?.(state,captured?'captured':'defeat');
  if(!reward){returnToScanner();return;}
  window.DataByteScreen.closeAuxiliary();state.rewardGranted=true;modal.classList.add('is-open');
  const baseXp=Number(reward.xp||0)-Number(reward.bonusXp||0),bonusXp=Number(reward.bonusXp||0);
  const itemNames={patch:'Repair Patch',repair:'Repair Pulse',boost:'Signal Boost'};
  const title=captured?`${reward.sourceName} downloaded`:'Signal secured';
  const profileCopy=(captured?`+${baseXp} base ADMIN XP and +${bonusXp} Download bonus ADMIN XP.`:`+${baseXp} ADMIN XP.`)+` +${reward.bytecoins||0} Bytecoins. ${reward.coins?'Bonus drop: +1 DataByteCoin.':'No DataByteCoin drop.'} Item found: ${itemNames[reward.item]||'Field Item'}.`;
  modal.innerHTML='<div class="capture-card"><span class="eyebrow">BATTLE REWARDS</span><h2></h2><p data-profile-reward></p><p data-byte-reward></p><button class="scan-button" data-capture-close>CONTINUE SCANNING</button></div>';
  modal.querySelector('h2').textContent=title;
  modal.querySelector('[data-profile-reward]').textContent=profileCopy+(reward.material?' Material found: '+reward.material.name+' ×'+reward.material.quantity+'.':'')+(captured?` Signal added to your ${state.captureLocation||'party'}.`:'');
  const shares=Object.entries(reward.byteOrigins||{}).map(([configuration,amount])=>`${amount} ${configuration}`);
  if(reward.unknownBytes>0)shares.push(`${reward.unknownBytes} unknown origin`);
  modal.querySelector('[data-byte-reward]').textContent=reward.spriteBytes>0?`+${reward.spriteBytes} Bytes to ${reward.leadName||'active DataByte'}${shares.length?` (${shares.join(' / ')})`:''}.`:'No individual sprite Bytes awarded.';
  modal.querySelector('[data-capture-close]')?.addEventListener('click',()=>{if(state===encounterState)returnToScanner()});
}
function showEscapeScreen(){if(!state)return;const encounterState=state;window.DataByteScreen.closeAuxiliary();const modal=$('captureModal')||document.createElement('div');if(!modal.id){modal.id='captureModal';modal.className='capture-modal';document.body.appendChild(modal)}modal.innerHTML=`<div class="capture-card"><span class="eyebrow">SIGNAL LOST</span><h2>${creatures.enemy.name} escaped</h2><p>The signal destabilized after repeated failed Downloads. Return to the scanner and try a new encounter.</p><button class="scan-button" data-capture-close>RETURN TO SCANNER</button></div>`;modal.classList.add('is-open');modal.querySelector('[data-capture-close]')?.addEventListener('click',()=>{if(state!==encounterState||!state.encounterReady)return;if(state.outcome==='victory'&&!state.rewardGranted)showRewardScreen('defeat');else returnToScanner()})}
function captureChance(){return window.DataByteDownload.chance(state,creatures.enemy)}
function saveParty(token){return window.DataByteDownload.attempt(state,creatures.player,creatures.enemy,session,token)}
function syncDownloadControl(){
  const button=$('captureBattleBtn');if(!button)return;
  const reason=window.DataByteDownload.eligibility(state,creatures.player,creatures.enemy,session);
  button.hidden=(session.coins?.()??0)<1;
  button.setAttribute('aria-hidden',String(button.hidden));
  button.disabled=Boolean(reason);
}
function stopActiveScan(){if(scanTimer){clearInterval(scanTimer);scanTimer=null}if(scanHandoffTimer){clearTimeout(scanHandoffTimer);scanHandoffTimer=null}$('scannerView')?.classList.remove('is-scanning');$('scanBtn').disabled=false;$('scanBtn').classList.remove('is-busy');$('scanBtn').textContent='START SCAN';$('scanProgress').style.width='0%'}
function returnToScanner(){visual('player','battle-ready');visual('enemy','battle-ready');window.DataByteDownload.cancel(state);$('arenaView')?.classList.remove('capture-active');stopActiveScan();$('battleOutcome')?.classList.add('hidden');$('captureModal')?.classList.remove('is-open');window.DataByteScreen.show(session.starter()?'scanner':'starter');$('scannerStatus').textContent='No active signal locked. Start a scan to discover a DataByte.'}
function showOutcome(){
  const encounterState=state, owner=window.DataByteDownload;
  const mode=state?.battleStarted||state?.outcome==='victory'?'battle':'discovery';
  const reason=owner.eligibility(state,creatures.player,creatures.enemy,session);
  if(reason&&reason!=='no-coins')return {ok:false,reason};
  const box=$('battleOutcome');if(!box)return {ok:false,reason:'view-unavailable'};
  box.classList.add('hidden');
  let modal=$('captureModal');
  if(!modal){modal=document.createElement('div');modal.id='captureModal';modal.className='capture-modal';document.body.appendChild(modal)}
  const current=()=>state===encounterState&&state.encounterReady;
  const finish=()=>{if(!current())return;if(state.outcome==='victory'&&!state.rewardGranted)showRewardScreen('defeat');else returnToScanner()};
  const open=(content)=>{
    window.DataByteScreen.closeAuxiliary();
    modal.innerHTML=content;
    modal.classList.add('is-open');
    modal.querySelector('[data-capture-close]')?.addEventListener('click',finish);
    modal.querySelector('[data-capture-resume]')?.addEventListener('click',()=>{if(!current())return;modal.classList.remove('is-open');render()});
  };
  function prompt(retry=false){
    if(!current())return;
    const balance=session.coins?.()??0, noCoins=balance<1;
    const label=retry?'DOWNLOAD FAILED':mode==='discovery'?'SIGNAL LOCKED':'SIGNAL DESTABILIZED';
    const earned=state.outcome==='victory'?window.DataByteBattleRewards?.summary?.(state):null;
    const copy=noCoins?(mode==='discovery'?'No DataByteCoins remain. You can still battle this signal for rewards.':state.outcome==='victory'?'No DataByteCoins remain. Claim your battle rewards.':'No DataByteCoins remain. You can still continue the battle.'):retry?'Try the Download again while the signal is unstable.':'Launch a DataByteCoin to attempt Download.';
    const id=retry?'captureRetryBtn':'captureWinBtn';
    const actions=noCoins?'':`<button id="${id}" class="scan-button">${retry?'TRY AGAIN':'DOWNLOAD SIGNAL'}</button>`;
    open(`<div class="capture-card"><span class="eyebrow">${label}</span><h2></h2><p>${copy}</p>${earned?`<p>Victory earned ${earned.bytecoins||0} Bytecoins. ${earned.coins?'Bonus: 1 DataByteCoin dropped.':'No DataByteCoin dropped.'}</p>`:''}<div class="outcome-actions">${actions}${state.outcome!=='victory'?`<button class="ghost" data-capture-resume>${mode==='discovery'?'RETURN TO DISCOVERY':'RESUME BATTLE'}</button>`:''}<button class="ghost" data-capture-close>${state.outcome==='victory'?'CLAIM REWARDS':'ABANDON SIGNAL'}</button></div><small class="capture-coin-balance">DataByteCoins available: ${balance}</small></div>`);
    modal.querySelector('h2').textContent=creatures.enemy.name+(retry?' broke free':'');
    const button=$(id);
    if(button)button.onclick=()=>{
      if(!current()||$(id)!==button)return;
      const reservation=owner.begin(state,creatures.player,creatures.enemy,session);
      if(!reservation.ok){if(reservation.reason==='no-coins')prompt(retry);return}
      button.disabled=true;button.textContent='DOWNLOADING';button.classList.add('is-busy');
      window.DataByteFeedback?.tone?.(retry?260:680,0.12);window.DataByteFeedback?.buzz?.([20,30,20]);
      modal.classList.remove('is-open');$('arenaView').classList.add('capture-active');render();
      state.transaction.later(reservation.token,()=>{
        if(!current())return;
        const result=saveParty(reservation.token);
        $('arenaView').classList.remove('capture-active');
        if(result.ok){
          visual('enemy','downloaded');
          state.message=`${creatures.enemy.name} joined your ${state.captureLocation}.`;
          render();showRewardScreen('captured');return;
        }
        if(result.reason==='signal-collapsed'){render();showEscapeScreen();return}
        if(result.reason==='signal-broke-free'){
          visual('enemy','breakout');
          state.message=`${creatures.enemy.name} broke free.`;
          if(mode==='battle'&&!state.over){
            const token=state.transaction.begin('retaliation');if(token)runTurn(token,()=>{if(!tickTurnEnd('playerStatus').defeated)queueEnemyResponse(token)});return;
          }
          prompt(true);render();return;
        }
        if(result.reason==='no-coins'){prompt(retry);render();return}
        open('<div class="capture-card"><span class="eyebrow">DOWNLOAD UNAVAILABLE</span><p>Unable to complete this Download. Return to the scanner before trying another signal.</p><button class="ghost" data-capture-close>CONTINUE SCANNING</button></div>');render();
      },650);
    };
  }
  prompt();return {ok:true};
}
function beginScan(){if(scanTimer||scanHandoffTimer)return;const codes=window.DataByteDiscoveryCodes,pending=codes?.pending?.();try{const result=reset(pending);if(result?.ok===false){scannerStatus.textContent=result.message;return}}catch(error){console.error('Could not prepare a new encounter.',error);stopActiveScan();scannerStatus.textContent='Signal reset failed. Choose a region again, then retry the scan.';return}const scanState=state;scannerView.classList.add('is-scanning');const button=scanBtn;const progress=scanProgress;button.disabled=true;button.classList.add('is-busy');button.textContent='SCANNING';let value=0;scanTimer=setInterval(()=>{if(state!==scanState)return;value+=20;progress.style.width=value+'%';scannerStatus.textContent=value<100?'Scanning signal layer '+value+'%':'Signal locked: discovery ready.';if(value>=100){clearInterval(scanTimer);scanTimer=null;scannerStatus.textContent='Signal locked. Opening discovery record...';scanHandoffTimer=setTimeout(()=>{if(state!==scanState||!state.transaction.ready())return;scanHandoffTimer=null;syncDownloadControl();session.markSeen?.(creatures.enemy);if(pending)codes.complete(pending,creatures.enemy.id);scannerView.classList.remove('is-scanning');window.DataByteScreen.show('discovery');window.dispatchEvent(new CustomEvent('databyte:encounter-ready'))},900)}},180)} function start(){window.addEventListener('databyte:party-updated',()=>{const active=session.starter(),lead=session.findInstance(active,false);if(lead){playerName.textContent=lead.name.toUpperCase();if(scene&&playerMesh&&playerMesh.userData.key!==fighterKey(lead)){removeFighter(playerMesh);const source=data.species.find(s=>s.id===lead.id)||lead;playerMesh=makeFighter({...source,...lead},-3);scene.add(playerMesh);resize()}}});$('scanBtn').addEventListener('click',beginScan);try{setup3D()}catch(error){console.warn('Three.js presentation unavailable; continuing with DOM battle UI.',error)}$('actions').innerHTML=moves.map((m,i)=>`<button class="action" data-move="${i}"><b>${m.name}</b><span>${m.copy} · ${m.power<0?'+'+(-m.power)+' HP':m.power+' DMG'}</span></button>`).join('');$('actions').addEventListener('click',e=>{const b=e.target.closest('.action');if(b)act(moves[Number(b.dataset.move)])});$('resetBtn').addEventListener('click',returnToScanner);const result=reset();if(!result.ok)scannerStatus.textContent=result.message}
render=()=>{for(const side of ['player','enemy']){const c=creatures[side],mesh=side==='player'?playerMesh:enemyMesh;mesh?.userData.animation?.setRest(c.hp>0&&c.hp/c.maxHp<=.25?'low-hp':'battle-ready')}renderBattleView({state,creatures,getElement:$,statusBadges:key=>Status.badges(state,key),moveAccuracy:index=>playerMoveAccuracy(moves[index])});syncDownloadControl()};reset=canonicalReset;act=canonicalBattleAct;window.DataByteBattle.creatures=creatures; start(); renderMoves(); window.DataByteBattle.captureChance=captureChance; window.DataByteBattle.showCapturePrompt=showOutcome; window.DataByteBattle.enterBattle=()=>{if(creatures.player.hp<=0||!state?.transaction.enter())return false;window.DataByteScreen.show('battle');visual('player','encounter-in');visual('enemy','encounter-in');render();return true};
$('captureBattleBtn')?.addEventListener('click',()=>showOutcome('battle'));
window.addEventListener('databyte:coins-updated',syncDownloadControl);
function battlePlayerFainted(){if(!state?.transaction.finish('defeat'))return;visual('player','faint');visual('enemy','victory');state.message += ' Your DataByte lost signal.';render();showBattleResult('defeat')}
function battleEnemyFainted(){if(!state?.transaction.finish('victory'))return;visual('enemy','faint');visual('player','victory');const reward=window.DataByteBattleRewards?.settleVictory?.(state)||{xp:0};state.message += ` ${creatures.enemy.name} dissolved into clean data. Victory! +${reward.xp||0} ADMIN XP and +${reward.bytecoins||0} Bytecoins secured.${reward.coins?' Bonus DataByteCoin dropped.':''}`;render();showOutcome()}
function canonicalEnemyTurn(token){if(!state?.transaction.current(token)||state.over)return false;return runTurn(token,()=>{const profile=enemyProfile(creatures.enemy.alignment),fallback=mapMove({id:'alignment-strike',name:profile.move,moveType:'attack',configuration:'Signal',power:Math.round((profile.min+profile.max)/2),accuracy:100,statusEffect:{id:profile.status,chance:Math.round(profile.glitch*100),durationTurns:2},description:'An alignment-driven signal strike.'}),move=chooseEnemyMove({enemy:creatures.enemy,moves:resolveMoves(creatures.enemy.id)})||fallback;if(Status.blocksAction(state,'enemyStatus')){state.message=`${creatures.enemy.name} is frozen and cannot act.`;if(tickTurnEnd('enemyStatus').defeated)return;state.transaction.release(token);render();return}const accuracy=enemyMoveAccuracy(move),hit=accuracy>=100||Math.random()*100<accuracy;visual('enemy',moveAnimation(move));if(move.power>0)visual('player',hit?'hit':'dodge');let attemptedAttack=false;if(!hit){state.message=`${creatures.enemy.name}'s ${move.name} missed.`}else if(move.power===0){const heal=Math.max(8,Math.round(creatures.enemy.maxHp*.12)),before=creatures.enemy.hp;creatures.enemy.hp=Math.min(creatures.enemy.maxHp,creatures.enemy.hp+heal);state.message=`${creatures.enemy.name} used ${move.name} and recovered ${creatures.enemy.hp-before} HP.`;applyMoveEffects(move,'enemy')}else{attemptedAttack=true;const enemyStats=creatures.enemy.stats||session.createInstanceStats?.(creatures.enemy)||{attack:60,defense:60,speed:60,crit:0},critical=Math.random()*100<Math.max(0,Number(enemyStats.crit)||0),damage=enemyDamage({raw:move.power,move:{...move,defenderAlignment:creatures.player.alignment,defenderConfigurations:creatures.player.configurations||creatures.player.primaryConfiguration||[]},attack:enemyStats.attack,defense:creatures.player.stats?.defense,attackerLevel:creatures.enemy.level,defenderLevel:creatures.player.level,incomingMultiplier:playerIncomingMultiplier(),attackMultiplier:enemyAttackMultiplier(),leak:Status.playerLeak(state),critical});creatures.player.hp=Math.max(0,creatures.player.hp-damage);persistPlayerHp();state.message=`${creatures.enemy.name} used ${battleFeedback(move,creatures.player,damage,critical)}`;if(creatures.player.hp>0)applyMoveEffects(move,'enemy')}const guarded=Status.consumePlayerGuard(state);state.stability=Math.max(0,state.stability-(attemptedAttack?(guarded?2:profile.drain):2));if(!state.stability){if(state.transaction.finish('escaped',token)){render();showEscapeScreen()}return}if(!creatures.player.hp){battlePlayerFainted();return}const tick=tickTurnEnd('enemyStatus');if(tick?.defeated)return;state.transaction.release(token);render()})}
function canonicalBattleAct(move){if(!move||creatures.player.hp<=0)return false;const token=state?.transaction.begin('move');if(!token)return false;return runTurn(token,()=>{if(Status.blocksAction(state,'playerStatus')){state.message=`${creatures.player.name} is frozen and cannot act.`;const tick=tickTurnEnd('playerStatus');if(tick?.defeated)return;window.DataByteDownload.addPressure(state,4);return queueEnemyResponse(token)}const accuracy=playerMoveAccuracy(move),hit=accuracy>=100||Math.random()*100<accuracy;visual('player',moveAnimation(move));if(move.power>0)visual('enemy',hit?'hit':'dodge');if(!hit){state.message=`${creatures.player.name}'s ${move.name} missed.`}else if(move.power===0){const heal=Math.max(8,Math.round(creatures.player.maxHp*.12)),before=creatures.player.hp;creatures.player.hp=Math.min(creatures.player.maxHp,creatures.player.hp+heal);persistPlayerHp();state.stability=Math.min(100,state.stability+8);state.message=`${creatures.player.name} used ${move.name} and recovered ${creatures.player.hp-before} HP.`;applyMoveEffects(move,'player')}else{const attack=Math.max(1,Number(creatures.player.stats?.attack)||60),defense=Math.max(1,Number(creatures.enemy.stats?.defense)||60),critChance=Math.max(0,Number(creatures.player.stats?.crit)||0),critical=Math.random()*100<critChance,damage=playerDamage({move:{...move,defenderAlignment:creatures.enemy.alignment,defenderConfigurations:creatures.enemy.configurations||creatures.enemy.primaryConfiguration||[]},attack,defense,attackerLevel:creatures.player.level,defenderLevel:creatures.enemy.level,attackMultiplier:playerAttackMultiplier(),incomingMultiplier:enemyIncomingMultiplier(),critical});creatures.enemy.hp=Math.max(0,creatures.enemy.hp-damage);state.stability=Math.min(100,state.stability+3);state.message=`${creatures.player.name} used ${battleFeedback(move,creatures.enemy,damage,critical)}`;if(creatures.enemy.hp>0)applyMoveEffects(move,'player')}if(!creatures.enemy.hp){battleEnemyFainted();return}const tick=tickTurnEnd('playerStatus');if(tick?.defeated)return;window.DataByteDownload.addPressure(state,4);queueEnemyResponse(token)})}
function canonicalReset(code){stopActiveScan();const active=session.starter();const lead=session.findInstance(active,false);const result=window.DataByteEncounters.prepare({code,playerId:lead?.id||creatures.player.id,currentId:creatures.enemy.id});if(!result.ok)return result;const next=result.encounter;const wild=session.createWildInstance(next);window.DataByteDownload.cancel(state);$('arenaView')?.classList.remove('capture-active');if(active)activateBattlePlayer(active);const maxStability=next.maxStability;creatures.enemy={...next,...wild,name:/pending/i.test(next.name||'')?'Unknown Signal':next.name,sprite:'./data/sprites/'+next.sprite};if(scene&&enemyMesh){removeFighter(enemyMesh);enemyMesh=makeFighter(creatures.enemy,3);scene.add(enemyMesh);resize()}$('enemyName').textContent=creatures.enemy.name.toUpperCase();$('playerName').textContent=creatures.player.name.toUpperCase();creatures.player.hp=currentPlayerHp();const outcome=$('battleOutcome');if(outcome)outcome.classList.add('hidden');state=createBattleState({maxStability,message:`A wild ${creatures.enemy.name} entered the arena.`});state.rewardEnemy=Object.freeze({id:creatures.enemy.id,name:creatures.enemy.name,level:next.level,rarity:creatures.enemy.rarity,version:creatures.enemy.version,evolutionStage:creatures.enemy.evolutionStage});window.DataByteEnvironment.sync(next.region);window.DataByteBattleLevels.sync();render();return {ok:true};}
function canonicalSwitchTurn(key,expectedState){if(state!==expectedState||!key||key===session.starter())return false;const record=session.party().find(item=>(item.uid||item.id)===key);if(!record||Number(record.hp)<=0)return false;const token=state?.transaction.begin('switch');if(!token)return false;return runTurn(token,()=>{if(!session.setStarter(key)){state.transaction.release(token);render();return false}Status.clear(state,'playerStatus');state.message=`${creatures.player.name} entered the battle.`;queueEnemyResponse(token)})}
window.DataByteBattle.switchTurn=canonicalSwitchTurn;
window.addEventListener('databyte:region-updated',()=>{returnToScanner();try{const result=canonicalReset();if(!result.ok){$('scannerStatus').textContent=result.message;return}$('scannerStatus').textContent=`Region synchronized: ${window.DataByteRegions?.current?.().name||'new zone'}. Start a scan when ready.`}catch(error){console.error('Could not synchronize region encounter.',error);$('scannerStatus').textContent='Region changed, but the encounter could not reset. Select the region again and retry.'}});
function guardZeroHpScan(event){if(currentPlayerHp()>0)return;event.preventDefault();event.stopImmediatePropagation();$('scannerStatus').textContent='Your active DataByte has no signal. Use SIGNAL REBOOT before scanning.';$('scanBtn').disabled=false;const reboot=$('signalRebootBtn');if(reboot){reboot.classList.remove('reboot-attention');void reboot.offsetWidth;reboot.classList.add('reboot-attention');setTimeout(()=>reboot.classList.remove('reboot-attention'),1800)}}
$('scanBtn')?.addEventListener('click',guardZeroHpScan,true);
renderMoves=()=>{moves=resolveMoves(creatures.player.id);$('actions').innerHTML=moves.map((m,i)=>`<button class="action" data-move="${i}"><b>${m.name}</b><span><em class="move-config">${m.configuration}</em> ${m.copy} · ${m.power<0?'+'+(-m.power)+' HP':m.power+' DMG'} · ACC <span data-move-accuracy="${i}">${Math.round(playerMoveAccuracy(m))}%</span></span></button>`).join('')};
renderMoves();
window.addEventListener('databyte:party-updated',()=>{
  const active=session?.starter?.();
  const next=session?.findInstance?.(active,false);
  if(!next)return;
  Object.assign(creatures.player,next,{hp:Math.max(0,Math.min(Number(next.maxHp??100),Number(next.hp??100))),maxHp:Number(next.maxHp??100)});
  renderMoves();
  if(state)render();
});

