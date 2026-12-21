import {bags,bagFor,earned,nextBag,drawIcon} from './bags.js';

const fmt=n=>n.toLocaleString('ja-JP');
export function createCollection(log,storage,band,onChange){
  const $=id=>document.getElementById(id);
  const dialog=$('collection'),list=$('bag-list'),apply=$('apply-bag');
  const button=$('bags'),prize=$('prize');
  let current=bagFor(storage.get('bag'),log.total),selected=current;
  let seen=Number(storage.get('bag-seen'))||0;
  let prizeTimer;

  const slots=bags.map(bag=>{
    const option=document.createElement('button');
    option.type='button';option.className='bag-card';
    option.innerHTML='<canvas aria-hidden="true"></canvas><strong></strong><span></span><b aria-hidden="true">NEW</b>';
    drawIcon(option.children[0],bag);
    option.children[1].textContent=bag.name;
    option.addEventListener('click',()=>{
      if(log.total<bag.at)return;
      selected=bag;
      band.preview(bag.voice);
      showSelection();
    });
    list.append(option);
    return option;
  });
  function showSelection(){
    slots.forEach((slot,i)=>slot.setAttribute('aria-pressed',String(bags[i]===selected)));
    apply.textContent=selected.name+'で遊ぶ';
  }
  function draw(){
    const total=log.total;
    const next=nextBag(total);
    $('lifetime').textContent=fmt(total);
    $('next-bag').textContent=next?'あと'+fmt(next.at-total)+'発で'+next.name:'全種類そろったよ！';
    $('progress-fill').style.width=(next?total/next.at*100:100)+'%';
    $('try-hint').textContent=band.enabled?'バッグをタップして音を聴いてみよう':'いまは消音中だよ。音はゲーム画面でオンにできるよ';
    slots.forEach((option,i)=>{
      const bag=bags[i],locked=bag.at>total;
      option.disabled=locked;
      option.children[2].textContent=locked?fmt(bag.at)+'発':bag.sound;
      option.children[3].hidden=locked||bag.at<=seen;
      option.setAttribute('aria-label',bag.name+'、'+(locked?'累計'+fmt(bag.at)+'発で入手':bag.sound+'、音を試す'));
    });
    showSelection();
  }
  function refresh(){
    const fresh=bags.find(b=>b.at>seen&&b.at<=log.total);
    $('unseen').hidden=!fresh;
    button.setAttribute('aria-label',fresh?'バッグ、新しいバッグあり':'バッグ');
    if(dialog.open)draw();
  }
  function hidePrize(){
    clearTimeout(prizeTimer);
    prize.hidden=true;
  }
  function unlock(now,previous,celebrating){
    const item=bags.find(b=>b.at>previous&&b.at<=log.total);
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
    draw();
    dialog.showModal();dialog.scrollTop=0;
  }
  $('close-bags').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{
    seen=earned(log.total).at(-1).at;
    storage.set('bag-seen',String(seen));
    refresh();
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
