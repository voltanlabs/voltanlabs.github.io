// assets/js/studio-master-report-bridge.js
(function(){
  const VERSION='1.6.0';
  function base(){return window.VOLTAN_VALIDATION_REPORT||null}
  function clone(x){try{return JSON.parse(JSON.stringify(x||null))}catch(e){return x||null}}
  function safe(fn,fallback){try{return fn()}catch(e){return fallback===undefined?null:fallback}}
  function collectIntelligence(){
    const managed=window.VoltanStudioIntelligenceManager?.collect(false);
    const modules=clone(managed?.modules)||{};
    const summary=clone(managed?.summary);
    return {version:VERSION,generatedAt:managed?.generatedAt||null,
      manager:managed?{version:managed.version,generatedAt:managed.generatedAt}:null,
      summary,modules,exportCheck:{moduleCount:summary?.registered||0,completedCount:summary?.completed||0}};
  }
  function fallbackReport(){return {generatedAt:new Date().toISOString(),engineVersion:'fallback-export',sources:[],findings:[],exportWarning:'Validation report was not ready when export was requested.'}}
  function build(){
    const source=clone(base())||fallbackReport();
    source.masterReportVersion=VERSION;
    source.executionVerified=false;
    source.masterReportGeneratedAt=new Date().toISOString();
    source.studioIntelligence=safe(()=>collectIntelligence(),{version:VERSION,error:'Studio Intelligence read failed but export continued.'});
    const intel=source.studioIntelligence;
    const verification=window.VoltanMasterReportExportVerifier?.verifyPayload?.(source);
    source.exportStatus=verification?.ok?'complete':'partial';
    source.exportVerification=verification||{ok:false,reason:'Verifier unavailable'};
    return source;
  }
  function download(name,payload){
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download=name;a.rel='noopener';a.style.display='none';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    return true;
  }
  function setButton(btn,text){if(!btn)return;const old=btn.dataset.originalText||btn.textContent;btn.dataset.originalText=old;btn.textContent=text;setTimeout(()=>btn.textContent=old,1800)}
  async function copy(btn){const payload=build();try{await navigator.clipboard.writeText(JSON.stringify(payload,null,2));setButton(btn,payload.exportStatus==='complete'?'Master Report Copied':'Partial Report Copied')}catch(e){setButton(btn,'Copy Failed')}return payload}
  function save(btn){try{const payload=build();const stamp=new Date().toISOString().replace(/[:.]/g,'-');download(`voltanlabs-master-report-${payload.exportStatus}-${stamp}.json`,payload);window.VOLTAN_LAST_MASTER_REPORT_EXPORT=payload;setButton(btn,payload.exportStatus==='complete'?'Download Started':'Partial Report Downloaded');return payload}catch(e){console.error('Master Report save failed',e);setButton(btn,'Save Failed');return null}}
  function bind(){
    const copyBtn=document.getElementById('copyReport');const saveBtn=document.getElementById('saveReport');
    if(copyBtn&&!copyBtn.dataset.masterReportBound){copyBtn.dataset.masterReportBound='true';copyBtn.addEventListener('click',e=>{e.preventDefault();copy(copyBtn)},false)}
    if(saveBtn&&!saveBtn.dataset.masterReportBound){saveBtn.dataset.masterReportBound='true';saveBtn.addEventListener('click',e=>{e.preventDefault();save(saveBtn)},false)}
  }
  function refreshPreview(){window.VOLTAN_MASTER_REPORT_PREVIEW=safe(()=>build(),null)}
  function boot(){bind();let n=0;const t=setInterval(()=>{bind();if(++n>80)clearInterval(t)},250);document.addEventListener('studio:diagnostics-ready',()=>setTimeout(refreshPreview,50));document.addEventListener('studio:production-validation-ready',refreshPreview);setTimeout(refreshPreview,1800)}
  window.VoltanMasterReportBridge={version:VERSION,build,copy,save,bind,collectIntelligence,download};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();