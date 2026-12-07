(function(){
  const SEEN_KEY='vl_three_battle_seen',DEX_KEY='vl_three_battle_dex',COIN_KEY='vl_three_battle_coins',MISSION_KEY='vl_three_battle_missions';
  function profileKey(name){return name.startsWith('vl_three_battle_')?name:`vl_three_battle_${name}`}
  function profileGet(name,fallback=null){try{const raw=localStorage.getItem(profileKey(name));return raw===null?fallback:JSON.parse(raw)}catch{return fallback}}
  function profileSet(name,value){localStorage.setItem(profileKey(name),JSON.stringify(value));return value}
  function profileRemove(name){localStorage.removeItem(profileKey(name))}
  function spriteProgress(item){const xp=Math.max(0,Number(item?.xp)||0),thresholdForLevel=level=>50*(level-1)*level;let level=1;while(level<100&&xp>=thresholdForLevel(level+1))level+=1;return {xp,level,nextXp:level<100?thresholdForLevel(level+1):null}}
  // Instance storage is the only Byte award owner; fail closed until it loads.
  function addSpriteXp(){return {ok:false,reason:'byte-owner-unavailable'}}
  function mission(){return profileGet(MISSION_KEY,{survey:0,rewarded:false})}
  function coins(){const raw=localStorage.getItem(COIN_KEY);if(raw===null){localStorage.setItem(COIN_KEY,'3');return 3}const value=Number(raw);return Number.isSafeInteger(value)&&value>=0?value:0}
  function addCoins(amount){const next=coins()+amount;if(!Number.isSafeInteger(amount)||!Number.isSafeInteger(next)||next<0)return false;localStorage.setItem(COIN_KEY,String(next));window.dispatchEvent(new CustomEvent('databyte:coins-updated',{detail:{coins:next}}));return next}
  const containerPrice=25;
  function bytecoins(){const n=profileGet('bytecoins',0);return Number.isSafeInteger(n)&&n>=0?n:0}
  function addBytecoins(amount){const next=bytecoins()+amount;if(!Number.isSafeInteger(amount)||!Number.isSafeInteger(next)||next<0)return false;profileSet('bytecoins',next);window.dispatchEvent(new CustomEvent('databyte:currency-updated',{detail:{bytecoins:next}}));return next}
  function buyDataByteCoin(){if(window.DataByteScreen&&window.DataByteScreen.current()!=='scanner')return false;const balance=bytecoins(),containers=coins();if(balance<containerPrice||!Number.isSafeInteger(containers+1))return false;profileSet('bytecoins',balance-containerPrice);try{addCoins(1)}catch(error){profileSet('bytecoins',balance);throw error}window.dispatchEvent(new CustomEvent('databyte:currency-updated',{detail:{bytecoins:bytecoins()}}));return true}
  function spendCoin(){if(coins()<1)return false;addCoins(-1);return true}
  function roster(){return (window.THREE_BATTLE_DATA?.species||[]).filter(s=>s.id!=='placeholder');}
  function seen(){try{return JSON.parse(localStorage.getItem(SEEN_KEY)||'[]')}catch{return[]}}
  function dex(){try{return JSON.parse(localStorage.getItem(DEX_KEY)||'[]')}catch{return[]}}
  function markSeen(sprite){const items=seen();if(!items.includes(sprite.id)){items.push(sprite.id);localStorage.setItem(SEEN_KEY,JSON.stringify(items));const records=dex();records.push({id:sprite.id,name:sprite.name,rarity:sprite.rarity||'Common',alignment:sprite.alignment||'Unknown',scanCode:sprite.scanCode||'',firstSeen:new Date().toISOString(),captured:false});localStorage.setItem(DEX_KEY,JSON.stringify(records));const m=mission();m.survey=items.length;if(m.survey>=3&&!m.rewarded){m.rewarded=true;addCoins(2);window.dispatchEvent(new CustomEvent('databyte:mission-rewarded',{detail:{coins:2}}))}localStorage.setItem(MISSION_KEY,JSON.stringify(m));window.dispatchEvent(new CustomEvent('databyte:dex-updated'))}}
  function markCaptured(id){const records=dex(),record=records.find(item=>item.id===id);if(record){record.captured=true;record.capturedAt=new Date().toISOString();localStorage.setItem(DEX_KEY,JSON.stringify(records));window.dispatchEvent(new CustomEvent('databyte:dex-updated'))}}
  function scanCode(id){return window.DataByteDiscoveryCodes?.codeFor?.(id)||''}
  function exportSave(){const session=window.DataByteSession,active=session.slots();return {version:1,exportedAt:new Date().toISOString(),starter:session.starter(),party:active.filter(Boolean),slots:active,repository:session.repository(),seen:seen(),dex:dex(),coins:coins(),bytecoins:bytecoins(),mission:mission(),inventory:window.DataByteInventory?.read?.()||JSON.parse(localStorage.getItem('vl_three_battle_inventory')||'{}'),xp:Number(localStorage.getItem('vl_three_battle_xp')||0),itemsUsed:Number(localStorage.getItem('vl_three_battle_items_used')||0)}}
  // Profile fields are validated before the instance owner commits any imported data.
  function prepareProfileImport(save){
    const valid=new Set(roster().map(item=>item.id)),next={};
    for(const [key,value] of [['seen',save.seen],['dex',save.dex]]){
      if(value===undefined)continue;
      if(!Array.isArray(value))return null;
      next[key]=value.filter(item=>valid.has(key==='seen'?item:item?.id));
    }
    for(const [key,value] of [['coins',save.coins],['bytecoins',save.bytecoins??0],['xp',save.xp],['items_used',save.itemsUsed]]){
      if(value===undefined)continue;
      if(typeof value!=='number'||!Number.isFinite(value)||value<0)return null;
      if(['coins','bytecoins'].includes(key)&&!Number.isSafeInteger(value))return null;
      next[key]=value;
    }
    if(save.mission!==undefined){
      if(!save.mission||typeof save.mission!=='object'||Array.isArray(save.mission))return null;
      next.missions=save.mission;
    }
    return next;
  }
  function commitProfileImport(next){for(const [key,value] of Object.entries(next))profileSet(key,value)}
  function resetSave(){
    const session=window.DataByteSession;
    if(!session.__instanceStorage)return false;
    session.resetInstances();
    ['seen','dex','coins','bytecoins','missions','inventory','xp','items_used','region','event_reward','discovery_codes','pending_code','reward_history'].forEach(profileRemove);
    return true;
  }
  // The facade owns profile/roster services. Instance APIs are installed once by instance-storage.js.
  window.DataByteSession={roster,seen,dex,markSeen,markCaptured,coins,addCoins,spendCoin,bytecoins,addBytecoins,buyDataByteCoin,containerPrice,scanCode,mission,profileGet,profileSet,profileRemove,spriteProgress,addSpriteXp,exportSave,prepareProfileImport,commitProfileImport,resetSave,evolve:()=>({ok:false,reason:"upgrade-owner-unavailable"})};
})();

