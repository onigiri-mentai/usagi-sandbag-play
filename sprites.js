import {bags,paintBag,pivot,DENT} from './bags.js?v=6';
export {BAG_X,DENT} from './bags.js?v=6';
// One world unit is one outline pixel. Half-pixels are used for eyes and idle motion.
// Poses are assembled from separate game sprites so a punch never scales the face.
export const palette = {
  X:'#521d0d', C:'#fff5dd', B:'#ffebbd', E:'#ffdbb8',
  P:'#ff96b0', R:'#f57497', W:'#fffdf7',
  M:'#afe8cb', H:'#dcffe7', S:'#94d4b5', A:'#ffc124', Y:'#ffe8b3'
};
const {X,C,B,E,P,R,W,A,Y}=palette;
export const SHOT_TIME=62;
const snap=n=>Math.round(n*2)/2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function makeScene(canvas) {
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const box=(x,y,w,h,col=X)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
  const at=(x,y,paint,mirror=false)=>{
    ctx.save();ctx.translate(x,y);if(mirror)ctx.scale(-1,1);paint();ctx.restore();
  };
  // Stair-stepped corners, in the same grid as the glove.
  function block(x,y,w,h,color,cut=1){
    box(x+cut,y,w-2*cut,h,color);
    for(let k=0;k<cut;k++)box(x+k,y+cut-k,w-2*k,h-2*(cut-k),color);
  }
  function restGlove(x,y,flip){
    at(x+(flip?6.5:0),y,()=>{
      block(.75,0,5,3.5,X,1);
      box(1.75,1,3,1,R);box(2.25,1,2.5,1,P);
      block(0,2,6.5,6,X,1);
      block(1,3,4.5,4,R,.75);
      box(1,3,4.5,3,P);box(1,3,1,1,X);box(4.75,3,.75,.5,X);
      box(1.5,3.5,1,1.5,W);box(2,3,1.75,1,W);
    },flip);
  }
  function leadGlove(x,y){
    at(x,y,()=>{
      block(0,2,4,5,X,1);box(1,3,1,3,R);
      block(2,0,7,8,X,2);block(3,1,5,6,R,1);
      block(3,1,5,5,P,1);box(3,5,5,1,P);
      box(4.5,1,2,1,W);box(6,1.5,1,1.5,W);
    });
  }
  function earUp(x,y,right,twitch){
    at(x+(right?8:0),y,()=>{
      const tip=twitch?-.5:0;
      block(tip,0,8,7,X,2);box(1,3,7,8,X);
      block(tip+1,1,6,5,C,2);box(2,3,5,9,C);
      box(3,3,2.5,4,E);box(3.5,7,2,3,E);
    },right);
  }
  function sweptEars(){
    // Each strip describes the left and right contour at one row from the tip.
    const drawEar=(x,y,rows)=>{
      at(x,y,()=>{
        rows.forEach(([l,r],i)=>box(l,i,r-l,1));
        rows.forEach(([l,r],i)=>{
          if(i===0)return;
          const [pl,pr]=rows[i-1];
          const [nl,nr]=rows[i+1]||[l,r];
          const start=Math.max(l+1,pl+.5,nl+.5);
          const end=Math.min(r-1,pr-.5,nr-.5);
          box(start,i,end-start,1,C);
        });
      });
    };
    drawEar(7,-10,[[2,6],[1,7],[0,8],[0,8],[1,9],[1,9],[2,10],[3,10],[3,10],[4,10],[4,10]]);
    box(10,-7,2,2,E);box(11,-6,2,2,E);box(12,-5,2,2,E);
    box(13,-4,2,3,E);box(14,-2,1.5,1,E);
    drawEar(-1,-8,[[2,6],[1,7],[0,8],[0,9],[1,10],[2,11],[3,12],[4,13],[5,14]]);
    for(let i=0;i<5;i++)box(2+i,-5+i,2.5,1.25,E);
    box(5.5,0,10.5,1.5,C);box(11.5,-1,2,1,C);
  }
  function ovalShadow(x,y,w){
    box(x,y,w,1,Y);box(x+1.5,y-.5,w-3,2,Y);
    box(x+4,y-1,w-8,3,'#ffeac0');
    box(x+2,y,w-4,1,'#ffe6ad');
  }
  function face(width,side,blink){
    // Origin at the crown of the head.
    block(0,0,width,18,X,3);
    block(1,1,width-2,16,B,3);
    block(1,1,width-2,15,C,3);

    if(side)box(width-5.5,8.5,1.5,1.5);
    else for(const x of [6,15.5])box(x,9.5+(blink?1:0),1.5,blink?.5:1.5);
  }
  function front(now,reduced,answer){
    const phase=(now+540)%2600;
    const bob=!reduced&&phase<1120?-.5:0;
    const blink=!reduced&&now%4830>4730;
    const twitch=!reduced&&(answer||(now+920)%5450<175);
    // Feet and body stay planted.
    at(5,31,()=>{
      block(3,0,17,8,X,2);block(4,1,15,6,C,2);
      box(4,5,15,8,X);box(5,5,13,7,C);
      box(4,11,6,3);box(13,11,6,3);box(5,13,5,2);box(13,13,5,2);
      box(5,10,13,2,C);box(9.5,11,4,1,B);box(5,12,4,2,B);box(14,12,4,2,B);
      box(5,12,4,1,C);box(14,12,4,1,C);
    });
    at(5,15+bob,()=>{
      face(23,false,blink);
      earUp(2,-11,false,twitch);earUp(13,-11,true,false);
      box(4,0,4,2,C);box(15,0,4,2,C);
    });
    restGlove(6,35+bob);restGlove(20.5,35+bob,true);
  }
  function silhouette(pose){
    // A compact guard, a short wind-up, and a planted follow-through.
    const {lean,reach,drop,sweep,alt,answer}=pose;
    at(5,31,()=>{
      block(3,-1,13,13,X,2);block(4,0,11,11,C,2);
      // Footwork stays grounded: heel, instep, sole.
      box(2,8,15,3);box(3,7,12,3,C);box(3,9,13,2,C);
      box(2,10,16,3);box(1,12,7,2);box(12,12,7,2);
      box(2,14,6,1);box(12,14,6,1);
      box(1.5,11.5,1,2);box(17.5,11.5,1,2);
      box(3,10,13,2,C);box(4,11,13,1,C);
      box(2,12,5,2,B);box(13,12,5,2,B);
      box(3,12,5,1,C);box(11,12,6,1,C);box(7,11,6,1,B);
      box(7,12,6,1);box(6,13,2,1);box(12,13,2,1);
      block(-.5,6+drop,4.5,4.5,X,1);box(0,6.5+drop,3.5,3.5);box(.5,7+drop,2.5,2.5,B);box(.5,7+drop,2.5,1.5,C);
      box(1.5,8.5+drop,1.5,.5,C);
    });
    at(5.5+lean,15+drop,()=>{
      face(21,true,false);
      if(sweep){
        sweptEars();
      }else{
        earUp(1,-10,false,false);earUp(10,-11,true,answer);
        box(3,0,4,2,C);box(12,0,4,2,C);
      }
    });
    // The punching arm extends by whole or half cells, as far as the current bag edge.
    const fistX=reach-9;
    const handY=(alt?27:28)+drop;
    const y=handY+2;
    box(18,y+1,fistX-17,5);box(20,y,fistX-19,5);
    box(18,y+2,fistX-17,3,B);box(18,y+2,fistX-17,2,C);box(20,y+1,fistX-19,2,C);
    box(16,y+2,3,4,C);box(18,y+4,2,1.5,C);
    leadGlove(fistX,handY);
    // Other glove remains up at the chest.
    block(6+lean,31+drop,7,8,X,2);
    block(7+lean,32+drop,5,6,B,1);
    block(7+lean,32+drop,5,5,C,1);
    leadGlove(9.5+lean+(alt?1:0),30+drop+(alt?1:0));
  }
  function hanger(swing,target){
    const cx=pivot, extension=3.5*target.links;
    const shift=y=>snap(swing*(y-2)/30);
    box(cx-4,.5,8,2.5);box(cx-5,1.5,10,1.5);box(cx-3,1.5,6,.5,B);
    for(let y=3;y<=6.5+extension;y+=3.5){
      const c=cx+shift(y);
      block(c-1.5,y,3,3,X,1);
      box(c-1,y,2,3);box(c-1.5,y+.5,3,2);
      box(c-.5,y+1,1,1,'#fffbf1');box(c-.5,y+2.5,1,1.5);
    }
    const y=9+extension, c=cx+shift(y);
    block(c-2,y,4,3.5,X,1);
    box(c-1.5,y+.5,3,2.5);box(c-1,y+1,2,1.5,'#fffbf1');
    if(target.mount!==undefined){
      // A centred cord keeps tapered tops, leaves and handles attached.
      for(let row=y+2.5;row<=target.mount;row++){
        box(cx+shift(row)-.75,row,1.5,1.5);
      }
      return;
    }
    const narrow=target.id==='soda'||target.id==='melon';
    for(let i=0;i<5;i++){
      const dx=snap(i*(narrow?.5:1));
      const mid=cx+shift(y+2.5+i);
      box(mid-dx-.75,y+2.5+i,1.5,1.5);box(mid+dx-.75,y+2.5+i,1.5,1.5);
    }
  }
  function accents(target,age,swing){
    if(age<5||age>=310)return;
    const step=Math.floor(age/49);
    // Two little bursts outside the food, using the scale of the impact sparks.
    const mid=pivot+snap(swing);
    if(target.id==='soda'){
      for(const [ox,oy,delay] of [[5,22,1],[7,25,0],[5,19,2]]){
        const n=step-delay;
        if(n<0||n>4)continue;
        const x=mid+ox+n*.5,y=oy-n*1.5;
        block(x,y,2.5,2.5,'#58bdd4',.5);box(x+.5,y+.5,1.5,1.5,'#ddfbff');
      }
    }else if(target.id==='melon'||target.id==='egg'){
      const col=target.id==='egg'?'#f7a61d':'#fb696e';
      if(step>=5)return;
      for(const [ox,oy] of [[6,24],[8,27],[4.5,23]]){
        box(mid+ox+snap(step*.55),oy-step*1.5+snap(step**2*.19),1,step>2?1:1.5,col);
      }
    }
  }
  function sparks(x,y,age,special){
    if(age<0||age>200)return;
    const n=Math.floor(age/48),d=n*.5;
    const size=n<3?1:.5;
    for(const side of [-1,1]){
      box(x-3-d,y+side*(5+d),size,size,A);
      if(n<3)box(x-4-d,y+side*(6+d),size,size,A);
      if(special&&n<4){
        const sx=x-6-n,sy=y+side*(6+n);
        box(sx,sy-1,1,3,P);box(sx-1,sy,3,1,P);
      }
    }
  }
  function musicNotes(now,notes,reduced){
    const inks=['#e45580','#259d79','#ed9e14'];
    notes.slice(-4).forEach((time,i)=>{
      const f=reduced?.28:(now-time)/580;
      const x=snap(31.5-f*4+Math.sin(7*f)*.8);
      const y=snap(19-16*f);
      ctx.globalAlpha=reduced?1:Math.min(1,4*(1-f));
      const fill=inks[Math.floor(time/100)%3];
      block(x-1,y+3,3,2.5,fill,.5);
      box(x+1,y,1,5,fill);box(x+2,y,1.5,1,fill);box(x+3,y+.5,1,1.5,fill);
      ctx.globalAlpha=1;
    });
  }
  return function render(now,elapsed,swing,alt,milestone,reduced,notes=[],target=bags[0]){
    ctx.setTransform(4,0,0,4,0,0);
    ctx.clearRect(0,0,54,49);
    ovalShadow(6,45.5,21);ovalShadow(34.5+snap(swing),45.5,14);
    const age=elapsed-SHOT_TIME;
    const touching=age>=0&&age<73;
    hanger(swing,target);
    const edge=paintBag(ctx,target,swing,touching?(alt?29:30):0,reduced?Infinity:age);
    if(!reduced)accents(target,age,swing);
    const answer=!reduced&&notes.length>0&&now-notes.at(-1)<124;
    if(notes.length)musicNotes(now,notes,reduced);
    if(elapsed>(reduced?350:1220)){
      front(now,reduced,answer);
      return;
    }
    const extend=clamp((elapsed-27)/35,0,1);
    const back=clamp((age-73)/106,0,1);
    const amount=extend*(1-back*back*(3-2*back));
    const wind=elapsed<30;
    const reach=snap(29+(edge+1+DENT-29)*amount);
    silhouette({
      reach,alt,answer,lean:wind?-.5:snap(amount),drop:wind?1:age>=73&&age<156?.5:0,
      sweep:elapsed>=31&&age<181
    });
    sparks(edge,alt?30.5:31.5,age,milestone);
  };
}
