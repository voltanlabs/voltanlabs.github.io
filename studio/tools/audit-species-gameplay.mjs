#!/usr/bin/env node
// Read-only measurement of current production data owners; never a balance catalog.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../',import.meta.url));
const read=path=>readFile(resolve(root,path),'utf8');
const json=async path=>JSON.parse(await read(path));
const catalog=await json('three-battle/data/species.json');
const moves=await json('three-battle/data/moves.json');
const registry=await json('studio/databytesprites/species-registry.v28.json');
const chart=await json('studio/databytesprites/type-chart.json');
const canon=new Map(registry.species.map(s=>[s.id,s]));
const tiers={Kilobyte:1,Megabyte:2,Gigabyte:3,Terrorbyte:4};
const validConfigs=new Set(chart.configurations.map(c=>c.id));
const local=new Map(), listeners={};
const localStorage={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)};
const fixture={adminXp:495000,random:0};
const window={DataByteProgression:{xp:()=>fixture.adminXp},addEventListener:(k,f)=>(listeners[k]??=[]).push(f),dispatchEvent(){}};
const math=Object.create(Math);math.random=()=>fixture.random;
const document={getElementById:()=>null,addEventListener(){}};
class XMLHttpRequest {
 open(method,path){this.path=path.split('?')[0];}
 send(){const data={'./data/species.json':catalog,'./data/moves.json':moves}[this.path];assert.ok(data,'Unexpected request '+this.path);this.status=200;this.responseText=JSON.stringify(data);}
}
const context=vm.createContext({window,document,localStorage,XMLHttpRequest,CustomEvent:class{},Math:math,console,creatures:{enemy:{}},state:{}});
const scripts=['data/runtime-data.js','status-effects.js','authored-moves.js','move-catalog.js','roster-loader.js','session.js','species-progression.js','instance-storage.js','capture-control.js','regions.js','region-encounters.js','discovery-codes.js'];
const html=await read('three-battle/index.html');
let prior=-1;
for(const path of scripts){
 const index=html.indexOf('src="./'+path);
 assert.ok(index>prior,'Production script order changed: '+path);prior=index;
 vm.runInContext(await read('three-battle/'+path),context,{filename:path});
}
const s=window.DataByteSession,p=window.DataByteProgressionData,codes=window.DataByteDiscoveryCodes;
s.party=()=>[{uid:'audit-lead',level:100}];s.starter=()=> 'audit-lead';s.seen=()=>registry.species.map(s=>s.id);
const effective=s.roster(), catalogIds=new Set(catalog.species.map(s=>s.id));
assert.equal(effective.length,catalogIds.size,'Unexpected effective roster length');
assert.deepEqual([...effective.map(s=>s.id)].sort(),[...catalogIds].sort(),'Effective roster differs from catalog');
const statusIds=new Set(Object.keys(window.DataByteStatusRuntime.definitions));
const authored=window.THREE_BATTLE_AUTHORED_MOVES;
const main=await read('three-battle/main.js');
assert.equal(typeof window.DataByteDownload?.chance,'function','Download owner unavailable');
assert.ok(main.includes('window.THREE_BATTLE_MOVE_FOR_SPECIES?.(id,species)'),'Battle move resolver changed; review audit');
const statSource=await read('three-battle/instance-storage.js');
const basesSource=statSource.match(/const statBases = (\{[^\n]+\});/)?.[1];
assert.ok(basesSource,'Stat profile declaration changed; review audit');
const bases=vm.runInNewContext('('+basesSource+')');
function captureChance(encounter,hp,pressure,stability){
 context.creatures.enemy={...encounter,hp,maxHp:100};
 context.state={capturePressure:pressure,maxStability:encounter.maxStability,stability};
 return window.DataByteDownload.chance(context.state,context.creatures.enemy);
}
const records=[];
for(const c of [...effective].sort((a,b)=>a.dex.localeCompare(b.dex))){
 const canonical=canon.get(c.id),code=codes.codeFor(c.id),stage=p.stageFor(c),canonicalStage=tiers[c.version];
 assert.ok(canonical&&code==='VL-DB'+canonical.dex,'Canonical identity mismatch '+c.id);
 assert.deepEqual([...c.configurations],canonical.configurations,'Configuration metadata drift '+c.id);
 assert.deepEqual([...c.alignments],canonical.alignments,'Alignment metadata drift '+c.id);
 const region=window.DataByteRegions.regions.find(r=>window.DataByteRegions.speciesByRegion[r.id]?.some(e=>e.id===c.id));
 assert.ok(region,'Missing region '+c.id);s.profileSet('vl_three_battle_region',region.id);
 fixture.random=0;const low=s.createCodeEncounter(code);
 fixture.random=0.999999;const high=s.createCodeEncounter(code);
 assert.ok(low.ok&&high.ok&&low.encounter.id===c.id&&high.encounter.id===c.id,'Code encounter unavailable at unlocked profile: '+c.id);
 const a=low.encounter,b=high.encounter;
 const moveset=window.THREE_BATTLE_MOVE_FOR_SPECIES(c.id,c);
 assert.equal(moveset.length,4,'Incomplete move set: '+c.id);
 assert.equal(new Set(moveset.map(m=>m.id)).size,4,'Duplicate move ID: '+c.id);
 assert.equal(new Set(moveset.map(m=>m.name.trim().toLowerCase())).size,4,'Duplicate move name: '+c.id);
 for(const m of moveset){
  assert.ok(tiers[m.learnVersion]&&tiers[m.learnVersion]<=canonicalStage,'Invalid move Version: '+c.id+'/'+m.id);
  assert.ok(m.id==='signal-strike'||c.configurations.includes(m.configuration),'Invalid move Configuration: '+c.id+'/'+m.id);
  assert.ok(!m.statusEffect||statusIds.has(m.statusEffect.id),'Undefined move status: '+c.id+'/'+m.id);
 }
 const moveRows=moveset.map(m=>{
  const origin=window.THREE_BATTLE_DATA.moves.includes(m)?'catalog':authored.includes(m)?'authored-runtime':'generated-fallback';
  const explicit=m.learnedBy?.includes(c.id)===true;
  return {id:m.id,name:m.name,configuration:m.configuration,origin,speciesAssigned:explicit,learnVersion:m.learnVersion??null,
   aboveCanonicalVersion:(tiers[m.learnVersion]??0)>canonicalStage,
   configurationOutsideSpecies:!c.configurations.includes(m.configuration)&&m.id!=='signal-strike',
   statusEffect:m.statusEffect?.id??null,statusDefined:!m.statusEffect||statusIds.has(m.statusEffect.id)};
 });
 const keys=['attack','defense','speed'];
 const declared=keys.every(k=>Number.isInteger(c.battleStats?.[k])&&c.battleStats[k]>0)&&keys.reduce((n,k)=>n+c.battleStats[k],0)===180;
 assert.ok(declared,'Invalid authored stat budget: '+c.id);
 const baseKey=declared?null:Object.hasOwn(bases,c.primaryConfiguration)?c.primaryConfiguration:'Default';
 fixture.random=0;
 // Repeat at a fixed UID independent of time to make the report deterministic.
 const owned=s.refreshInstance({...c,uid:'audit-'+c.id,xp:0,captureHp:80,hp:80,stats:{crit:0}});
 assert.ok(keys.every(k=>Math.abs(owned.statRolls[k]-c.battleStats[k])<=6),'Runtime stat profile mismatch: '+c.id);
 const stableSample={level:owned.level,maxHp:owned.maxHp,stats:owned.stats};
 const flags=[];
 if(canonicalStage!==stage)flags.push('runtime-stage-differs-from-canon');
 if(!c.battleStats)flags.push('no-declared-battle-stats');
 if(baseKey==='Default')flags.push('default-stat-profile');
 if(!moveRows.some(m=>m.speciesAssigned))flags.push('no-species-assigned-move');
 if(moveRows.some(m=>m.aboveCanonicalVersion))flags.push('move-above-canonical-version');
 if(moveRows.some(m=>m.configurationOutsideSpecies))flags.push('move-outside-species-configurations');
 if(moveRows.some(m=>!m.statusDefined))flags.push('undefined-move-status');
 if(c.configurations.some(id=>!validConfigs.has(id)))flags.push('configuration-not-in-chart');
 if(c.alignments.length!==1)flags.push('multi-alignment-active-policy');
 if(c.runtime?.stability!==a.maxStability)flags.push('stability-normalized');
 records.push({id:c.id,dex:c.dex,name:c.name,code,version:c.version,runtimeStage:stage,configurations:c.configurations,alignments:c.alignments,activeAlignment:c.alignment,
  rarity:{production:c.rarity,canonical:canonical.rarity??null,source:'production-catalog'},
  stats:{declared,source:declared?'authored-species-profile':'procedural-instance-roll',configurationBase:baseKey,attackDefenseSpeedBase:declared?keys.map(k=>c.battleStats[k]):bases[baseKey],fixedUidLevelOneSample:stableSample},
  moves:moveRows,abilityDeclaration:c.abilities??null,
  encounter:{region:region.id,minimumSeen:region.needed,minimumLeadLevel:region.neededLevel,minimumAdminLevel:p.wildMinAdminLevel(c),wildLevelRange:[a.level,b.level],exactCodeVerified:a.scanCode===code&&b.scanCode===code},
  download:{declaredChance:c.runtime?.captureChance??null,declaredStability:c.runtime?.stability??null,effectiveStability:a.maxStability,fullHpNoPressureChanceAtLevelBounds:[captureChance(a,100,0,a.maxStability),captureChance(b,100,0,b.maxStability)],lowHpMaxPressureChanceAtLevelBounds:[captureChance(a,1,35,a.maxStability),captureChance(b,1,35,b.maxStability)]},
  flags});
}
const tally=values=>Object.fromEntries([...values.reduce((m,v)=>m.set(v,(m.get(v)||0)+1),new Map())].sort(([a],[b])=>String(a).localeCompare(String(b))));
const count=flag=>records.filter(r=>r.flags.includes(flag)).length;
const summary={productionSpecies:records.length,canonicalSpecies:registry.species.length,draftNotInProduction:registry.species.filter(c=>!catalogIds.has(c.id)).length,
 declaredBattleStats:records.filter(r=>r.stats.declared).length,defaultStatProfile:count('default-stat-profile'),
 explicitSpeciesMoveCoverage:records.length-count('no-species-assigned-move'),generatedFallbackMoveCoverage:records.filter(r=>r.moves.some(m=>m.origin==='generated-fallback')).length,
 moveAboveCanonicalVersion:count('move-above-canonical-version'),moveOutsideSpeciesConfigurations:count('move-outside-species-configurations'),
 undefinedMoveStatus:count('undefined-move-status'),declaredAbilities:records.filter(r=>r.abilityDeclaration!=null).length,
 runtimeStageMismatches:count('runtime-stage-differs-from-canon'),multiAlignmentSpecies:count('multi-alignment-active-policy'),
 invalidConfigurations:count('configuration-not-in-chart'),canonicalRarityDeclared:records.filter(r=>r.rarity.canonical!=null).length,productionRarityDeclared:records.filter(r=>r.rarity.production!=null).length,
 normalizedStability:count('stability-normalized'),distinctEffectiveStability:[...new Set(records.map(r=>r.download.effectiveStability))].sort((a,b)=>a-b),
 exactCodeEncounterVerified:records.filter(r=>r.encounter.exactCodeVerified).length,regionCounts:tally(records.map(r=>r.encounter.region)),rarityCounts:tally(records.map(r=>r.rarity.production)),
 fullHpDownloadChanceRange:[Math.min(...records.flatMap(r=>r.download.fullHpNoPressureChanceAtLevelBounds)),Math.max(...records.flatMap(r=>r.download.fullHpNoPressureChanceAtLevelBounds))],
 lowHpMaxPressureAt95BothBounds:records.filter(r=>r.download.lowHpMaxPressureChanceAtLevelBounds.every(x=>x===95)).length,
 catalogSpeciesMoveSets:moves.speciesMoveSets.length,canonicalVersionCounts:tally(records.map(r=>r.version)),runtimeStageCounts:tally(records.map(r=>r.runtimeStage)),moveOriginCounts:tally(records.flatMap(r=>r.moves.map(m=>m.origin)))};
