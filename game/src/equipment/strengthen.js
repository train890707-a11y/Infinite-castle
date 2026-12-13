import {validateInventory,withinWearLevel} from './validate.js?v=02550';
// Confirmed eligibility and probability only. No cost, RNG, debit or mutation.
export function strengthenRate(target){
 if(typeof target!=='string'||!/^[1-9][0-9]*$/.test(target)||BigInt(target)<2n)throw Error('invalid target level');
 const n=BigInt(target);return n<=20n?100:n<=50n?95:n<=100n?90:80;
}
export function previewStrengthen(items,id,levels,data,units,{unlocked,inBattle}={}){
 if(unlocked!==true||inBattle!==false)throw Error('strengthen unavailable');
 validateInventory(items,data,units);const item=items.find(x=>x.id===id);if(!item||item.location.kind==='overflow')throw Error('ineligible item');
 const target=(BigInt(item.level)+1n).toString();
 if(item.location.kind==='equipped'){
  const u=item.location.unitId;if(!levels||!Object.hasOwn(levels,u)||!withinWearLevel(target,levels[u]))throw Error('wear level limit');
 }
 return {id:item.id,currentLevel:item.level,targetLevel:target,successPercent:strengthenRate(target)};
}
