import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import vm from 'node:vm';
import {validateRoster} from '../scripts/species-roster-contract.mjs';
import {spawnSync} from 'node:child_process';
const root=resolve('three-battle');
const read=p=>readFileSync(p,'utf8');
const html=read(resolve(root,'index.html'));
const entries=[...html.matchAll(/<script\b[^>]*src=["'](\.\/[^"']+)["'][^>]*>/g)].map(m=>m[1]);
const clean=s=>s.split(/[?#]/)[0];
const graph=new Map();
function visit(file){
 if(graph.has(file))return;
 assert.ok(existsSync(file)&&statSync(file).isFile(),'Missing '+file);
 const source=read(file);
 const deps=[...source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["'](\.{1,2}\/[^"']+)["']/g)].map(m=>resolve(dirname(file),clean(m[1])));
 graph.set(file,deps);
 for(const dep of deps)visit(dep);
}
test('HTML entry scripts and static relative imports exist and parse',()=>{
 assert.ok(entries.length>0);
 assert.equal(new Set(entries.map(clean)).size,entries.length);
 for(const entry of entries)visit(resolve(root,clean(entry)));
 for(const file of graph.keys()){
  const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:read(file),encoding:'utf8'});
  assert.equal(result.status,0,file+' '+result.stderr);
 }
 console.log('Dependency graph: '+graph.size+' scripts, '+[...graph.values()].flat().length+' import edges');
});
test('canonical species IDs are unique and sprite files exist',()=>{
 const {species,counts}=JSON.parse(read(resolve(root,'data/species.json')));
 assert.equal(species.length,counts.species);
 assert.equal(new Set(species.map(s=>s.id)).size,species.length);
 for(const s of species)assert.ok(existsSync(resolve(root,'data/sprites',s.sprite)),s.id+' missing '+s.sprite);
});
test('service worker precache paths exist',()=>{
 const source=read(resolve(root,'sw.js'));
 const core=source.match(/const CORE\s*=\s*\[([\s\S]*?)\];/);
 assert.ok(core);
 for(const m of core[1].matchAll(/['"]([^'"]+)['"]/g))assert.ok(existsSync(resolve(root,clean(m[1]))),m[1]);
});
test('service worker precaches exact HTML entry and roster request URLs',()=>{
 const source=read(resolve(root,'sw.js'));
 const core=new Set([...source.match(/const CORE\s*=\s*\[([\s\S]*?)\];/)[1].matchAll(/['"]([^'"]+)['"]/g)].map(m=>m[1]));
 const styles=[...html.matchAll(/<link\b[^>]*href=["'](\.\/[^"']+\.css(?:\?[^"']*)?)["']/g)].map(m=>m[1]);
 const roster=read(resolve(root,'roster-loader.js'));
 const requests=[...roster.matchAll(/\.open\(['"]GET['"],\s*['"]([^'"]+)['"]/g)].map(m=>m[1]);
 assert.equal(requests.length,2);
 for(const url of [...entries,...styles,...requests])assert.ok(core.has(url),'Missing exact precache URL: '+url);
 const pwa=read(resolve(root,'pwa.js'));
 const release=pwa.match(/const VERSION = '([^']+)'/)[1];
 assert.ok(entries.includes('./pwa.js?v=release-'+release));
 assert.ok(pwa.includes('./sw.js?v=release-'+release));
});
test('victory and capture rewards settle once and target the original active UID and source',()=>{
 const calls={xp:0,coins:0,bytecoins:0,items:0,instance:[]};let active='second';
 const window={DataByteSession:{party:()=>[{id:'same',uid:'first'},{id:'same',uid:'second'}],starter:()=>active,
  addSpriteBytes:(id,xp,source)=>{calls.instance.push([id,xp,source]);return {ok:true,awardedOrigins:{Acoustic:xp},awardedUnknown:0}},
  addCoins:n=>calls.coins+=n,addBytecoins:n=>calls.bytecoins+=n},DataByteProgression:{addXp:n=>calls.xp+=n},DataByteInventory:{add:()=>calls.items++},dispatchEvent(){}};
 vm.runInNewContext(read(resolve(root,'battle-rewards.js')),{window,Math:Object.assign(Object.create(Math),{random:()=>0.05}),CustomEvent:class{}});
 const api=window.DataByteBattleRewards,state={enemy:{id:'crowupt',level:10,rarity:'Rare'},outcome:'victory'};
 assert.equal(api.summary(state),null);const v=api.settleVictory(state);api.settleVictory(state);assert.equal(api.summary(state).xp,v.xp);
 assert.equal(v.xp,45);
 assert.equal(api.settleCaptureBonus(state),null);
 assert.equal(api.settle({outcome:'defeat'},'defeat'),null);
 assert.equal(api.settle({enemy:{id:'crowupt'},captureSucceeded:false},'captured'),null);
 active='first';state.enemy={id:'leovolt',level:90};state.captureSucceeded=true;
 const c=api.settleCaptureBonus(state);api.settleCaptureBonus(state);
 assert.equal(calls.coins,1);assert.equal(calls.bytecoins,22);assert.equal(calls.items,1);
 assert.equal(c.xp,Math.max(5,Math.round(v.xp*.25)));
 assert.equal(calls.xp,v.xp+c.xp);
 assert.deepEqual(calls.instance,[['second',v.xp,'crowupt'],['second',c.xp,'crowupt']]);
 assert.equal(api.summary(state,'captured').spriteBytes,v.xp+c.xp);assert.equal(api.settle(state,'captured').spriteBytes,v.xp+c.xp);
 assert.equal(api.settle(state,'captured').byteOrigins.Acoustic,v.xp+c.xp);
 assert.equal(calls.instance.length,2);
});

test('public Data Discovery entry forwards to production without retired bootstrap',()=>{
 const legacy=read(resolve('databyte-discovery.html'));
 assert.match(legacy,/three-battle\/index\.html\?from=legacy-discovery/);
 assert.doesNotMatch(legacy,/dd-app-bootstrap\.js|dd-runtime-bundle\.js/);
 assert.ok(entries.some(entry=>clean(entry)==='./main.js'));
});

test('permanent Discovery Codes map the V28 registry and all production species without activating drafts',()=>{
 const draft=JSON.parse(read(resolve('studio/databytesprites/species-registry.v28.json'))).species;
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window}=codeRuntime(live);
 const codes=window.DataByteDiscoveryCodes;
 assert.equal(draft.length,128);
 assert.equal(new Set(draft.map(s=>codes.codeFor(s.id))).size,draft.length);
 for(const s of draft)assert.equal(codes.codeFor(s.id),'VL-DB'+s.dex);
 for(const s of live)assert.equal(codes.resolve(codes.codeFor(s.id)).species.id,s.id);
 for(const s of draft.filter(d=>!live.some(l=>l.id===d.id)))assert.equal(codes.resolve(codes.codeFor(s.id)).ok,false);
 assert.equal(codes.resolve('VL-SIGNAL7').ok,false);
 assert.equal(codes.resolve('VL-DB999').ok,false);
 assert.equal(codes.codeFor('constructor'),'');
});
function codeRuntime(species){
 const local=new Map(),listeners={};
 const localStorage={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)};
 const window={THREE_BATTLE_DATA:{species},DataByteProgression:{xp:()=>Number(localStorage.getItem('test-xp'))||0},addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn),dispatchEvent(){}};
 const context=vm.createContext({window,localStorage,document:{getElementById:()=>null,addEventListener(){}},CustomEvent:class{}});
 for(const file of ['session.js','species-progression.js','regions.js','region-encounters.js','discovery-codes.js'])vm.runInContext(read(resolve(root,file)),context);
 for(const fn of listeners.DOMContentLoaded||[])fn();
 return {window,localStorage,context};
}
test('queued code resolves exact species, never hashes or substitutes, and respects region and ADMIN gates',()=>{
 const species=[
  {id:'leovolt',name:'Leovolt',sprite:'leovolt.png',alignment:'Pristine',runtime:{captureChance:18,stability:150}},
  {id:'leothor',name:'Leothor',sprite:'leothor.png',alignment:'Pristine',version:2},
  {id:'kindlekid',name:'Kindlekid',sprite:'kindlekid.png',alignment:'Pristine',runtime:{captureChance:75,stability:80}},
  {id:'scorpyone',name:'Scorpyone',sprite:'scorpyone.png',alignment:'Stained'}
 ];
 const {window,localStorage}=codeRuntime(species),session=window.DataByteSession,codes=window.DataByteDiscoveryCodes;
 assert.equal(codes.queue(' vl-db001 ').ok,true);
 assert.equal(localStorage.getItem('vl_three_battle_pending_code'),'"VL-DB001"');
 assert.equal(codes.read().length,0);
 for(let i=0;i<20;i++){
  const random=session.createEncounter('leovolt','leothor');
  assert.equal(random.id,'kindlekid');assert.equal(random.scanCode,'VL-DB010');assert.equal(random.captureChance,75);assert.equal(random.stability,100);
  assert.equal(codes.pending(),'VL-DB001');
  const result=session.createCodeEncounter(codes.pending());
  assert.equal(result.ok,true);assert.equal(result.encounter.id,'leovolt');assert.equal(result.encounter.scanCode,'VL-DB001');
  assert.equal(result.encounter.captureChance,18);assert.equal(result.encounter.maxStability,150);
  assert.ok(result.encounter.level>=1&&result.encounter.level<=15);
 }
 assert.equal(codes.complete('VL-DB001','kindlekid'),false);
 assert.equal(codes.pending(),'VL-DB001');
 session.markSeen(session.createCodeEncounter(codes.pending()).encounter);
 assert.equal(session.dex()[0].scanCode,'VL-DB001');
 assert.equal(codes.complete('VL-DB001','leovolt'),true);
 assert.equal(codes.pending(),'');assert.equal(codes.read().join(','),'VL-DB001');
 assert.equal(codes.queue('VL-DB001').ok,true);assert.equal(session.createCodeEncounter(codes.pending()).encounter.id,'leovolt');
 codes.complete('VL-DB001','leovolt');assert.equal(codes.read().length,1);
 assert.equal(codes.queue('VL-DB007').ok,true);
 assert.match(session.createCodeEncounter(codes.pending()).message,/Stained Rift/);
 session.profileSet('vl_three_battle_region','rift');
 assert.match(session.createCodeEncounter(codes.pending()).message,/region is locked/i);
 assert.equal(codes.pending(),'VL-DB007');
 session.profileSet('vl_three_battle_region','grove');
 assert.equal(codes.queue('VL-DB002').ok,true);
 assert.match(session.createCodeEncounter(codes.pending()).message,/ADMIN level 30/);
 localStorage.setItem('test-xp',String(50*29*30));
 assert.equal(session.createCodeEncounter(codes.pending()).encounter.id,'leothor');
 assert.equal(codes.pending(),'VL-DB002');
 codes.clear();assert.equal(codes.pending(),'');
 assert.equal(codes.queue('VL-DB999').ok,false);assert.equal(codes.pending(),'');
 // Reordering, extending or reducing the active roster cannot change a code's identity.
 species.reverse();species.push({id:'unregistered',sprite:'unregistered.png'});
 assert.equal(codes.resolve('VL-DB001').species.id,'leovolt');
 species.splice(species.findIndex(s=>s.id==='leovolt'),1);
 assert.equal(codes.resolve('VL-DB001').ok,false);
});

test('scanner redeems only at completed handoff, and cancellation preserves the pending code',()=>{
 const species=[{id:'leovolt',name:'Leovolt',sprite:'leovolt.png',alignment:'Pristine'}];
 const {window,context}=codeRuntime(species),session=window.DataByteSession,codes=window.DataByteDiscoveryCodes;
 window.DataByteScreen={show(){return true}};
 const element=()=>({classList:{add(){},remove(){}},style:{},dataset:{}});
 const elements={scanBtn:element(),scanProgress:element(),scannerView:element(),scannerStatus:element(),arenaView:element(),controlView:element(),encounterView:element()};
 const $=id=>elements[id];
 let interval,handoff;
 Object.assign(context,{...elements,$,session,state:createBattleState(),syncDownloadControl(){},creatures:{enemy:{}},scanTimer:null,scanHandoffTimer:null,
  reset:code=>{const r=session.createCodeEncounter(code);if(!r.ok)return r;context.creatures.enemy=r.encounter;context.state=createBattleState();},
  setInterval:fn=>{interval=fn;return 1},clearInterval:()=>{interval=null},
  setTimeout:fn=>{handoff=fn;return 2},clearTimeout:()=>{handoff=null}
 });
 const main=read(resolve(root,'main.js'));
 vm.runInContext(main.slice(main.indexOf('function stopActiveScan()'),main.indexOf('function start(){')),context);
 codes.queue('VL-DB001');
 vm.runInContext('beginScan()',context);
 assert.equal(codes.pending(),'VL-DB001');assert.equal(session.seen().length,0);
 for(let i=0;i<5;i++)interval();
 assert.equal(codes.pending(),'VL-DB001');assert.ok(handoff);
 vm.runInContext('stopActiveScan()',context);
 assert.equal(handoff,null);assert.equal(codes.pending(),'VL-DB001');assert.equal(session.seen().length,0);
 vm.runInContext('beginScan()',context);
 for(let i=0;i<5;i++)interval();
 handoff();
 assert.equal(codes.pending(),'');assert.equal(session.seen()[0],'leovolt');assert.equal(codes.read()[0],'VL-DB001');
 session.profileSet('vl_three_battle_pending_code','VL-OLD123');
 vm.runInContext('beginScan()',context);
 assert.match(elements.scannerStatus.textContent,/unknown permanent/i);
 assert.equal(interval,null);assert.equal(codes.pending(),'VL-OLD123');
});

test('V28 metadata agrees across playable and Studio projections without adding draft species',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))),studio=JSON.parse(read(resolve('studio/databytesprites/species.json')));
 const v28=JSON.parse(read(resolve('studio/databytesprites/species-registry.v28.json')));
 const canonical=new Map(v28.species.map(s=>[s.id,s])), projected=new Map(studio.species.map(s=>[s.id,s]));
 assert.equal(live.species.length,83);assert.equal(studio.species.length,83);
 assert.equal(new Set(live.species.map(s=>s.dex)).size,83);
 assert.equal(live.counts.assignedAlignments,82);assert.equal(live.counts.pendingAlignments,1);
 assert.equal(live.counts.assignedConfigurations,83);assert.equal(live.counts.pendingConfigurations,0);
 for(const species of live.species){
  const source=canonical.get(species.id),index=projected.get(species.id);
  for(const key of ['dex','name','version','classification','alignments','configurations'])assert.deepEqual(species[key],source[key],species.id+' '+key);
  for(const key of ['dex','name','version','lore','alignment','alignments','configurations','encounterRegion','runtime'])assert.deepEqual(species[key],index[key],species.id+' '+key);
  assert.equal(species.primaryConfiguration,species.configurations[0]);assert.equal(species.secondaryConfiguration,species.configurations[1]||null);
  assert.ok(species.alignments.includes(species.alignment)||(species.id==='gem-n-eye'&&species.alignment==='Unassigned'));
  assert.equal(species.lore,species.description);
 }
});
test('catalog metadata wins bundled fallback; prior encounter regions and four move slots are preserved',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))),moves=JSON.parse(read(resolve(root,'data/moves.json')));
 const window={addEventListener(){},DataByteRegions:{}};
 class Request{open(method,path){this.path=path}send(){this.status=200;this.responseText=JSON.stringify(this.path.includes('species.json')?live:moves)}}
 const context=vm.createContext({window,XMLHttpRequest:Request});
 for(const file of ['data/runtime-data.js','authored-moves.js','move-catalog.js','roster-loader.js'])vm.runInContext(read(resolve(root,file)),context);
 const roster=window.THREE_BATTLE_DATA.species.filter(s=>s.id!=='placeholder');
 assert.equal(roster.length,83);
 for(const species of roster){
  const source=live.species.find(s=>s.id===species.id);
  assert.equal(species.dex,source.dex);assert.equal(species.alignment,source.alignment);
  assert.equal(species.name,source.name);assert.equal(species.primaryConfiguration,source.primaryConfiguration);
  const moves=window.THREE_BATTLE_MOVE_FOR_SPECIES(species.id,species);
  assert.equal(moves.length,4,species.id+' lost moves');
  assert.equal(new Set(moves.map(m=>m.id)).size,4);
 }
 window.DataByteSession={roster:()=>roster,createEncounter:()=>({})};
 vm.runInContext(read(resolve(root,'region-encounters.js')),context);
 const pools=window.DataByteRegions.speciesByRegion;
 assert.deepEqual(Object.fromEntries(Object.entries(pools).map(([region,species])=>[region,species.length])),{grove:16,rift:12,cavern:10,bay:45});
 for(const [region,species] of Object.entries(pools))for(const s of species)assert.equal(s.encounterRegion,region);
});
test('legacy owned metadata refreshes by stable ID without changing instance identity or progression',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,context,localStorage}=codeRuntime(live),session=window.DataByteSession;
 vm.runInContext(read(resolve(root,'instance-storage.js')),context);
 const item={id:'doughdawg',uid:'saved-dog',name:'DoughDawg',alignment:'Unassigned',configurations:['Financial'],version:1,upgrade:1,captureHp:80,maxHp:80,hp:36,xp:0,level:1,statRolls:{attack:60,defense:61,speed:62},stats:{attack:60,defense:61,speed:62,crit:13},statsVersion:3,sprite:'./data/sprites/doughdawg.png',rarity:'Common'};
 localStorage.setItem('vl_three_battle_party',JSON.stringify([item]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([item,null,null,null,null]));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify([{...item,uid:'saved-dog-2'}]));
 localStorage.setItem('vl_three_battle_starter','saved-dog');
 for(const owned of [session.party()[0],session.slots()[0],session.repository()[0],session.party()[0]]){
  assert.equal(owned.id,'doughdawg');assert.equal(owned.name,'PrizePuppy');assert.equal(owned.dex,'022');assert.equal(owned.canonicalVersion,'Kilobyte');
  assert.equal(owned.version,1);assert.equal(owned.upgrade,1);assert.equal(owned.xp,0);assert.equal(owned.hp,36);assert.equal(owned.maxHp,80);
  assert.equal(owned.stats.crit,13);assertProfile(owned,{attack:0,defense:1,speed:2},live.find(x=>x.id===owned.id));assert.equal(owned.sprite,item.sprite);
 }
 assert.equal(session.party()[0].uid,'saved-dog');assert.equal(session.repository()[0].uid,'saved-dog-2');assert.equal(session.starter(),'saved-dog');
});

