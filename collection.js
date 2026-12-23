import {bags,shelves,bagFor,earned,nextBag,drawIcon} from './bags.js?v=6';

const fmt=n=>n.toLocaleString('ja-JP');
const newestFirst=[...bags].reverse();

export function createCollection(log,storage,band,onChange){
  const $=id=>document.getElementById(id);
  const dialog=$('collection'),list=$('bag-list'),apply=$('apply-bag');
  const button=$('bags'),prize=$('prize'),picker=$('shelf');
  const previous=$('prev-shelf'),nextPage=$('next-shelf');
  let current=bagFor(storage.get('bag'),log.total),selected=current;
  // Older versions showed all six rewards together. With pages, only mark
  // items the player actually saw, even if many arrived via a CSV import.
  const seen=new Set(earned(Number(storage.get('bag-seen'))||0).map(b=>b.id));
  const readPages=()=>storage.get('bag-read')?.split(',').forEach(id=>seen.add(id));
  readPages();
  const fresh=b=>b.at<=log.total&&!seen.has(b.id);
  let page=0,prizeTimer;
  const options=shelves.map((shelf,i)=>{
    const option=document.createElement('option');
    option.value=String(i);
    picker.append(option);
    return option;
  });
  const cards=new Map();
  function cardFor(bag){
    if(cards.has(bag))return cards.get(bag);
    const card=document.createElement('button');
    card.type='button';card.className='bag-card';
    card.innerHTML='<canvas aria-hidden="true"></canvas><strong></strong><span></span><b aria-hidden="true">NEW</b>';
    drawIcon(card.children[0],bag);
    card.children[1].textContent=bag.name;
    card.addEventListener('click',()=>{
      if(log.total<bag.at)return;
      selected=bag;
      band.preview(bag.voice);
      showSelection();
    });
    cards.set(bag,card);
    return card;
  }
  function showSelection(){
    for(const bag of shelves[page].items){
      cardFor(bag).setAttribute('aria-pressed',String(bag===selected));
    }
    apply.textContent=selected.name+'で遊ぶ';
  }
  function draw(){
    const total=log.total;
    const next=nextBag(total),owned=earned(total);
    const last=owned.at(-1).at;
    $('bag-total').textContent=owned.length+' / '+bags.length;
    $('bag-total').setAttribute('aria-label',bags.length+'種類のうち'+owned.length+'種類を獲得');
    $('lifetime').textContent=fmt(total);
    $('next-bag').textContent=next?'あと'+fmt(next.at-total)+'発で'+next.name:'全種類そろったよ！';
    $('progress-fill').style.width=(next?(total-last)/(next.at-last)*100:100)+'%';
    options.forEach((option,i)=>{
      const shelf=shelves[i];
      option.textContent=(i+1)+'/'+shelves.length+'　'+shelf.name+(shelf.items.some(fresh)?' •':'');
    });
    picker.value=String(page);
    previous.disabled=page===0;
    nextPage.disabled=page===shelves.length-1;
    const shelf=shelves[page];
    list.setAttribute('aria-label',shelf.name+'のバッグ');
    const visible=shelf.items.map(bag=>{
      const card=cardFor(bag),locked=bag.at>total;
      card.disabled=locked;
      card.children[2].textContent=locked?fmt(bag.at)+'発':bag.sound;
      card.children[3].hidden=!fresh(bag);
      card.setAttribute('aria-label',bag.name+'、'+(locked?'累計'+fmt(bag.at)+'発で入手':
        (fresh(bag)?'新着、':'')+bag.sound+(band.enabled?'、音を試す':'')));
      return card;
    });
    if(list.firstElementChild!==visible[0])list.replaceChildren(...visible);
    $('try-hint').textContent=shelf.items.every(b=>b.at>total)?'累計パンチ数で手に入るよ':
      band.enabled?'バッグをタップして音を聴いてみよう':'いまは消音中だよ。音はゲーム画面でオンにできるよ';
    showSelection();
  }
  function markRead(){
    readPages();
    const items=shelves[page].items.filter(fresh);
    if(!items.length)return;
    for(const bag of items)seen.add(bag.id);
    storage.set('bag-read',bags.filter(b=>seen.has(b.id)).map(b=>b.id).join(','));
  }
  function turn(i){
    if(i===page||!shelves[i])return;
    markRead();
    page=i;draw();
  }
  previous.onclick=()=>turn(page-1);
  nextPage.onclick=()=>turn(page+1);
  picker.onchange=()=>turn(Number(picker.value));
  let finger;
  list.addEventListener('touchstart',e=>{
    finger=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  list.addEventListener('touchcancel',()=>{finger=null});
  list.addEventListener('touchend',e=>{
    if(!finger)return;
    const dx=e.changedTouches[0].clientX-finger.clientX;
    const dy=e.changedTouches[0].clientY-finger.clientY;
    finger=null;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){
      if(e.cancelable)e.preventDefault();
      turn(page-Math.sign(dx));
    }
  },{passive:false});
  function refresh(){
    const unread=bags.some(fresh);
    $('unseen').hidden=!unread;
    button.setAttribute('aria-label',unread?'バッグ、新しいバッグあり':'バッグ');
    if(dialog.open)draw();
  }
  function hidePrize(){
    clearTimeout(prizeTimer);
    prize.hidden=true;
  }
  function unlock(now,previous,celebrating){
    const item=newestFirst.find(b=>b.at>previous&&b.at<=log.total);
    if(!item)return;
    refresh();
    if(!celebrating)band.unlockCue(now);
    hidePrize();
    drawIcon($('prize-icon'),item);
    $('prize-name').textContent=item.name+' GET！';
    prize.hidden=false;
    prizeTimer=setTimeout(hidePrize,3400);
  }
  function updateLabel(){
    $('play').setAttribute('aria-label','ピンクのグローブをつけたクリーム色のうさぎと、'+
        (current===bags[0]?'ミント色':current.name)+'のサンドバッグ');
  }
  function open(){
    hidePrize();
    band.silence();
    selected=current;
    readPages();
    const focus=newestFirst.find(fresh)??current;
    page=shelves.findIndex(s=>s.items.includes(focus));
    draw();
    dialog.showModal();dialog.scrollTop=0;
  }
  $('close-bags').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{
    markRead();refresh();
  });
  apply.onclick=()=>{
    current=bagFor(selected.id,log.total);
    storage.set('bag',current.id);
    updateLabel();
    dialog.close();
    onChange();
  };
  updateLabel();refresh();
  return {open,refresh,unlock,hidePrize,get current(){return current}};
}
