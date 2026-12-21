// Each sprite row is a single world pixel. The centre of the hanger is
// shared, but the strap length and the punch contact edge depend on the shape.
const tofu=[
'.............gg....',
'......gg...gglg....',
'.....glg..glld.....',
'......dggggd..yy...',
'....xxxgglgyyyoyx..',
'...xwwwwddwyyoowwx.',
'..xwwwrrrwwwwwwwsx.',
'.xwwwrrrrrrwwwsssx.',
'xwwwwwwwwwwwwssbtx.',
'xxxxxxxxxxxxxsbttx.',
'xwwwwwwwwwwwxstttx.',
'xwwwwwwwwwwwxstttx.',
'xwwwwwwwwwwwxstttx.',
'xwwwwwwwwwwwxstttx.',
'xwwwwwwwwwwwxstttx.',
'xwwwwwwwwwwwxstttx.',
'xwswwwwwwwwwxstttx.',
'xwwswwwwwwwwxsttbx.',
'xwwwwwwwwwwwxstbx..',
'xsssssssssssxbbx...',
'.xxxxxxxxxxxxxx....'
];
const custard=[
'.............xx....',
'............xa.....',
'...........xa......',
'........xxxax......',
'.......xwppprx.....',
'.......xpppprx.....',
'....xxxxrrrraxx....',
'...xahhaaaaaarax...',
'...xhaaaaaaaaarx...',
'...xaaaaaoaaoaax...',
'..xoaayooyraaayox..',
'..xyoayyyyyaayyox..',
'..xyoyyyyyyyyyyox..',
'..xywyyyyyyyyyyox..',
'.xyywyyyyyyyyyyyox.',
'.xywyyyyyyyyyyyyox.',
'.xywyyyyyyyyyyyyox.',
'.xyyyyyyyyyyyyyyox.',
'xywyyyyyyyyyyyyyoox',
'xyyyyyyyyyyyyyyooox',
'xoyyyyyyyyyyyyoooox',
'.xooooooooooooooox.',
'..xxxxxxxxxxxxxxx..'
];
const melon=[
'........xxx........',
'.......xpppx.......',
'......xpwwppx......',
'......xpwrppx......',
'.....xpwpprppx.....',
'.....xppxppprx.....',
'....xpppxpppprx....',
'....xppppppxprx....',
'...xpppppppxpprx...',
'...xppxppppppprx...',
'..xpppxppxppxprrx..',
'..xppppppxppxpprx..',
'.xpppppppppppprrrx.',
'.xwpprppppppprrpwx.',
'xgmwwwrrrrrrrwwwmgx',
'xdggmmwwwwwwwmmggdx',
'.xdgggmmmmmmmgggdx.',
'..xxdgggggggggdxx..',
'....xxdddddddxx....',
'......xxxxxxx......'
];
const soda=[
'......xxxxxx......',
'.....xuuuuuvx.....',
'.....xwuuuvvx.....',
'.....xxxxxxxx.....',
'......xwccvx......',
'......xwbcvx......',
'......xwccvx......',
'.....xwbbccvx.....',
'.....xwbbccvx.....',
'......xwccvx......',
'.....xwuuucvx.....',
'....xwugggguvx....',
'....xwugwlguvx....',
'....xwugggguvx....',
'.....xwuuucvx.....',
'.....xwucbcvx.....',
'....xwuuwucvvx....',
'....xwuuubucvx....',
'....xwuuuuucvx....',
'....xppppppprx....',
'....xpppwppprx....',
'....xppwwwpprx....',
'....xpppwppprx....',
'....xrrrrrrrrx....',
'....xwuuuubcvx....',
'....xwuwuuucvx....',
'....xcuuuuccvx....',
'.....xvvvvvvx.....',
'......xxxxxx......'
];
const egg=[
'.......xxxxx.......',
'.....xxwwwwwxx.....',
'....xwwwwwwwwwx....',
'....xwwwwwwwwwx....',
'...xwwwwoooowwwx...',
'..xwwwooyyyyowwx...',
'.xwwwoyyyyyyyowwx..',
'.xwwwoywwyyyyowwx..',
'xwwwoywwyyyyyyowwx.',
'xwwwoyyyyyyyyyoowx.',
'xwwwoyyyyyyyyoowwwx',
'xwwwoyyyyyyyyoowwwx',
'.xwwwoyyyyyyoowwwsx',
'.xwwwwooooooowwwssx',
'..xwwwwwwwwwwwwssbx',
'..xsswwwwwwwwwssbx.',
'...xbbssswwwwssbx..',
'....xxxbbssssbbx...',
'.......xxxxxxxx....'
];

