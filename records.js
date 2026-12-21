// One local calendar day per key. A tap only writes the current day, regardless
// of how many years the player has kept. Old game builds used posu.v1.day.
export const prefix='posu.v2.count.';
const pad=n=>String(n).padStart(2,'0');
export const dayKey=(d=new Date())=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
export function shiftDay(key,amount){
  const [y,m,d]=key.split('-').map(Number);
  return dayKey(new Date(y,m-1,d+amount,12));
}
function canonical(s){
  if(!/^\d{4}-\d{1,2}-\d{1,2}$/.test(s))return null;
  const [y,m,d]=s.split('-').map(Number);
  const date=new Date(y,m-1,d,12);
  if(y<1900||date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d)return null;
  return dayKey(date);
}
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
const getCount=raw=>raw!==null&&/^\d+$/.test(raw)&&valid(+raw)?+raw:0;

export class PunchLog {
  constructor(store){
    this.counts=new Map();
    // Derived from all saved days, including a migrated day or a CSV merge.
    // No second persisted total to drift or double count.
    this.total=0;
    this.persistent=true;
    try{
      this.store=store===undefined?window.localStorage:store;
      for(let i=0;i<this.store.length;i++){
        const key=this.store.key(i);
        if(key?.startsWith(prefix))this.sync(key,this.store.getItem(key));
      }
      this.sync('posu.v1.day',this.store.getItem('posu.v1.day'));
    }catch{this.persistent=false}
  }
  sync(key,value){
    if(key==='posu.v1.day'){
      const pair=/^(\d{4}-\d{1,2}-\d{1,2}):(\d+)$/.exec(value||'');
      if(!pair)return;
      const day=canonical(pair[1]), count=getCount(pair[2]);
      if(day&&count>this.count(day))this.write(day,count);
    }else if(key?.startsWith(prefix)){
      const day=canonical(key.slice(prefix.length)),count=getCount(value);
      if(day&&count>this.count(day))this.remember(day,count);
    }
  }
  count(day){return this.counts.get(day)||0}
  remember(day,count){
    this.total+=count-this.count(day);
    this.counts.set(day,count);
  }
  write(day,count){
    this.remember(day,count);
    try{this.store.setItem(prefix+day,String(count))}catch{this.persistent=false}
  }
  hit(day){
    // A storage event from a second tab may still be in the task queue.
    try{this.sync(prefix+day,this.store.getItem(prefix+day))}catch{this.persistent=false}
    const total=this.count(day)+1;
    this.write(day,total);
    return total;
  }
  first(today){
    let first=today;
    for(const day of this.counts.keys())if(day<first)first=day;
    return first;
  }
  series(end,size,today){
    const first=this.first(today);
    const points=Array.from({length:size},(_,i)=>{
      const date=shiftDay(end,i+1-size);
      // Days before the first known entry are unknown, not zero-punch days.
      return {date,count:date<first?null:this.count(date)};
    });
    const values=points.map(p=>p.count??0);
    return {points,total:values.reduce((a,b)=>a+b,0),peak:Math.max(...values),hasEarlier:first<points[0].date};
  }
  csv(){
    const rows=Array.from(this.counts.keys()).sort().map(day=>day+','+this.count(day));
    return '\uFEFF日付,パンチ数\r\n'+rows.join('\r\n')+'\r\n';
  }
  restore(text){
    const lines=text.trim().split(/\r?\n/);
    const invalid=()=>{throw new Error('このゲームで保存したCSVを選んでね。')};
    if(lines.shift()!=='日付,パンチ数'||!lines.length)invalid();
    const entries=new Map();
    for(const line of lines){
      const row=/^(\d{4}-\d{2}-\d{2}),(\d+)$/.exec(line);
      if(!row||!canonical(row[1])||!valid(+row[2])||+row[2]<1)invalid();
      entries.set(row[1],Math.max(entries.get(row[1])||0,+row[2]));
    }
    // Validate the whole file before the first write. Re-importing is idempotent.
    let updated=0;
    for(const [day,value] of entries){
      if(value>this.count(day)){this.write(day,value);updated++}
    }
    return updated;
  }
}
