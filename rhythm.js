// A call is played in real time. Only the spaces between the player's notes
// set the timing of the reply. The day total never affects band membership.
export const players = [
  {name:'木琴', at:1}, {name:'ドラム', at:4}, {name:'ベース', at:12},
  {name:'ギター', at:24}, {name:'エレピ', at:48}
];
export const bandSize = taps => players.filter(p=>p.at<=taps).length;
export const isHundred = count => count>0 && count%100===0;

// C6/9, Am7, Fmaj9 and G6. Common tones keep the echoes friendly even
// when the player cuts in before the chord has finished ringing.
const harmony = [
  {root:36, chop:[64,69,74], keys:[55,62,64], tune:[72,76,79,81,79,76,74,72]},
  {root:33, chop:[60,67,76], keys:[55,60,64], tune:[76,72,69,72,76,79,76,72]},
  {root:41, chop:[64,69,72], keys:[57,60,67], tune:[69,72,76,79,81,79,76,72]},
  {root:31, chop:[62,67,71], keys:[55,59,64], tune:[74,79,81,83,81,79,76,74]}
];
function median(values){
  const a=values.slice().sort((x,y)=>x-y);
  const n=Math.floor(a.length/2);
  return a.length%2?a[n]:(a[n]+a[n-1])/2;
}
const note=(part,voice,at,pitch,gain=1)=>({part,voice,at,pitch,gain});
function strum(out,part,voice,at,tones,gain){
  tones.forEach((m,i)=>out.push(note(part,voice,at+7*i,m,gain)));
}

// Times are milliseconds relative to the most recent tap. Pulse estimation
// only steers the backing players. It never quantizes the call or its echo.
export class Rhythm {
  constructor(){
    this.taps=0;
    this.bar=-1;
    this.clearPhrase();
  }
  clearPhrase(){
    this.times=[];
    this.due=-Infinity;
    this.index=0;
  }
  tap(time,dayTotal,voice='punch'){
    this.taps++;
    const n=bandSize(this.taps);
    if(time>=this.due)this.clearPhrase();
    const i=this.index++;
    if(i%8===0)this.bar=(this.bar+1)%harmony.length;
    const chord=harmony[this.bar];
    const gap=time-(this.times.at(-1)??-Infinity);
    this.times.push(time);
    this.times=this.times.filter(t=>time-t<=3200).slice(-8);
    const gaps=this.times.slice(1).map((t,j)=>t-this.times[j]);
    const pace=gaps.length?median(gaps):300;
    const pulse=Math.max(90,Math.min(600,pace));
    const pause=gaps.length?Math.min(920,Math.max(2,Math.ceil(450/pulse))*pulse):630;
    this.due=time+pause;

    // Let very fast rolls keep the small percussion while the rhythm
    // section moves to half time and leaves space between accents.
    const stride=pace<78?3:pace<150?2:1;
    const beat=Math.floor(i/stride);
    const step=pulse*stride;
    const live=[note(-1,voice,0,60+(i%2)*1.7,gap<75?.6:1)];
    if(i%stride===0){
      if(n>=2){
        live.push(note(1,'hat',0,beat%2?60:61,.65));
        if(beat%2)live.push(note(1,'snare',0,60,.84));
        if(step>=205)live.push(note(1,'hat',step*.53,62,.46));
      }
      if(n>=3&&beat%2===0){
        live.push(note(2,'bass',0,chord.root+(beat%4===2?7:0),.98));
      }
      if(n>=4&&(beat%2===1||beat%4===0)){
        strum(live,3,'guitar',step*.52,chord.chop,.84);
      }
      if(n>=5&&beat%4===0)strum(live,4,'keys',0,chord.keys,.76);
      if(i>=4&&beat%2===1)live.push(note(0,'wood',step*.53,chord.tune[beat%8],.53));
    }
    // A just-joined instrument gets a small pickup on the unlocking tap.
    const joined=players.findIndex(p=>p.at===this.taps);
    if(joined===2&&!live.some(e=>e.part===2))live.push(note(2,'bass',0,chord.root,1));
    if(joined===3&&!live.some(e=>e.part===3))strum(live,3,'guitar',0,chord.chop,.9);
    if(joined===4&&!live.some(e=>e.part===4))strum(live,4,'keys',0,chord.keys,.8);
    if(joined===1&&!live.some(e=>e.part===1))live.push(note(1,'snare',0,60,.8));

    const reply=[];
    this.times.forEach((t,j)=>{
      const at=t-this.times[0];
      const last=j===this.times.length-1;
      const midi=last?chord.tune[7]:chord.tune[j];
      reply.push(note(0,'wood',at,midi,pace<100?.72:1));
      if(j%stride!==0)return;
      const k=Math.floor(j/stride);
      if(n>=2){
        reply.push(note(1,'hat',at,60,.52));
        if(k%2)reply.push(note(1,'snare',at,59,.55));
      }
      if(n>=3&&k%2===0)reply.push(note(2,'bass',at,chord.root+(k%4===2?7:0),.83));
      if(n>=4&&k%2===1)strum(reply,3,'guitar',at,chord.chop,.65);
      if(n>=5&&k%4===0)strum(reply,4,'keys',at,chord.keys,.61);
    });
    return {n,joined,live,reply,pause,celebrate:isHundred(dayTotal)};
  }
}

// A bubbly scoop and three quick grace notes resolve into a high,
// sustained bell. This cue belongs to the milestone, not to the echo.
export const flourish = [
  note(-1,'scoop',0,60,.88),
  note(-1,'bell',22,72,.78),note(-1,'bell',86,76,.84),
  note(-1,'bell',146,79,.9),note(-1,'bell',199,81,.8),
  note(-1,'bell',268,84,1),note(-1,'bell',276,79,.49),
  note(-1,'bell',365,88,.48),note(-1,'bell',496,91,.24)
];
