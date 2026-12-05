(function(){
  const session=window.DataByteSession;
  if(!session)return;
  function preview(id,targetId){
    const owned=[...(session.slots?.()||session.party?.()||[]).filter(Boolean),...(session.repository?.()||[])];
    // Exact UID takes precedence. A legacy species ID is accepted only for a single instance.
    const exact=owned.filter(entry=>session.identity?.(entry)===id);
    const matches=exact.length?exact:owned.filter(entry=>entry?.id===id);
    if(matches.length!==1)return {ok:false,reason:matches.length?'ambiguous-instance':'not-found',id};
    const item=matches[0],instanceId=session.identity(item);
    const rule=window.DataByteProgressionData?.ownedUpgradeFor?.(item.id);
    const progress=session.spriteProgress(item),xp=progress.xp;
    const owner=window.DataByteProgressionData;
    const choices=owner?.configurationBranchPlans?.(item.id,session.byteProgress?.(item),session.roster?.())||[];
    if(choices.length){
      const branches=choices.map(choice=>{const validStage=owner.stageFor(item)===choice.fromStage;return {...choice,ok:choice.ok&&validStage,reason:validStage?choice.reason:'invalid-stage',confirmation:choice.ok&&validStage?owner.branchConfirmation(instanceId,choice):null};});
      if(!targetId)return {ok:false,reason:'choose-branch',id:instanceId,current:item,xp,branches};
      const selected=branches.find(choice=>choice.nextId===targetId);
      return selected?{...selected,branch:true,id:instanceId,current:item,xp,branches}:{ok:false,reason:'invalid-branch',id:instanceId,current:item,xp,branches};
    }
    const material=owner?.materialRuleFor?.(item.id,session.roster?.());
    if(material&&!targetId){
      const available=window.DataByteInventory?.count?.(material.materialId)||0;
      const validStage=owner.stageFor(item)===material.fromStage,ok=validStage&&available>=material.quantity;
      return {...material,material:true,available,ok,reason:!validStage?'invalid-stage':ok?null:'requires-material',id:instanceId,current:item,xp,confirmation:ok?owner.materialConfirmation(instanceId,material,available):null};
    }
    if(targetId)return {ok:false,reason:'invalid-branch',id:instanceId,current:item,xp};
    if(!rule?.nextId)return {ok:false,reason:rule?.reason||'upgrade-owner-unavailable',id:instanceId,xp};
    const next=(session.roster?.()||[]).find(entry=>entry.id===rule.nextId);
    if(!next?.sprite)return {ok:false,reason:'target-unavailable',id:instanceId,xp};
    if(rule.combination){
      const eligibility=session.previewCombination?.(instanceId)||{ok:false,reason:'storage-owner-unavailable'};
      return {...rule,...eligibility,id:instanceId,current:item,next,xp};
    }
    return {...rule,ok:!rule.reason&&xp>=rule.required,id:instanceId,current:item,next,xp,reason:rule.reason||(xp<rule.required?'requires-xp':null)};
  }
  session.evolutionPreview=preview;
  session.evolve=function(id,expectedSpeciesId,confirmation,targetId){
    const plan=preview(id,targetId);
    if(expectedSpeciesId&&plan.current&&plan.current.id!==expectedSpeciesId)return {ok:false,reason:'stale-upgrade'};
    if(!plan.ok)return {ok:false,reason:plan.reason,required:plan.required,xp:plan.xp};
    return session.commitVersionUpgrade?.(plan.id,plan.current.id,plan.next,(plan.branch||plan.material)?plan.targetStage:plan.from+2,confirmation)||{ok:false,reason:'storage-owner-unavailable'};
  };
})();
