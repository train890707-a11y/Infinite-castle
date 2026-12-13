import {validateInventory,withinWearLevel} from './validate.js?v=02550';
// Decisions 078–080: equipment projection for resetting one owned unit to Lv1.
// No level mutation, refund, equip eligibility changes or persistence.
export function previewResetEquipment(items,unitId,levels,data,units,inBattle){
 if(inBattle!==false)throw Error('out-of-battle required');
 validateInventory(items,data,units);
 if(!units.some(u=>u.id===unitId)||!levels||!Object.hasOwn(levels,unitId))throw Error('owned unit required');
 const current=levels[unitId];withinWearLevel('1',current);
 const removed=[];
 const projected=items.map(x=>{
  if(x.location.kind!=='equipped'||x.location.unitId!==unitId)return x;
  if(!withinWearLevel(x.level,current))throw Error('invalid current equipment level');
  if(withinWearLevel(x.level,'1'))return x;
  removed.push(x.id);return {...x,location:{kind:'bag'}};
 });
 const counts=validateInventory(projected,data,units);
 return {targetLevel:'1',removed,items:structuredClone(projected),counts};
}