function assertProfile(instance, offsets, source){
 assert.equal(JSON.stringify(instance.statOffsets),JSON.stringify(offsets));
 for(const key of ['attack','defense','speed']){
  assert.ok(Number.isInteger(instance.statOffsets[key])&&Math.abs(instance.statOffsets[key])<=6);
  assert.equal(instance.statRolls[key],(source.battleStats?.[key]??60)+offsets[key]);
 }
}
function upgradeRuntime(live){
 const result=codeRuntime(live);
 for(const file of ['instance-storage.js','evolution-gate.js'])vm.runInContext(read(resolve(root,file)),result.context);
 return result;
}
test('Version Upgrade preserves exact UID, stats, HP ratio, slot holes and permanent species code',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const make=(id,uid)=>s.refreshInstance({...live.find(x=>x.id===id),uid,xp:208000,version:1,upgrade:1,captureHp:80,hp:70,statRolls:{attack:60,defense:61,speed:62},stats:{crit:13}});
 const lead=make('leovolt','lead'),other=make('leovolt','other'),stored=make('leovolt','stored'),landline=make('landline','lan');
 localStorage.setItem('vl_three_battle_party',JSON.stringify([lead,other,landline]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([lead,null,other,landline,null]));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify([stored]));
 localStorage.setItem('vl_three_battle_starter','lead');
 assert.equal(s.evolutionPreview('leovolt').reason,'ambiguous-instance');
 assert.equal(s.evolutionPreview('lead').ok,true);
 assert.equal(s.evolutionPreview('lan').reason,'requires-stored-landlines');
 assert.equal(s.evolve('lan','landline').ok,false);
 assert.equal(s.evolve('lead','leovolt').ok,true);
 const upgraded=s.slots()[0];
 assert.equal(upgraded.id,'leothor');assert.equal(upgraded.uid,'lead');assert.equal(upgraded.scanCode,'VL-DB002');
 assert.equal(upgraded.version,2);assert.equal(upgraded.upgrade,2);assert.equal(upgraded.xp,lead.xp);assert.equal(upgraded.captureHp,lead.captureHp);
 assert.equal(upgraded.hp,Math.round(upgraded.maxHp*lead.hp/lead.maxHp));assert.equal(upgraded.stats.crit,13);
 assertProfile(upgraded,lead.statOffsets,live.find(x=>x.id===upgraded.id));
 assert.equal(s.starter(),'lead');assert.equal(s.slots()[1],null);assert.equal(s.slots()[2].id,'leovolt');assert.equal(s.slots()[3].id,'landline');
 assert.equal(s.party()[0].id,'leothor');assert.equal(s.repository()[0].id,'leovolt');
 assert.equal(s.evolve('lead','leovolt').reason,'stale-upgrade');
 assert.equal(s.evolve('stored','leovolt').ok,true);assert.equal(s.repository()[0].id,'leothor');assert.equal(s.repository()[0].uid,'stored');
 assert.equal(s.evolve('lead','leothor').ok,true);assert.equal(s.slots()[0].id,'leozues');assert.equal(s.slots()[0].version,3);
 assert.equal(s.evolutionPreview('lead').reason,'max-version');
 assert.equal(s.evolutionPreview('missing').reason,'not-found');
});
test('Version Upgrade fails closed for missing owner or target and preserves all other XP thresholds',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 assert.equal(codeRuntime(live).window.DataByteSession.evolve('leovolt').reason,'upgrade-owner-unavailable');
 const {window,localStorage}=upgradeRuntime(live.filter(x=>x.id!=='leothor')),s=window.DataByteSession,p=window.DataByteProgressionData;
 localStorage.setItem('vl_three_battle_party',JSON.stringify([{...live.find(x=>x.id==='leovolt'),uid:'one',xp:208000}]));
 assert.equal(s.evolutionPreview('one').reason,'target-unavailable');assert.equal(s.evolve('one').ok,false);assert.equal(s.party()[0].id,'leovolt');
 let enabled=0,blocked=0;
 for(const chain of p.chains)for(let i=0;i<2;i++){
  const rule=p.ownedUpgradeFor(chain[i]);assert.equal(rule.nextId,chain[i+1]);
  if(rule.combination){assert.equal(chain[i],'landline');assert.equal(rule.combination.storedQuantity,7);assert.equal(rule.required,undefined);blocked++;}
  else {assert.equal(rule.required,p.evolutionXpFor(chain[0],i));assert.equal(rule.requiredLevel,p.evolutionLevelFor(chain[0],i));enabled++;}
 }
 assert.equal(enabled,41);assert.equal(blocked,1);
 assert.equal(p.wildMinAdminLevel({id:'octocable'}),30);assert.equal(p.wildMinAdminLevel({id:'fiberoptopus'}),65);
});

test('V31 canon enables only the implemented Landline combination',()=>{
 const registry=JSON.parse(read(resolve('studio/databytesprites/species-registry.v28.json')));
 const audit=JSON.parse(read(resolve('studio/databytesprites/version-upgrade-audit.json')));
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 assert.equal(registry.sourceVersion,'V31-Numbered');assert.equal(registry.species.length,128);
 assert.equal(live.length,83);assert.equal(validateRoster(registry,live.map(s=>s.id)).errors.length,0);
 assert.deepEqual(audit.progression,registry.progression);assert.equal(audit.summary.confirmedCanonRequirements,4);
 assert.equal(audit.summary.fullyConfirmedRules,1);assert.equal(audit.summary.activatedProposedRules,1);assert.equal(audit.summary.implementedDisabledBranchRules,2);
 assert.equal(registry.upgrades.filter(x=>x.executionEnabled).length,1);
 for(const change of [
  r=>r.progression.byteOrigin.dualConfigurationShare=[1,1],
  r=>r.upgrades.find(x=>x.id==='landline-octocable').conditions.storedQuantity=6,
  r=>r.upgrades.find(x=>x.id==='chickandidate-hen').conditions.configurationBytes.configuration='Acoustic',
  r=>r.upgrades.find(x=>x.id==='chickandidate-rooster').conditions.configurationBytes.minimumBytes=500,
  r=>r.upgrades.find(x=>x.id==='chickandidate-rooster').conditions.configurationBytes.trialMinimumBytes=1,
  r=>r.progression.simultaneousPathEligibility='automatic',
  r=>r.upgrades.find(x=>x.id==='landline-octocable').executionEnabled=false,
  r=>r.upgrades.find(x=>x.id==='chickandidate-hen').executionEnabled=true
 ]){const invalid=structuredClone(registry);change(invalid);assert.ok(validateRoster(invalid).errors.length);}
});

