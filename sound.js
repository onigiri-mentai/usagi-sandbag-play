import {registerBagSounds} from './bag-sounds.js?v=6';
// Small procedural one-shots. Render each timbre once and let the audio
// clock transpose and schedule it, independently of the animation clock.
export const RATE=32000;
const tau=2*Math.PI;
const hz=m=>440*2**((m-69)/12);
const osc=(f,t)=>Math.sin(tau*f*t);
const bend=(a,b,s,t)=>Math.sin(tau*(b*t+(a-b)*s*(1-Math.exp(-t/s))));
const env=(t,attack,decay)=>Math.min(1,t/attack)*Math.exp(-t/decay);

export function makeSounds(){
  const bank={};
  let seed=217;
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/2147483648-1;
  }
  function add(name,root,duration,sample,room=0){
    const f=hz(root);
    const length=Math.ceil(duration*RATE);
    const data=new Float32Array(length);
    for(let i=0;i<length;i++){
      const t=i/RATE;
      // Very short reflections, just enough space around the pitched tones.
      const wall=room*((data[i-1272]||0)+.54*(data[i-2279]||0));
      data[i]=(sample(t,f)+wall)*Math.min(1,(length-1-i)/200);
    }
    bank[name]={root,data};
  }
  let low=0;
  add('punch',60,.15,t=>{
    low+=.34*(noise()-low);
    return .36*env(t,.0027,.027)*(bend(262,86,.034,t)+.58*low);
  });
  // A short higher partial keeps the kick audible on small phone speakers.
  add('kick',60,.245,t=>.33*env(t,.0013,.062)*
    (bend(184,60,.017,t)+.38*bend(368,120,.017,t)+.15*osc(2320,t)*Math.exp(-t/.004)));
  let prev=0;
  add('hat',60,.11,t=>{
    const n=noise(),h=n-prev;prev=n;
    return .073*env(t,.0006,.022)*(h+.24*osc(4403,t)+.13*osc(6692,t));
  });
  let band=0;
  add('snare',60,.18,t=>{
    const n=noise();
    band+=.24*(n-band);
    const snap=n-band;
    return .14*env(t,.001,.037)*snap+.126*env(t,.001,.026)*bend(365,182,.012,t);
  },.065);
  add('wood',72,.48,(t,f)=>{
    const body=osc(f,t)*Math.exp(-t/.086);
    const knock=(.29*osc(f*3.94,t)+.11*osc(f*6.1,t))*Math.exp(-t/.019);
    return .217*Math.min(1,t/.0024)*(body+knock);
  },.115);
  add('bass',36,.44,(t,f)=>{
    // Short plucked bass with upper harmonics that carry on a phone speaker.
    const p=tau*f*(t+.00069*(1-Math.exp(-t/.008)));
    const string=Math.sin(p)+.64*Math.sin(2*p)+.31*Math.sin(3*p)+.22*Math.sin(4*p);
    const pop=.5*Math.sin(6*p)*Math.exp(-t/.03)+.15*noise()*Math.exp(-t/.01);
    return .162*env(t,.0028,.115)*Math.tanh(string+pop);
  });
  add('guitar',67,.21,(t,f)=>{
    // Palm-muted upstroke: pick attack, detuned paired strings, quick choke.
    const bite=(.42*noise()+.3*osc(f*5,t))*Math.exp(-t/.009);
    const pick=.48*osc(f,t)+.26*osc(f*1.004,t)+.54*osc(f*2,t)+.24*osc(f*3,t);
    return .095*env(t,.0015,.042)*(pick+bite);
  },.09);
  add('keys',60,.76,(t,f)=>{
    const a=tau*t*f;
    const tine=Math.sin(a+1.45*Math.exp(-t/.089)*Math.sin(2*a));
    return .083*env(t,.006,.19)*(tine+.28*Math.sin(2.004*a));
  },.13);
  add('bell',81,.93,(t,f)=>{
    const ring=osc(f,t)+.29*osc(f*2.006,t)*Math.exp(-t/.13)+.12*osc(f*3.03,t)*Math.exp(-t/.095);
    return .19*env(t,.002,.214)*ring;
  },.17);
  add('scoop',60,.23,t=>.13*env(t,.004,.069)*bend(235,720,.074,t));
  // Short, tactile hits. All start on the player's tap; no music clock,
  // instrument unlock, or long tail is needed to recognise a target.
  add('tofu',60,.245,t=>{
    // A squishy impact followed by a small rising water bubble.
    const u=t-.063;
    const body=.31*env(t,.003,.045)*bend(470,146,.011,t);
    const drop=.16*env(t,.004,.035)*bend(185,650,.036,t);
    const bubble=u>0?.185*env(u,.005,.036)*bend(274,860,.048,u):0;
    return .9*(body+drop+bubble);
  });
  add('pudding',60,.34,t=>{
    // Damped spring: oscillating pitch and a soft overtone.
    const a=tau*186*t-5.4*Math.cos(tau*13.5*t)*Math.exp(-t/.14);
    const wobble=Math.sin(a)+.27*Math.sin(a*2.01);
    return .247*env(t,.0025,.077)*wobble+.113*env(t,.002,.018)*bend(460,180,.017,t);
  });
  let pulp=0;
  add('melon',60,.18,t=>{
    const n=noise();pulp+=.43*(n-pulp);
    const crunch=env(t,.002,.012)+.79*env(Math.max(0,t-.027),.001,.017)+
      .63*env(Math.max(0,t-.047),.002,.022)+.4*env(Math.max(0,t-.071),.003,.023);
    const rind=.27*env(t,.001,.031)*bend(410,153,.014,t);
    const bite=.21*env(t,.001,.007)*osc(1520,t);
    return .82*(rind+bite+.52*crunch*(.7*pulp+.68*(n-pulp)));
  });
  add('soda',60,.325,t=>{
    // Glass harmonics, then the loose marble clicks against the neck.
    const glass=(u,f)=>env(u,.001,.064)*(osc(f,u)+.33*osc(2.67*f,u)+.18*osc(4.13*f,u));
    const click=(u,f)=>.108*env(u,.0005,.007)*(noise()+osc(f,u));
    return .145*glass(t,784)+click(t,1420)+
      (t>.055?.123*glass(t-.055,1046.5)+click(t-.055,2000):0)+
      (t>.111?.053*glass(t-.111,784):0);
  },.055);
  const pops=[[.014,960],[.038,1400],[.059,580],[.104,1280],[.125,1650],[.166,730]];
  let oil=0;
  add('egg',60,.28,t=>{
    const n=noise();oil+=.48*(n-oil);
    const sizzle=.225*env(t,.012,.081)*(n-oil);
    let crackle=0;
    for(const [delay,f] of pops){
      const u=t-delay;
      if(u>0&&u<.016)crackle+=.155*env(u,.0006,.0035)*bend(f,f*.35,.003,u);
    }
    return .24*env(t,.002,.027)*bend(340,130,.017,t)+sizzle+crackle;
  });
  registerBagSounds(bank,RATE);
  return bank;
}
export const sounds=makeSounds();

