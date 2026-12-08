/** DataByteSprites roster contract v0.4.0 — additive Studio foundation.
 * Not a runtime roster or save migration. Empty arrays/null mean pending.
 * IDs are immutable; display names may change. Collections never imply upgrades.
 * Upgrade records are explicit directed input/output quantities; proposed rules
 * are not executable. Special forms are independent of ordinary version tiers.
 * This validator checks structure/references, not gameplay readiness or execution.
 * Generation I target: 128 named species, not a schema limit.
 * Run: node scripts/species-roster-contract.mjs --self-test
 */
export const schemaVersion = "0.4.0";
export const generationOneTarget = 128;
export function createDraftSpecies(id,name){return {id,name,dex:null,status:"draft",alignments:[],configurations:[],version:null,rarity:null,classification:null,description:null,form:null};}
export function validateRoster(doc, previousIds=[]){
 const errors=[], pending=[]; const fail=(s)=>errors.push(s);
 if(!doc||!Array.isArray(doc.species)||!Array.isArray(doc.upgrades)||!Array.isArray(doc.relationships)||!Array.isArray(doc.collections)) return {errors:["Invalid roster envelope"],pending};
 const ids=new Set(), dex=new Set(), align=["Pristine","Stained","Null"], configs=["Mystic","Voltricity","Acoustic","Torrent","Thermal","Organic","Malware","Analog","Quantum","Financial","Temporal","Spam","Cryo","Alloy","Spectral","Cipher","Neural","Celestial","Aether","Seismic"];
 const validList=(v,allowed,max)=>Array.isArray(v)&&v.length<=max&&new Set(v).size===v.length&&v.every(x=>allowed.includes(x));
 for(const s of doc.species){
 if(!s||typeof s.id!=="string"||!s.id.trim()){fail("Missing species ID");continue;}
 if(ids.has(s.id))fail("Duplicate species ID: "+s.id);ids.add(s.id);
 if(s.dex!==null){if(typeof s.dex!=="string"||!/^\d+$/.test(s.dex)||dex.has(Number(s.dex)))fail("Invalid or duplicate dex: "+s.id);else dex.add(Number(s.dex));}
 if(typeof s.name!=="string"||!s.name.trim())fail("Missing name: "+s.id);
 if(!validList(s.alignments,align,2))fail("Invalid alignments: "+s.id);
 if(!validList(s.configurations,configs,2))fail("Invalid configurations: "+s.id);
 if(s.version!==null&&!["Kilobyte","Megabyte","Gigabyte","Terabyte"].includes(s.version))fail("Invalid version: "+s.id);
 if(!["draft","approved","playable"].includes(s.status))fail("Invalid status: "+s.id);
 for(const field of ["classification","description","version","rarity"])if(s[field]==null||s[field]==="")pending.push({id:s.id,field});
 for(const field of ["alignments","configurations"])if(Array.isArray(s[field])&&!s[field].length)pending.push({id:s.id,field});
 }
 for(const id of previousIds)if(!ids.has(id))fail("Existing species ID missing: "+id);
 const refs=(a)=>Array.isArray(a)&&a.length>0&&new Set(a).size===a.length&&a.every(x=>ids.has(x));
 const keys=new Set();const key=(x)=>{if(typeof x.id!=="string"||!x.id.trim()||keys.has(x.id))fail("Invalid or duplicate link ID: "+x.id);keys.add(x.id);};
 for(const u of doc.upgrades){key(u);if(!["linear","branching","conditional","combination","pair-separation","special-form"].includes(u.kind))fail("Invalid upgrade kind: "+u.id);
 if(!refs(u.inputs?.map(x=>x.speciesId))||!u.inputs.every(x=>Number.isSafeInteger(x.quantity)&&x.quantity>0)||!refs(u.outputs?.map(x=>x.speciesId))||!u.outputs.every(x=>Number.isSafeInteger(x.quantity)&&x.quantity>0))fail("Invalid upgrade endpoints: "+u.id);
 if(!["proposed","confirmed"].includes(u.status))fail("Invalid upgrade status: "+u.id);
 if(u.status==="confirmed"&&u.conditions==null&&u.kind!=="linear")fail("Missing confirmed upgrade conditions: "+u.id);
 }
 // V31 confirmed canon: validate the authored rule contract independently of runtime activation.
 if(["V31-Numbered","V32-Numbered"].includes(doc.sourceVersion)){
  const p=doc.progression, origin=p?.byteOrigin, terms=p?.terminology;
  if(p?.status!=="confirmed-canon-partially-implemented"||p.executionEnabled!==false||doc.runtimeActivation!==false)fail("V31 blanket activation must remain disabled");
  if(terms?.currency!=="Bytecoins"||terms?.spriteContainer!=="DataByteCoins"||terms?.experience!=="Bytes"||terms?.upgrade!=="VersionUpgrade")fail("Invalid V31 terminology");
  if(origin?.scope!=="individual-sprite"||origin.singleConfigurationShare!==1||JSON.stringify(origin.dualConfigurationShare)!=="[0.5,0.5]"||origin.conserveTotal!==true||origin.legacyXpOrigin!=="unknown")fail("Invalid V31 Byte origin conservation");
  if(!["fractionalHandling","rewardEvents","rewardAmounts","versionExperienceRates"].every(k=>origin?.[k]===null)||p?.simultaneousPathEligibility!=="explicit-player-choice")fail("Invalid V31 pending reward decisions or explicit branch choice policy");
  const byId=new Map(doc.upgrades.map(u=>[u.id,u]));
  for(const [id,target,configuration] of [["chickandidate-rooster","rockooster","Acoustic"],["chickandidate-hen","hypehen","Spam"]]){
   const u=byId.get(id),c=u?.conditions?.configurationBytes;
   if(u?.inputs?.length!==1||u.inputs[0].speciesId!=="chickandidate"||u.inputs[0].quantity!==1||u?.outputs?.length!==1||u.outputs[0].speciesId!==target||u.outputs[0].quantity!==1||c?.configuration!==configuration||c.minimumBytes!==null||c.trialMinimumBytes!==5000||u.executionEnabled!==false)fail("Invalid V31 configuration requirement: "+id);
  }
  const u=byId.get("landline-octocable"),c=u?.conditions;
  if(u?.kind!=="combination"||u.status!=="confirmed"||u.executionEnabled!==true||u.inputs?.length!==1||u.inputs[0].speciesId!=="landline"||u.inputs[0].quantity!==8||u.outputs?.length!==1||u.outputs[0].speciesId!=="octocable"||u.outputs[0].quantity!==1||c?.selectedSpeciesId!=="landline"||c.storedSpeciesId!=="landline"||c.storedQuantity!==7||c.location!=="repository"||c.consumeStoredOnConfirmation!==true||c.retainSelectedUid!==true||c.showOnlyWhenEligible!==true)fail("Invalid V31 Landline combination");
  const m=byId.get("frigidjinn-refrigidjinn"),material=m?.conditions?.material;
  if(m?.kind!=="conditional"||m.executionEnabled!==false||m.inputs?.length!==1||m.inputs[0].speciesId!=="frigidjinn"||m.inputs[0].quantity!==1||m.outputs?.length!==1||m.outputs[0].speciesId!=="refrigidjinn"||m.outputs[0].quantity!==1||material?.id!=="frigidjinn-coolant"||material.sourceSpeciesId!=="frigidjinn"||material.sourceEvent!=="defeat"||material.dropFrequency!=="rare"||material.quantity!==10||material.dropProbability!==null||material.consumeOnUpgrade!==null||material.trialDropProbability!==0.1||material.trialConsumeOnUpgrade!==true||m.conditions.otherRequirements!==null)fail("Invalid V31 draft material requirement");
  if(doc.upgrades.some(u=>u.executionEnabled!==(u.id==="landline-octocable")))fail("Only the implemented V31 Landline combination may be active");
 }
 for(const rel of doc.relationships){key(rel);if(!["rivalry","creator-of","material-source","breeding-pair","paired-counterpart","alternate-alignment","lore-association"].includes(rel.kind)||!refs([rel.from,rel.to]))fail("Invalid relationship: "+rel.id);}
 for(const c of doc.collections){key(c);if(!["western-zodiac","chinese-zodiac","legendary","thematic"].includes(c.kind)||!refs(c.members))fail("Invalid collection: "+c.id);}
 return {errors,pending};
}
function selfTest(){
 const a=createDraftSpecies("a","A"),b=createDraftSpecies("b","B"),c=createDraftSpecies("c","C");
 const base={species:[a,b,c],upgrades:[{id:"combine",kind:"combination",inputs:[{speciesId:"a",quantity:8}],outputs:[{speciesId:"b",quantity:1}],status:"proposed",conditions:null}],relationships:[{id:"scrap",kind:"material-source",from:"a",to:"c"}],collections:[{id:"court",kind:"legendary",members:["a","b","c"]}]};
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 assert(!validateRoster(base,["a"]).errors.length,"valid structure");
 assert(validateRoster(base).pending.length===18,"pending metadata");
 assert(validateRoster(base,["old"]).errors.length===1,"save ID");
 assert(validateRoster({...base,species:[a,a]}).errors.length>0,"duplicate");
 assert(validateRoster({...base,upgrades:[{...base.upgrades[0],inputs:[{speciesId:"a",quantity:0}]}]}).errors.length>0,"quantity");
 assert(validateRoster({...base,collections:[{id:"bad",kind:"legendary",members:["missing"]}]}).errors.length>0,"reference");
 assert(!validateRoster({...base,species:Array.from({length:128},(_,i)=>createDraftSpecies("s"+i,"S"+i)),upgrades:[],relationships:[],collections:[]}).errors.length,"128 roster");
 assert(!validateRoster({...base,species:[{...a,alignments:["Pristine","Null"]},b,c]}).errors.length,"dual alignment");
 return 8;
}
if(process.argv.includes("--self-test")) console.log("Roster contract: "+selfTest()+" tests passed");
