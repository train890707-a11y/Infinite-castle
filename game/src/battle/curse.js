// E018 怨念詛咒 (決策040). Battle-local state; no persistence.
export function curseState(){
  const until=new Map();
  const multiplier=(slot,time)=>(until.get(slot)??0)>time ? .8 : 1;
  const effective=(slot,time,base,boost=1)=>base*boost*multiplier(slot,time);
  return {multiplier,effective,apply(slot,time){until.set(slot,Math.max(until.get(slot)??0,time+5000))},
    snapshot(time){return [...until].filter(([,end])=>end>time).sort((a,b)=>a[0]-b[0]).map(([slot,end])=>({slot,until:end,attackMultiplier:.8}))},
    cast(time,enemies,targets){for(const e of enemies){
      if(e.template.id!=='E018'||!(e.hp>0)||e.stunUntil>time||e.silenceUntil>time||time<(e.curseNext??0))continue;
      const chosen=targets(time).filter(u=>Math.abs(u.x-e.x)<=40+1e-8).sort((a,b)=>b.atk-a.atk||a.slot-b.slot).slice(0,2);
      if(!chosen.length)continue;
      for(const u of chosen)this.apply(u.slot,time);
      e.curseNext=time+15000;e.curseLast={time,slots:chosen.map(u=>u.slot),until:time+5000};
    }}
  };
}
