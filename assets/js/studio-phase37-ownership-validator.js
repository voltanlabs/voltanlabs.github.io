// Production ownership descriptor validation; no gameplay execution.
(function(){
 const scope="production-ownership-descriptors";
 const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 function run(){
  const base=window.VOLTAN_VALIDATION_REPORT;
  const source=base?.sources?.find(x=>x.id==="production-source-files");
  const inventory=source?.data;
  const graph=base?.productionSource;
  const findings=[];
  const add=(severity,message,detail)=>findings.push({severity,rule:"production-ownership-descriptors",message,detail});
  const rows=Array.isArray(inventory?.ownershipResponsibilities)?inventory.ownershipResponsibilities:[];
  const files=Array.isArray(inventory?.sourceFiles)?inventory.sourceFiles:[];
  const observed=new Set((graph?.entries||[]).map(x=>new URL(x.url,location.href).pathname));
  const ids=new Set(),paths=new Set(),names=new Set();
  if(!source?.ok||!rows.length||!files.length)add("error","Production ownership inventory unavailable",null);
  for(const x of files){
   if(!x.id||!x.path||ids.has(x.id)||paths.has(x.path))add("error","Invalid or duplicate source descriptor",x);
   ids.add(x.id);paths.add(x.path);
   if(graph?.status==="passed"&&!observed.has(x.path))add("error","Inventory entry not observed in production HTML",x);
  }
  if(graph?.status==="passed")for(const path of observed)if(!paths.has(path))add("error","Production entry missing from inventory",{path});
  for(const x of rows){
   if(!x.name||!x.implementation||!x.status||names.has(x.name))add("error","Invalid or duplicate responsibility descriptor",x);
   names.add(x.name);
   if(/conflict|competing|override|direct write|pending|requires audit|wrapper|inspect|compare|trace|read writes/i.test(x.status||""))add("warning","Ownership boundary requires review: "+x.name,x);
  }
  const status=findings.some(x=>x.severity==="error")?"failed":graph?.status==="passed"?"mapped":"incomplete";
  const result={version:"1.0.0",scope,phase:"production-reconciliation",checkedAt:new Date().toISOString(),ownerCount:rows.length,sourceCount:files.length,findings,rows,status,ready:false,executionVerified:false,exclusiveOwnershipVerified:false};
  window.STUDIO_PHASE37_OWNERSHIP_REPORT=result;
  document.dispatchEvent(new CustomEvent("studio:phase37-ownership-report",{detail:result}));
  const host=document.getElementById("diagnostics");
  if(host){document.getElementById("productionOwnershipValidation")?.remove();host.insertAdjacentHTML("afterbegin",'<article id="productionOwnershipValidation" class="lg:col-span-2 rounded-2xl border border-white/10 p-5"><h2 class="text-2xl font-bold text-[#FFD700]">Production Ownership Validation</h2><p>'+esc(status)+' · '+rows.length+' documented responsibilities · '+files.length+' entry descriptors</p><p>Static mapping only. Exclusive ownership and gameplay execution not verified.</p><ul>'+findings.map(x=>'<li>'+esc(x.severity)+': '+esc(x.message)+'</li>').join("")+'</ul></article>');}
  return result;
 }
 window.VoltanProductionOwnership={run};
 document.addEventListener("studio:production-validation-ready",run);
 if(window.VOLTAN_VALIDATION_REPORT?.productionSource?.status&&window.VOLTAN_VALIDATION_REPORT.productionSource.status!=="pending")run();
})();
