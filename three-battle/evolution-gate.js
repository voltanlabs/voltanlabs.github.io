(function(){
  const session=window.DataByteSession;
  if(!session)return;
  function preview(id){
    const owned=[...(session.slots?.()||session.party?.()||[]).filter(Boolean),...(session.repository?.()||[])];
    // Exact UID takes precedence. A legacy species ID is accepted only for a single instance.
    const exact=owned.filter(entry=>session.identity?.(entry)===id);
    const matches=exact.length?exact:owned.filter(entry=>entry?.id===id);
    if(matches.length!==1)return {ok:false,reason:matches.length?'ambiguous-instance':'not-found',id};
    const item=matches[0],instanceId=session.identity(item);
    const rule=window.DataByteProgressionData?.ownedUpgradeFor?.(item.id);
    const progress=session.spriteProgress(item),xp=progress.xp;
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
  session.evolve=function(id,expectedSpeciesId,confirmation){
    const plan=preview(id);
    if(expectedSpeciesId&&plan.current&&plan.current.id!==expectedSpeciesId)return {ok:false,reason:'stale-upgrade'};
    if(!plan.ok)return {ok:false,reason:plan.reason,required:plan.required,xp:plan.xp};
    return session.commitVersionUpgrade?.(plan.id,plan.current.id,plan.next,plan.from+2,confirmation)||{ok:false,reason:'storage-owner-unavailable'};
  };
})();
