import {validateInventory} from './validate.js?v=02550';
import {canDismantle} from './inventory.js?v=02600';
// Isolated manual transaction; no save, gold, or automatic dismantling.
const stoneRewards=Object.freeze({normal:1n,fine:3n,rare:5n,epic:10n,legendary:20n,mythic:40n});
export function previewDismantle(items,ids,data,units,{unlocked,inBattle}={}){
  if(inBattle!==false||unlocked!==true)throw Error('dismantle unavailable');
  validateInventory(items,data,units);
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('unique selection required');
  const map=new Map(items.map(x=>[x.id,x]));let stones=0n;const counts={};
  for(const id of ids){const item=map.get(id);if(!canDismantle(item,unlocked))throw Error('ineligible item');stones+=stoneRewards[item.quality];counts[item.quality]=(counts[item.quality]??0)+1;}
  return {count:ids.length,stones:stones.toString(),counts};
}
export function dismantle(items,ids,balance,data,units,options={}){
  if(options.confirmed!==true)throw Error('confirmation required');
  if(typeof balance!=='string'||!/^(0|[1-9][0-9]*)$/.test(balance))throw Error('invalid stone balance');
  const preview=previewDismantle(items,ids,data,units,options);
  const selected=new Set(ids);const remaining=items.filter(x=>!selected.has(x.id));
  validateInventory(remaining,data,units);
  return {items:structuredClone(remaining),stones:(BigInt(balance)+BigInt(preview.stones)).toString(),receipt:preview};
}
