// Presentation-only atlas player. No battle state, timers, damage or reward writes.
export const REGISTRY_URL = './data/animation-registry.json';
export function validateAtlas(m, id) {
  if (m?.schemaVersion !== 1 || m.sprite !== id || !Number.isInteger(m.columns) || !Number.isInteger(m.rows) ||
      m.cellWidth !== 256 || m.cellHeight !== 256 || m.facing !== 'left' ||
      m.origin?.x !== 128 || m.origin?.y !== 231 || !m.animations?.['battle-ready']) throw Error('Invalid animation manifest');
  for (const c of Object.values(m.animations)) {
    if (!Number.isInteger(c.row) || c.row < 0 || c.row >= m.rows || !Number.isInteger(c.frameCount) ||
        c.frameCount < 1 || c.frameCount > m.columns || c.durationsMs?.length !== c.frameCount ||
        c.durationsMs.some(n => !Number.isFinite(n) || n <= 0) || (c.onComplete && !m.animations[c.onComplete])) throw Error('Invalid animation clip');
  }
  return m;
}
export function createTimeline(animations, initial='battle-ready') {
  let name=initial, start=null, frame=0, rest=initial;
  function play(next, now) {
    if (!animations[next]) return false;
    name=next; start=now; frame=0; return true;
  }
  function update(now) {
    if (start===null) start=now;
    const c=animations[name], total=c.durationsMs.reduce((a,b)=>a+b,0);
    let elapsed=Math.max(0,now-start);
    if (elapsed>=total && !c.loop && c.onComplete) {
      play(c.onComplete==='battle-ready'?rest:c.onComplete,now);
      return {name,frame:0,clip:animations[name]};
    }
    elapsed=c.loop?elapsed%total:Math.min(elapsed,total-1);
    frame=0;
    while(frame<c.frameCount-1&&elapsed>=c.durationsMs[frame]) elapsed-=c.durationsMs[frame++];
    return {name,frame,clip:c};
  }
  return {play,update,setRest(next,now){if (!animations[next]||next===rest)return;const wasRest=name===rest;rest=next;if(wasRest)play(next,now);},get name(){return name;}};
}
export function moveAnimation(move) {
  const key=String(move?.id||move?.name||'').toLowerCase();
  if (/guard|shield|barrier|stance/.test(key)||move?.moveType==='defense') return 'guard';
  if (/pounce|leap|dash|charge/.test(key)) return 'volt-pounce';
  if (/volt|thunder|lightning|spark|electric|burst|surge|storm/.test(key)||String(move?.configuration).toLowerCase()==='voltricity') return 'voltricity-burst';
  return Number(move?.power)>0?'claw-swipe':'guard';
}
export function createSpriteAnimationCore({THREE, fetchRef=fetch, documentRef=document, imageFactory=()=>new Image(), now=()=>performance.now(), reducedMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}){
  let registry;
  const cache=new Map();
  const getRegistry=()=>registry??=(fetchRef(REGISTRY_URL).then(r=>{if(!r.ok)throw Error('Animation registry unavailable');return r.json();}));
  const image=url=>new Promise((resolve,reject)=>{const img=imageFactory();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Animation image unavailable: '+url));img.src=url;});
  const load=id=>{
    if(!cache.has(id)) cache.set(id,(async()=>{
      const r=await getRegistry(), entry=r.species?.[id]; if(!entry)return null;
      const url=new URL(entry.manifest,documentRef.baseURI);
      const response=await fetchRef(url.href);if(!response.ok)throw Error('Animation manifest unavailable');
      const m=validateAtlas(await response.json(),id);
      const [atlas,fx]=await Promise.all([image(new URL(m.atlas,url).href),image(new URL(m.effectsAtlas,url).href)]);
      for(const img of [atlas,fx])if(img.width!==m.columns*m.cellWidth||img.height!==m.rows*m.cellHeight)throw Error('Atlas dimensions mismatch');
      return {m,atlas,fx};
    })().catch(error=>{console.warn('Using static sprite for '+id,error);return null;}));
    return cache.get(id);
  };
  function attach(id,material){
    let disposed=false, texture, sheet, timeline, context, last='',pending='battle-ready',rest='battle-ready';
    const original=material.map;
    if(!id||reducedMotion())return {play(){},setRest(){},update(){},dispose(){}};
    load(id).then(result=>{
      if(disposed||!result)return;
      sheet=result;
      const canvas=documentRef.createElement('canvas');canvas.width=canvas.height=256;
      context=canvas.getContext('2d');if(!context)return;
      texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      timeline=createTimeline(sheet.m.animations);timeline.setRest(rest,now());timeline.play(pending==='battle-ready'?rest:pending,now());
      update(now());material.map=texture;material.needsUpdate=true;
    }).catch(error=>console.warn('Sprite animation setup failed; static image retained.',error));
    function update(t){
      if(!timeline||disposed)return;
      const {name,frame,clip}=timeline.update(t), key=name+':'+frame;
      if(key===last)return;
      const x=frame*256,y=clip.row*256;
      context.clearRect(0,0,256,256);
      context.drawImage(sheet.atlas,x,y,256,256,0,0,256,256);
      if(clip.fx)context.drawImage(sheet.fx,x,y,256,256,0,0,256,256);
      texture.needsUpdate=true;last=key;
    }
    return {play(name){if(disposed)return;if(timeline)timeline.play(name,now());else pending=name;},setRest(name){rest=name;timeline?.setRest(name,now());},update,dispose(){disposed=true;if(texture){material.map=original;texture.dispose();}}};
  }
  return {attach};
}