test('Byte awards conserve totals, split odd dual rewards exactly and isolate recipient UIDs',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const make=(id,uid,xp)=>s.refreshInstance({...live.find(x=>x.id===id),uid,xp,captureHp:80,hp:40,stats:{crit:12}});
 const lead=make('leovolt','lead',95),other=make('leovolt','other',50),stored=make('leovolt','stored',12);
 localStorage.setItem('vl_three_battle_party',JSON.stringify([lead,other]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([lead,null,other,null,null]));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify([stored]));
 localStorage.setItem('vl_three_battle_starter','lead');
 const plain=x=>JSON.parse(JSON.stringify(x));
 assert.equal(s.addSpriteBytes,s.addSpriteXp);
 assert.deepEqual(plain(s.byteProgress(lead)),{total:95,origins:{},unknown:95});
 assert.equal(s.addSpriteBytes('leovolt',10,'crowuption').reason,'ambiguous-instance');
 for(const amount of [0,-1,Infinity,NaN,1.25])assert.equal(s.addSpriteBytes('lead',amount,'crowuption').ok,false);
 assert.equal(s.addSpriteBytes('missing',1,'crowuption').reason,'not-found');
 const single=s.addSpriteBytes('lead',5,'leovolt');
 assert.equal(single.leveledUp,true);assert.equal(single.level,2);
 assert.deepEqual(plain(single.awardedOrigins),{Voltricity:5});
 const odd=s.addSpriteBytes('lead',9,'crowuption');
 assert.deepEqual(plain(odd.bytes),{total:109,origins:{Voltricity:5,Acoustic:4.5,Spam:4.5},unknown:95});
 assert.deepEqual(plain(s.addSpriteBytes('lead',3,'crowuption').bytes),{total:112,origins:{Voltricity:5,Acoustic:6,Spam:6},unknown:95});
 assert.equal(s.addSpriteXp('lead',7).awardedUnknown,7);
 assert.equal(s.addSpriteBytes('lead',2,'unreleased-or-missing').awardedUnknown,2);
 assert.deepEqual(plain(s.byteProgress(s.slots()[0])),{total:121,origins:{Voltricity:5,Acoustic:6,Spam:6},unknown:104});
 assert.equal(s.slots()[1],null);assert.equal(s.slots()[2].xp,50);assert.equal(s.repository()[0].xp,12);
 assert.equal(s.addSpriteBytes('stored',5,'crowuption').ok,true);
 assert.deepEqual(plain(s.byteProgress(s.repository()[0])),{total:17,origins:{Acoustic:2.5,Spam:2.5},unknown:12});
 assert.equal(s.party()[0].xp,121);assert.equal(s.slots()[0].hp,Math.round(s.slots()[0].maxHp*lead.hp/lead.maxHp));
 const save=s.exportSave();assert.equal(save.slots[1],null);assert.equal(save.starter,'lead');
 const restored=upgradeRuntime(live).window.DataByteSession;
 assert.equal(restored.importSave(JSON.stringify(save)).ok,true);
 assert.equal(restored.slots()[1],null);assert.deepEqual(plain(restored.byteProgress(restored.slots()[0])),plain(s.byteProgress(s.slots()[0])));
 assert.deepEqual(plain(restored.byteProgress(restored.repository()[0])),plain(s.byteProgress(s.repository()[0])));
});
test('Byte migration keeps legacy totals and rejects corrupt attribution; upgrades retain origins',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const raw={...live.find(x=>x.id==='leovolt'),xp:208000,captureHp:80,hp:40,stats:{crit:12}};
 localStorage.setItem('vl_three_battle_party',JSON.stringify([raw]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([raw,null,null,null,null]));
 const first=s.slots()[0];assert.equal(s.party().length,1);assert.equal(first.xp,208000);
 assert.equal(s.byteProgress(first).unknown,208000);
 for(const origins of [{Acoustic:208001},{Acoustic:-1},{Spam:'5'},{Acoustic:.1},JSON.parse('{"__proto__":5}')]){
  const normalized=s.refreshInstance({...raw,byteOrigins:origins});
  assert.equal(normalized.xp,208000);assert.equal(s.byteProgress(normalized).unknown,208000);
 }
 assert.equal(s.addSpriteBytes(first.uid,9,'crowuption').ok,true);
 assert.equal(s.evolve(first.uid,'leovolt').ok,true);
 const upgraded=s.slots()[0];assert.equal(upgraded.uid,first.uid);assert.equal(upgraded.id,'leothor');
 assert.equal(upgraded.xp,208009);assert.equal(upgraded.byteOrigins.Acoustic,4.5);assert.equal(upgraded.byteOrigins.Spam,4.5);
 assert.equal(s.byteProgress(upgraded).unknown,208000);
 assert.equal(codeRuntime(live).window.DataByteSession.addSpriteXp('leovolt',100).reason,'byte-owner-unavailable');
});

test('live battle rewards use canonical source Configuration and preserve totals for victory and direct Download',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,context,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const make=(id,uid,xp)=>s.refreshInstance({...live.find(x=>x.id===id),uid,xp,captureHp:80,hp:40,stats:{crit:12}});
 const lead=make('leovolt','lead',100),other=make('leovolt','other',25);
 localStorage.setItem('vl_three_battle_party',JSON.stringify([lead,other]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([lead,null,other,null,null]));
 localStorage.setItem('vl_three_battle_starter','lead');
 let adminXp=0,items=0;const history=[];
 window.DataByteProgression.addXp=n=>adminXp+=n;window.DataByteInventory={add:()=>items++};
 window.DataByteRewardHistory={record:(kind,xp,details)=>history.push({kind,xp,details})};
 vm.runInContext(read(resolve(root,'battle-rewards.js')),context);
 const rewards=window.DataByteBattleRewards,plain=x=>JSON.parse(JSON.stringify(x));
 const dual={enemy:{id:'crowuption',name:'Crowuption',level:10,rarity:'Rare',configurations:['Voltricity']},outcome:'victory'};
 const v=rewards.settleVictory(dual);assert.equal(v.xp,53); // 33 * 1.35 * 1.2
 assert.deepEqual(plain(v.byteOrigins),{Acoustic:26.5,Spam:26.5});
 assert.equal(s.slots()[1],null);assert.equal(s.slots()[2].xp,25);
 assert.equal(rewards.settle(dual,'captured'),null); // failed Download, no bonus
 localStorage.setItem('vl_three_battle_starter','other');
 dual.captureSucceeded=true;
 const c=rewards.settle(dual,'captured');assert.equal(c.bonusXp,13);
 assert.deepEqual(plain(c.byteOrigins),{Acoustic:33,Spam:33});
 assert.deepEqual(plain(s.byteProgress(s.slots()[0])),{total:166,origins:{Acoustic:33,Spam:33},unknown:100});
 assert.equal(s.slots()[2].xp,25);
 const direct={enemy:{id:'leovolt',level:1,rarity:'Common'},captureSucceeded:true};
 const d=rewards.settle(direct,'captured');assert.equal(d.xp,24);assert.deepEqual(plain(d.byteOrigins),{Voltricity:24});
 assert.equal(s.slots()[2].xp,49);
 assert.equal(rewards.settle(direct,'captured').xp,24);
 const unknown={enemy:{id:'unknown-signal',level:1},outcome:'victory'};
 const u=rewards.settleVictory(unknown);assert.equal(u.unknownBytes,19);assert.equal(u.spriteBytes,19);
 assert.equal(adminXp,66+24+19);assert.equal(items,3);assert.equal(history.length,5);
 assert.deepEqual(history.map(x=>x.kind),['Victory','Capture Bonus','Captured','Capture Bonus','Victory']);
 assert.equal(history[2].details.outcome,'captured');assert.equal(history[2].details.bytecoins,0);
 assert.equal(history[1].details.lead,'lead');assert.equal(history[1].details.sourceSpeciesId,'crowuption');
 assert.equal(s.byteProgress(s.slots()[2]).unknown,44);
 // Ambiguous legacy species reference never falls back to the wrong duplicate.
 localStorage.setItem('vl_three_battle_starter','leovolt');
 const ambiguous=rewards.settleVictory({enemy:{id:'leovolt',level:1},outcome:'victory'});
 assert.equal(ambiguous.spriteBytes,0);assert.equal(ambiguous.byteAwardReason,'no-recipient');
 assert.equal(s.slots()[0].xp,166);assert.equal(s.slots()[2].xp,68);
});

const {createBattleState}=await import('data:text/javascript;base64,'+Buffer.from(read(resolve(root,'battle-state.js'))).toString('base64'));
function downloadFixture({roll=0,balance=3,storageOk=true,timers=null}={}){
 const calls={spend:0,capture:0,mark:0,settle:0};
 const state=createBattleState(timers?{setTimer:fn=>timers.push(fn),clearTimer:()=>{}}:{});state.transaction.ready();const player={id:'leovolt',uid:'owned-lead',hp:60},enemy={id:'crowuption',uid:'wild-1',hp:60,maxHp:100,rarity:'Rare'};
 const session={coins:()=>balance,spendCoin:()=>{if(!balance)return false;balance--;calls.spend++;return true},capture:()=>{calls.capture++;return {ok:storageOk,location:'repository'}},markCaptured:id=>{assert.equal(id,enemy.id);calls.mark++}};
 const math=Object.create(Math);math.random=()=>roll;
 const window={DataByteBattleRewards:{settle:(current,kind)=>{assert.equal(current,state);assert.equal(kind,'captured');assert.equal(current.captureSucceeded,true);assert.equal(current.over,true);calls.settle++}}};
 const context=vm.createContext({window,Math:math,console,state,session,creatures:{player,enemy}});
 vm.runInContext(read(resolve(root,'capture-control.js')),context);
 const main=read(resolve(root,'main.js'));vm.runInContext(main.slice(main.indexOf('function saveParty(token)'),main.indexOf('function syncDownloadControl')),context);
 const owner=window.DataByteDownload,begin=()=>owner.begin(state,player,enemy,session),attempt=token=>owner.attempt(state,player,enemy,session,token);
 return {state,session,player,enemy,calls,owner,begin,attempt,context};
}
test('successful Download settles immediately and cannot spend or reward twice',()=>{
 const f=downloadFixture(),{state,calls,begin,attempt,context}=f;
 const reservation=begin();assert.equal(reservation.ok,true);assert.equal(state.busy,true);
 assert.equal(begin().reason,'busy');
 context.token=reservation.token;
 assert.equal(vm.runInContext('saveParty(token)',context).ok,true);
 assert.equal(state.captureLocation,'repository');assert.equal(state.busy,false);
 assert.equal(attempt(reservation.token).reason,'already-downloaded');
 assert.equal(begin().reason,'already-downloaded');
 assert.deepEqual(calls,{spend:1,capture:1,mark:1,settle:1});
});
test('Download rejects hidden, busy, fainted, escaped and stale encounters without spending; victory is eligible',()=>{
 const f=downloadFixture(),{state,player,enemy,session,owner,begin,attempt,calls}=f;
 state.encounterReady=false;assert.equal(begin().reason,'no-encounter');
 state.encounterReady=true;state.busy=true;assert.equal(begin().reason,'busy');
 state.busy=false;player.hp=0;assert.equal(begin().reason,'player-fainted');
 player.hp=60;state.over=true;state.outcome='defeat';assert.equal(begin().reason,'battle-over');
 state.outcome='victory';const victory=begin();assert.equal(victory.ok,true);
 owner.cancel(state);assert.equal(attempt(victory.token).reason,'invalid-attempt');
 const g=downloadFixture(),stale=g.begin();
 g.enemy.uid='new-wild';assert.equal(g.attempt(stale.token).reason,'stale-attempt');
 assert.equal(g.calls.spend,0);assert.equal(g.state.busy,false);
 g.state.stability=0;assert.equal(g.begin().reason,'signal-closed');
 g.state.stability=100;g.state.over=true;g.state.outcome='victory';g.enemy.hp=0;
 assert.equal(g.attempt(g.begin().token).ok,true);assert.equal(g.calls.spend,1);
 assert.equal(g.session.coins(),2);
});
test('failed Download consumes exactly one coin per reservation, reduces pressure and stability, and closes collapsed signals',()=>{
 const {state,owner,enemy,calls,begin,attempt}=downloadFixture({roll:.999});
 state.stability=30;state.capturePressure=20;
 const first=begin();assert.equal(owner.addPressure(state,4),20);
 assert.equal(attempt(first.token).reason,'signal-broke-free');
 assert.equal(state.stability,15);assert.equal(state.capturePressure,15);
 assert.equal(attempt(first.token).reason,'invalid-attempt');assert.equal(calls.spend,1);
 const second=begin();assert.equal(attempt(second.token).reason,'signal-collapsed');
 assert.equal(state.over,true);assert.equal(state.outcome,'escaped');assert.equal(state.stability,0);
 assert.equal(begin().reason,'signal-closed');assert.equal(calls.spend,2);assert.equal(calls.settle,0);
 assert.equal(owner.chance(state,enemy),5);
});
test('Download coin eligibility is rechecked before commit, and pressure stays bounded',()=>{
 const a=downloadFixture({balance:0});assert.equal(a.begin().reason,'no-coins');assert.equal(a.calls.spend,0);
 const b=downloadFixture({balance:1}),r=b.begin();b.session.spendCoin();
 assert.equal(b.attempt(r.token).reason,'no-coins');assert.equal(b.calls.capture,0);assert.equal(b.state.busy,false);
 assert.equal(b.owner.addPressure(b.state,99),35);assert.equal(b.owner.addPressure(b.state,-100),0);
 const c=downloadFixture({storageOk:false});assert.equal(c.attempt(c.begin().token).reason,'storage-failed');assert.equal(c.begin().reason,'signal-closed');assert.equal(c.calls.settle,0);
});
test('Download wrappers are not active and pressure has a single mutation owner',()=>{
 const sw=read(resolve(root,'sw.js'));
 for(const name of ['capture-pressure.js','capture-coins.js','battle-guards.js','reward-flow.js']){
  assert.equal(entries.some(entry=>entry.includes(name)),false);assert.equal(sw.includes(name),false);
 }
 const main=read(resolve(root,'main.js')),effects=read(resolve(root,'move-effects.js'));
 assert.doesNotMatch(main,/state\.capturePressure\s*=/);
 assert.doesNotMatch(effects,/state\.capturePressure\s*=/);
 assert.match(main,/if\(!current\(\)\)return;\s*const result=saveParty\(reservation.token\)/);
 assert.doesNotMatch(main,/SIGNAL STORED/);
});
test('reward history retains actual Byte source and recipient without reattributing older history',()=>{
 const existing={name:'Old signal',result:'Victory',xp:100};let stored=[existing];
 const window={DataByteSession:{profileGet:()=>stored,profileSet:(_key,value)=>stored=value},addEventListener(){}};
 const context=vm.createContext({window,document:{getElementById:()=>null}});
 vm.runInContext(read(resolve(root,'reward-history.js')),context);
 window.DataByteRewardHistory.record('Victory',9,{sourceName:'Crowuption',sourceSpeciesId:'crowuption',lead:'uid-1',leadName:'Leovolt',spriteBytes:9,byteOrigins:{Acoustic:4.5,Spam:4.5},unknownBytes:0,coins:1});
 assert.equal(stored.length,2);assert.equal(stored[0].name,'Crowuption');assert.equal(stored[0].sourceSpeciesId,'crowuption');
 assert.equal(stored[0].lead,'uid-1');assert.equal(stored[0].byteOrigins.Acoustic,4.5);assert.equal(stored[0].xp,9);
 assert.equal(stored[1],existing);assert.equal(stored[1].spriteBytes,undefined);
});

