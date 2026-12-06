#!/usr/bin/env node
// Deterministic Studio audit, not an executable upgrade catalog.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { validateRoster } from '../../scripts/species-roster-contract.mjs';
const root=fileURLToPath(new URL('../../', import.meta.url));
const registryPath='/studio/databytesprites/species-registry.v28.json';
const catalogPath='/three-battle/data/species.json';
const progressionPath='/three-battle/species-progression.js';
const outputPath=resolve(root,'studio/databytesprites/version-upgrade-audit.json');
const read=path=>readFile(resolve(root,path.slice(1)),'utf8');
const registry=JSON.parse(await read(registryPath)), catalog=JSON.parse(await read(catalogPath));
const errors=validateRoster(registry,catalog.species.map(s=>s.id)).errors;
if(errors.length)throw new Error(errors.join('\n'));
const canon=new Map(registry.species.map(s=>[s.id,s])), live=new Set(catalog.species.map(s=>s.id));
const window={};vm.runInNewContext(await read(progressionPath),{window});
const rules=window.DataByteProgressionData;
const runtimeEdges=[], combinationIds=new Set();
for(const chain of rules.chains){
 for(let from=0;from<chain.length-1;from++){
  const input=chain[from],output=chain[from+1],plan=rules.ownedUpgradeFor(input);
  if(!live.has(input)||!live.has(output)||!canon.has(input)||!canon.has(output)||plan.nextId!==output)throw Error('Invalid runtime upgrade edge '+input+' -> '+output);
  const tiers=['Kilobyte','Megabyte','Gigabyte'];
  if(canon.get(input).version!==tiers[from]||canon.get(output).version!==tiers[from+1])throw Error('Version mismatch '+input+' -> '+output);
  const explicit=registry.upgrades.filter(u=>u.inputs.some(e=>e.speciesId===input)&&u.outputs.some(e=>e.speciesId===output));
  if(plan.combination){
   const u=explicit.find(u=>u.id===plan.combination.ruleId);
   if(!u?.executionEnabled||u.kind!=='combination'||plan.combination.storedQuantity!==u.conditions.storedQuantity||plan.combination.storedSpeciesId!==u.conditions.storedSpeciesId||plan.required!==undefined)throw Error('Combination does not match canon '+input);
   combinationIds.add(u.id);
  }else if(explicit.some(u=>u.kind!=='linear')||plan.reason||!Number.isFinite(plan.required)||plan.required<1)throw Error('Invalid XP path '+input);
  runtimeEdges.push({input,output,kind:plan.combination?'combination':'linear',status:plan.combination?'implemented-combination-xp-path-blocked':'retained-production-rule',requiredLevel:plan.requiredLevel??null,requiredXp:plan.required??null,canonicalRuleId:plan.combination?.ruleId??null,executionEnabled:true});
 }
}
// Draft trial rules are implemented but deliberately disabled, even if someone adds endpoints.
const branchIds=new Set();
if(rules.simultaneousPathEligibility!==registry.progression.simultaneousPathEligibility)throw Error('Branch choice policy mismatch');
for(const branch of rules.configurationBranches){
 const u=registry.upgrades.find(u=>u.id===branch.ruleId),source=canon.get(branch.sourceId),target=canon.get(branch.nextId);
 if(branchIds.has(branch.ruleId)||!u||u.executionEnabled!==false||branch.executionEnabled!==false
  ||u.inputs[0]?.speciesId!==branch.sourceId||u.outputs[0]?.speciesId!==branch.nextId
  ||u.conditions?.configurationBytes?.configuration!==branch.configuration
  ||u.conditions?.configurationBytes?.trialMinimumBytes!==branch.minimumBytes||u.conditions?.configurationBytes?.minimumBytes!==null
  ||source?.version!=='Kilobyte'||target?.version!=='Gigabyte'||branch.fromStage!==1||branch.targetStage!==3
  ||live.has(branch.sourceId)||live.has(branch.nextId))throw Error('Draft branch contract mismatch '+branch.ruleId);
 branchIds.add(branch.ruleId);
}
if(branchIds.size!==2)throw Error('Expected both Chickandidate draft branches');
const materialIds=new Set();
for(const rule of rules.materialRules){
 const u=registry.upgrades.find(u=>u.id===rule.ruleId),m=u?.conditions?.material;
 if(materialIds.has(rule.ruleId)||!u||u.executionEnabled!==false||rule.executionEnabled!==false
  ||u.inputs[0]?.speciesId!==rule.sourceId||u.outputs[0]?.speciesId!==rule.nextId
  ||m?.sourceSpeciesId!==rule.sourceId||m.id!==rule.materialId||m.name!==rule.materialName||m.quantity!==rule.quantity||m.sourceEvent!==rule.sourceEvent
  ||m.trialDropProbability!==rule.dropProbability||m.trialConsumeOnUpgrade!==rule.consumeOnUpgrade
  ||canon.get(rule.sourceId)?.version!=='Megabyte'||canon.get(rule.nextId)?.version!=='Gigabyte'||rule.fromStage!==2||rule.targetStage!==3
  ||live.has(rule.sourceId)||live.has(rule.nextId))throw Error('Draft material contract mismatch '+rule.ruleId);
 materialIds.add(rule.ruleId);
}
if(materialIds.size!==1)throw Error('Expected one draft material rule');
const proposedRules=registry.upgrades.map(u=>{
 const endpoints=[...u.inputs,...u.outputs], missingProductionIds=[...new Set(endpoints.map(e=>e.speciesId).filter(id=>!live.has(id)))];
 if(u.executionEnabled!==combinationIds.has(u.id))throw Error('Authored upgrade execution flag needs implementation '+u.id);
 return {...u,missingProductionIds,implementationStatus:combinationIds.has(u.id)?'implemented-combination':(branchIds.has(u.id)||materialIds.has(u.id))?'implemented-disabled-draft-endpoints':missingProductionIds.length?'draft-endpoints':'pending-implementation'};
});
const audit={schemaVersion:'1.0.0',scope:'production-static-upgrade-audit',sourceVersion:registry.sourceVersion,progression:registry.progression,sources:{registry:registryPath,catalog:catalogPath,progression:progressionPath,transaction:'/three-battle/evolution-gate.js',persistence:'/three-battle/instance-storage.js'},summary:{runtimeChains:rules.chains.length,runtimeEdges:runtimeEdges.length,retainedXpEdges:runtimeEdges.filter(e=>e.kind==="linear"&&e.executionEnabled).length,blockedXpEdges:combinationIds.size,activeCombinationEdges:combinationIds.size,implementedDisabledBranchRules:branchIds.size,implementedDisabledMaterialRules:materialIds.size,proposedRules:proposedRules.length,confirmedCanonRequirements:proposedRules.filter(e=>e.canonStatus?.startsWith('confirmed-')).length,fullyConfirmedRules:proposedRules.filter(e=>e.status==='confirmed').length,proposedRulesWithDraftEndpoints:proposedRules.filter(e=>e.missingProductionIds.length).length,activatedProposedRules:combinationIds.size,productionSpecies:live.size,canonicalSpecies:canon.size},runtimeEdges,draftConfigurationBranches:rules.configurationBranches,draftMaterialRules:rules.materialRules,proposedRules,reviewNotes:[
 'Existing XP thresholds and chain-based wild ADMIN gates are retained; the conflicting single-Landline XP transition is disabled. Unchained canonical Megabyte/Gigabyte species now use the existing tier timing gates.',
 'Retained runtime edges are observed production rules, not newly confirmed canon requirements.',
 'Canonical Version labels determine runtime stage independently of explicit upgrade routes; no new linear routes inferred from shared family IDs, collections, lore, or Version labels.',
 'Pair separation, alternate alignment and material-source relationships are not executable upgrade rules without explicit transaction requirements.',
 'V31 confirms seven stored Landlines consumed on confirmation; selected UID survives. The Landline combination is implemented; the conflicting single-instance XP path remains blocked.',
 'Chickandidate trial paths require 5,000 Acoustic or Spam Bytes respectively; explicit player choice, direct Kilobyte-to-Gigabyte, no consumption. Final balancing and species activation remain pending.',
 'Byte origin accumulation and battle reward attribution are implemented; final balancing decisions remain pending.',
 'FrigiDjinn material progression is implemented but disabled: one coolant per successful 10% trial defeat roll, ten consumed on confirmation. Final probability, consumption and other requirements remain pending.',
 'No draft species, branching, conditional or special-form upgrades are activated. Existing owned forms remain valid.'
],executionVerified:false,gameplayReadinessVerified:false};
const content=JSON.stringify(audit,null,2)+'\n', args=process.argv.slice(2);
if(args.length!==1||!['--check','--write'].includes(args[0]))throw Error('Usage: audit-version-upgrades.mjs --check|--write');
if(args[0]==='--check'){if(await readFile(outputPath,'utf8')!==content)throw Error('Version Upgrade audit out of date');}
else{const temp=outputPath+'.tmp-'+process.pid;await writeFile(temp,content);await rename(temp,outputPath);}
console.log('Version Upgrade audit:',audit.summary);
