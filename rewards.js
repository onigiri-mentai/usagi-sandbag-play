import {bags,shelves,earned} from './bags.js?v=6';

export const rewardKey='posu.v3.rewards';
const starters=shelves[0].items;
const byId=new Map(bags.map(b=>[b.id,b]));
const category=new Map(shelves.flatMap(s=>s.items.map(b=>[b.id,s])));

export function parseRewards(raw){
  if(!raw||typeof raw!=='string')return null;
  const ids=raw.split(' ');
  if(ids[0]!==bags[0].id||ids.length>bags.length||new Set(ids).size!==ids.length||
     !ids.every(id=>byId.has(id)))return null;
  return ids;
}

// Draw at the milestone, never when the album is opened. Keep a different
// shelf between two rewards if possible, even towards the end of the set.
function draw(ids,random){
  const previous=ids.length>1?category.get(ids.at(-1)):null;
  const available=bags.filter(b=>!ids.includes(b.id));
  const others=available.filter(b=>category.get(b.id)!==previous);
  // Without this priority, the last few remaining bags could all be fruit.
  const majority=shelves.find(s=>s.items.filter(b=>!ids.includes(b.id)).length>available.length/2);
  const pool=majority&&majority!==previous?available.filter(b=>category.get(b.id)===majority):
    others.length?others:available;
  return pool[Math.floor(random()*pool.length)].id;
}

export class Rewards {
  constructor(store,total,random=Math.random){
    this.store=store;
    this.random=random;
    this.ids=[];
    this.slots=0;
    this.sync(total);
  }
  get nextStarter(){return starters.find(b=>!this.owns(b.id))}
  get nextAt(){
    if(this.ids.length===bags.length)return undefined;
    // Earlier random draws may already include a later starter.
    return this.nextStarter?.at??bags[Math.max(this.slots,starters.length)]?.at;
  }
  get lastAt(){return bags[this.slots-1].at}
  get items(){return this.ids.map(id=>byId.get(id))}
  owns(id){return this.ids.includes(id)}
  selected(id){return this.owns(id)?byId.get(id):bags[0]}
  // A storage notification can arrive between another tab's count write
  // and its reward write. Observers only read, never roll another prize.
  pull(){
    try{
      const data=JSON.parse(this.store?.getItem(rewardKey)||'null');
      const ids=parseRewards(data?.ids);
      if(!ids||!Number.isInteger(data.slots)||data.slots<1||data.slots>ids.length||
         data.slots<this.slots||this.failed)return;
      this.ids=ids;
      this.slots=data.slots;
    }catch{/* Keep the in-memory collection when storage is unavailable. */}
  }
  sync(total,incoming=[],importedSlots=0){
    this.pull();
    const previous=this.ids.length,claimed=this.slots;
    // Migrate once, including old bags the player has never used.
    if(!previous){
      this.ids=earned(total).map(b=>b.id);
      this.slots=this.ids.length;
    }
    // Two backups can contain different bags won at the same milestone.
    // Keep both without making the player skip the next milestone.
    if(incoming.length){
      this.ids=[...new Set([...this.ids,...incoming])];
      this.slots=Math.max(this.slots,importedSlots);
    }
    // The opening shelf follows its original milestones. Backfill any gaps
    // in a random-era save without taking away prizes or consuming a draw.
    for(const [i,bag] of starters.entries()){
      if(total<bag.at)break;
      if(!this.owns(bag.id))this.ids.push(bag.id);
      this.slots=Math.max(this.slots,i+1);
    }
    while(this.nextAt!==undefined&&total>=this.nextAt){
      this.ids.push(draw(this.ids,this.random));
      this.slots++;
    }
    if(this.ids.length!==previous||this.slots!==claimed){
      const value=JSON.stringify({slots:this.slots,ids:this.ids.join(' ')});
      try{this.store?.setItem(rewardKey,value);this.failed=false}catch{this.failed=true}
    }
  }
}
