// Compatibility report adapter; production validator owns all checks.
(function(){
 function run(){
  const source=window.STUDIO_PHASE37_OWNERSHIP_REPORT;
  if(!source)return null;
  const result={...source,id:"studio-module-ownership-audit",version:"2.0.0",generatedAt:source.checkedAt,totalOwners:source.ownerCount,missingOwners:source.findings.filter(x=>x.severity==="error"),wrapperModules:source.rows.filter(x=>/wrapper|override|polling/i.test(x.status||"")).map(x=>x.name)};
  window.VOLTAN_MODULE_OWNERSHIP_AUDIT=result;
  document.dispatchEvent(new CustomEvent("studio:module-ownership-audit-ready",{detail:result}));
  return result;
 }
 window.VoltanModuleOwnershipAudit={run,render:run};
 document.addEventListener("studio:phase37-ownership-report",run);
 if(window.STUDIO_PHASE37_OWNERSHIP_REPORT)run();
})();
