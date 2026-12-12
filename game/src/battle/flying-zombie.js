// E022 屍煞狂暴（決策044）：一次性被動；不治療、不清除任何狀態。
export function flyingZombieRage(e,time){
  if(e.template.id!=='E022'||e.flyingRageAt!==undefined||!(e.hp>0)||!(e.maxHp>0)||e.hp>e.maxHp*.4)return false;
  e.flyingRageAt=time;
  return true;
}
export function flyingZombieRaging(e){return e.template.id==='E022'&&e.flyingRageAt!==undefined;}