function combinationFixture({storedSelected=false,count=8}={}){
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const runtime=upgradeRuntime(live),{window,localStorage}=runtime,s=window.DataByteSession;
 const make=(id,uid,xp)=>s.refreshInstance({...live.find(x=>x.id===id),uid,xp,byteOrigins:xp?{Analog:xp}:{},captureHp:80,hp:40,statRolls:{attack:60,defense:61,speed:62},stats:{crit:13}});
 const selected=make('landline','selected',321),spare=make('leovolt','other',17);
 const copies=Array.from({length:count},(_,i)=>make('landline','copy-'+i,i*10)).reverse();
 const slots=[storedSelected?spare:selected,null,make('landline','party-copy',0),null,null];
 const repo=[...copies,...(storedSelected?[selected]:[spare])];
 localStorage.setItem('vl_three_battle_party',JSON.stringify(slots.filter(Boolean)));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify(slots));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify(repo));
 localStorage.setItem('vl_three_battle_starter',slots[0].uid);
 return {...runtime,s,selected,live};
}
test('Landline combination protects advanced copies, preserves selected instance and consumes exactly seven on confirmation',()=>{
 for(const storedSelected of [false,true]){
  const {s,selected,live}=combinationFixture({storedSelected});
  const plan=s.evolutionPreview('selected');
  assert.equal(plan.ok,true);assert.equal(plan.available,8);assert.equal(plan.required,undefined);
  assert.equal(plan.consumed.map(x=>x.uid).join(','),'copy-0,copy-1,copy-2,copy-3,copy-4,copy-5,copy-6');
  assert.equal(s.evolve('selected','landline').reason,'stale-confirmation');
  assert.equal(s.commitVersionUpgrade('selected','landline',plan.next,2).ok,false);
  assert.equal(s.repository().length,9);
  const result=s.evolve('selected','landline',plan.confirmation);
  assert.equal(result.ok,true);assert.equal(result.consumed.length,7);
  const upgraded=(storedSelected?s.repository():s.slots()).find(x=>x?.uid==='selected');
  assert.equal(upgraded.id,'octocable');assert.equal(upgraded.scanCode,'VL-DB038');assert.equal(upgraded.version,2);
  assert.equal(upgraded.xp,321);assert.equal(upgraded.byteOrigins.Analog,321);assert.equal(upgraded.stats.crit,13);
  assertProfile(upgraded,selected.statOffsets,live.find(x=>x.id===upgraded.id));
  assert.equal(upgraded.hp,Math.round(upgraded.maxHp*selected.hp/selected.maxHp));
  assert.equal(s.repository().length,2);assert.ok(s.repository().some(x=>x.uid==='copy-7'));
  assert.equal(s.slots()[1],null);assert.equal(s.slots()[2].uid,'party-copy');
  assert.equal(s.starter(),storedSelected?'other':'selected');
  assert.equal(s.evolve('selected','landline',plan.confirmation).ok,false);
  assert.equal(s.repository().length,2);
 }
});
test('Landline combination rejects insufficient storage, repeated UIDs, and stale confirmation',()=>{
 const {s,localStorage}=combinationFixture({storedSelected:true,count:6});
 assert.equal(s.evolutionPreview('selected').reason,'requires-stored-landlines');
 assert.equal(s.evolutionPreview('selected').available,6);
 const {s:t,localStorage:storage}=combinationFixture();
 const plan=t.evolutionPreview('selected');
 // A selected copy that earns Bytes must not silently be replaced or destroyed.
 assert.equal(t.addSpriteBytes('copy-0',100,'landline').ok,true);
 assert.equal(t.evolve('selected','landline',plan.confirmation).reason,'stale-confirmation');
 assert.equal(t.repository().length,9);
 const repo=t.repository().filter(x=>x.uid!=='copy-7');
 repo.push({...t.slots()[2]}); // same UID in party and repository isn't an additional instance
 storage.setItem('vl_three_battle_repository',JSON.stringify(repo));
 assert.equal(t.evolutionPreview('selected').available,7);
 storage.setItem('vl_three_battle_repository',JSON.stringify(repo.filter(x=>x.uid!=='copy-6')));
 assert.equal(t.evolutionPreview('selected').ok,false);
 assert.equal(t.evolve('selected','landline',plan.confirmation).ok,false);
 assert.equal(s.repository().length,7);
 const duplicates=s.repository(); duplicates.push({...duplicates.find(x=>x.uid==='copy-0')});
 localStorage.setItem('vl_three_battle_repository',JSON.stringify(duplicates));
 assert.equal(s.evolutionPreview('selected').available,5);
 assert.equal(s.evolutionPreview('selected').ok,false);
});
test('Landline confirmation is recoverable after interrupted persistence and reset clears journal',()=>{
 const key='vl_three_battle_upgrade_journal';
 const {s,localStorage,context}=combinationFixture();
 const plan=s.evolutionPreview('selected'),write=localStorage.setItem;
 localStorage.setItem=(k,v)=>{if(k===key)throw Error('quota');write(k,v)};
 assert.equal(s.evolve('selected','landline',plan.confirmation).reason,'storage-unavailable');
 localStorage.setItem=write;
 assert.equal(s.repository().length,9);assert.equal(s.slots()[0].id,'landline');
 let journalWritten=false;
 localStorage.setItem=(k,v)=>{if(k===key)journalWritten=true;if(journalWritten&&k==='vl_three_battle_repository')throw Error('interrupted');write(k,v)};
 assert.equal(s.evolve('selected','landline',plan.confirmation).reason,'upgrade-recovery-pending');
 assert.ok(localStorage.getItem(key));
 localStorage.setItem=write;
 // Recover in a new storage owner, as on reload.
 vm.runInContext('window.DataByteSession.__instanceStorage = false',context);
 vm.runInContext(read(resolve(root,'instance-storage.js')),context);
 assert.equal(localStorage.getItem(key),null);assert.equal(s.slots()[0].id,'octocable');assert.equal(s.repository().length,2);
 assert.equal(s.evolve('selected','landline',plan.confirmation).ok,false);
 localStorage.setItem(key,'{}');s.resetSave();assert.equal(localStorage.getItem(key),null);assert.equal(s.repository().length,0);
});

function branchFixture({enabled=true,missingTarget=false,draftTarget=false,xp=10000,origins={Acoustic:5000,Spam:5000},stored=false}={}){
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const registry=JSON.parse(read(resolve('studio/databytesprites/species-registry.v28.json')));
 // Synthetic catalog fixtures only; no production assets or encounters are added.
 const fixture=registry.species.filter(x=>['chickandidate','rockooster','hypehen'].includes(x.id))
  .filter(x=>!missingTarget||x.id!=='rockooster').map(x=>({...x,status:draftTarget&&x.id==='rockooster'?'draft':'canon-roster',sprite:x.id+'.png',alignment:x.alignments[0],configurationStatus:'assigned'}));
 const runtime=upgradeRuntime([...live,...fixture]),{window,context,localStorage}=runtime,s=window.DataByteSession;
 if(enabled)vm.runInContext(read(resolve(root,'species-progression.js')).replace(/(ruleId: 'chickandidate-[^\n]+executionEnabled: )false/g,'$1true'),context);
 const selected=s.refreshInstance({...fixture[0],uid:'chick',version:1,upgrade:1,xp,byteOrigins:origins,captureHp:80,hp:40,statRolls:{attack:60,defense:61,speed:62},stats:{crit:13}});
 const other=s.refreshInstance({...live[0],uid:'other',xp:0});
 const slots=[stored?other:selected,null,null,null,null];
 localStorage.setItem('vl_three_battle_party',JSON.stringify(slots.filter(Boolean)));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify(slots));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify(stored?[selected]:[other]));
 localStorage.setItem('vl_three_battle_starter',slots[0].uid);
 return {...runtime,s,selected,fixture};
}
test('Configuration branches stay disabled in production and fail closed on missing or draft endpoints',()=>{
 const {s,fixture}=branchFixture({enabled:false});
 assert.equal(s.evolutionPreview('chick').reason,'no-evolution-data');
 assert.equal(s.evolve('chick','chickandidate','forged','rockooster').ok,false);
 assert.equal(s.commitVersionUpgrade('chick','chickandidate',fixture[1],3,'forged').ok,false);
 for(const config of [{missingTarget:true},{draftTarget:true}]){
  const {s:t}=branchFixture(config);
  assert.equal(t.evolutionPreview('chick').branches.length,1);
  assert.equal(t.evolutionPreview('chick','rockooster').reason,'invalid-branch');
 }
});
test('Configuration branches check attributed Bytes only, exact half-Byte boundary, and reject corrupt ledgers',()=>{
 const {s}=branchFixture({xp:9000,origins:{Acoustic:4999.5,Spam:0}});
 assert.equal(s.evolutionPreview('chick','rockooster').ok,false);
 assert.equal(s.evolutionPreview('chick','hypehen').ok,false);
 assert.equal(s.addSpriteBytes('chick',1,'crowuption').ok,true);
 assert.equal(s.evolutionPreview('chick','rockooster').ok,true);
 assert.equal(s.evolutionPreview('chick','hypehen').bytes,0.5);
 for(const origins of [{},{Acoustic:10001},{Acoustic:-1},{Acoustic:5000.25}]){
  const {s:t}=branchFixture({origins});
  assert.equal(t.evolutionPreview('chick','rockooster').ok,false);
 }
});
test('Configuration branching requires an explicit target and bound confirmation, preserves UID and Bytes at Gigabyte stage',()=>{
 for(const [target,code,stored] of [['rockooster','VL-DB076',false],['hypehen','VL-DB077',true]]){
  const {s,selected,window,fixture}=branchFixture({stored});
  const choices=s.evolutionPreview('chick');
  assert.equal(choices.reason,'choose-branch');assert.equal(choices.branches.filter(x=>x.ok).length,2);
  assert.equal(s.evolve('chick','chickandidate').ok,false);
  const plan=s.evolutionPreview('chick',target),other=choices.branches.find(x=>x.nextId!==target);
  assert.equal(plan.ok,true);
  assert.equal(s.evolve('chick','chickandidate',other.confirmation,target).reason,'stale-confirmation');
  assert.equal(s.commitVersionUpgrade('chick','chickandidate',plan.next,2,plan.confirmation).ok,false);
  assert.equal(s.evolve('chick','chickandidate',null,target).reason,'stale-confirmation');
  const result=s.evolve('chick','chickandidate',plan.confirmation,target);
  assert.equal(result.ok,true);assert.equal(result.speciesTo,target);assert.equal(result.upgrade,3);
  const upgraded=(stored?s.repository():s.slots()).find(x=>x?.uid==='chick');
  assert.equal(upgraded.id,target);assert.equal(upgraded.scanCode,code);assert.equal(upgraded.xp,selected.xp);
  assert.equal(upgraded.byteOrigins.Acoustic,5000);assert.equal(upgraded.byteOrigins.Spam,5000);
  assertProfile(upgraded,selected.statOffsets,fixture.find(x=>x.id===upgraded.id));
  assert.equal(upgraded.hp,Math.round(upgraded.maxHp*selected.hp/selected.maxHp));
  assert.equal(s.starter(),stored?'other':'chick');assert.equal(s.repository().length,1);
  assert.equal(s.evolve('chick','chickandidate',plan.confirmation,target).ok,false);
  assert.equal(window.DataByteProgressionData.stageFor(fixture.find(x=>x.id===target)),3);
  assert.equal(window.DataByteProgressionData.wildMinAdminLevel(fixture.find(x=>x.id===target)),65);
 }
});

function materialFixture({enabled=true,missingTarget=false,draftTarget=false,count=0,stored=false}={}){
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const registry=JSON.parse(read(resolve('studio/databytesprites/species-registry.v28.json')));
 const fixture=registry.species.filter(x=>['frigidjinn','refrigidjinn'].includes(x.id))
  .filter(x=>!missingTarget||x.id!=='refrigidjinn').map(x=>({...x,status:draftTarget&&x.id==='refrigidjinn'?'draft':'canon-roster',sprite:x.id+'.png',alignment:x.alignments[0],configurationStatus:'assigned'}));
 const runtime=upgradeRuntime([...live,...fixture]),{window,context,localStorage}=runtime,s=window.DataByteSession;
 if(enabled)vm.runInContext(read(resolve(root,'species-progression.js')).replace(/(ruleId: 'frigidjinn-refrigidjinn'[^\n]+executionEnabled: )false/g,'$1true'),context);
 context.document.addEventListener=()=>{};
 vm.runInContext(read(resolve(root,'inventory.js')),context);
 const selected=s.refreshInstance({...fixture[0],uid:'frigi',version:2,upgrade:2,xp:100,byteOrigins:{Cryo:50,Mystic:50},captureHp:80,hp:65,statRolls:{attack:60,defense:61,speed:62},stats:{crit:13}});
 const other=s.refreshInstance({...live[0],uid:'other',xp:0});
 const slots=[stored?other:selected,null,null,null,null];
 localStorage.setItem('vl_three_battle_party',JSON.stringify(slots.filter(Boolean)));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify(slots));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify(stored?[selected]:[other]));
 localStorage.setItem('vl_three_battle_starter',slots[0].uid);
 localStorage.setItem('vl_three_battle_inventory',JSON.stringify({patch:7,boost:2,repair:1,'frigidjinn-coolant':count}));
 return {...runtime,s,selected,fixture,inv:window.DataByteInventory};
}
test('material rule fails closed in production and if either endpoint is missing or draft',()=>{
 for(const config of [{enabled:false},{missingTarget:true},{draftTarget:true}]){
  const {s,inv,fixture,window}=materialFixture({...config,count:10});
  assert.equal(s.evolutionPreview('frigi').ok,false);
  assert.equal(inv.awardMaterial('frigidjinn-coolant'),false);
  assert.equal(inv.prepareMaterialConsumption('frigidjinn-coolant',10),null);
  assert.equal(s.commitVersionUpgrade('frigi','frigidjinn',fixture[1],3,'bad').ok,false);
  assert.equal(window.DataByteProgressionData.materialRuleFor('frigidjinn',s.roster()),null);
  assert.equal(inv.count('frigidjinn-coolant'),10);
 }
});
test('only actual FrigiDjinn defeats yield a single rare coolant; no direct Download or replay',()=>{
 const {window,context,inv}=materialFixture();
 vm.runInContext('Math.random=()=>0.099999',context);
 vm.runInContext(read(resolve(root,'battle-rewards.js')),context);
 const r=window.DataByteBattleRewards,enemy={id:'frigidjinn',level:2},victory={rewardEnemy:enemy,outcome:'victory'};
 assert.equal(r.settleVictory(victory).material.quantity,1);
 assert.equal(r.settleVictory(victory).material.quantity,1);
 victory.captureSucceeded=true;
 assert.equal(r.settle(victory,'captured').material.quantity,1);
 assert.equal(inv.count('frigidjinn-coolant'),1);
 assert.equal(r.settle({rewardEnemy:enemy,captureSucceeded:true},'captured').material,undefined);
 assert.equal(r.settleVictory({rewardEnemy:{id:'leovolt'},enemy,outcome:'victory'}).material,undefined);
 assert.equal(r.settleVictory({rewardEnemy:enemy,outcome:'defeat'}),null);
 vm.runInContext('Math.random=()=>0.1',context);
 assert.equal(r.settleVictory({rewardEnemy:enemy,outcome:'victory'}).material,undefined);
 assert.equal(inv.count('frigidjinn-coolant'),1);
 assert.equal(inv.use('frigidjinn-coolant'),false);
 assert.equal(inv.add('frigidjinn-coolant',2),false);
});
test('material upgrades require ten coolant, explicit fresh confirmation and preserve identity and extra material',()=>{
 for(const stored of [false,true]){
  const {s,inv,selected,fixture}=materialFixture({count:9,stored});
  assert.equal(s.evolutionPreview('frigi').reason,'requires-material');
  assert.equal(inv.awardMaterial('frigidjinn-coolant'),true);
  const plan=s.evolutionPreview('frigi');assert.equal(plan.ok,true);
  assert.equal(s.evolve('frigi','frigidjinn').ok,false);
  assert.equal(inv.awardMaterial('frigidjinn-coolant'),true);
  assert.equal(s.evolve('frigi','frigidjinn',plan.confirmation).reason,'stale-confirmation');
  const fresh=s.evolutionPreview('frigi');
  assert.equal(s.commitVersionUpgrade('frigi','frigidjinn',fixture[1],2,fresh.confirmation).ok,false);
  const result=s.evolve('frigi','frigidjinn',fresh.confirmation);assert.equal(result.ok,true);
  assert.equal(result.consumedMaterial.quantity,10);
  const upgraded=(stored?s.repository():s.slots()).find(x=>x?.uid==='frigi');
  assert.equal(upgraded.id,'refrigidjinn');assert.equal(upgraded.scanCode,'VL-DB099');
  assert.equal(upgraded.xp,100);assert.equal(upgraded.byteOrigins.Cryo,50);
  assert.equal(upgraded.hp,Math.round(upgraded.maxHp*selected.hp/selected.maxHp));assert.equal(upgraded.stats.crit,13);
  assert.equal(inv.count('frigidjinn-coolant'),1);assert.equal(inv.count('patch'),7);
  assert.equal(s.evolve('frigi','frigidjinn',fresh.confirmation).ok,false);
 }
});
test('material consumption survives interrupted journal write and inventory round trip; malformed counts fail closed',()=>{
 const {s,inv,localStorage}=materialFixture({count:12});
 const plan=s.evolutionPreview('frigi'),original=localStorage.setItem;
 let fail=true;
 localStorage.setItem=(key,value)=>{if(key==='vl_three_battle_inventory'&&fail){fail=false;throw Error('interrupted');}original(key,value);};
 assert.equal(s.evolve('frigi','frigidjinn',plan.confirmation).reason,'upgrade-recovery-pending');
 assert.ok(localStorage.getItem('vl_three_battle_upgrade_journal'));
 assert.equal(inv.count('frigidjinn-coolant'),2); // inventory read must replay transaction
 assert.equal(s.party()[0].id,'refrigidjinn');
 assert.equal(localStorage.getItem('vl_three_battle_upgrade_journal'),null);
 const save=s.exportSave();
 const restored=materialFixture({count:99});
 assert.equal(restored.s.importSave(save).ok,true);
 assert.equal(restored.inv.count('frigidjinn-coolant'),2);
 assert.equal(restored.inv.count('patch'),7);
 for(const count of [-1,9.5,'10',Number.MAX_SAFE_INTEGER+1,null]){
  const bad=materialFixture({count});
  assert.equal(bad.inv.count('frigidjinn-coolant'),0);
  assert.equal(bad.s.evolutionPreview('frigi').reason,'requires-material');
 }
 restored.s.resetSave();assert.equal(restored.inv.count('frigidjinn-coolant'),0);
});

