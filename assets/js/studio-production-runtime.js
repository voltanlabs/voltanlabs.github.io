// Static source inspection only; never executes game scripts.
(function(){
 const entry='/three-battle/index.html';
 async function read(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(r.status+' '+url);return r.text();}
 async function inspectAnimations(base){
  const result={scope:'animation-assets',executionVerified:false,records:[],failures:[]};
  try{
   const registry=JSON.parse(await read(new URL('./data/animation-registry.json',base)));
   if(registry.schemaVersion!==1||!registry.species||typeof registry.species!=='object')throw Error('Invalid registry');
   const catalog=JSON.parse(await read(new URL('./data/species.json',base)));
   const ids=new Set(catalog.species.map(s=>s.id));
   await Promise.all(Object.entries(registry.species).map(async ([id,entry])=>{
    const record={id,revision:entry.revision,manifest:entry.manifest,status:'pending',assets:[]};result.records.push(record);
    try{
     if(!ids.has(id))throw Error('Unknown species ID');
     const url=new URL(entry.manifest,base);
     if(url.origin!==location.origin)throw Error('External manifest');
     const m=JSON.parse(await read(url));
     if(m.schemaVersion!==1||m.sprite!==id||!Number.isInteger(m.columns)||m.columns<1||!Number.isInteger(m.rows)||m.rows<1||m.cellWidth!==256||m.cellHeight!==256||!m.animations?.['battle-ready'])throw Error('Invalid atlas metadata');
     record.clips=Object.keys(m.animations);
     for(const key of ['atlas','effectsAtlas']){
      if(typeof m[key]!=='string'||!m[key])throw Error('Missing '+key);
      const asset=new URL(m[key],url);if(asset.origin!==location.origin)throw Error('External atlas');
      const response=await fetch(asset,{cache:'no-store'});if(!response.ok)throw Error('Missing '+key);
      const bitmap=await createImageBitmap(await response.blob());
      const width=bitmap.width,height=bitmap.height;bitmap.close();
      record.assets.push({url:asset.pathname,width,height});
      if(width!==m.columns*m.cellWidth||height!==m.rows*m.cellHeight)throw Error('Atlas dimensions mismatch');
     }
     record.status='assets-verified';
    }catch(e){record.status='failed';result.failures.push({id,error:String(e)});}
   }));
   result.records.sort((a,b)=>a.id.localeCompare(b.id));
  }catch(e){result.failures.push({error:String(e)});}
  result.status=result.failures.length?'failed':'passed';return result;
 }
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
  const animationAssets=await inspectAnimations(base);
  return {scope:'production-static-source',systems,animationAssets,entry,generatedAt:new Date().toISOString(),entries,nodes:[...nodes.values()],edges,failures,duplicateEntries:entries.filter((e,i)=>entries.findIndex(x=>new URL(x.url).pathname===new URL(e.url).pathname)!==i),executionVerified:false};
 }
 async function render(){
  const mount=document.getElementById('productionRuntime');if(!mount)return;
  const status=document.getElementById('productionRuntimeStatus'),list=document.getElementById('productionRuntimeList');
  try{
   const report=await inspect();window.VOLTAN_PRODUCTION_RUNTIME_SOURCE=report;
   status.textContent=report.entries.length+' entry scripts · '+report.nodes.length+' source URLs · '+report.edges.length+' static import edges · '+report.failures.length+' failed requests · '+report.duplicateEntries.length+' duplicate entries. Execution not tested.';
   const animation=document.createElement('li');animation.textContent='Animation assets: '+report.animationAssets.status+' — '+report.animationAssets.records.filter(r=>r.status==='assets-verified').length+'/'+report.animationAssets.records.length+' registered species';list.append(animation);
   for(const system of report.systems){const li=document.createElement('li');li.textContent=system.status+' — '+system.label+' ('+system.file+')';list.append(li);}
   for(const n of report.nodes){const li=document.createElement('li');li.textContent=n.status+' — '+new URL(n.url).pathname+new URL(n.url).search;list.append(li);}
   document.getElementById('copyProductionGraph').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(JSON.stringify(report,null,2));e.target.textContent='Copied';}catch{e.target.textContent='Copy failed';}});
  }catch(e){status.textContent='Source inspection failed: '+String(e);}
 }
 window.VoltanProductionRuntime={inspect};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
