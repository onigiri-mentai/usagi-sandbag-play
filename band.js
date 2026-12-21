import {players,Rhythm,flourish,isHundred} from './rhythm.js?v=4';
import {Sampler} from './sound.js?v=4';

// 18x18 instrument sprites. The silhouettes stay in sight while players join.
const art=[
[
'..................',
'...XXX.......XX...',
'..XYYX......XYYX..',
'..XYYX......XYYX..',
'...XXX......XXX...',
'......X....X......',
'..XXXX.X..X.......',
'..XRRX.XXX.XXXX...',
'.XXPPXXXOOXXMMXXX.',
'.XXPPX.XYYXXHHX.X.',
'..XPPX.XYYXXMMX.X.',
'..XRPX.XYYXXMMXXX.',
'.XXRPXXXYYXXSSX.X.',
'.XXRRXXXOOXXXXX.X.',
'..XXXX.XXXX.XXXX..',
'..................',
'..................',
'..................'
],[
'..................',
'.XX...........XX..',
'.XOX.........XOX..',
'..XOX.......XOX...',
'...XOX.....XOX....',
'....XX.....XX.....',
'...XXXXXXXXXXXX...',
'.XXWWWWWWWWWWWWXX.',
'.XHHHHHHHHHHHHHHX.',
'.XXXXXXXXXXXXXXXX.',
'.XRPXPPPPPPPPXPRX.',
'.XRPWXPPPPPPXWPRX.',
'.XRPPWXPPPPXWPPRX.',
'.XRRRRWXRRXWRRRRX.',
'.XXXXXXXXXXXXXXOX.',
'..XHHHHHHHHHHHHX..',
'...XXXXXXXXXXXX...',
'..................'
],[
'.............XXXX.',
'............XOOOX.',
'............XWOOX.',
'...........XWOXX..',
'..........XWOX....',
'.....XX..XWOX.....',
'....XMX.XWOX......',
'....XHMXXOX.......',
'..XXMHMMXX...X....',
'.XMMMHXWMXXXXMX...',
'.XHHMHXWWXMMMX....',
'XHHMHMWXWMMXX.....',
'XMMXHMHWMMX.......',
'XMMMXHMSSX........',
'.XMMMSSSX.........',
'..XSSSSX..........',
'...XXXX...........',
'..................'
],[
'.............XXX..',
'............XOOOX.',
'...........XOOXYX.',
'..........XWOX.X..',
'.........XWOX.....',
'......XXXWOX......',
'.....XOYWOYX......',
'....XOYWOOYYX.....',
'..XXOYYXXYYYX.....',
'.XOYYYXXXXYOX.....',
'XOYWWYXXXXOX......',
'XOYWWYYXXOX.......',
'XOYYXYYYYX........',
'XOYYYXYYOX........',
'.XOYYYOOX.........',
'..XOOOOX..........',
'...XXXX...........',
'..................'
],[
'..................',
'..................',
'..................',
'.XXXXXXXXXXXXXXXX.',
'XVVVVVVVVVVVVVVVVX',
'XVXXVXXVVVVWVVWPVX',
'XLLLLLLLLLLLLLLLLX',
'XXXXXXXXXXXXXXXXXX',
'XWXWWXWWWXWWXWWXWX',
'XWXWWXWWWXWWXWWXWX',
'XWXWWXWWWXWWXWWXWX',
'XWWXWWWXWWWXWWXWWX',
'XWWXWWWXWWWXWWXWWX',
'XHHXHHHXHHHXHHXHHX',
'XXXXXXXXXXXXXXXXXX',
'..................',
'..................',
'..................'
]];
const colors={X:'#572613',R:'#eb6585',P:'#ff95b0',Y:'#ffd46e',O:'#ec9136',M:'#76dcb1',S:'#3eb38b',H:'#cfefdd',W:'#fffef3',L:'#ac82cd',V:'#d6b7f4'};
export function createBandView(container,notice,reduced){
  const icons=players.map(({name,at},idx)=>{
    const icon=document.createElement('canvas');
    icon.width=18;icon.height=18;icon.setAttribute('aria-hidden','true');
    const ctx=icon.getContext('2d');
    art[idx].forEach((row,y)=>Array.from(row).forEach((c,x)=>{
      if(colors[c]){ctx.fillStyle=colors[c];ctx.fillRect(x,y,1,1)}
    }));
    container.append(icon);
    return icon;
  });
  let reset,visible=0;
  function show(n,joined=-1){
    if(n===visible)return;
    visible=n;
    icons.forEach((icon,i)=>icon.classList.toggle('here',i<n));
    const names=players.slice(0,n).map(p=>p.name).join('、');
    container.setAttribute('aria-label',names+'が演奏。'+(n<players.length?'次は'+players[n].at+'回で'+players[n].name:'全員参加！'));
    if(joined>0){
      notice.textContent=players[joined].name+'が仲間入り！';
      notice.parentElement.classList.add('joining');
      clearTimeout(reset);
      reset=setTimeout(()=>notice.parentElement.classList.remove('joining'),1770);
    }
  }
  function bounce(i,entry){
    const icon=icons[i];
    if(!icon||!icon.animate||reduced.matches)return;
    const jump=entry?-10:-4;
    icon.getAnimations().forEach(a=>a.cancel());
    icon.animate([{transform:'translateY(0)'},{transform:'translateY('+jump+'px)',offset:.24},{transform:'translateY(0)'}],{duration:entry?380:185});
  }
  show(1);
  return {show,bounce};
}

