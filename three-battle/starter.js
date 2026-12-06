(function(){
  const session=window.DataByteSession;
  function activate(id){if(!session.setStarter(id))return false;return window.DataByteScreen.show('scanner');}
  function sourceFor(id){return (window.DataByteSession?.roster?.()||[]).find(item=>item.id===id)||(window.THREE_BATTLE_DATA?.species||[]).find(item=>item.id===id)||{id,name:id,sprite:'placeholder.png',description:'Signal profile pending.'}}
  function closePreview(){document.getElementById('starterPreview')?.remove();document.querySelectorAll('.starter-choice.is-selected').forEach(card=>card.classList.remove('is-selected'))}
  function openPreview(id,card){if(window.DataByteScreen.current()!=='starter')return;closePreview();const source=sourceFor(id),modal=document.createElement('div');modal.id='starterPreview';modal.className='capture-modal is-open';card.classList.add('is-selected');modal.innerHTML=`<div class="capture-card starter-preview-card"><button class="ghost starter-preview-close" data-starter-cancel type="button">CLOSE</button><span class="eyebrow">STARTER SIGNAL // PREVIEW</span><img class="starter-preview-sprite" src="./data/sprites/${source.sprite||'placeholder.png'}" alt="${source.name||id}"><h2>${source.name||id}</h2><p>${source.description||source.lore||'Choose this DataByte to link it to your scanner profile.'}</p><div class="outcome-actions"><button class="scan-button" data-starter-confirm type="button">PICK STARTER</button></div></div>`;document.body.appendChild(modal);modal.querySelector('[data-starter-cancel]').onclick=closePreview;modal.querySelector('[data-starter-confirm]').onclick=()=>{if(activate(id))closePreview()}}

  document.querySelectorAll('[data-starter]').forEach(btn=>btn.addEventListener('click',()=>openPreview(btn.dataset.starter,btn)));
})();