export class Sampler {
  constructor(){this.active=new Set();this.buffers={}}
  release(){
    const ctx=this.ctx;
    this.ctx=null;
    this.buffers={};
    this.clock=null;
    this.active.clear();
    try{this.bus?.disconnect()}catch{}
    this.bus=null;
    // Closing is best-effort: an interrupted iOS audio device may be gone.
    try{if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})}catch{}
  }
  resume(){
    // Keep the first hit queued on the same context until touchend grants
    // playback. A release never starts another sound or creates a context.
    const ctx=this.ctx;
    if(!ctx||ctx.state==='running'||ctx.state==='closed')return;
    try{ctx.resume().catch(()=>{})}catch{this.release()}
  }
  // iOS requires the first context creation / resume to occur in a gesture.
  unlock(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    try{
      // An audio interruption need not hide the document. If the old clock
      // is still frozen on a later tap, recover even if state says running.
      const now=performance.now();
      const old=this.ctx;
      if(old&&(old.state==='closed'||old.state==='interrupted'||
          (this.clock===old.currentTime&&now-this.clockSince>500)))this.release();
      if(!this.ctx){
        const ctx=new AC({latencyHint:'interactive'});
        this.ctx=ctx;
        const bus=this.bus=ctx.createDynamicsCompressor();
        bus.threshold.value=-9;bus.knee.value=5;bus.ratio.value=6;
        bus.attack.value=.003;bus.release.value=.12;bus.connect(ctx.destination);
      }
      if(this.clock!==this.ctx.currentTime){
        this.clock=this.ctx.currentTime;
        this.clockSince=now;
      }
      this.resume();
    }catch{this.release()}
  }
  play(events,when,group){
    // A device disappearing mid-tap must not stop the score or animation.
    try{this.schedule(events,when,group)}catch{this.release()}
  }
  schedule(events,when,group){
    const ctx=this.ctx;
    if(!ctx||ctx.state==='closed')return;
    const start=ctx.currentTime+Math.max(.003,(when-performance.now())/1000);
    for(const event of events){
      const {voice,pitch,at,gain}=event;
      const source=ctx.createBufferSource();
      if(!this.buffers[voice]){
        const data=sounds[voice].data;
        const buf=ctx.createBuffer(1,data.length,RATE);
        buf.getChannelData(0).set(data);
        this.buffers[voice]=buf;
      }
      source.buffer=this.buffers[voice];
      source.playbackRate.value=2**((pitch-sounds[voice].root)/12);
      const level=ctx.createGain();
      level.gain.value=gain;
      const trigger=start+at/1000;
      const node={source,level,trigger,group};
      this.active.add(node);
      source.connect(level).connect(this.bus);
      source.onended=()=>{
        source.disconnect();level.disconnect();this.active.delete(node);
      };
      source.start(trigger);
    }
  }
  stop(group){
    if(!this.ctx)return;
    const now=this.ctx.currentTime;
    for(const node of this.active){
      if(group&&node.group!==group)continue;
      try{
        if(node.trigger>now)node.source.stop(now);
        else{
          node.level.gain.setTargetAtTime(.00001,now,.005);
          node.source.stop(now+.026);
        }
      }catch{/* The audio session may already have ended. */}
      this.active.delete(node);
    }
  }
}
