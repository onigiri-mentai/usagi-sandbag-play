import {drawIcon} from './bags.js?v=6';
import {regular,secrets,achieved,medal} from './titles.js?v=7';
const fmt=n=>n.toLocaleString('ja-JP');

export function createBook(log,storage){
  const $=id=>document.getElementById(id);
  const dialog=$('title-book'),list=$('ranks'),openBook=$('titles');
  const tabs=[$('regular-titles'),$('secret-titles')];
  const groups=[regular,secrets],read=new Set();
  const readStored=()=>storage.get('titles-seen')?.split(',').forEach(id=>read.add(id));
  const has=m=>achieved(m,log);
  const fresh=m=>has(m)&&!read.has(m.key);
  let page=0;
  medal($('seal'),9);
  function card(m){
    const earned=has(m),entry=document.createElement('li');
    entry.className=earned?'rank found':'rank';
    const img=document.createElement('canvas');
    img.setAttribute('aria-hidden','true');
    if(m.bag)drawIcon(img,m.bag);
    else medal(img,m.i,!earned);
    const name=document.createElement('strong'),condition=document.createElement('span');
    name.textContent=earned?m.name:'？？？';
    condition.textContent=m.bag?m.bag.name+'で'+fmt(m.at)+'発':'累計 '+fmt(m.at)+'発';
    entry.append(img,name,condition);
    if(earned){
      const line=document.createElement('small');line.textContent='「'+m.line+'」';
      entry.append(line);
    }
    if(fresh(m)){
      const label=document.createElement('b');label.textContent='NEW';entry.append(label);
    }
    return entry;
  }
  function draw(){
    const all=groups[page],owned=all.filter(has);
    $('rank-total').textContent='累計 '+fmt(log.total)+' 発';
    tabs.forEach((el,i)=>{
      el.setAttribute('aria-pressed',String(i===page));
      el.querySelector('span').textContent=groups[i].filter(has).length+'/'+groups[i].length;
      el.classList.toggle('unread',i!==page&&groups[i].some(fresh));
    });
    const next=regular.find(m=>!has(m));
    $('rank-goal').textContent=page?
      (owned.length===all.length?'ひみつを全部見つけたよ！':'見つけた称号だけ、条件がわかるよ'):
      (next?'次の称号まで あと'+fmt(next.at-log.total)+'発':'通常の称号が全部そろったよ！');
    // Undiscovered targets have no entries, even for assistive technology.
    const shown=page?owned:all;
    list.setAttribute('aria-label',page?'見つけた隠し称号':'通常称号');
    list.classList.toggle('secret',!!page);
    list.replaceChildren(...shown.map(card));
    $('no-discoveries').hidden=shown.length!==0;
    list.hidden=!shown.length;
    if(!shown.length)medal($('mystery'),0,true);
    const target=list.querySelector('.rank b')?.parentElement??list.querySelector('.rank:not(.found)');
    list.scrollTop=target?Math.max(0,target.offsetTop-5):0;
  }
  function markRead(){
    readStored();
    if(!groups[page].some(fresh))return;
    for(const m of groups[page])if(has(m))read.add(m.key);
    storage.set('titles-seen',Array.from(read).join(','));
  }
  function refresh(){
    readStored();
    const unread=groups.some(g=>g.some(fresh));
    $('rank-alert').hidden=!unread;
    openBook.setAttribute('aria-label',unread?'称号、新しい称号あり':'称号');
    if(dialog.open)draw();
  }
  function open(){
    page=secrets.some(fresh)?1:0;
    dialog.showModal();dialog.scrollTop=0;
    draw();
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>{
    if(page===i)return;
    markRead();page=i;draw();
  });
  $('close-titles').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{markRead();refresh()});
  refresh();

  // A title replaces the score caption briefly, never the digits or the
  // separate bag reward. Two coincident unlocks take turns on the ribbon.
  const toast=$('rank-toast'),queue=[];
  let timer,active=false;
  function advance(){
    const item=queue.shift();
    if(!item){active=false;toast.hidden=true;return}
    if(item.bag)drawIcon($('toast-medal'),item.bag);
    else medal($('toast-medal'),item.i);
    $('toast-name').textContent=item.name;
    $('toast-kind').textContent=item.bag?'隠し称号':'称号';
    toast.classList.toggle('secret',!!item.bag);
    toast.hidden=false;
    timer=setTimeout(advance,2650);
  }
  function announce(won,celebrating){
    if(!won.length)return;
    refresh();queue.push(...won);
    if(active)return;
    active=true;
    timer=setTimeout(advance,celebrating?1400:80);
  }
  function stop(){
    clearTimeout(timer);active=false;toast.hidden=true;queue.length=0;
  }
  return {open,dialog,refresh,announce,stop};
}