const audit={schemaVersion:'1.0.0',scope:'production-static-species-gameplay-audit',sourceVersion:registry.sourceVersion,executionVerified:false,gameplayReadinessVerified:false,
 sources:{catalog:'/three-battle/data/species.json',registry:'/studio/databytesprites/species-registry.v28.json',moves:'/three-battle/data/moves.json',authoredMoves:'/three-battle/authored-moves.js',moveResolver:'/three-battle/move-catalog.js',stats:'/three-battle/instance-storage.js',progression:'/three-battle/species-progression.js',regions:'/three-battle/region-encounters.js',download:'/three-battle/capture-control.js'},
 methodology:['Isolated deterministic VM runs selected production data owners in HTML order; no browser, saves or battle turns touched. Code encounters use a fully unlocked fixture profile; this proves exact identity and data composition, not accessibility from a fresh profile.','Stats sample is a fixed-UID level-one instance with 80 capture HP and zero crit; it is not an authored species stat or a wild range.','Moves are the four selected by the runtime resolver for each species; Four distinct moves, declared eligible Version, Configuration compatibility and defined statuses are enforced. Universal Signal Strike is exempt from off-Configuration flag.','Download samples hold stability at maximum and compare full HP/zero pressure against 1% HP/35 pressure at regional level endpoints; not encounter probabilities.','Canonical rarity is separate from inherited production rarity. Regional selection weights by runtime stage, not rarity. No data from external games was used.'],
 summary,records};
// Keep a readable summary and one compact line per species to avoid excessive duplication.
const header=JSON.stringify({...audit,records:[]},null,2);
const content=header.replace('"records": []','"records": [\n'+records.map(r=>'    '+JSON.stringify(r)).join(',\n')+'\n  ]')+'\n',output=resolve(root,'studio/databytesprites/species-gameplay-audit.json');
const arg=process.argv[2];assert.ok(process.argv.length===3&&['--write','--check'].includes(arg),'Usage: audit-species-gameplay.mjs --write|--check');
if(arg==='--write'){const temp=output+'.tmp-'+process.pid;await writeFile(temp,content);await rename(temp,output);}
else assert.equal(await readFile(output,'utf8'),content,'Species gameplay audit is stale; regenerate and review.');
console.log('Species gameplay audit:',summary);
