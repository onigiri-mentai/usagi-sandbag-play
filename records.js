import {Rewards,parseRewards,rewardKey} from './rewards.js?v=9';
import {earned} from './bags.js?v=6';

// One local calendar day per key. A tap only writes the current day, regardless
// of how many years the player has kept. Old game builds used posu.v1.day.
export const prefix='posu.v2.count.';
export const bagPrefix='posu.v3.targets.';
// Keep the original daily score intact. Older scores have no known target.
// Each new day's breakdown is also a single optional field in CSV backups.
const serialize=counts=>Array.from(counts,([id,n])=>id+':'+n).join(' ');
const sum=counts=>Array.from(counts.values()).reduce((n,v)=>n+v,0);
function parseTargets(raw){
  const counts=new Map();
  if(raw==='')return counts;
  for(const pair of raw.split(' ')){
    const match=/^([a-z][a-z0-9-]{0,31}):([1-9]\d{0,8})$/.exec(pair);
    if(!match||counts.has(match[1]))return null;
    counts.set(match[1],Number(match[2]));
  }
  return counts;
}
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
    this.targets=new Map();
    this.bagTotals=new Map();
    // Derived from all saved days, including a migrated day or a CSV merge.
    // No second persisted total to drift or double count.
    this.total=0;
    this.persistent=true;
    try{
      this.store=store===undefined?window.localStorage:store;
      for(let i=0;i<this.store.length;i++){
        const key=this.store.key(i);
        if(key?.startsWith(prefix)||key?.startsWith(bagPrefix))this.sync(key,this.store.getItem(key));
      }
      this.sync('posu.v1.day',this.store.getItem('posu.v1.day'));
    }catch{this.persistent=false}
    this.rewards=new Rewards(this.store,this.total);
  }
  sync(key,value){
    if(key==='posu.v1.day'){
      const pair=/^(\d{4}-\d{1,2}-\d{1,2}):(\d+)$/.exec(value||'');
      if(!pair)return;
      const day=canonical(pair[1]), count=getCount(pair[2]);
      if(day&&count>this.count(day))this.write(day,count);
    }else if(key?.startsWith(bagPrefix)&&value){
      const day=canonical(key.slice(bagPrefix.length)),counts=parseTargets(value);
      if(day&&counts&&valid(sum(counts)))this.mergeTargets(day,counts);
    }else if(key?.startsWith(prefix)){
      const day=canonical(key.slice(prefix.length)),count=getCount(value);
      if(day&&count>this.count(day))this.remember(day,count);
    }
    // The initial scan must finish before migrating the old lifetime total.
    if(this.rewards&&(key===rewardKey||this.total>=this.rewards.nextAt))this.rewards.pull();
  }
  count(day){return this.counts.get(day)||0}
  forBag(id){return this.bagTotals.get(id)||0}
  mergeTargets(day,counts){
    const current=this.targets.get(day)||new Map();
    let changed=false;
    for(const [id,n] of counts){
      const old=current.get(id)||0;
      if(n<=old)continue;
      current.set(id,n);changed=true;
      this.bagTotals.set(id,this.forBag(id)+n-old);
    }
    if(changed){
      this.targets.set(day,current);
      const known=sum(current);
      if(known>this.count(day))this.remember(day,known);
    }
    return changed;
  }
  saveTargets(day){
    try{
      const raw=serialize(this.targets.get(day));
      this.store.setItem(bagPrefix+day,raw);
      this.lastWrite={day,raw};
    }catch{this.persistent=false}
  }
  remember(day,count){
    this.total+=count-this.count(day);
    this.counts.set(day,count);
  }
  write(day,count){
    this.remember(day,count);
    try{this.store.setItem(prefix+day,String(count))}catch{this.persistent=false}
  }
  hit(day,bagId){
    // A storage event from a second tab may still be in the task queue.
    try{
      this.sync(prefix+day,this.store.getItem(prefix+day));
      if(bagId){
        const raw=this.store.getItem(bagPrefix+day);
        if(raw&&(this.lastWrite?.day!==day||this.lastWrite.raw!==raw))this.sync(bagPrefix+day,raw);
      }
    }catch{this.persistent=false}
    const total=this.count(day)+1;
    this.write(day,total);
    if(bagId){
      const counts=this.targets.get(day)||new Map();
      counts.set(bagId,(counts.get(bagId)||0)+1);
      this.targets.set(day,counts);
      this.bagTotals.set(bagId,this.forBag(bagId)+1);
      this.saveTargets(day);
    }
    if(this.total>=this.rewards.nextAt)this.rewards.sync(this.total);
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
    if(this.total>=this.rewards.nextAt)this.rewards.sync(this.total);
    // The collection is common to all days. Store it only once.
    const rows=Array.from(this.counts.keys()).sort().map((day,i)=>[
      day,this.count(day),serialize(this.targets.get(day)||[]),i===0?this.rewards.ids.join(' '):''
    ].join(','));
    return '\uFEFF日付,パンチ数,バッグ別,獲得バッグ\r\n'+rows.join('\r\n')+'\r\n';
  }
  restore(text){
    const lines=text.trim().split(/\r?\n/);
    const invalid=()=>{throw new Error('このゲームで保存したCSVを選んでね。')};
    const header=lines.shift(),withRewards=header==='日付,パンチ数,バッグ別,獲得バッグ';
    const extra=withRewards||header==='日付,パンチ数,バッグ別';
    if((!extra&&header!=='日付,パンチ数')||!lines.length)invalid();
    const entries=new Map(),imported=new Map();
    let ids;
    for(const line of lines){
      const row=line.split(',');
      const [day,n,field='',rewards]=row;
      if(row.length!==(withRewards?4:extra?3:2)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||
         !canonical(day)||!/^\d+$/.test(n)||!valid(+n)||+n<1)invalid();
      if(rewards){
        if(ids)invalid();
        ids=parseRewards(rewards);
        if(!ids)invalid();
      }
      imported.set(day,Math.max(imported.get(day)||0,Number(n)));
      const counts=parseTargets(field);
      if(!counts||sum(counts)>Number(n))invalid();
      const entry=entries.get(day)||{total:this.count(day),counts:new Map(this.targets.get(day))};
      for(const [id,value] of counts)entry.counts.set(id,Math.max(value,entry.counts.get(id)||0));
      entry.total=Math.max(entry.total,Number(n),sum(entry.counts));
      if(!valid(entry.total))invalid();
      entries.set(day,entry);
    }
    if(withRewards&&!ids)invalid();
    // Old 2- and 3-column backups still identify the bags by total, before
    // merging overlapping days with this device's own collection.
    const milestones=earned(sum(imported));
    if(!withRewards)ids=milestones.map(b=>b.id);
    if(ids.length<milestones.length)invalid();
    // Validate the whole file before the first write. Re-importing is idempotent.
    let updated=0;
    for(const [day,{total,counts}] of entries){
      const more=total>this.count(day);
      if(more)this.write(day,total);
      const changed=this.mergeTargets(day,counts);
      if(changed)this.saveTargets(day);
      if(more||changed)updated++;
    }
    this.rewards.sync(this.total,ids,milestones.length);
    return updated;
  }
}
