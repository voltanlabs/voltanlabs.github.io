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
  let search, count;
  const normalize=s=>String(s||'').trim().toLowerCase();
  const heading=card=>card.querySelector('h2,h3')?.textContent.trim()||'';
  function apply(){
    const root=document.getElementById('diagnostics');if(!root)return;
    const cards=Array.from(root.children).filter(card=>card.matches('section,article')&&heading(card));
    cards.forEach(enhance);
    const sorted=[...cards].sort((a,b)=>heading(a).localeCompare(heading(b),undefined,{sensitivity:'base',numeric:true}));
    if(cards.some((card,i)=>card!==sorted[i]))sorted.forEach(card=>root.appendChild(card));
    const terms=normalize(search?.value).split(/\s+/).filter(Boolean);
    let visible=0;
    for(const card of sorted){const match=terms.every(t=>normalize(heading(card)).includes(t));card.hidden=!match;card.style.display=match?'':'none';if(match)visible++;}
    if(count)count.textContent=visible+' of '+sorted.length+' panels'+(visible===0?' — no matches':'');
  }
  function navigation(root){
    const bar=document.createElement('div');bar.className='sticky top-0 z-20 rounded-xl border border-white/20 bg-[#1A1A1A] p-4 mt-6';
    const label=document.createElement('label');label.htmlFor='diagnosticsPanelSearch';label.className='block font-bold text-[#FFD700] mb-2';label.textContent='Find a diagnostics panel';
    search=document.createElement('input');search.id=label.htmlFor;search.type='search';search.placeholder='Search panel titles…';search.className='w-full rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-white';
    count=document.createElement('p');count.className='text-sm text-gray-300 mt-2';count.setAttribute('role','status');
    const clear=document.createElement('button');clear.type='button';clear.className='mt-2 text-sm underline text-[#FFD700]';clear.textContent='Clear search';clear.addEventListener('click',()=>{search.value='';apply();search.focus()});
    search.addEventListener('input',apply);bar.append(label,search,count,clear);root.before(bar);
  }
  function boot(){const root=document.getElementById('diagnostics');if(!root)return;navigation(root);apply();new MutationObserver(apply).observe(root,{childList:true});}
  window.VoltanDiagnosticsPanelCollapse={apply,version:'2.1.0'};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
