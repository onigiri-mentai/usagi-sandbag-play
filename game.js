import {Band,createBandView} from './band.js?v=6';
import {readMix} from './rhythm.js?v=5';
import {createInstruments} from './instruments.js?v=6';
import {PunchLog,dayKey,prefix,bagPrefix} from './records.js?v=7';
import {createLogView} from './log-view.js?v=7';
import {createVoice,wonOnHit} from './titles.js?v=7';
import {createBook} from './title-book.js?v=7';
import {createCollection} from './collection.js?v=6';
import {makeParty} from './party.js';
import {makeScene,SHOT_TIME} from './sprites.js?v=6';
import {kana, number} from './type.js';

const $=id=>document.getElementById(id);
const game=$('game');
const sound=$('sound');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
kana($('wordmark'),'うさぎサンドバッグ',true);
kana($('punchLabel'),'パンチ！');
const render=makeScene($('play'));

// Preferences and daily counts stay on this device.
const storage={
  get(name){
    try{return localStorage.getItem('posu.v1.'+name)}catch{return null}
  },
  set(name,v){
    try{localStorage.setItem('posu.v1.'+name,v)}catch{/* Memory still works in private browsers. */}
  }
};
const log=new PunchLog();
const book=createBook(log,storage);
const bubble=$('bubble');
function placeBubble(){
  const stage=$('stage').getBoundingClientRect();
  const digits=readout.getBoundingClientRect();
  const top=document.querySelector('header').getBoundingClientRect().bottom;
  const above=digits.left<stage.left+stage.width*.54?Math.max(top,digits.bottom):top;
  bubble.classList.remove('beside');
  bubble.classList.toggle('beside',stage.top-above<bubble.offsetHeight+6);
}
const voice=createVoice({
  show(text){bubble.textContent=text;bubble.hidden=false;placeBubble()},
  hide(){bubble.hidden=true;bubble.textContent=''}
});
window.addEventListener('resize',()=>{if(!bubble.hidden)placeBubble()});
function quiet(){
  voice.reset();book.stop();
}
let day=dayKey(),score=log.count(day);
const records=createLogView(log,refreshCount);
const closet=$('collection');
const dialog=$('records');
const mode=$('mode');
const readout=document.querySelector('.readout');
function showScore(bounce=false){
  number($('digits'),score);
  $('count').value=score+'発';
  if(bounce&&!reduced.matches&&readout.animate){
    readout.getAnimations().forEach(a=>a.cancel());
    readout.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)',offset:.28},{transform:'translateY(0)'}],{duration:160});
  }
}
showScore();
function refreshCount(){
  day=dayKey();score=log.count(day);showScore();collection.refresh();book.refresh();
}
function checkDay(){
  const date=dayKey();
  if(day!==date){refreshCount();records.today()}
}
function midnight(){
  const d=new Date();d.setHours(24,0,0,50);
  setTimeout(()=>{checkDay();midnight()},Math.max(100,d-Date.now()));
}
midnight();

const band=new Band(createBandView($('band'),$('notice'),reduced),storage.get('sound')!=='off',readMix(storage.get('mix')));
const party=makeParty($('party'),$('today'),reduced);
const collection=createCollection(log,storage,band,()=>{
  // Changing targets cannot carry contact or a swing across from the last one.
  x=v=0;waiting=false;lastHit=started=-Infinity;wake();
});
const instruments=createInstruments(band,storage,collection);
function showSound(){
  sound.setAttribute('aria-pressed',String(band.enabled));
  sound.title=band.enabled?'音楽と効果音をオフにする':'音楽と効果音をオンにする';
  game.classList.toggle('muted',!band.enabled);
}
showSound();
// After a pointer action, Space should punch again. Keep keyboard focus
// on the control when the player used Tab and Space to operate it.
for(const button of document.querySelectorAll('.tools button, #band')){
  button.addEventListener('click',e=>{if(e.detail>0)button.blur()});
}
sound.addEventListener('click',()=>{
  band.muteOrPlay(!band.enabled);
  storage.set('sound',band.enabled?'on':'off');
  showSound();
});
mode.addEventListener('click',()=>{
  voice.reset();
  const on=!band.performing;
  band.setPerformance(on);
  if(on)band.wakeAudio();
  mode.setAttribute('aria-checked',String(on));
  $('state').textContent=on?'ON':'OFF';
  $('band').hidden=!on;
  game.classList.toggle('performing',on);
  $('notice').parentElement.classList.remove('joining');
  wake();
});
$('band').addEventListener('click',()=>{
  quiet();party.stop();instruments.open();wake();
});
instruments.dialog.addEventListener('close',()=>{checkDay();wake()});
$('bags').addEventListener('click',()=>{
  quiet();party.stop();refreshCount();collection.open();wake();
});
closet.addEventListener('close',()=>{checkDay();wake()});
$('history').addEventListener('click',()=>{
  quiet();band.silence();party.stop();collection.hidePrize();
  refreshCount();records.open();wake();
});
dialog.addEventListener('close',()=>{refreshCount();wake()});
$('titles').addEventListener('click',()=>{
  quiet();band.silence();party.stop();collection.hidePrize();
  refreshCount();book.open();wake();
});
book.dialog.addEventListener('close',()=>{checkDay();wake()});
function isControl(target){
  return book.dialog.open||closet.open||dialog.open||instruments.dialog.open||!!target.closest?.('.tools,button:not(#punch),input,summary');
}
// Some touch browsers permit the audio context to run only on release.
function resumeIfNeeded(e){
  if(!isControl(e.target))band.wakeAudio();
}
game.addEventListener('pointerup',resumeIfNeeded);
game.addEventListener('touchend',resumeIfNeeded,{passive:true});

