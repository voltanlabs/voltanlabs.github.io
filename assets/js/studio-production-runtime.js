// Static source inspection only; never executes game scripts.
(function(){
 const entry='/three-battle/index.html';
 async function read(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(r.status+' '+url);return r.text();}
 async function inspect(){
  const page=new DOMParser().parseFromString(await read(entry),'text/html');
  const base=new URL(entry,location.origin);
  const entries=[...page.querySelectorAll('script[src]')].map(s=>({url:new URL(s.getAttribute('src'),base).href,mode:s.type==='module'?'module':'classic'}));
  const nodes=new Map(),edges=[],failures=[],sources=new Map();
  async function visit(url){
   if(nodes.has(url))return;
   const node={url,status:'pending'};nodes.set(url,node);
   if(new URL(url).origin!==location.origin){node.status='external-unchecked';return;}
   try{
    const source=await read(url);node.status='reachable';sources.set(new URL(url).pathname,source);
    if(/^\s*(?:<!doctype html|<html)/i.test(source))throw Error('HTML returned instead of script');
    const imports=[...source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["'](\.{1,2}\/[^"']+)["']/g)].map(m=>new URL(m[1],url).href);
    for(const target of new Set(imports))edges.push({from:url,to:target});
    await Promise.all(imports.map(visit));
   }catch(e){node.status='failed';failures.push({url,error:String(e)});}
  }
  await Promise.all(entries.map(e=>visit(e.url)));
  const systems=[['Currency and containers','session.js',['bytecoins','buyDataByteCoin','containerPrice']],['Battle rewards','battle-rewards.js',['addBytecoins','addCoins']],['Configuration Bytes','instance-storage.js',['addSpriteBytes','byteProgress']],['Advanced Bytes','slots-ui.js',['byteProgress','advanced-bytes-card']],['Sprite animation','sprite-animation.js',['validateAtlas','createSpriteAnimationCore']],['Move resolution','move-catalog.js',['learnVersion']],['Download transaction','capture-control.js',['DataByteDownload']]].map(([label,file,symbols])=>{const source=sources.get('/three-battle/'+file);const missing=symbols.filter(symbol=>!source?.includes(symbol));return {label,file,symbols,missing,status:missing.length?'review-required':'source-present'};});
  return {scope:'production-static-source',systems,entry,generatedAt:new Date().toISOString(),entries,nodes:[...nodes.values()],edges,failures,duplicateEntries:entries.filter((e,i)=>entries.findIndex(x=>new URL(x.url).pathname===new URL(e.url).pathname)!==i),executionVerified:false};
 }
 async function render(){
  const mount=document.getElementById('productionRuntime');if(!mount)return;
  const status=document.getElementById('productionRuntimeStatus'),list=document.getElementById('productionRuntimeList');
  try{
   const report=await inspect();window.VOLTAN_PRODUCTION_RUNTIME_SOURCE=report;
   status.textContent=report.entries.length+' entry scripts · '+report.nodes.length+' source URLs · '+report.edges.length+' static import edges · '+report.failures.length+' failed requests · '+report.duplicateEntries.length+' duplicate entries. Execution not tested.';
   for(const system of report.systems){const li=document.createElement('li');li.textContent=system.status+' — '+system.label+' ('+system.file+')';list.append(li);}
   for(const n of report.nodes){const li=document.createElement('li');li.textContent=n.status+' — '+new URL(n.url).pathname+new URL(n.url).search;list.append(li);}
   document.getElementById('copyProductionGraph').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(JSON.stringify(report,null,2));e.target.textContent='Copied';}catch{e.target.textContent='Copy failed';}});
  }catch(e){status.textContent='Source inspection failed: '+String(e);}
 }
 window.VoltanProductionRuntime={inspect};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
