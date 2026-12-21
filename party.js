// Pixel confetti has its own lifetime. A new punch won't cut it short or
// hide the hundred being celebrated, and there is never a blocking screen.
const colors=['#ef648a','#42ba94','#ffac16','#db92cc','#ff8b89','#8cb9dc'];
const star=['...x...','...x...','..xxx..','xxxxxxx','..xxx..','...x...','...x...'];
const music=['..xxx','..x.x','..x..','..x..','xxx..','xxx..'];
const duration=1900;

export function makeParty(canvas,title,reduce){
  const ctx=canvas.getContext('2d');
  const normal=title.textContent;
  let start=-Infinity,items=[];
  function stop(){
    start=-Infinity;items=[];
    title.textContent=normal;
    title.parentElement.classList.remove('yay');
    canvas.hidden=true;
  }
  function begin(now,count){
    start=now;
    title.textContent=count+'発 達成！';
    title.parentElement.classList.add('yay');
    if(reduce.matches)return;
    // Two showers aimed up and towards the center, then a second burst
    // of sparkles in time with the highest note.
    canvas.width=Math.round(innerWidth/Math.max(2,Math.min(innerWidth/180,3.5)));
    canvas.height=Math.round(canvas.width*innerHeight/innerWidth);
    canvas.hidden=false;
    const width=canvas.width,height=canvas.height;
    const span=Math.min(width,height*.93);
    const size=Math.max(1,Math.round(span/225));
    items=Array.from({length:94},(_,i)=>{
      const side=i%2?1:-1;
      const kind=i%9===0?music:i%4===0?star:null;
      const wave=i>=60;
      return {
        shape:kind,delay:(wave?.29:0)+Math.random()*.18,
        color:colors[Math.floor(Math.random()*colors.length)],size,
        x:width*.5+side*span*(.48+Math.random()*.06),
        y:(wave?.45:.68)*height,
        vx:-side*span*(.08+Math.random()*.68),
        vy:-(wave?.65:.99)*height*(.65+.63*Math.random()),
        speed:6+Math.random()*11
      };
    });
  }
  function frame(t){
    if(start===-Infinity)return false;
    const elapsed=t-start;
    if(elapsed>=duration){stop();return false}
    if(reduce.matches){canvas.hidden=true;return true}
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.globalAlpha=Math.min(1,(duration-elapsed)/400);
    for(const it of items){
      const dt=elapsed/1000-it.delay;
      if(dt<0)continue;
      const x=Math.round(it.x+it.vx*dt+Math.sin(it.speed*dt)*3);
      const y=Math.round(it.y+it.vy*dt+.94*canvas.height*dt*dt);
      const s=it.size;
      ctx.fillStyle=it.color;
      if(it.shape){
        it.shape.forEach((row,j)=>{
          for(let k=0;k<row.length;k++)if(row[k]==='x')ctx.fillRect(x+k*s,y+j*s,s,s);
        });
      }else{
        const wide=Math.sin(it.speed*dt)>0;
        ctx.fillRect(x,y,(wide?4:2)*s,(wide?2:4)*s);
      }
    }
    return true;
  }
  return {begin,frame,stop};
}
