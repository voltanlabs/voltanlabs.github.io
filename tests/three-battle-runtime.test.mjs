import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import vm from 'node:vm';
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
test('victory and capture rewards settle once and target active UID',()=>{
 const calls={xp:0,coins:0,items:0,instance:[]};
 const window={DataByteSession:{party:()=>[{id:'same',uid:'first'},{id:'same',uid:'second'}],starter:()=> 'second',addSpriteXp:(id,xp)=>calls.instance.push([id,xp]),addCoins:n=>calls.coins+=n},DataByteProgression:{addXp:n=>calls.xp+=n},DataByteInventory:{add:()=>calls.items++},dispatchEvent(){}};
 vm.runInNewContext(read(resolve(root,'battle-rewards.js')),{window,CustomEvent:class{}});
 const api=window.DataByteBattleRewards,state={enemy:{level:10,rarity:'Rare'}};
 const v=api.settleVictory(state);api.settleVictory(state);
 const c=api.settleCaptureBonus(state);api.settleCaptureBonus(state);
 assert.equal(calls.coins,1);assert.equal(calls.items,1);
 assert.equal(c.xp,Math.max(5,Math.round(v.xp*.25)));
 assert.equal(calls.xp,v.xp+c.xp);
 assert.deepEqual(calls.instance,[['second',v.xp],['second',c.xp]]);
});

test('public Data Discovery entry forwards to production without retired bootstrap',()=>{
 const legacy=read(resolve('databyte-discovery.html'));
 assert.match(legacy,/three-battle\/index\.html\?from=legacy-discovery/);
 assert.doesNotMatch(legacy,/dd-app-bootstrap\.js|dd-runtime-bundle\.js/);
 assert.ok(entries.some(entry=>clean(entry)==='./main.js'));
});
