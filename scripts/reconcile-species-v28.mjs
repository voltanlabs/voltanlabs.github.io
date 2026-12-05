#!/usr/bin/env node
// Reconcile authored V28 metadata against the existing playable roster.
// Region assignments and gameplay fields are preserved, not inferred from lore.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { validateRoster } from './species-roster-contract.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const registryPath='/studio/databytesprites/species-registry.v28.json';
const catalogPath='/three-battle/data/species.json';
const regions=new Set(['grove','rift','cavern','bay']);
export function reconcileSpecies(catalog, registry) {
 const roster=catalog.species;
 if(!Array.isArray(roster)||new Set(roster.map(s=>s.id)).size!==roster.length)throw Error('Invalid production roster');
 const validation=validateRoster(registry,roster.map(s=>s.id));
 if(validation.errors.length)throw Error(validation.errors.join('\n'));
 const byId=new Map(registry.species.map(s=>[s.id,s]));
 const species=roster.map(previous=>{
  const canonical=byId.get(previous.id);
  if(!canonical||!canonical.alignments.length||!canonical.configurations.length||!canonical.version||!canonical.description)throw Error('Missing authored metadata: '+previous.id);
  if(!regions.has(previous.encounterRegion))throw Error('Missing audited encounter region: '+previous.id);
  // Multi-alignment records retain their existing permitted active alignment.
  // An unresolved choice remains Unassigned rather than silently choosing a form.
  const alignment=canonical.alignments.length===1?canonical.alignments[0]:canonical.alignments.includes(previous.alignment)?previous.alignment:'Unassigned';
  const lore=canonical.description.trim().replace(/^"([\s\S]*)"$/,'$1');
  return {...previous,dex:canonical.dex,name:canonical.name,alignment,alignments:[...canonical.alignments],configurations:[...canonical.configurations],primaryConfiguration:canonical.configurations[0],secondaryConfiguration:canonical.configurations[1]||null,configurationStatus:'assigned',version:canonical.version,classification:canonical.classification,lore,description:lore,metadataStatus:{...previous.metadataStatus,alignment:alignment==='Unassigned'?'pending':'assigned',configurations:'assigned'},dependencies:(previous.dependencies||[]).map(path=>path==='/assets/js/dd-canon-roster.js'?registryPath:path),legacySource:previous.legacySource||previous.source,source:{path:registryPath,authority:'V28 authored species metadata'},metadataSource:{path:registryPath,authority:'V28 authored species metadata'}};
 });
 if(new Set(species.map(s=>s.dex)).size!==species.length)throw Error('Duplicate playable Dex number');
 return {...catalog,description:'Playable DataByteSprites catalog reconciled with V28 authored metadata. Gameplay and audited encounter regions retain their existing owners.',sourceOfTruth:{...catalog.sourceOfTruth,playableRoster:catalogPath,authoredMetadata:registryPath},counts:{...catalog.counts,species:species.length,assignedAlignments:species.filter(s=>s.alignment!=='Unassigned').length,pendingAlignments:species.filter(s=>s.alignment==='Unassigned').length,assignedConfigurations:species.filter(s=>s.configurations.length).length,pendingConfigurations:species.filter(s=>!s.configurations.length).length},species};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 if(args.length!==1||!['--check','--write'].includes(args[0]))throw Error('Usage: reconcile-species-v28.mjs --check|--write');
 const path=resolve(root,catalogPath.slice(1));
 const current=await readFile(path,'utf8');
 const registry=JSON.parse(await readFile(resolve(root,registryPath.slice(1)),'utf8'));
 const next=JSON.stringify(reconcileSpecies(JSON.parse(current),registry),null,2)+'\n';
 if(args[0]==='--check'&&current!==next)throw Error('V28 playable metadata reconciliation is stale');
 if(args[0]==='--write'&&current!==next){const temp=path+'.tmp-'+process.pid;await writeFile(temp,next);await rename(temp,path);}
 console.log('V28 playable species metadata verified; no draft activation.');
}
