import {enemyDef,enemyReduction,damageEnemy,gluttonBody} from "./enemy-defense.js?v=02450";
// Wave-local clock and pending cast; confirmed radius 40 and fixed cast-time centre.
const legal=e=>e.hp>0&&["G","F","S"].includes(e.template.kind);
const priority=e=>Number(!!e.template.boss||!!e.template.elite);
export function forbiddenRegion(u,time,enemies){
  const target=enemies.filter(e=>legal(e)&&Math.abs(e.x-u.x)<=65+1e-8).sort((a,b)=>priority(b)-priority(a)||a.x-b.x||a.id-b.id)[0];
  if(!target)return null;
  const center=target.x;
  const resolve=(_hit,es)=>es.filter(e=>legal(e)&&Math.abs(e.x-center)<=40+1e-8).sort((a,b)=>Math.abs(a.x-center)-Math.abs(b.x-center)||a.id-b.id);
  resolve.center=center;return resolve;
}
export function forbiddenPhase(time){
  const t=((time%48000)+48000)%48000;
  const i=Math.min(4,Math.floor(t/10000));
  return {name:['穩定','增幅','高負荷','臨界','失控'][i],bonus:[0,.1,.2,.3,0][i],uncontrolled:i===4,remaining:(i===4?48000:(i+1)*10000)-t};
}
export function forbiddenDamage(e,power,time,crit,active=false){
  const penetration=active?.45:.15;
  return power*(active?9:1)*(1+forbiddenPhase(time).bonus)*(crit?1.5:1)*100/(100+enemyDef(e,"mdef",time)*Math.min(e.abyssUntil>=time?.8:1,e.poisonUntil>=time?.9:1)*(1-penetration))*(1-(e.template.darkResist??0)/100)*(e.weakUntil>time?1.1:1);
}
export function forbiddenState(region=forbiddenRegion){
  let pending=null;
  return {
    phase:forbiddenPhase,
    blocked(time){return !!pending||forbiddenPhase(time).uncontrolled},
    // Capture the centre at cast start; resolve live enemies at hit time.
    select(u,time,enemies){return region?.(u,time,enemies)??null},
    begin(time,resolve){if(this.blocked(time)||typeof resolve!=='function')return false;pending={at:time+1500,resolve};return true},
    interrupt(){pending=null}, // adapter for a future caster-silence/stun system
    finish(time){if(!pending||time<pending.at)return null;const p=pending;pending=null;return p.resolve},
    snapshot(time){return {...forbiddenPhase(time),charging:!!pending,center:pending?.resolve.center??null,chargeRemaining:pending?Math.max(0,pending.at-time):0}}
  };
}
