// Single owner of Diagnostics panel visibility.
(function(){
  const KEY='voltanlabs.diagnostics.collapsedPanels.v1';
  let state={};try{state=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
  const initialized=new WeakSet();
  function key(card){const h=card.querySelector('h2,h3');return card.id&&!/^diagnostics-panel-\d+$/.test(card.id)?card.id:'heading:'+((h?.textContent||'').trim().toLowerCase().replace(/\s+/g,' '));}
  function enhance(card){
    if(initialized.has(card))return;
    const h=card.querySelector('h2,h3');if(!h)return;
    const id=key(card);const header=document.createElement('button');
    header.type='button';header.className='w-full flex items-center justify-between gap-3 text-left mb-3 rounded-xl border border-white/10 bg-black/20 px-4 py-3';
    const title=document.createElement('span');title.className='font-bold text-[#FFD700]';title.textContent=h.textContent.trim();
    const label=document.createElement('span');label.className='text-sm text-gray-300';header.append(title,label);
    const content=document.createElement('div');content.dataset.panelContent='true';
    const children=Array.from(card.children);initialized.add(card);
    card.insertBefore(header,card.firstChild);children.forEach(n=>content.appendChild(n));card.appendChild(content);
    function set(open){content.hidden=!open;content.style.display=open?'':'none';header.setAttribute('aria-expanded',String(open));label.textContent=open?'Close':'Open';}
    set(Object.prototype.hasOwnProperty.call(state,id)?!state[id]:false);
    header.addEventListener('click',()=>{const open=content.hidden;state[id]=!open;set(open);try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}});
  }
  function apply(){const root=document.getElementById('diagnostics');if(!root)return;Array.from(root.children).forEach(card=>{if(card.matches('section,article'))enhance(card)});}
  function boot(){const root=document.getElementById('diagnostics');if(!root)return;apply();new MutationObserver(apply).observe(root,{childList:true});}
  window.VoltanDiagnosticsPanelCollapse={apply,version:'2.0.0'};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