test('Phase 6.2 canonical stages and exact code gates agree for all 83 without inferring routes',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=codeRuntime(live),s=window.DataByteSession,p=window.DataByteProgressionData;
 const tiers={Kilobyte:1,Megabyte:2,Gigabyte:3},counts=[0,0,0,0];
 s.party=()=>[{uid:'fixture-lead',level:100}];s.starter=()=> 'fixture-lead';s.seen=()=>live.map(e=>e.id);
 const formerMismatch=live.filter(e=>p.legacyStageFor(e)!==tiers[e.version]);
 assert.equal(formerMismatch.length,17);
 for(const e of live){
  const stage=tiers[e.version],minimum=p.wildMinAdminLevel(e),chain=p.chainFor(e);
  counts[stage]++;
  assert.equal(p.stageFor({...e,version:1,canonicalVersion:'Kilobyte'}),stage,e.id);
  assert.equal(minimum,stage===1?1:p.evolutionLevelFor(chain?.[0]||e.id,stage-2),e.id);
  s.profileSet('vl_three_battle_region',e.encounterRegion);
  const code=window.DataByteDiscoveryCodes.codeFor(e.id),xp=50*(minimum-1)*minimum;
  if(xp){localStorage.setItem('test-xp',String(xp-1));assert.match(s.createCodeEncounter(code).message,new RegExp('ADMIN level '+minimum));}
  localStorage.setItem('test-xp',String(xp));const r=s.createCodeEncounter(code);
  assert.equal(r.ok,true,e.id);assert.equal(r.encounter.id,e.id);assert.equal(r.encounter.evolutionStage,stage);
  if(!chain)assert.equal(p.ownedUpgradeFor(e.id).reason,'no-evolution-data');
 }
 assert.deepEqual(counts,[0,24,29,30]);
 assert.equal(p.wildMinAdminLevel(live.find(e=>e.id==='gem-n-eye')),88);
 // Every region has enough stage-one candidates to avoid a locked/cross-region
 // fallback even when both the lead and previous encounter are excluded.
 localStorage.setItem('test-xp','0');
 for(const [region,pool] of Object.entries(window.DataByteRegions.speciesByRegion)){
  const base=pool.filter(e=>p.stageFor(e)===1);assert.ok(base.length>=3,region);
  s.profileSet('vl_three_battle_region',region);
  for(let i=0;i<20;i++){const e=s.createEncounter(base[0].id,base[1].id);assert.equal(e.evolutionStage,1);assert.ok(base.slice(2).some(x=>x.id===e.id));}
 }
});

test('Phase 6.2 old stored stages migrate once with identity, Bytes, rolls and HP fraction intact',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const fixture=(id,uid,hp)=>({...live.find(e=>e.id===id),uid,version:1,upgrade:1,xp:100,byteOrigins:{Acoustic:50,Spam:50},level:2,captureHp:80,maxHp:81,hp,statsVersion:3,statRolls:{attack:60,defense:61,speed:62},stats:{attack:61,defense:62,speed:63,crit:13}});
 const mb=fixture('prankcaller','saved-mb',40),gb=fixture('diskdaddy','saved-gb',0);
 assert.ok(mb.id&&gb.id);
 localStorage.setItem('vl_three_battle_party',JSON.stringify([mb]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([mb,null,null,null,null]));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify([gb]));
 localStorage.setItem('vl_three_battle_starter',mb.uid);
 for(let i=0;i<3;i++){
  const a=s.slots()[0],b=s.repository()[0];
  for(const [x,old,stage] of [[a,mb,2],[b,gb,3]]){
   assert.equal(x.uid,old.uid);assert.equal(x.id,old.id);assert.equal(x.version,1);assert.equal(x.upgrade,1);
   assert.equal(x.xp,100);assert.equal(x.level,2);assert.equal(x.captureHp,80);
   assert.equal(JSON.stringify(x.byteOrigins),JSON.stringify(old.byteOrigins));assertProfile(x,{attack:0,defense:1,speed:2},live.find(e=>e.id===x.id));
   assert.equal(x.stats.crit,13);assert.equal(x.appliedVersionStage,stage);assert.equal(x.maxHp,81+(stage-1)*50);
   assert.equal(x.hp,Math.round(x.maxHp*old.hp/old.maxHp));assert.equal(x.stats.attack,x.statRolls.attack+1+(stage-1)*18);
   assert.equal(s.evolutionPreview(x.uid).reason,'no-evolution-data');
  }
  assert.equal(s.starter(),mb.uid);
 }
});

test('Phase 6.2 Gigabyte zodiac starter selection is exempt from wild ADMIN gating',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 for(const id of ['gem-n-eye','6-ela']){
  const {window}=upgradeRuntime(live),s=window.DataByteSession,p=window.DataByteProgressionData;
  const source=live.find(e=>e.id===id);assert.ok(source,id);
  assert.equal(p.wildEligible(source,0),false);assert.equal(s.setStarter(id),true);
  const selected=s.slots()[0];assert.equal(selected.id,id);assert.equal(selected.appliedVersionStage,1);assert.equal(selected.starterOrigin,true);assert.equal(p.stageFor(source),3);
  assert.equal(selected.level,1);assert.equal(selected.xp,0);assert.equal(selected.hp,selected.maxHp);assert.equal(selected.maxHp,selected.captureHp);
  for(const [level,stage] of [[29,1],[30,2],[64,2],[65,3]]){
   const next=s.refreshInstance({...selected,xp:50*(level-1)*level});
   assert.equal(next.level,level);assert.equal(next.appliedVersionStage,stage);
   assert.equal(next.maxHp,selected.captureHp+Math.round((level-1)*0.85)+(stage-1)*50);
   assert.equal(next.stats.attack,Math.round(selected.statRolls.attack+(level-1)*0.85+(stage-1)*18));
   assertProfile(next,selected.statOffsets,source);
  }
 }
});

test('storage has one active owner and retained wrappers are not loaded or cached',()=>{
 const sw=read(resolve(root,'sw.js'));
 for(const name of ['party-handoff.js','storage-sync.js','profile-normalizer.js']){
  assert.equal(entries.some(entry=>entry.includes(name)),false);
  assert.equal(sw.includes(name),false);
 }
 const facade=read(resolve(root,'session.js'));
 assert.doesNotMatch(facade,/vl_three_battle_(party|slots|repository|starter|upgrade_journal)/);
 assert.doesNotMatch(facade,/function (attemptCapture|advanceRecovery|recoverForScan|swap)\b/);
});
test('storage mutations resolve exact UID globally, reject ambiguity and preserve slot holes',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const make=(id,uid,hp=10)=>s.refreshInstance({...live.find(x=>x.id===id),uid,xp:0,captureHp:80,hp});
 const a=make('leovolt','first'),b=make('leovolt','second'),r=make('landline','leovolt');
 localStorage.setItem('vl_three_battle_party',JSON.stringify([a,b]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([a,null,b,null,null]));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify([r]));
 localStorage.setItem('vl_three_battle_starter','first');
 assert.equal(s.updateHp('leovolt',20),true);
 assert.equal(s.repository()[0].hp,20);
 assert.equal(s.slots()[0].hp,10);assert.equal(s.slots()[2].hp,10);
 assert.equal(s.deleteInstance('leovolt'),true);
 assert.equal(s.deleteInstance('leovolt'),false);
 assert.equal(s.updateHp('leovolt',1),false);
 assert.equal(s.setStarter('leovolt'),false);
 assert.equal(s.updateHp('second',0),true);
 assert.equal(s.slots()[1],null);assert.equal(s.slots()[2].hp,0);
 assert.equal(s.recoverAll(),true);
 assert.equal(s.slots()[1],null);assert.equal(s.slots()[2].hp,s.slots()[2].maxHp);
 assert.equal(s.deleteInstance('second'),true);
 assert.equal(s.slots()[2],null);
});
test('repository lead handoff rejects fainted and full-party targets before mutating placement',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const {window,localStorage}=upgradeRuntime(live),s=window.DataByteSession;
 const make=(uid,hp)=>s.refreshInstance({...live[0],uid,xp:0,captureHp:80,hp});
 const a=make('a',10),b=make('b',0),c=make('c',15);
 localStorage.setItem('vl_three_battle_party',JSON.stringify([a]));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify([a,null,null,null,null]));
 localStorage.setItem('vl_three_battle_repository',JSON.stringify([b,c]));
 localStorage.setItem('vl_three_battle_starter','a');
 assert.equal(s.setLead('b'),false);assert.equal(s.repository().length,2);
 assert.equal(s.setLead('c'),true);assert.equal(s.starter(),'c');assert.equal(s.slots()[0].hp,15);
 assert.equal(s.slots()[1].uid,'a');assert.equal(s.repository()[0].uid,'b');
 const full=[c,a,make('d',1),make('e',1),make('f',1)];
 localStorage.setItem('vl_three_battle_party',JSON.stringify(full));
 localStorage.setItem('vl_three_battle_slots',JSON.stringify(full));
 s.updateHp('b',10);
 assert.equal(s.setLead('b'),false);assert.equal(s.starter(),'c');assert.equal(s.repository()[0].uid,'b');
});
test('version-one save round trip restores profile, inventory, instance identity and slot gaps; invalid saves do not write',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const first=upgradeRuntime(live),s=first.window.DataByteSession;
 vm.runInContext(read(resolve(root,'inventory.js')),first.context); 
 const source=live[0],a=s.refreshInstance({...source,uid:'save-a',xp:100,captureHp:80,hp:15}),b=s.refreshInstance({...source,uid:'save-b',xp:50,captureHp:80,hp:0});
 const payload={version:1,party:[a,b],slots:[a,null,b,null,null],repository:[],starter:a.uid,seen:[source.id],dex:[{id:source.id,captured:true}],coins:7,bytecoins:31,mission:{survey:3,rewarded:true},xp:123,itemsUsed:8,inventory:{patch:9}};
 assert.equal(s.importSave(payload).ok,true);
 const save=s.exportSave();
 const second=upgradeRuntime(live),t=second.window.DataByteSession;
 vm.runInContext(read(resolve(root,'inventory.js')),second.context);
 assert.equal(t.importSave(JSON.stringify(save)).ok,true);
 const restored=t.exportSave();
 for(const key of ['party','slots','repository','starter','seen','dex','coins','bytecoins','mission','xp','itemsUsed','inventory'])assert.equal(JSON.stringify(restored[key]),JSON.stringify(save[key]),key);
 assert.equal(restored.slots[1],null);assert.equal(restored.slots[2].hp,0);
 for(const bad of [{...save,version:99},{...save,coins:-1},{...save,repository:[a]},{...save,party:[{id:'unknown'}]}])assert.equal(t.importSave(bad).ok,false);
 assert.equal(JSON.stringify(t.exportSave().party),JSON.stringify(restored.party));assert.equal(t.coins(),7);
});

