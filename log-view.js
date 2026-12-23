import {dayKey,shiftDay} from './records.js?v=9';

const fmt=n=>n.toLocaleString('ja-JP');
const parts=day=>day.split('-').map(Number);
const stamp=(day,year=false)=>{
  const [y,m,d]=parts(day);
  return (year?y+'年':'')+m+'月'+d+'日';
};
const short=day=>parts(day).slice(1).join('/');
const unit=n=>fmt(n)+' 発';
function interval(peak){
  const raw=Math.max(1,peak/3);
  const tenth=10**Math.floor(Math.log10(raw));
  return [1,2,2.5,5,10].map(v=>v*tenth).find(step=>step>=raw&&Number.isInteger(step));
}

export function createLogView(log,refreshCount){
  const $=id=>document.getElementById(id);
  const modal=$('records'),plot=$('plot'),cursor=$('select-day'),info=$('point-value');
  const scaleButtons=modal.querySelectorAll('[data-days]');
  let size=7,end=dayKey(),index=6,series;
  function chart(){
    if(!modal.open||!series)return;
    const {points,peak}=series;
    const stride=interval(peak);
    const high=stride*3;
    const width=Math.round(plot.getBoundingClientRect().width)||310;
    const height=Math.round(plot.getBoundingClientRect().height)||156;
    const left=15+fmt(high).length*7.6, bottom=height-31,top=12, right=width-21;
    const x=i=>left+(right-left)*i/(size-1);
    const y=count=>bottom-(bottom-top)*count/high;
    const svg=[];
    const tick=(xx,yy,str,anchor='middle',className='')=>svg.push('<text x="'+xx+'" y="'+yy+'" class="'+className+'" text-anchor="'+anchor+'">'+str+'</text>');
    for(let i=0;i<=3;i++){
      const h=y(stride*i);
      svg.push('<path class="gridline" d="M'+left+' '+h+'H'+right+'"/>');
      tick(left-9,h+4,fmt(stride*i),'end');
    }
    const ticks=size===7?(right-left>=244?[0,1,2,3,4,5,6]:[0,2,4,6]):[0,7,14,21,29];
    for(const k of ticks)tick(x(k),height-8,short(points[k].date),'middle',k===index?'hot':'');
    const start=points.findIndex(p=>p.count!==null);
    if(start!==-1&&start<size-1){
      const line=points.slice(start).map((p,i)=>(i?'L':'M')+x(start+i)+' '+y(p.count)).join(' ');
      svg.push('<path fill="#ffe4ea" fill-opacity=".7" d="'+line+' V'+bottom+' H'+x(start)+'Z"/>');
      svg.push('<path fill="none" stroke="#df557b" stroke-linejoin="round" stroke-linecap="round" stroke-width="3" d="'+line+'"/>');
    }
    svg.push('<path stroke="#b78566" stroke-dasharray="3 4" d="M'+x(index)+' '+top+'V'+bottom+'"/>');
    points.forEach((p,i)=>{
      if(p.count===null||i===index)return;
      svg.push('<circle cx="'+x(i)+'" cy="'+y(p.count)+'" r="'+(size===7?4:2.25)+'" fill="#fffaf0" stroke="#cc4466" stroke-width="'+(size===7?2:1.5)+'"/>');
    });
    const p=points[index];
    if(p.count!==null){
      svg.push('<circle cx="'+x(index)+'" cy="'+y(p.count)+'" r="9" fill="#ffdb89"/><circle cx="'+x(index)+'" cy="'+y(p.count)+'" r="5" fill="#ff86a5" stroke="#54200f" stroke-width="2"/>');
    }
    plot.setAttribute('viewBox','0 0 '+width+' '+height);
    plot.innerHTML=svg.join('');
    // An invisible native slider gives the chart a full-height pointer target,
    // scrubbing, arrow-key movement, and a date and count for screen readers.
    cursor.style.left=(left-10)+'px';
    cursor.style.width=(right-left+20)+'px';
    const dateLabel=stamp(p.date)+(p.date===dayKey()?'（今日）':'');
    const countLabel=p.count===null?'記録なし':unit(p.count);
    info.children[0].textContent=dateLabel;
    info.children[1].textContent=countLabel;
    cursor.setAttribute('aria-valuetext',stamp(p.date,true)+' '+countLabel);
  }
  function render(){
    const today=dayKey();
    series=log.series(end,size,today);
    const {points,peak,total,hasEarlier}=series;
    const first=points[0].date;
    $('period').textContent=stamp(first,true)+' 〜 '+stamp(end,first.slice(0,4)!==end.slice(0,4));
    $('earlier').disabled=!hasEarlier;
    $('later').disabled=end>=today;
    $('sum').textContent=unit(total);
    $('best').textContent=unit(peak);
    cursor.max=String(size-1);cursor.value=String(index);
    scaleButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.days===size)));
    $('chart-tip').textContent=points.filter(p=>p.count!==null).length<=1?
      '2日分の記録がたまると、点が線でつながるよ。':'グラフをなぞると、その日の回数がわかるよ。';
    $('storage-note').textContent=log.persistent&&!log.rewards.failed?'日ごとの合計、バッグ別の回数、獲得したバッグをこのブラウザに保存します。':'このブラウザでは保存できません。閉じる前にCSVを保存してね。';
    $('export').disabled=log.counts.size===0;
    $('all-days').textContent=points.map(p=>stamp(p.date,true)+' '+(p.count===null?'記録なし':unit(p.count))).join('、');
    chart();
  }
  function view(date){
    const today=dayKey();
    end=date>today?today:date;
    index=size-1;
    render();
  }
  function open(){
    $('file-message').textContent='';
    $('backup').open=!log.persistent;
    modal.showModal();modal.scrollTop=0;view(dayKey());
  }
  $('dismiss').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
  for(const b of scaleButtons)b.onclick=()=>{size=+b.dataset.days;view(dayKey())};
  $('earlier').onclick=()=>view(shiftDay(end,-size));
  $('later').onclick=()=>view(shiftDay(end,size));
  cursor.oninput=()=>{index=+cursor.value;chart()};
  new ResizeObserver(chart).observe(plot);
  $('export').onclick=()=>{
    const blob=new Blob([log.csv()],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');
    a.download='usagi-punch-'+dayKey()+'.csv';
    a.href=URL.createObjectURL(blob);
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
  $('open-file').onclick=()=>$('import').click();
  $('import').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    const msg=$('file-message');
    try{
      if(file.size>1024*1024)throw new Error();
      const before=log.rewards.ids.length;
      const updates=log.restore(await file.text());
      refreshCount();view(dayKey());
      msg.textContent=updates?updates+'日分の記録を反映したよ。':
        log.rewards.ids.length>before?'獲得したバッグを反映したよ。':'新しい記録はありません。';
    }catch{msg.textContent='このゲームで保存したCSVを選んでね。'}
  };
  return {open,refresh:()=>{if(modal.open)render()},today:()=>{if(modal.open)view(dayKey())}};
}