let started=-Infinity,prev=0,lastHit=-Infinity,alternate=false,waiting=false;
let x=0,v=0,frame=0,timer=0,released=0;
function contact(t){
  waiting=false;
  lastHit=t;
  // Heavy, strongly damped pendulum. The dent is a separate, fixed single cell.
  v=reduced.matches?0:Math.min(16,v*.25+12.6);
}
function draw(t){
  frame=timer=0;
  if(document.hidden)return;
  const elapsed=Math.max(0,t-started);
  const dt=Math.max(0,Math.min(.05,(t-prev)/1000));
  prev=t;
  if(waiting&&elapsed>=SHOT_TIME)contact(t);
  if(reduced.matches||t-lastHit>1480){x=v=0}
  else{
    // Closed form solution of x'' + 7x' + (3.5²+9²)x = 0.
    const fall=Math.exp(-3.5*dt),c=Math.cos(9*dt),s=Math.sin(9*dt);
    const next=fall*(x*c+(v+3.5*x)*s/9);
    v=fall*(v*c-(3.5*v+93.25*x)*s/9);
    x=Math.min(1.55,Math.max(-1,next));
  }
  const singing=band.frame(t);
  const celebrating=party.frame(t);
  render(t,elapsed,x,alternate,score>0&&score%10===0,reduced.matches,band.notes,collection.current);
  if(singing||celebrating||elapsed<(collection.current.wobble?630:410)||Math.abs(x)>.025||Math.abs(v)>.15)frame=requestAnimationFrame(draw);
  else if(elapsed<1300)timer=setTimeout(wake,72);
  else if(!reduced.matches){
    // While resting, wake only for a breathing, ear or eye frame.
    const nextChange=(period,phase,limit)=>{
      const pos=(t+phase)%period;
      return (pos<limit?limit:period)-pos;
    };
    const delay=Math.min(nextChange(2600,540,1120),nextChange(4830,0,4730),nextChange(5450,920,175));
    timer=setTimeout(wake,Math.ceil(delay)+1);
  }
}
function wake(){
  clearTimeout(timer);
  if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);
}
function punch(){
  checkDay();
  const now=performance.now();
  if(waiting)contact(now);
  alternate=now-started<690?!alternate:false;
  started=now;waiting=true;
  const previous=log.total;
  const id=collection.current.id;
  score=log.hit(day,id);
  const celebrate=band.tap(now,score,collection.current.voice);
  collection.unlock(now,previous,celebrate);
  if(celebrate)party.begin(now,score);
  const won=wonOnHit(log,id);
  book.announce(won,celebrate);
  voice.tap(id,won,celebrate);
  showScore(true);
  game.classList.add('pressed');
  clearTimeout(released);
  released=setTimeout(()=>game.classList.remove('pressed'),104);
  wake();
}

// Count each pointer once. The separate click path is for keyboard / assistive input.
game.addEventListener('pointerdown',event=>{
  if(event.button!==0||isControl(event.target))return;
  punch();
});
$('punch').addEventListener('click',e=>{if(e.detail===0&&!isControl(e.target))punch()});
window.addEventListener('keydown',e=>{
  if(e.code!=='Space'||isControl(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  if(!e.repeat)punch();
});
window.addEventListener('storage',e=>{
  if(e.key==='posu.v1.day'||e.key?.startsWith(prefix)){
    log.sync(e.key,e.newValue);refreshCount();records.refresh();
  }
  if(e.key?.startsWith(bagPrefix)){
    log.sync(e.key,e.newValue);book.refresh();
  }
  if(e.key==='posu.v1.titles-seen')book.refresh();
  if(e.key==='posu.v1.sound'){
    band.enabled=storage.get('sound')!=='off';
    if(!band.enabled)band.sampler.stop();
    showSound();collection.refresh();instruments.refresh();
  }
  if(e.key==='posu.v1.mix'){
    band.setMix(readMix(storage.get('mix')));
    wake();
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    cancelAnimationFrame(frame);clearTimeout(timer);frame=timer=0;
    quiet();band.silence();party.stop();collection.hidePrize();
    waiting=false;x=v=0;started=lastHit=-Infinity;
  }else{checkDay();refreshCount();records.refresh();wake()}
});
window.addEventListener('pageshow',()=>{checkDay();wake()});
reduced.addEventListener?.('change',wake);
draw(performance.now());
