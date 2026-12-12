// B002 貪食之軀：每場一次；僅存活且 HP <= 60% 時啟動，持續15遊戲秒。
export function gluttonBody(e,time){
  if(e.template.id!=='B002'||e.gluttonAt!==undefined||!(e.hp>0)||!(e.maxHp>0)||e.hp>e.maxHp*.6)return false;
  e.gluttonAt=time;e.gluttonUntil=time+15000;return true;
}
export function gluttonActive(e,time){return e.template.id==='B002'&&e.gluttonAt!==undefined&&e.gluttonAt<=time&&time<e.gluttonUntil}
export function enemyDef(e,key,time){return (e.template[key]||0)*(gluttonActive(e,time)?1.2:1)}
export function enemyReduction(e,time){return gluttonActive(e,time)?.9:chaosReductionFactor(e)}
export function damageEnemy(e,damage,time){e.hp=Math.max(0,e.hp-damage);gluttonBody(e,time);demonKingRage(e,time);serpentAwakening(e,time);chaosAwakening(e,time);return damage}

// B003 鬼王狂怒：一次性血量被動，永久至死亡；不修改模板或任何控制狀態。
export function demonKingRage(e,time){
  if(e.template.id!=='B003'||e.demonRageAt!==undefined||!(e.hp>0)||!(e.maxHp>0)||e.hp>e.maxHp*.3)return false;
  e.demonRageAt=time;return true;
}
export function demonKingRaging(e){return e.template.id==='B003'&&e.demonRageAt!==undefined&&e.hp>0}

// B005 決策57-C: permanent HP phases, direct replacement, never stack or revert.
// The cooldown factor is available for new skills; existing-CD rescaling is not decided.
export function serpentAwakening(e,time){
  if(e.template.id!=="B005"||!(e.hp>0)||!(e.maxHp>0))return false;
  const phase=e.hp<=e.maxHp*.4?3:e.hp<=e.maxHp*.75?2:1;
  if(phase<=(e.serpentPhase??1))return false;
  e.serpentPhase=phase;e.serpentPhaseAt=time;return true;
}
export function serpentAttackFactor(e){return e.template.id!=="B005"?1:e.serpentPhase===3?1.6:e.serpentPhase===2?1.3:1}
export function serpentSpeedFactor(e){return e.template.id==="B005"&&e.serpentPhase===3?1.3:1}
export function serpentCooldownFactor(e){return e.template.id==="B005"&&e.serpentPhase===3?.7:1}

// B006 決策58-C: permanent phase stats; no active skills or running skill-CD rescaling.
export function chaosAwakening(e,time){
  if(e.template.id!=="B006"||!(e.hp>0)||!(e.maxHp>0))return false;
  const phase=e.hp<=e.maxHp*.4?3:e.hp<=e.maxHp*.75?2:1;
  if(phase<=(e.chaosPhase??1))return false;
  e.chaosPhase=phase;e.chaosPhaseAt=time;return true;
}
export function chaosAttackFactor(e){return e.template.id!=="B006"?1:e.chaosPhase===3?1.6:e.chaosPhase===2?1.3:1}
export function chaosReductionFactor(e){return e.template.id==="B006"&&e.chaosPhase===3?.85:1}
export function chaosCooldownFactor(e){return e.template.id==="B006"&&e.chaosPhase===3?.7:1}
