// A recipe is a small stack of transients. Times are in ms. Noise is
// low-passed for cloth and high-passed for crumbs, paper and wrappers.
const tone=(from,to,decay,level=1,start=0,spring=0)=>({from,to,decay,level,start,spring});
const air=(filter,decay,level=1,start=0)=>({filter,decay,level,start});
const ping=(hz,decay,level=1,start=0)=>tone(hz,hz,decay,level,start);
const pop=(start,hz,volume=1)=>tone(hz*.45,hz,19,volume,start);
const crunch=(...gaps)=>gaps.map((start,i)=>air(-.24,6+i%3,.84-i*.075,start));
const recipes={
  rice:[tone(318,95,43),air(.21,27,.8),tone(174,295,25,.34,49)],
  bread:[air(.12,46,1.9),tone(194,117,28,.47),air(.38,20,.35,9)],
  milk:[tone(244,94,39,.78),air(.24,28),pop(36,580,.72),pop(83,356),pop(122,690,.36)],
  cheese:[tone(251,157,50,1,0,7),tone(275,434,24,.48,43)],
  sausage:[tone(679,195,15),air(-.33,8),tone(331,921,26,.78,19)],
  yogurt:[tone(334,109,38,1,0,3),pop(57,380),pop(99,277,.42)],

  apple:[tone(560,155,23),...crunch(0,8,23,35,42,55),air(-.15,23,.44,54)],
  orange:[pop(0,622),air(-.17,42,.94,12),air(.65,19,.67,26)],
  berry:[tone(439,188,25),pop(21,730,.63),air(.82,12,.52,31)],
  banana:[air(.55,20,1.5),tone(439,134,17),ping(576,9,.3,8)],
  grapes:[pop(0,755),pop(51,1050,.84),pop(94,536,.86),air(.76,8,.6)],
  lemon:[tone(530,1430,28,.75,0,14),tone(250,138,30),air(-.25,20,.46)],

  carrot:[tone(712,261,17),ping(1157,11,.41),...crunch(0,25,31),ping(710,10,.44,37)],
  tomato:[tone(390,88,49,1,0,9),air(.26,27,1.4),pop(20,451,.86),air(.67,18,.53,48)],
  eggplant:[tone(284,130,34),air(.17,23,1.8),ping(340,19,.27,14)],
  corn:[tone(326,149,23),pop(4,571,.79),pop(28,834,.57),pop(46,705,.67),pop(71,1170,.5)],
  pepper:[tone(543,218,31),air(.52,10),ping(609,22,.45),ping(365,12,.65,25)],
  daikon:[tone(352,117,29,.95),air(.6,24,1.36),...crunch(0,10,15,22,44,46,62)],

  cracker:[tone(569,124,16),...crunch(0,7,18,21,36,67),ping(847,9,.85,18),air(.76,19,1,38)],
  cookie:[air(.78,29,1.3),...crunch(0,12,25,44),tone(720,320,14,.46)],
  choco:[ping(513,14,.83),ping(1536,10,.72),air(-.4,8,1.6),tone(736,243,9,.92,14)],
  candy:[ping(988,51,.85),ping(2459,18,.32),ping(679,57,.72,68),ping(1652,34,.34,68)],
  chips:[air(-.18,34,1.1),...crunch(0,16,36,65,91,101,108),air(.51,28,.67,69)],
  popcorn:[pop(0,606),pop(68,903,.87),tone(539,237,36,.8,136)],

  pot:[tone(303,205,130),ping(537,162,.52),ping(999,87,.28),air(.85,11,.8)],
  mug:[ping(1426,117,.9),ping(2668,65,.41),ping(1431,99,.37),tone(517,248,23,.65)],
  pan:[air(-.2,18,1.1),ping(689,131),ping(1127,85,.66),ping(1774,50,.43),ping(2909,23,.23)],
  sponge:[air(-.13,67,.83),tone(312,126,24,.44),pop(14,1107,.28),pop(40,1350,.27),pop(76,840,.18)],
  kettle:[tone(613,1320,57,.54),ping(1172,45,.29,49),ping(452,63,.93),ping(747,30,.45)],
  liquid:[pop(0,798,.96),tone(284,176,26),pop(48,490,.62)],

  pillow:[tone(145,67,44,.67),air(.072,59,2.5),air(.35,28,.36)],
  tissue:[air(-.29,21,.86),air(.71,35,1,29),air(-.33,15,.56,58)],
  soap:[tone(201,669,43,.87),pop(71,984,.64),tone(377,162,26)],
  bucket:[tone(247,129,72),ping(318,75,.65),air(.24,15,.8),ping(267,40,.38,39)],
  clock:[ping(1318,63),ping(1921,57,.52),ping(1568,95,.84,77),ping(2247,63,.49,77)],
  slippers:[air(.58,18,.98),tone(377,170,22,.94),tone(408,221,25,.78,86),air(.42,23,.82,86)],

  pencil:[ping(865,16,.82),ping(2132,10,.49),tone(543,311,32),air(.75,7,.62)],
  eraser:[tone(356,148,37,1,0,13),tone(402,673,27,.42,12),air(.41,32,.62)],
  notebook:[tone(252,114,23,.63),air(.49,18,1.35),air(-.16,29,.78,16),air(-.27,14,.45,63)],
  glue:[tone(366,726,18,.96),tone(488,171,46,1,16),air(-.09,6,.9)],
  ruler:[tone(420,183,91,1,0,12),tone(840,366,61,.32,0,12),air(-.32,8,.45)],
  paint:[tone(202,426,58,1,0,6),pop(52,604,.53),tone(451,124,37,.65,84)],

  balloon:[tone(316,129,81,1,0,5),tone(441,718,42,.46,13)],
  beach:[tone(547,219,106),ping(439,61,.34),air(.33,13,1.5)]
};

function render(events,rate){
  const end=Math.max(...events.map(e=>e.start+e.decay*5));
  const data=new Float32Array(Math.ceil(rate*end/1000));
  let seed=2341;
  for(const e of events){
    const start=Math.round(e.start*rate/1000);
    let low=0,phase=0;
    for(let i=start;i<data.length;i++){
      const t=(i-start)*1000/rate;
      if(t>5*e.decay)break;
      let sample;
      if(e.filter){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const white=seed/2147483648-1;
        low+=Math.abs(e.filter)*(white-low);
        sample=e.filter<0?white-low:low;
      }else{
        const hz=e.to+(e.from-e.to)*Math.exp(-t/(e.decay*.55));
        phase+=2*Math.PI/rate*hz*(1+(e.spring ? .31*Math.cos(t*e.spring*.006283)*Math.exp(-t/108):0));
        sample=Math.sin(phase);
      }
      data[i]+=sample*e.level*Math.min(1,t/1.35)*Math.exp(-t/e.decay);
    }
  }
  let peak=0,power=0;
  for(const s of data){peak=Math.max(peak,Math.abs(s));power+=s*s}
  // Balance perceived loudness across both sharp cracks and longer rings.
  const gain=Math.min(.46/peak,Math.sqrt(.00093*rate/power));
  for(let i=0;i<data.length;i++)data[i]*=gain*Math.min(1,(data.length-1-i)/180);
  return data;
}

// Do not synthesise 44 unused sounds while opening the game on a phone.
export function registerBagSounds(bank,rate){
  for(const [id,events] of Object.entries(recipes)){
    let data;
    bank[id]={root:60,get data(){return data??=render(events,rate)}};
  }
}
