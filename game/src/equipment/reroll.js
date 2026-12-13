import {validateInventory} from './validate.js?v=02550';
// Pure preview only; no RNG or deduction. Exact rational floor with BigInt.
const costs=Object.freeze({fine:[1n,100n],rare:[2n,200n],epic:[4n,400n],legendary:[6n,600n],mythic:[10n,1000n]});
export function rerollCost(quality,level){
 if(!Object.hasOwn(costs,quality)||typeof level!=='string'||!/^[1-9][0-9]*$/.test(level))throw Error('invalid reroll quality or level');
 const [stones,base]=costs[quality];return {stones:stones.toString(),gold:(base*(BigInt(level)+19n)/20n).toString()};
}
export function previewReroll(items,id,data,units,{unlocked,inBattle}={}){
 if(unlocked!==true||inBattle!==false)throw Error('reroll unavailable');
 validateInventory(items,data,units);const item=items.find(x=>x.id===id);if(!item||item.location.kind==='overflow')throw Error('ineligible item');
 const cost=rerollCost(item.quality,item.level);
 return {id:item.id,level:item.level,quality:item.quality,extraCount:item.extras.length,...cost};
}
