import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function reconstruct(graph,baseline){
 if(!baseline||graph?.scope!=='production-static-source'||!graph.entries?.length||!graph.nodes?.length||!Array.isArray(graph.edges)||!Array.isArray(graph.failures)||graph.failures.length||!Array.isArray(graph.duplicateEntries)||graph.duplicateEntries.length||graph.nodes.some(n=>n.status!=='reachable'))throw Error('Complete reachable graph required');
 const origin=new URL(graph.entries[0].url).origin;
 const path=v=>{const u=new URL(v,origin);if(u.origin!==origin||!u.pathname.startsWith('/three-battle/'))throw Error('Unexpected source '+v);return u.pathname;};
 const nodes=new Set(graph.nodes.map(n=>path(n.url))),entries=new Map(),deps=new Map([...nodes].map(p=>[p,new Set()]));
 graph.entries.forEach((e,i)=>{const p=path(e.url);if(entries.has(p)||!nodes.has(p)||!['classic','module'].includes(e.mode))throw Error('Invalid entry '+p);entries.set(p,{documentOrder:i+1,mode:e.mode});});
 for(const e of graph.edges){const a=path(e.from),b=path(e.to);if(!nodes.has(a)||!nodes.has(b))throw Error('Invalid edge');deps.get(a).add(b);}
 const sourceFiles=[...entries.keys(),...[...nodes].filter(p=>!entries.has(p)).sort()].map(p=>({id:'production-'+p.slice(1).replace(/[^a-zA-Z0-9]+/g,'-'),name:p.split('/').pop(),path:p,fileType:entries.has(p)?'entry-script':'imported-module',status:entries.has(p)?'observed-loaded':'observed-imported',...entries.get(p),sourceClass:p.includes('/vendor/')?'vendor':p.endsWith('.generated.js')?'generated':'first-party',dependencies:[...deps.get(p)].sort()}));
 if(new Set(sourceFiles.map(r=>r.id)).size!==sourceFiles.length)throw Error('Duplicate ID');
 return {schemaVersion:'1.1.0',scope:'production-observed-source',entry:'/three-battle/index.html',baseline,description:'Direct HTML scripts and statically observed imports. Dynamic requests and global references are outside this graph. Not execution or exclusive ownership certification.',ownershipAuthority:'/three-battle/OWNERSHIP-MAP.md',sourceFiles};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [file,baseline,output='studio/databytesprites/source-files.production.json']=process.argv.slice(2);
 if(!file||!baseline)throw Error('Usage: node studio/tools/reconstruct-production-source-inventory.mjs <master-report.json> <source-commit> [output]');
 const report=JSON.parse(readFileSync(file,'utf8'));
 writeFileSync(output,JSON.stringify(reconstruct(report.productionSource?.nodes?report.productionSource:report.studioIntelligence?.modules?.productionSource?.data,baseline),null,2)+'\n');
}
