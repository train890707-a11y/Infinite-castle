// B002 貪食之軀：每場一次；僅存活且 HP <= 60% 時啟動，持續15遊戲秒。
export function gluttonBody(e,time){
  if(e.template.id!=='B002'||e.gluttonAt!==undefined||!(e.hp>0)||!(e.maxHp>0)||e.hp>e.maxHp*.6)return false;
  e.gluttonAt=time;e.gluttonUntil=time+15000;return true;
}
export function gluttonActive(e,time){return e.template.id==='B002'&&e.gluttonAt!==undefined&&e.gluttonAt<=time&&time<e.gluttonUntil}
export function enemyDef(e,key,time){return (e.template[key]||0)*(gluttonActive(e,time)?1.2:1)}
export function enemyReduction(e,time){return gluttonActive(e,time)?.9:1}
export function damageEnemy(e,damage,time){e.hp=Math.max(0,e.hp-damage);gluttonBody(e,time);return damage}
