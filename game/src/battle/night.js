import {chaosCooldownFactor} from './enemy-defense.js?v=02510';
// B006 永夜降臨: timed passive MP recovery only. Active cost is not connected.
export function nightField(){
  let until=0;
  return {
    step(time,enemies){
      for(const e of enemies){
        if(e.template.id!=='B006'||!(e.hp>0)||e.x>60+1e-8||e.stunUntil>time||e.rootUntil>time||e.silenceUntil>time||time<(e.nightNext??0))continue;
        e.nightAt=time;e.nightUntil=time+15000;e.nightNext=time+40000*chaosCooldownFactor(e);
        until=Math.max(until,e.nightUntil);
      }
    },
    factor(time){return time<until?.2:1},
    snapshot(time){return {until,factor:time<until?.2:1}}
  };
}
