import {bags} from './bags.js?v=6';

// Lifetime milestones are independent of the equipment on the last punch.
export const sigh='ふぅ〜…。';
export const regular=[
  [100,'ぽすぽす見習い',sigh],
  [200,'両手がグー','パーが出ない。'],
  [300,'準備運動おわり','よし、やるか。'],
  [400,'耳だけ本気','ぴんっ。'],
  [500,'無表情の職人','うれしい。'],
  [600,'こぶしは小さめ','力は、ある。'],
  [700,'たぶん右利き','左もいける。'],
  [800,'ひとりで八百','数えてた？'],
  [900,'あと百の誘惑','あと、ひゃく。'],
  [1000,'拳で語るうさぎ','……。'],
  [2000,'両手に千発','半分ずつ。'],
  [3000,'ひたすらの達人','無になった。'],
  [5000,'耳まで筋肉痛','耳は、なぜ。'],
  [7500,'もはや日課','また明日。'],
  [10000,'伝説の一般うさぎ','ふつうです。'],
  [12500,'たたき上げのうさぎ','手、まだグー。']
].map(([at,name,line],i)=>({key:'total-'+at,at,name,line,i}));

// Entries are keyed by stable bag IDs, never by their place in the album.
const discoveries={
  mint:['いつもの相棒','しっくり。'],
  tofu:['大豆の宿敵','薬味、無事。'],
  pudding:['カラメル泥棒','そこ、ほしい。'],
  melon:['夏の破壊者','種、飛んだ。'],
  soda:['ビー玉の番人','まだ出ない。'],
  egg:['黄身がすべて','半熟だ…。'],
  rice:['にぎらぬ者','具は、なに。'],
  bread:['耳は残す派','耳、なかま。'],
  milk:['よく振るタイプ','泡だらけ。'],
  cheese:['のびしろの塊','のびる…。'],
  sausage:['朝食の切り札','いい音。'],
  yogurt:['発酵見守り隊','混ざった。'],
  apple:['りんごの芯友','蜜、入ってる。'],
  orange:['こたつの主','白いすじ…。'],
  berry:['つぶつぶ鑑定士','へたは取る。'],
  banana:['すべらぬ拳','皮、注意。'],
  grapes:['一粒ずつの信念','次の粒。'],
  lemon:['すっぱい顔の達人','すっぱ。'],
  carrot:['本能との戦い','たべたい。'],
  tomato:['ケチャップ職人','赤いな…。'],
  eggplant:['なすがまま','なすね。'],
  corn:['つぶぞろいの拳','一列ずつ。'],
  pepper:['空洞の探求者','中、からっぽ。'],
  daikon:['おろしの名人','おろせた？'],
  cracker:['米菓の分割者','こなごな。'],
  cookie:['こぼし屋さん','くず、ついた。'],
  choco:['板割り名人','溶けてきた。'],
  candy:['包み紙の誘惑','開かない。'],
  chips:['袋の中の嵐','空気、多め。'],
  popcorn:['はじける才能','また跳ねた。'],
  pot:['鍋奉行','ふたは？'],
  mug:['お茶会の主役','ひとくち。'],
  pan:['ひっくり返し師','油、ひいた？'],
  sponge:['泡立て上手','もこもこ。'],
  kettle:['沸点の向こう側','沸いたよ。'],
  liquid:['すすぎの達人','一滴でいい。'],
  pillow:['二度寝のプロ','あと五分。'],
  tissue:['最後の一枚','また出た。'],
  soap:['つかめぬ存在','すべる…。'],
  bucket:['バケツ打楽団','響くね。'],
  clock:['早起きの敵','起きてます。'],
  slippers:['地味な反抗期','左右、逆。'],
  pencil:['芯の強いうさぎ','丸くなった。'],
  eraser:['証拠隠滅係','消えた？'],
  notebook:['余白の支配者','白紙です。'],
  glue:['くっつき虫','離れない。'],
  ruler:['直線の鬼','まっすぐ。'],
  paint:['混色の魔術師','何色だ…。'],
  balloon:['割れない奇跡','割れない。'],
  beach:['年中なつやすみ','海、行こう。']
};
export const secrets=bags.map((bag,i)=>{
  const [name,line]=discoveries[bag.id];
  return {key:'bag-'+bag.id,at:500,name,line,bag,i};
});
const byId=new Map(secrets.map(m=>[m.bag.id,m]));
const byTotal=new Map(regular.map(m=>[m.at,m]));
export const achieved=(m,log)=>(m.bag?log.forBag(m.bag.id):log.total)>=m.at;