const colors={
  x:'#521d0d',w:'#fffef9',s:'#f5ecd5',t:'#e4d9c4',b:'#cfb89d',
  g:'#67cf87',l:'#b7ee7d',d:'#288867',m:'#defab6',y:'#ffdb5a',
  o:'#f9a42c',a:'#a24623',h:'#ffb269',p:'#ff797f',r:'#dc464c',
  c:'#56c6de',u:'#9deaf5',v:'#3c83b9'
};
// Unlock thresholds apply to the sum across days in either mode.
// 'top' is the top sprite row within the existing 54 × 49 scene.
export const bags=[
  {id:'mint',name:'いつもの',sound:'ぽすっ',voice:'punch',at:0,top:15,links:0},
  {id:'tofu',name:'おとうふ',sound:'ぷるんっ',voice:'tofu',at:30,top:18,links:2,rows:tofu,
    inks:{r:'#b96d3d'},wobble:1},
  {id:'pudding',name:'プリン',sound:'ぼよんっ',voice:'pudding',at:150,top:16,links:2,rows:custard,
    inks:{r:'#c73c35',p:'#fa6164',y:'#ffe279',o:'#ffab42'},wobble:1.3},
  {id:'melon',name:'スイカ',sound:'しゃくっ',voice:'melon',at:350,top:20,links:2,rows:melon},
  {id:'soda',name:'ラムネ',sound:'からんっ',voice:'soda',at:750,top:14,links:0,rows:soda,
    inks:{b:'#e2fcff',p:'#ff94b2',r:'#f16a8d'}},
  {id:'egg',name:'目玉焼き',sound:'じゅわっ',voice:'egg',at:1500,top:21,links:2,rows:egg,
    inks:{b:'#efb454',o:'#f59917',y:'#ffcb34',s:'#ffe7b8'},wobble:.55}
];
export const earned=total=>bags.filter(b=>total>=b.at);
export const bagFor=(id,total)=>bags.find(b=>id===b.id&&total>=b.at)??bags[0];
export const nextBag=total=>bags.find(b=>total<b.at);
export const BAG_X=35, DENT=1;
export const pivot=BAG_X+6.5;
const snap=n=>Math.round(n*2)/2;

// Precompute horizontal colour runs. Both the preview icons and animated
// targets use exactly the same pixels, without any external texture loading.
const artwork=new Map();
for(const bag of bags){
  if(!bag.rows)continue;
  const inks={...colors,...bag.inks};
  const half=bag.rows[0].length/2;
  artwork.set(bag,bag.rows.map(row=>{
    const runs=[];
    for(let i=0;i<row.length;){
      const k=row[i];let j=i+1;
      while(row[j]===k)j++;
      if(k!=='.')runs.push({x:i-half,w:j-i,color:inks[k]});
      i=j;
    }
    return runs;
  }));
}

export function paintBag(ctx,bag,swing=0,touch=0,age=Infinity){
  const box=(x,y,w,h,col=colors.x)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
  const offset=y=>snap(swing*(y-2)/30);
  if(bag.id==='mint'){
    const M='#afe8cb',S='#94d4b5',H='#dcffe7',R='#f57497',P='#ff96b0';
    const left=y=>BAG_X+offset(y);
    for(let y=15;y<=42;y++){
      const edge=left(y);
      const isCap=y===15||y===42;
      const inset=isCap?2:(y===16||y===41?1:0);
      const dent=touch&&y>=touch&&y<touch+4?DENT:0;
      const x=edge+dent;
      box(x+inset,y,13-inset*2-dent,1);
      if(isCap||y===18||y===39)continue;
      if(y<18||y>39){
        box(x+1+inset,y,11-inset*2,1,y>39?R:P);
        if(y===40)box(x+1,y,10,1,P);
        if(y===16||y===41){box(edge+2,y,1,1);box(edge+10,y,1,1)}
        if(y===17)box(x+9,y,3,1,R);
      }else{
        box(x+1,y,11-dent,1,M);
        box(edge+10.5,y,1.5,1,S);
        if(y>=20&&y<38)box(edge+2,y,1.5,1,H);
        if(dent)box(x+1,y,.5,1,S);
      }
    }
    return left(31);
  }
  // Soft toppings have a short, damped rebound after the glove withdraws.
  // Keep their top attachment anchored. The contact dent stays one cell.
  const shape=artwork.get(bag);
  const t=age-73;
  const wobble=bag.wobble&&t>0&&t<480?bag.wobble*Math.exp(-t/183)*Math.sin(t*(bag.id==='pudding'?.041:.057)):0;
  let contact;
  shape.forEach((runs,i)=>{
    const y=bag.top+i;
    const x=pivot+offset(y)+snap(wobble*Math.sin(Math.PI*i/shape.length));
    if(y===31)contact=x+runs[0].x;
    const dent=touch&&y>=touch&&y<touch+4?DENT:0;
    // Paint the leading outline last so it can replace one interior cell.
    for(let k=runs.length-1;k>=0;k--){
      const run=runs[k];
      box(x+run.x+(k===0?dent:0),y,run.w,1,run.color);
    }
  });
  return contact;
}

export function drawIcon(canvas,bag){
  canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d');
  const height=bag.rows?.length??28;
  const scale=height>23?2:2.5;
  ctx.setTransform(scale,0,0,scale,Math.round(32-pivot*scale),Math.round(32-(bag.top+height/2)*scale));
  paintBag(ctx,bag);
}
