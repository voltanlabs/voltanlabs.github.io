// assets/js/studio-master-report-export-verifier.js
(function(){
  const VERSION='1.5.0';
  function build(){try{return window.VoltanMasterReportBridge&&window.VoltanMasterReportBridge.build?window.VoltanMasterReportBridge.build():null}catch(e){return null}}
  function verifyPayload(report){
    const intel=report&&report.studioIntelligence;
    const result={version:VERSION,generatedAt:new Date().toISOString(),ok:false,checks:{}};
    result.checks.hasMasterReport=!!report;
    result.checks.hasStudioIntelligence=!!intel;
    result.checks.hasManager=!!(intel&&intel.manager);
    result.checks.hasSummary=!!(intel&&intel.summary);
    result.checks.hasModules=!!(intel&&intel.modules&&Object.keys(intel.modules).length);
    result.checks.hasRuntimeAudit=!!intel?.modules?.runtimeAudit?.ok;
    result.checks.hasRuntimeDependencyValidation=!!intel?.modules?.runtimeDependencyValidation?.ok;
    result.checks.hasDocumentationSynchronizer=!!intel?.modules?.documentationSynchronizer?.ok;
    result.checks.hasTimeline=!!intel?.modules?.reportTimeline?.ok;
    result.checks.hasDocumentationAudit=!!intel?.modules?.documentationAudit?.ok;
    result.checks.hasExportCheck=!!(intel&&intel.exportCheck);
    result.checks.canonicalReport=!!(report?.scoringVersion==='integrity-v2' && Array.isArray(report.findings) && Array.isArray(report.sources) && !report.exportWarning);
    result.checks.findingCountsMatch=!!report && ['error','warning','info'].every(k=>Array.isArray(report.findings)&&report.findings.filter(f=>f.severity===k).length===report[k+'Count']);
    result.checks.productionInspectionFinished=['passed','failed','incomplete','unavailable'].includes(report?.productionSource?.status);
    result.checks.allModulesCollected=!!(intel?.summary?.registered>0 && intel.summary.completed===intel.summary.registered && intel.summary.failed===0);
    result.checks.canonicalScore=!!report && report.healthScore===Math.max(0,100-10*report.errorCount-4*report.warningCount);
    const manifest=report?.sources?.find(s=>s.id==='studio-intelligence-core'&&s.ok)?.data;
    const inventory=Array.isArray(manifest?.activeModules)?manifest.activeModules:[];
    const expected=inventory.filter(m=>m.reportRole==='required-output').map(m=>m.reportOutput);
    const modules=intel?.modules||{};
    result.checks.manifestInventoryValid=inventory.length>0 && expected.length>0 && inventory.every(m=>m.reportRole==='infrastructure'?m.reportOutput===null:m.reportRole==='required-output'&&typeof m.reportOutput==='string'&&m.reportOutput.length>0) && new Set(expected).size===expected.length;
    result.missingModules=expected.filter(id=>!modules[id]?.ok||modules[id].data==null);
    result.unregisteredModules=Object.keys(modules).filter(id=>!expected.includes(id));
    result.checks.requiredModulesPresent=result.checks.manifestInventoryValid&&result.missingModules.length===0;
    result.checks.noUnregisteredModules=result.unregisteredModules.length===0;
    result.checks.moduleCountsMatch=Object.keys(modules).length===intel?.summary?.registered && Object.values(modules).filter(m=>m.ok&&m.data!=null).length===intel?.summary?.completed;
    result.ok=Object.values(result.checks).every(Boolean);
    result.executionVerified=false;
    return result;
  }
  function verify(){
    const result=verifyPayload(build());
    window.VOLTAN_MASTER_REPORT_EXPORT_VERIFICATION=result;
    try{document.dispatchEvent(new CustomEvent('studio:master-report-export-verified',{detail:result}))}catch(e){}
    return result;
  }
  function render(){
    const box=document.getElementById('diagnostics');if(!box)return;
    document.getElementById('studioMasterReportExportVerifier')?.remove();
    const r=verify();
    const rows=Object.entries(r.checks).map(([k,v])=>`<tr class="border-t border-white/10"><td class="py-2 pr-3 text-[#FFD700]">${k}</td><td class="py-2 ${v?'text-emerald-200':'text-yellow-200'}">${v?'yes':'no'}</td></tr>`).join('');
    box.insertAdjacentHTML('afterbegin',`<section id="studioMasterReportExportVerifier" class="lg:col-span-2 rounded-2xl border border-emerald-400/40 bg-[#06180f]/80 p-5"><div class="flex flex-wrap items-start justify-between gap-4"><div><p class="text-xs uppercase tracking-wide text-[#FFD700]">Studio Intelligence</p><h2 class="text-2xl font-bold text-[#FFD700] mt-1">Master Report Export Verification</h2><p class="text-gray-300 mt-3">Checks export readiness only. Incomplete reports are explicitly labeled partial. Copy and Save remain available.</p></div><div class="rounded-xl border border-white/10 bg-black/25 p-4 min-w-[150px]"><p class="text-gray-400 text-sm">Export Status</p><strong class="text-2xl ${r.ok?'text-emerald-200':'text-yellow-200'}">${r.ok?'Ready':'Check'}</strong></div></div><div class="overflow-x-auto mt-4"><table class="w-full text-sm text-left"><thead class="text-gray-300"><tr><th class="py-2 pr-3">Check</th><th class="py-2">Present</th></tr></thead><tbody>${rows}</tbody></table></div></section>`)
  }
  function boot(){setTimeout(()=>{verify();render()},1900);document.addEventListener('studio:diagnostics-ready',()=>setTimeout(()=>{verify();render()},300));document.addEventListener('studio:intelligence-collected',()=>setTimeout(render,50))}
  window.VoltanMasterReportExportVerifier={version:VERSION,verify,verifyPayload,render};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();