// Look at the two counters that changed on this tap. An imported save or a
// different tab can update the book without replaying old celebrations.
export function wonOnHit(log,id){
  const won=[],normal=byTotal.get(log.total),secret=byId.get(id);
  if(normal)won.push(normal);
  if(secret&&log.forBag(id)===secret.at)won.push(secret);
  return won;
}
const remarks=[sigh,'ひとやすみ。','……。','よし。','耳、ずれた。','すん。','いい感じ。','まだいける。','おなかすいた。'];

// Only a quiet pause can reveal one line. Continued taps postpone it, and
// switching scenes clears any pending line, including a bag-specific one.
export function createVoice({show,hide,random=Math.random}){
  let after,off,pending,last,first=true,remaining=10;
  function silence(){
    clearTimeout(after);clearTimeout(off);hide();
  }
  function reset(){
    silence();pending=null;
    if(remaining<1)remaining=10;
  }
  function tap(id,won=[],celebrating=false){
    silence();
    if(pending&&pending.id!==id)pending=null;
    const reward=won.at(-1);
    if(reward)pending={id,text:reward.line};
    else if(!pending&&--remaining<=0){
      const special=byId.get(id)?.line;
      const pool=remarks.filter(t=>t!==last);
      const text=first?sigh:special&&special!==last&&random()<.4?special:pool[Math.floor(random()*pool.length)];
      pending={id,text};
    }
    if(!pending)return;
    after=setTimeout(()=>{
      last=pending.text;pending=null;first=false;
      remaining=32+Math.floor(32*random());
      show(last);
      off=setTimeout(hide,2850);
    },celebrating||reward?2170:1770);
  }
  return {tap,reset};
}
// A tiny rosette for each rank. The stitched centre changes with the ribbon.
const shapes=[
 ['..x.x..','..x.x..','..xxx..','.xxxxx.','.x.x.x.','.xxxxx.','..xxx..'],
 ['..xxxx.','.xxxxx.','.xxxxx.','xx.xxx.','.xxxx..','..xxx..','..xxx..'],
 ['.......','...x.x.','..x.x..','.xxxxx.','x...xx.','x...xx.','xxxxx..'],
 ['...xx..','...x...','..xxx..','.xxxxx.','.xxxxx.','xxxxxxx','.......'],
 ['.......','.......','.x...x.','.x...x.','.......','.......','.......'],
 ['...x...','..xxx..','..x.x..','.xxxxx.','.xx.xx.','x.....x','.xxxxx.'],
 ['...xx..','..xx...','.xxxxx.','..xx...','...x...','..x....','.......'],
 ['.x...x.','xxx.xxx','xxx.xxx','xxx.xxx','xxx.xxx','xxx.xxx','.x...x.'],
 ['..xxx..','.x...x.','x..x..x','x..xx.x','x.....x','.x...x.','..xxx..'],
 ['...x...','x..x..x','xx.x.xx','xxxxxxx','.xxxxx.','.xxxxx.','.xxxxx.']
];
const ribbons=['#ff84a2','#71d4ae','#7fc4eb','#e58ab9','#f5ad43','#76d4c2','#b29be3','#f58e75','#6bbce0','#ff7696'];
export function medal(canvas,i,locked=false){
  canvas.width=20;canvas.height=22;
  const ctx=canvas.getContext('2d');
  const ink=locked?'#9e8065':'#562110',ribbon=locked?'#dfcdb4':ribbons[i%ribbons.length];
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  for(const x of [3,11]){
    rect(x,13,6,8,ink);rect(x+1,13,4,7,ribbon);
    rect(x+2,19,2,2,ink);ctx.clearRect(x+2,20,2,1);
  }
  for(const [y,width] of [8,12,14,16,16,18,18,18,18,18,16,16,14,12,8].entries()){
    const x=10-width/2;
    rect(x,1+y,width,1,ink);
    if(y>0&&y<14)rect(x+1,y+1,width-2,1,locked?'#eee2ca':y<3?'#fff1b0':y>11?'#f09728':'#ffbf39');
    if(y>2&&y<12)rect(x+2,y+1,width-4,1,locked?'#fff6e1':'#ffe88d');
  }
  const art=locked?['..xxx..','.x...x.','.....x.','...xx..','...x...','.......','...x...']:shapes[i%shapes.length];
  for(const [row,pixels] of art.entries())for(let j=0;j<7;j++)if(pixels[j]==='x')rect(7+j,5+row,1,1,ink);
  rect(4,5,2,1,'white');rect(5,4,2,1,'white');
}