// The audio clock owns the sound. The animation loop consumes the same
// note offsets, without waiting for a particular screen refresh rate.
export class Band {
  constructor(view,enabled){
    this.view=view;
    this.performing=false;
    this.enabled=enabled;
    this.rhythm=new Rhythm();
    this.sampler=new Sampler();
    this.cues=[];this.notes=[];this.duckUntil=-Infinity;
  }
  setPerformance(on){
    if(this.performing===on)return;
    // Switches cancel scheduled backing tracks and reset only the open phrase.
    this.silence();
    this.performing=on;
  }
  wakeAudio(){if(this.enabled)this.sampler.unlock()}
  muteOrPlay(on){
    this.enabled=on;
    this.sampler.stop();
    if(on){
      this.wakeAudio();
      if(this.performing)this.sampler.play([{voice:'wood',pitch:79,gain:.66,at:0}],performance.now(),'switch');
    }
  }
  silence(){
    this.sampler.stop();
    clearTimeout(this.timer);
    this.rhythm.clearPhrase();
    this.cues=[];this.notes=[];this.duckUntil=-Infinity;
  }
  preview(voice){
    if(!this.enabled)return;
    this.wakeAudio();
    this.sampler.stop('preview');
    this.sampler.play([{voice,pitch:60,gain:1,at:0}],performance.now(),'preview');
  }
  unlockCue(now){
    if(!this.enabled)return;
    this.sampler.play([
      {voice:'bell',pitch:79,gain:.58,at:0},
      {voice:'bell',pitch:88,gain:.65,at:94}
    ],now+135,'reward');
  }
  tap(now,score,voice='punch'){
    this.wakeAudio();
    const start=now+10;
    const celebrate=isHundred(score);
    if(celebrate){
      this.duckUntil=start+650;
      if(this.enabled)this.sampler.play(flourish,start+45,'reward');
    }
    if(!this.performing){
      if(this.enabled)this.sampler.play([{voice,pitch:60,gain:1,at:0}],start,'tap');
      return celebrate;
    }
    clearTimeout(this.timer);
    // Yield to the player instantly. Do not cut off the milestone jingle.
    this.sampler.stop('answer');
    // In half time, the previous offbeat lands on the next tap. Keep it.
    this.cues=this.cues.filter(c=>!c.answer&&c.t>=now-32);
    this.notes=[];
    const plan=this.rhythm.tap(now,score,voice);
    const {live,reply,n,joined,pause}=plan;
    this.view.show(n,joined);
    const stage=(events,when,answer)=>{
      const partTimes=new Map();
      for(const ev of events){
        const t=when+ev.at;
        if(t<this.duckUntil&&ev.part>=0)ev.gain*=.5;
        if(ev.part<0||t-(partTimes.get(ev.part)??-Infinity)<32)continue;
        this.cues.push({t,part:ev.part,entry:!answer&&ev.part===joined,answer});
        partTimes.set(ev.part,t);
      }
    };
    stage(live,start,false);stage(reply,start+pause,true);
    this.cues.sort((a,b)=>a.t-b.t);
    if(this.enabled)this.sampler.play(live,start,'tap');
    // Prepare the response shortly before the gap. A new tap cancels it.
    this.timer=setTimeout(()=>{
      if(this.enabled)this.sampler.play(reply,start+pause,'answer');
    },Math.max(0,pause-120));
    return celebrate;
  }
  frame(time){
    while(this.cues.length&&this.cues[0].t<=time){
      const c=this.cues.shift();
      if(time-c.t>150)continue;
      this.view.bounce(c.part,c.entry);
      if(c.answer&&c.part===0)this.notes.push(c.t);
    }
    this.notes=this.notes.filter(t=>time-t<580);
    return this.cues.length>0||this.notes.length>0;
  }
}