test('Download prompt never spends before its animation, blocks stale callbacks, and presents only one success outcome',()=>{
 const timers=[],shown=[],f=downloadFixture({timers}),{state,context,calls,owner}=f;
 const elements={};
 const element=()=>({classList:{add(){},remove(){}},addEventListener(){},textContent:'',disabled:false});
 const modal=element();let content='';
 Object.defineProperty(modal,'innerHTML',{get:()=>content,set:v=>{
  content=v;delete elements.captureWinBtn;delete elements.captureRetryBtn;
  if(v.includes('id="captureWinBtn"'))elements.captureWinBtn=element();
  if(v.includes('id="captureRetryBtn"'))elements.captureRetryBtn=element();
 }});
 modal.querySelector=()=>element();
 Object.assign(elements,{captureModal:modal,battleOutcome:element(),arenaView:element()});
 Object.assign(context,{visual(){},$:id=>elements[id],document:{},render(){},setTimeout:fn=>timers.push(fn),showRewardScreen:kind=>shown.push(kind),showEscapeScreen:()=>shown.push('escape'),returnToScanner:()=>owner.cancel(state),canonicalEnemyTurn:()=>shown.push('enemy'),battleTurnDelay:()=>1});
 context.window.DataByteScreen={closeAuxiliary(){}};
 const main=read(resolve(root,'main.js'));vm.runInContext(main.slice(main.indexOf('function showOutcome()'),main.indexOf('function beginScan()')),context);
 assert.equal(vm.runInContext('showOutcome()',context).ok,true);
 const click=elements.captureWinBtn.onclick;click();click();
 assert.equal(timers.length,1);assert.equal(calls.spend,0);
 timers.shift()();assert.equal(calls.spend,1);assert.deepEqual(shown,['captured']);
 click();assert.equal(timers.length,0);
 // A reset before animation completion must not spend against the replacement encounter.
 const g=downloadFixture({timers}),gstate=g.state;
 Object.assign(context,{state:gstate,session:g.session,creatures:{player:g.player,enemy:g.enemy}});context.window.DataByteDownload=g.owner;
 assert.equal(vm.runInContext('showOutcome()',context).ok,true);
 elements.captureWinBtn.onclick();g.owner.cancel(gstate);
 context.state={encounterReady:true};timers.shift()();assert.equal(g.calls.spend,0);
});

