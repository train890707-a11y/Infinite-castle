// B002: only living, scheduled basic enemies; no summon or ordinary kill credit.
export function devour(e,time,enemies){
  if(e.template.id!=='B002'||!(e.hp>0)||!(e.maxHp>0)||e.hp>=e.maxHp||time<(e.devourNext??0)||e.stunUntil>time||e.rootUntil>time||e.silenceUntil>time)return null;
  const target=enemies.filter(v=>v!==e&&v.hp>0&&!v.template.boss&&!v.template.elite&&!v.summoned&&!v.template.summoned&&!v.summon&&!v.template.summon&&/^E0(?:0[1-9]|1[0-2])$/.test(v.template.id)&&Math.abs(v.x-e.x)<=20+1e-8).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x)||a.id-b.id)[0];
  if(!target)return null;
  const heal=Math.min(e.maxHp-e.hp,e.maxHp*.05);
  e.hp=Math.min(e.maxHp,e.hp+heal);target.hp=0;target.devouredBy=e.id;
  e.devourNext=time+20000;e.devourLast={time,target:target.id,heal};
  return target;
}
