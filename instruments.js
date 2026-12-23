import {players} from './rhythm.js?v=5';
import {instrumentIcon} from './band.js?v=6';

export function createInstruments(band,storage,collection){
  const $=id=>document.getElementById(id);
  const dialog=$('instruments'),auto=$('mix-auto'),listen=$('mix-listen');
  let draft;
  const cards=players.map(({id,name},i)=>{
    const card=document.createElement('button');
    card.type='button';card.className='bag-card';
    const label=document.createElement('strong');
    label.textContent=name;
    card.append(instrumentIcon(i),label);
    card.addEventListener('click',()=>{
      if(draft.includes(id)){
        draft=draft.filter(part=>part!==id);
        band.sampler.stop('preview');
      }else{
        draft.push(id);
        band.previewInstrument(id);
      }
      refresh();
    });
    $('mix-list').append(card);
    return card;
  });

  function refresh(){
    if(!dialog.open)return;
    const selected=players.filter(p=>draft.includes(p.id));
    auto.setAttribute('aria-pressed',String(!selected.length));
    cards.forEach((card,i)=>card.setAttribute('aria-pressed',String(selected.includes(players[i]))));
    listen.disabled=!band.enabled;
    $('mix-tip').textContent=band.enabled?'好きな楽器をいくつでも選べるよ':'消音中だよ。音はゲーム画面でオンにしてね';
    $('mix-note').textContent=!selected.length?'おまかせは叩くほど楽器が増えるよ':
      selected.length===1?'パンチ音に'+selected[0].name+'を合わせるよ':
      '選んだ'+selected.length+'つの楽器が最初から鳴るよ';
  }
  function open(){
    collection.hidePrize();
    band.silence();
    draft=band.rhythm.parts.slice();
    dialog.showModal();refresh();dialog.scrollTop=0;
  }
  auto.onclick=()=>{
    band.sampler.stop('preview');
    draft=[];refresh();
  };
  listen.onclick=()=>band.previewMix(draft,collection.current.voice);
  $('apply-mix').onclick=()=>{
    band.setMix(draft);
    storage.set('mix',JSON.stringify(draft));
    dialog.close();
  };
  $('close-mix').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>band.sampler.stop('preview'));
  return {open,refresh,dialog};
}