function statusFixture(){
 const window={},context=vm.createContext({window,Math:Object.assign(Object.create(Math),{random:()=>0})});
 vm.runInContext(read(resolve(root,'status-effects.js')),context);
 return {api:window.DataByteStatusRuntime,context,state:{playerStatus:[],enemyStatus:[],guarding:false,enemyGuarding:false,status:null,stability:100,over:false}};
}
test('status owner refreshes and caps stacks, skips self application boundary, ticks opposing status at target turn',()=>{
 const {api,state}=statusFixture(),player={hp:100},enemy={hp:100};
 const burn={id:'burn',target:'self',chance:100,durationTurns:3};
 assert.equal(api.applyMove(state,'player',burn,()=>0).applied,true);
 assert.equal(api.advanceTurn(state,'playerStatus',player).damage,0);
 assert.equal(state.playerStatus[0].duration,3);
 assert.equal(api.advanceTurn(state,'playerStatus',player).damage,2);
 for(let i=0;i<4;i++)api.applyMove(state,'enemy',{id:'burn',chance:100},()=>0);
 assert.equal(state.playerStatus[0].stacks,3);
 assert.equal(state.playerStatus[0].duration,3);
 assert.equal(api.advanceTurn(state,'enemyStatus',enemy).damage,0);
 for(let i=0;i<3;i++)assert.equal(api.advanceTurn(state,'playerStatus',player).damage,6);
 assert.equal(player.hp,80);assert.equal(state.playerStatus.length,0);
 assert.equal(api.applyMove(state,'player',{id:'constructor'},()=>0).applied,false);
 assert.equal(api.applyMove(state,'player',{id:'burn',chance:0},()=>0).applied,false);
 api.applyMove(state,'player',{id:'burn'},()=>0);
 enemy.hp=1;const lethal=api.advanceTurn(state,'enemyStatus',enemy);
 assert.equal(lethal.damage,1);assert.equal(lethal.defeated,true);assert.equal(enemy.hp,0);
});
test('status owner preserves modifiers, guard, independent glitch mirrors and read-only snapshots',()=>{
 const {api,state}=statusFixture(),player={hp:100},enemy={hp:100};
 const self=id=>api.applyMove(state,'player',{id,target:'self'},()=>0);
 const against=id=>api.applyMove(state,'enemy',{id},()=>0);
 self('charged');self('charged');self('boost');against('drained');against('glitched');against('shock');
 assert.equal(state.stability,95);assert.equal(state.status,'Glitched');
 assert.equal(api.attackMultiplier(state,'playerStatus'),.9*1.25**2*1.18);
 assert.equal(api.has(state,'playerStatus','charged'),false);
 assert.equal(api.attackMultiplier(state,'playerStatus'),.9*1.18);
 assert.equal(api.accuracy(state,'playerStatus',{accuracy:100}),82);
 assert.equal(api.speed(state,'playerStatus',100),Math.round(100*.8*1.12));
 self('guarded');assert.equal(api.consumePlayerGuard(state),true);assert.equal(api.consumePlayerGuard(state),false);
 assert.equal(api.incomingMultiplier(state,'playerStatus'),1.2*.55);
 api.advanceTurn(state,'enemyStatus',enemy);assert.equal(state.status,'Glitched');assert.equal(api.playerLeak(state),4);
 const before=JSON.stringify(state);api.badges(state,'playerStatus');api.has(state,'playerStatus','guarded');api.speed(state,'playerStatus',100);assert.equal(JSON.stringify(state),before);
 api.advanceTurn(state,'playerStatus',player);assert.equal(state.stability,95);
 api.clear(state,'playerStatus');assert.equal(state.status,null);assert.equal(state.guarding,false);assert.equal(api.playerLeak(state),0);
});
test('canonical enemy freeze advances duration even when the attack is blocked',()=>{
 const {api,context}=statusFixture(),state=createBattleState(),creatures={player:{name:'Player',hp:100},enemy:{name:'Enemy',hp:100}};
 state.transaction.ready();state.transaction.enter();
 api.applyMove(state,'player',{id:'freeze'},()=>0);
 Object.assign(context,{Status:api,state,creatures,render(){},runTurn:(token,fn)=>fn(),enemyProfile:()=>({move:'Hit',min:1,max:1,status:'glitched',glitch:0}),mapMove:x=>x,chooseEnemyMove:()=>null,resolveMoves:()=>[],tickTurnEnd:key=>api.advanceTurn(state,key,creatures.enemy)});
 const main=read(resolve(root,'main.js'));vm.runInContext(main.slice(main.indexOf('function canonicalEnemyTurn('),main.indexOf('function canonicalBattleAct(')),context);
 context.token=state.transaction.begin('move');vm.runInContext('canonicalEnemyTurn(token)',context);assert.equal(state.enemyStatus[0].duration,1);assert.equal(state.busy,false);
 context.token=state.transaction.begin('move');vm.runInContext('canonicalEnemyTurn(token)',context);assert.equal(state.enemyStatus.length,0);assert.equal(creatures.player.hp,100);
});
test('canonical status damage persists the selected duplicate-species UID and reports fainting once',()=>{
 const {api,context,state}=statusFixture(),calls=[],creatures={player:{name:'Player',hp:2},enemy:{name:'Enemy',hp:100}};
 Object.assign(state,{message:'Move resolved.'});
 api.applyMove(state,'enemy',{id:'burn'},()=>0);
 Object.assign(context,{Status:api,state,creatures,session:{starter:()=> 'second',findInstance:key=>({uid:key,id:'shared-species'}),updateHp:(...args)=>calls.push(args)},battlePlayerFainted:()=>{calls.push('fainted');state.over=true},battleEnemyFainted:()=>assert.fail('wrong side')});
 const main=read(resolve(root,'main.js'));
 vm.runInContext(main.slice(main.indexOf('function currentPlayerRecord()'),main.indexOf('function runTurn('))+main.slice(main.indexOf('function tickTurnEnd('),main.indexOf('function battleTurnDelay()')),context);
 vm.runInContext("tickTurnEnd('playerStatus');tickTurnEnd('playerStatus')",context);
 assert.deepEqual(calls,[['second',0],'fainted']);assert.match(state.message,/Move resolved.*suffered 2 burn damage/);
});
test('status HUD is a read-only snapshot and does not replace unchanged badges',async()=>{
 const {api,state}=statusFixture(),creatures={player:{hp:100,maxHp:100},enemy:{hp:100,maxHp:100}};
 api.applyMove(state,'player',{id:'shock'},()=>0);
 const before=JSON.stringify(state),hosts={},replacements=[];
 for(const key of ['playerStatus','enemyStatus'])hosts[key]={dataset:{},replaceChildren(...nodes){replacements.push([key,nodes]);}};
 const documentRef={createElement:()=>({dataset:{},setAttribute(){}}),querySelectorAll:()=>[]};
 const {renderBattleView}=await import('data:text/javascript;base64,'+Buffer.from(read(resolve(root,'battle-render.js'))).toString('base64'));
 const args={state,creatures,getElement:id=>hosts[id],documentRef,statusBadges:key=>api.badges(state,key)};
 renderBattleView(args);renderBattleView(args);
 assert.equal(replacements.length,2);assert.equal(replacements[1][1][0].textContent,'shock - 2');assert.equal(JSON.stringify(state),before);
});
test('status wrappers are retired from the active graph and precache; gameplay state mutations stay with owner',()=>{
 const main=read(resolve(root,'main.js')),sw=read(resolve(root,'sw.js')),owner=read(resolve(root,'status-effects.js'));
 for(const name of ['move-effects.js','battle-status.js']){
  assert.equal(entries.some(e=>e.includes(name)),false);assert.equal(main.includes(name),false);assert.equal(sw.includes(name),false);
 }
 assert.doesNotMatch(main,/state\.(playerStatus|enemyStatus|guarding|enemyGuarding|status)\s*=(?!=)/);
 assert.doesNotMatch(owner,/document\.|setInterval\(|setTimeout\(/);
});

function battleTurnFixture(){
 const timers=[],cancelled=[],state=createBattleState({setTimer:fn=>{timers.push(fn);return timers.length},clearTimer:id=>cancelled.push(id)});
 state.transaction.ready();state.transaction.enter();
 return {state,timers,cancelled,tx:state.transaction};
}
test('battle lifecycle admits one action and one pending response, and invalidates replayed callbacks',()=>{
 const {state,tx,timers,cancelled}=battleTurnFixture();let replies=0;
 const first=tx.begin('move');assert.ok(first);assert.equal(first.id,1);
 for(const kind of ['move','item','switch','download','retaliation'])assert.equal(tx.begin(kind),null);
 assert.equal(tx.later(first,()=>{replies++;tx.release(first)},5),true);
 assert.equal(tx.later(first,()=>assert.fail('duplicate response'),5),false);
 timers[0]();timers[0]();assert.equal(replies,1);assert.equal(state.busy,false);
 const second=tx.begin('item');assert.equal(second.id,2);assert.equal(tx.release(first),false);
 tx.later(second,()=>assert.fail('stale response'),5);tx.close();
 assert.equal(cancelled.length,1);timers[1]();assert.equal(state.encounterReady,false);assert.equal(state.busy,false);
 assert.equal(tx.ready(),false);assert.equal(tx.begin('move'),null);
});
test('battle outcomes are exclusive; forced replacement and optional victory Download are deliberate transitions',()=>{
 const {state,tx}=battleTurnFixture();let token=tx.begin('move');
 assert.equal(tx.finish('defeat',token),true);assert.equal(tx.finish('victory',token),false);
 assert.equal(tx.begin('move'),null);assert.equal(tx.begin('download'),null);
 const replacement=tx.begin('replacement');assert.ok(replacement);assert.equal(tx.resume(token),false);
 assert.equal(tx.resume(replacement),true);assert.equal(state.over,false);assert.equal(state.outcome,null);
 token=tx.begin('move');assert.equal(tx.finish('victory',token),true);assert.equal(tx.begin('replacement'),null);
 const download=tx.begin('download');assert.ok(download);assert.equal(tx.finish('captured',download),true);
 assert.equal(state.outcome,'victory');assert.equal(state.over,true);assert.equal(tx.finish('defeat',token),false);
});
test('canonical player moves and battle items share a lock; lethal hits settle before a conflicting status tick',()=>{
 const {api,context}=statusFixture(),{state,tx,timers}=battleTurnFixture(),calls={damage:0,spend:0,tick:0,victory:0,enemy:0};
 const creatures={player:{uid:'p',name:'Player',hp:30,maxHp:100,stats:{}},enemy:{name:'Enemy',hp:100,maxHp:100,stats:{}}};
 Object.assign(context,{visual(){},moveAnimation:()=>'claw-swipe',state,creatures,Status:api,render(){},battleTurnDelay:()=>1,playerMoveAccuracy:()=>100,playerDamage:()=>{calls.damage++;return 10},playerAttackMultiplier:()=>1,enemyIncomingMultiplier:()=>1,battleFeedback:()=> 'Hit',applyMoveEffects(){},persistPlayerHp(){},
  battleEnemyFainted:()=>{assert.equal(tx.finish('victory'),true);calls.victory++},tickTurnEnd:()=>{calls.tick++;return {defeated:false}},canonicalEnemyTurn:token=>{calls.enemy++;tx.release(token)},showBattleResult(){}});
 context.window.DataByteDownload={addPressure(){}};context.window.DataByteInventory={use:()=>{calls.spend++;return true}};
 const src=read(resolve(root,'main.js'));
 vm.runInContext(src.slice(src.indexOf('function runTurn('),src.indexOf('let scene'))+src.slice(src.indexOf('function canonicalBattleAct('),src.indexOf('function canonicalReset(')),context);
 assert.equal(vm.runInContext('canonicalBattleAct({power:10,name:"Hit"})',context),true);
 assert.equal(vm.runInContext('canonicalBattleAct({power:10,name:"Hit"})',context),false);
 assert.equal(vm.runInContext('consumeItemTurn("patch")',context),false);
 assert.equal(calls.damage,1);assert.equal(calls.spend,0);assert.equal(timers.length,1);
 timers[0]();timers[0]();assert.equal(calls.enemy,1);
 assert.equal(vm.runInContext('consumeItemTurn("patch")',context),true);assert.equal(creatures.player.hp,55);
 assert.equal(vm.runInContext('consumeItemTurn("patch")',context),false);assert.equal(calls.spend,1);timers[1]();
 creatures.enemy.hp=1;const ticks=calls.tick;
 vm.runInContext('canonicalBattleAct({power:10,name:"Hit"})',context);
 assert.equal(calls.victory,1);assert.equal(calls.tick,ticks);assert.equal(timers.length,2);
});
test('switch choice revalidates encounter and acquires lock before changing persistent lead',()=>{
 const {api,context}=statusFixture(),{state,tx,timers}=battleTurnFixture();let lead='a',writes=0;
 Object.assign(context,{state,Status:api,creatures:{player:{name:'B'}},session:{starter:()=>lead,party:()=>[{uid:'a',hp:100},{uid:'b',hp:80},{uid:'c',hp:0}],setStarter:k=>{writes++;lead=k;return true}},render(){},battleTurnDelay:()=>1,canonicalEnemyTurn:token=>tx.release(token)});
 const src=read(resolve(root,'main.js'));
 vm.runInContext(src.slice(src.indexOf('function runTurn('),src.indexOf('function consumeItemTurn('))+src.slice(src.indexOf('function canonicalSwitchTurn('),src.indexOf('window.DataByteBattle.switchTurn=')),context);
 assert.equal(vm.runInContext('canonicalSwitchTurn("b",{})',context),false);
 assert.equal(vm.runInContext('canonicalSwitchTurn("c",state)',context),false);
 const token=tx.begin('move');assert.equal(vm.runInContext('canonicalSwitchTurn("b",state)',context),false);assert.equal(writes,0);tx.release(token);
 assert.equal(vm.runInContext('canonicalSwitchTurn("b",state)',context),true);assert.equal(writes,1);assert.equal(timers.length,1);
 assert.equal(vm.runInContext('canonicalSwitchTurn("a",state)',context),false);assert.equal(writes,1);
 tx.close();timers[0]();assert.equal(state.busy,false);
});
test('battle lifecycle owns state flags; UI delegates navigation, item consumption and switching',()=>{
 const main=read(resolve(root,'main.js')),capture=read(resolve(root,'capture-control.js')),inventory=read(resolve(root,'inventory.js')),switchUi=read(resolve(root,'switch-ui.js')),navigation=read(resolve(root,'os-nav.js'));
 for(const source of [main,capture])assert.doesNotMatch(source,/state\.(busy|over|resultShown|battleStarted|encounterReady|outcome)\s*=(?!=)/);
 assert.match(inventory,/battle\?\.useItem\?\.\(id\)/);
 assert.match(switchUi,/switchTurn\?\.\(key,state\)/);assert.doesNotMatch(switchUi,/session\.setStarter\(/);
 assert.match(navigation,/DataByteBattle\?\.returnToScanner/);
 assert.doesNotMatch(main,/setTimeout\(canonicalEnemyTurn/);
});

test('enemy response resolves only the accepted token, with misses, lethal damage and escape precedence',()=>{
 const {api,context}=statusFixture(),{state,tx}=battleTurnFixture(),calls={damage:0,save:0,ticks:0,defeat:0,escape:0};
 const creatures={player:{name:'Lead',hp:100,stats:{}},enemy:{id:'wild',name:'Wild',hp:100,stats:{}}};
 let accuracy=1,roll=.9,hitDamage=30;
 context.Math.random=()=>roll;
 Object.assign(context,{visual(){},moveAnimation:()=>'claw-swipe',state,creatures,Status:api,render(){},runTurn:(token,fn)=>fn(),enemyProfile:()=>({move:'Strike',min:10,max:10,status:'shock',glitch:0,drain:5}),mapMove:x=>x,chooseEnemyMove:()=>({name:'Strike',power:10}),resolveMoves:()=>[],enemyMoveAccuracy:()=>accuracy,enemyDamage:()=>{calls.damage++;return hitDamage},playerIncomingMultiplier:()=>1,enemyAttackMultiplier:()=>1,battleFeedback:()=> 'Strike',applyMoveEffects(){},persistPlayerHp:()=>calls.save++,tickTurnEnd:()=>{calls.ticks++;return {defeated:false}},battlePlayerFainted:()=>{calls.defeat++;tx.finish('defeat')},showEscapeScreen:()=>calls.escape++});
 const src=read(resolve(root,'main.js'));vm.runInContext(src.slice(src.indexOf('function canonicalEnemyTurn('),src.indexOf('function canonicalBattleAct(')),context);
 context.token=tx.begin('move');vm.runInContext('canonicalEnemyTurn(token);canonicalEnemyTurn(token)',context);
 assert.equal(calls.damage,0);assert.equal(calls.ticks,1);assert.equal(state.busy,false);assert.equal(state.stability,98);
 accuracy=100;context.token=tx.begin('move');vm.runInContext('canonicalEnemyTurn(token)',context);
 assert.equal(creatures.player.hp,70);assert.equal(calls.save,1);assert.equal(calls.ticks,2);
 hitDamage=100;state.stability=5;context.token=tx.begin('move');vm.runInContext('canonicalEnemyTurn(token)',context);
 assert.equal(state.outcome,'escaped');assert.equal(calls.escape,1);assert.equal(calls.defeat,0);assert.equal(calls.ticks,2);
 assert.equal(calls.damage,2);assert.equal(calls.save,2);
});

test('encounter composition has one owner, no wrappers, and no cross-region or locked-form fallback',()=>{
 const species=[
  {id:'leovolt',name:'Leovolt',encounterRegion:'grove',rarity:'Rare'},
  {id:'kindlekid',name:'KindleKid',encounterRegion:'grove',rarity:'Common',runtime:{stability:80}},
  {id:'leothor',name:'Leothor',encounterRegion:'grove',version:'Megabyte'},
  {id:'scorpyone',name:'Scorpyone',encounterRegion:'rift',rarity:'Epic'}
 ];
 const {window,context,localStorage}=codeRuntime(species),s=window.DataByteSession,owner=window.DataByteEncounters;
 const codes=window.DataByteDiscoveryCodes,regions=window.DataByteRegions;
 assert.equal(s.createEncounter,owner.createEncounter);assert.equal(s.createCodeEncounter,owner.createCodeEncounter);
 for(const name of ['encounter-code.js','encounter-levels.js','stability-normalizer.js']){
  assert.ok(!entries.some(e=>clean(e)==='./'+name));
  assert.ok(!read(resolve(root,'sw.js')).includes(name));
 }
 const main=read(resolve(root,'main.js'));
 assert.doesNotMatch(main,/encounterPool|__threeBattleEncounter|__threeBattleAdminLevel|session\.createEncounter\(/);
 codes.queue('VL-DB001');
 const repeat=owner.prepare({playerId:'leovolt',currentId:'kindlekid'});
 assert.equal(repeat.ok,true);assert.equal(repeat.encounter.id,'kindlekid');assert.equal(repeat.encounter.region,'grove');
 assert.equal(repeat.encounter.rarity,'Common');assert.equal(repeat.encounter.stability,100);
 assert.equal(codes.pending(),'VL-DB001');assert.equal(s.seen().length,0);
 assert.equal(window.__threeBattleEncounterLevel,undefined);
 species.splice(1,1);
 const empty=owner.prepare({playerId:'leovolt'});
 assert.equal(empty.ok,false);assert.match(empty.message,/No eligible wild signals/);
 assert.equal(s.createEncounter('leovolt'),null);
 assert.equal(regions.select('rift'),false);assert.equal(regions.current().id,'grove');
 s.profileSet('region','rift');assert.equal(owner.prepare().ok,false);
 assert.match(owner.prepare().message,/region is locked/i);
 s.party=()=>[{uid:'lead',level:10}];s.starter=()=> 'lead';s.seen=()=>Array(8).fill('fixture');
 assert.equal(regions.select('rift'),true);
 vm.runInContext('Math.random=()=>0',context);
 const low=owner.prepare();assert.equal(low.encounter.id,'scorpyone');assert.equal(low.encounter.level,10);assert.equal(low.encounter.rarity,'Epic');
 vm.runInContext('Math.random=()=>0.999999',context);
 assert.equal(owner.prepare().encounter.level,35);
 assert.equal(codes.pending(),'VL-DB001');
 assert.equal(localStorage.getItem('vl_three_battle_discovery_codes'),null);
});

test('regional weighted selection preserves authored rarity and stage weights',()=>{
 const species=[
  {id:'leovolt',name:'Leovolt',encounterRegion:'grove',version:'Kilobyte',rarity:'Legendary'},
  {id:'leothor',name:'Leothor',encounterRegion:'grove',version:'Megabyte',rarity:'Epic'},
  {id:'leozues',name:'Leozues',encounterRegion:'grove',version:'Gigabyte',rarity:'Rare'}
 ];
 const {window,context,localStorage}=codeRuntime(species),owner=window.DataByteEncounters;
 localStorage.setItem('test-xp','495000');
 for(const [roll,id,rarity] of [[0.499999,'leovolt','Legendary'],[0.5,'leothor','Epic'],[0.799999,'leothor','Epic'],[0.8,'leozues','Rare']]){
  vm.runInContext('Math.random=()=>'+roll,context);
  const r=owner.prepare();assert.equal(r.encounter.id,id);assert.equal(r.encounter.rarity,rarity);
 }
});

test('arena presentation reads actual region and enemy level, not a name hash or global level',()=>{
 const arena={dataset:{},setAttribute(key,value){this[key]=value}},enemyLevel={};
 const document={getElementById:id=>({arenaView:arena,enemyLevel,enemyName:{textContent:'LEOVOLT'}}[id]||null)};
 const regions=[{id:'grove',name:'Pristine Grove',environment:'forest'},{id:'bay',name:'Signal Bay',environment:'bay'}];
 const window={addEventListener(){},DataByteRegions:{regions,current:()=>regions[0]},DataByteSession:{},DataByteBattle:{creatures:{enemy:{level:52}}}};
 const context=vm.createContext({window,document});
 for(const name of ['environment.js','battle-levels.js'])vm.runInContext(read(resolve(root,name)),context);
 window.DataByteEnvironment.sync('bay');assert.equal(arena.dataset.environment,'bay');assert.match(arena['aria-label'],/SIGNAL BAY/);
 window.DataByteEnvironment.sync('grove');assert.equal(arena.dataset.environment,'forest');
 window.DataByteBattleLevels.sync();assert.equal(enemyLevel.textContent,'LV 52');
 window.DataByteBattle.creatures.enemy.level=4;window.DataByteBattleLevels.sync();assert.equal(enemyLevel.textContent,'LV 4');
});

test('screen owner gates starter, routes exactly one primary screen and restores auxiliary panels',()=>{
 let lead='',nav,modal,worldClosed=0,switchClosed=0,returns=0;
 function el(){
  const classes=new Set();
  return {children:[],style:{},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,yes)=>yes?classes.add(k):classes.delete(k)},
   appendChild(child){child.parent?.removeChild(child);this.children.push(child);child.parent=this},
   removeChild(child){this.children=this.children.filter(c=>c!==child);child.parent=null},
   insertBefore(child){this.appendChild(child)},replaceChildren(){for(const child of [...this.children])this.removeChild(child)}};
 }
 const ids=Object.fromEntries(['app','starterView','scannerView','encounterView','arenaView','controlView','partyView','dexView','itemsView','missionView'].map(id=>[id,el()]));
 const body=el(),dialogBody=el(),closeBtn=el();
 ids.app.querySelector=()=>null;ids.app.appendChild(ids.itemsView);
 const document={body,getElementById:id=>ids[id],createElement:tag=>{
  if(tag==='nav')return nav=el();
  modal=el();modal.querySelector=selector=>selector==='.os-modal-body'?dialogBody:closeBtn;return modal;
 }};
 const window={DataByteSession:{starter:()=>lead},DataByteWorldMap:{close(){worldClosed++}},DataByteSwitchUI:{close(){switchClosed++}},DataByteBattle:{returnToScanner(){returns++}}};
 vm.runInNewContext(read(resolve(root,'os-nav.js')),{window,document});
 const ui=window.DataByteScreen,visible=()=>['starterView','scannerView','encounterView','arenaView','controlView'].filter(id=>!ids[id].classList.contains('hidden'));
 assert.equal(ui.owner,'os-nav.js');assert.equal(ui.current(),'starter');assert.deepEqual(visible(),['starterView']);assert.equal(ui.show('battle'),false);
 const select=id=>nav.onclick({target:{closest:()=>({dataset:{os:id}})}});
 select('scanner');assert.equal(returns,0);lead='lead-uid';assert.equal(ui.show('scanner'),true);assert.deepEqual(visible(),['scannerView']);
 select('items');assert.equal(dialogBody.children[0],ids.itemsView);
 ui.show('discovery');assert.equal(ids.itemsView.parent,ids.app);assert.ok(modal.classList.contains('hidden'));assert.deepEqual(visible(),['encounterView']);
 ui.show('battle');assert.deepEqual(visible(),['arenaView','controlView']);select('items');assert.equal(dialogBody.children[0],ids.itemsView);
 ui.closeAuxiliary();assert.equal(ids.itemsView.parent,ids.app);assert.ok(worldClosed>0&&switchClosed>0);
 select('scanner');assert.equal(returns,1);ui.show('scanner');assert.deepEqual(visible(),['scannerView']);
 assert.equal(ui.show('invalid'),false);
});

test('encounter and starter delegate route changes; retired observer and stale switch dialog stay removed',()=>{
 const main=read(resolve(root,'main.js')),encounter=read(resolve(root,'encounter.js')),starter=read(resolve(root,'starter.js')),switchUi=read(resolve(root,'switch-ui.js'));
 assert.doesNotMatch(encounter,/MutationObserver|dataset\.seen|classList\.(add|remove)\('hidden'\)/);
 assert.match(encounter,/enterBattle\?\.\(\)/);assert.match(encounter,/showCapturePrompt/);
 assert.match(starter,/DataByteScreen\.show\('scanner'\)/);assert.doesNotMatch(starter,/scanner\.classList/);
 assert.match(main,/DataByteScreen\.show\('discovery'\)/);assert.match(main,/DataByteScreen\.show\('battle'\)/);
 assert.match(switchUi,/activeModal !== modal/);assert.match(switchUi,/if \(activeModal \|\|/);assert.match(main,/function showBattleResult[^]*?DataByteScreen\.closeAuxiliary/);
 assert.ok(entries.findIndex(x=>x.startsWith('./os-nav.js'))<entries.findIndex(x=>x.startsWith('./starter.js')));
});


test('fresh wallet, scanner purchase, exact price and zero balances are independent',()=>{
 const {window}=upgradeRuntime(JSON.parse(read(resolve(root,'data/species.json'))).species),s=window.DataByteSession;
 assert.equal(s.coins(),3);assert.equal(s.bytecoins(),0);
 assert.equal(s.buyDataByteCoin(),false);
 assert.equal(s.addBytecoins(25),25);
 window.DataByteScreen={current:()=> 'battle'};
 assert.equal(s.buyDataByteCoin(),false);
 window.DataByteScreen={current:()=> 'scanner'};
 assert.equal(s.buyDataByteCoin(),true);
 assert.equal(s.coins(),4);assert.equal(s.bytecoins(),0);
 assert.equal(s.buyDataByteCoin(),false);
 for(let i=0;i<4;i++)assert.equal(s.spendCoin(),true);
 assert.equal(s.coins(),0);assert.equal(s.spendCoin(),false);
 assert.equal(s.addCoins(0.5),false);assert.equal(s.addBytecoins(-1),false);
 assert.equal(s.resetSave(),true);assert.equal(s.coins(),3);assert.equal(s.bytecoins(),0);
});
test('victory currency and optional container are independent of direct Download and settled once',()=>{
 const {window,context}=upgradeRuntime(JSON.parse(read(resolve(root,'data/species.json'))).species),s=window.DataByteSession;
 vm.runInContext(read(resolve(root,'battle-rewards.js')),context);
 const r=window.DataByteBattleRewards, enemy={id:'leovolt',level:1};
 vm.runInContext('Math.random=()=>0.1',context);
 const v={enemy,outcome:'victory'};
 assert.equal(r.settleVictory(v).coins,0);assert.equal(r.settleVictory(v).bytecoins,10);
 assert.equal(s.bytecoins(),10);assert.equal(s.coins(),3);
 vm.runInContext('Math.random=()=>0.099999',context);
 const bonus={enemy,outcome:'victory'};
 assert.equal(r.settleVictory(bonus).coins,1);assert.equal(s.coins(),4);
 assert.equal(s.spendCoin(),true);bonus.captureSucceeded=true;
 assert.equal(r.settle(bonus,'captured').coins,1);assert.equal(s.coins(),3);
 const direct={enemy,captureSucceeded:true};
 assert.equal(s.spendCoin(),true);assert.equal(r.settle(direct,'captured').coins,0);
 assert.equal(r.summary(direct,'captured').bytecoins,0);assert.equal(s.coins(),2);assert.equal(s.bytecoins(),20);
});

test('Advanced Bytes reads canonical exact UID, displays fractional origins and returns to details without mutation',()=>{
 const source=read(resolve(root,'slots-ui.js'));
 const body=source.slice(source.indexOf('  function openAdvancedBytes('),source.indexOf('  function openBranchChoices('));
 const selected={uid:'owned-2',name:'Leovolt',configurations:['Voltricity']};
 const nodes=new Map(),node=()=>({textContent:'',children:[],appendChild(child){this.children.push(child)}});
 const modal={querySelector:key=>{if(!nodes.has(key))nodes.set(key,node());return nodes.get(key)},classList:{add(){}}};
 let returned=null,closed=0;
 const api={findInstance:id=>id===selected.uid?selected:null,byteProgress:item=>{assert.equal(item,selected);return {total:12,origins:{Acoustic:4.5,Spam:4.5},unknown:3}},spriteProgress:()=>({level:1,nextXp:100}),evolutionPreview:id=>{assert.equal(id,selected.uid);return {branches:[{next:{name:'Example'},configuration:'Acoustic',bytes:4.5,minimumBytes:5,ok:false}]}},roster:()=>[{configurations:['Voltricity','Acoustic','Spam','Thermal']}]};
 const context=vm.createContext({session:()=>api,ensureModal:()=>modal,document:{createElement:node},openInfo:(...args)=>returned=args,closeModal:()=>closed++});
 vm.runInContext(body+'\nopenAdvancedBytes("owned-2","repository",null);',context);
 const rows=nodes.get('[data-byte-origins]').children;
 assert.equal(rows.find(x=>x.textContent==='Acoustic ').children[0].textContent,'4.5');
 assert.equal(rows.find(x=>x.textContent==='Thermal ').children[0].textContent,'0');
 assert.ok(rows.some(x=>x.textContent==='Unknown origin: 3 Bytes'));
 assert.match(nodes.get('[data-byte-upgrades]').children[0].textContent,/4.5 \/ 5 Acoustic Bytes · Locked/);
 nodes.get('[data-bytes-back]').onclick();assert.deepEqual(returned,[selected,'repository',null]);
 vm.runInContext('openAdvancedBytes("missing","repository",null)',context);assert.equal(closed,1);
});


test('command deck retains descriptions, live accuracy and canonical status explanations',()=>{
 const source=read(resolve(root,'main.js'));
 const body=source.slice(source.indexOf('function renderMoves(){'),source.indexOf('\n',source.indexOf('function renderMoves(){')));
 const actions={innerHTML:''},move={name:'Ember Ram',configuration:'Thermal',copy:'Strike the target with Thermal energy.',power:28,statusEffect:{id:'charged',chance:15,target:'self'}};
 const window={};vm.runInNewContext(read(resolve(root,'status-effects.js')),{window});
 const context=vm.createContext({moves:[],creatures:{player:{id:'kindlekid'}},resolveMoves:()=>[move],$:()=>actions,Status:window.DataByteStatusRuntime,playerMoveAccuracy:()=>98});
 vm.runInContext(body+'\nrenderMoves();', context);
 assert.match(actions.innerHTML,/Strike the target with Thermal energy/);
 assert.match(actions.innerHTML,/15% Charge \(self\): Your next successful attack deals increased damage/);
 assert.match(actions.innerHTML,/data-move-accuracy="0">98%/);
 assert.equal((source.match(/actions'\)\.innerHTML\s*=/g)||[]).length,1);
 const css=read(resolve(root,'styles.css'));
 const mobile=css.match(/@media\(max-width:650px\)\{\s*\.actions\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)[\s\S]*?\.action span\{display:none\}\s*\}/);
 assert.ok(mobile,'Compact mobile command deck retains four buttons and hides inline descriptions');
 const info=read(resolve(root,'move-info.js'));
 assert.match(info,/button\.querySelector\('span'\)\?\.textContent/);
 assert.match(info,/showInfo\(button\)/);
});

test('wallet save round trip preserves zero containers and currency; invalid imports do not mutate balances',()=>{
 const live=JSON.parse(read(resolve(root,'data/species.json'))).species;
 const s=upgradeRuntime(live).window.DataByteSession;
 for(let i=0;i<3;i++)assert.equal(s.spendCoin(),true);
 assert.equal(s.addBytecoins(49),49);
 const save=s.exportSave();
 assert.equal(save.coins,0);assert.equal(save.bytecoins,49);
 const restored=upgradeRuntime(live).window.DataByteSession;
 assert.equal(restored.importSave(JSON.stringify(save)).ok,true);
 assert.equal(restored.coins(),0);assert.equal(restored.bytecoins(),49);
 for(const patch of [{coins:-1},{coins:0.5},{bytecoins:-1},{bytecoins:0.5}]){
  assert.equal(restored.importSave(JSON.stringify({...save,...patch})).ok,false);
  assert.equal(restored.coins(),0);assert.equal(restored.bytecoins(),49);
 }
 restored.buyDataByteCoin();
 assert.equal(restored.coins(),1);assert.equal(restored.bytecoins(),24);
 assert.equal(restored.buyDataByteCoin(),false);
 assert.equal(restored.coins(),1);assert.equal(restored.bytecoins(),24);
});
test('Advanced Bytes has a bounded viewport and separate scroll body at desktop and mobile widths',()=>{
 const css=read(resolve(root,'styles.css')),source=read(resolve(root,'slots-ui.js'));
 assert.match(css,/\.capture-modal \.advanced-bytes-card\{[^}]*max-height:calc\(100dvh - 36px\)[^}]*overflow:hidden/);
 assert.match(css,/\.advanced-bytes-body\{[^}]*min-height:0[^}]*overflow-y:auto/);
 assert.match(css,/\.advanced-bytes-header \[data-bytes-back\]\{[^}]*position:static/);
 assert.match(css,/@media\(max-width:650px\)\{\.capture-modal \.advanced-bytes-card\{max-height:calc\(100dvh - 24px\)/);
 assert.match(source,/advanced-bytes-header[^]*?data-bytes-back[^]*?data-bytes-name[^]*?advanced-bytes-body[^]*?data-byte-origins/);
});

// Structural guard for the mobile encounter layout; real viewport behavior needs browser testing.
test('mobile encounter actions retain an accessible scroll path',()=>{
 const css=read(resolve(root,'styles.css'));
 assert.match(html,/id="abandonSignalBtn"/);
 assert.match(css,/#app:has\(> #encounterView:not\(\.hidden\)\)\{overflow-y:auto;/);
 assert.match(css,/\.encounter-panel\{height:auto;min-height:0;max-height:none;/);
 assert.match(css,/\.encounter-actions #abandonSignalBtn\{grid-column:1\/-1\}/);
 assert.doesNotMatch(css,/\.encounter-panel\{height:calc\(100dvh - (?:150|260)px\)/);
});


test('PWA startup registers once and never reloads on service worker activation',async()=>{
 const listeners={},workerListeners={};let reloads=0,registers=0,updates=0;
 const window={addEventListener:(name,cb)=>{listeners[name]=cb},location:{reload:()=>reloads++}};
 const navigator={serviceWorker:{controller:{},addEventListener:(name,cb)=>{workerListeners[name]=cb},register:async()=>{registers++;return {update:()=>updates++}}}};
 const document={querySelector:()=>null,getElementById:()=>null};
 vm.runInNewContext(read(resolve(root,'pwa.js')),{window,navigator,document,console});
 listeners.load();await Promise.resolve();
 workerListeners.controllerchange?.();workerListeners.controllerchange?.();
 assert.equal(registers,1);assert.equal(updates,0);assert.equal(reloads,0);
});
