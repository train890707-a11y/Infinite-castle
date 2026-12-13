import {validateInventory,withinWearLevel} from './validate.js?v=02550';
// Read-only plan for explicitly supplied common slots, not a full team preset transaction.
// Unresolved weapon mapping and preset persistence are deliberately excluded.
const common=new Set(['armor','accessory','core','module']);
const key=(unitId,slot)=>JSON.stringify([unitId,slot]);
export function previewCommonPreset(items,references,levels,data,units,inBattle){
 if(inBattle!==false)throw Error('out-of-battle required');
 validateInventory(items,data,units);
 if(!Array.isArray(references)||!levels||typeof levels!=='object'||Array.isArray(levels))throw Error('invalid preset input');
 const byId=new Map(items.map(x=>[x.id,x])),targets=new Set(),seen=new Set(),moves=new Map(),slots=[];
 for(const ref of references){
  if(!ref||typeof ref.unitId!=='string'||!common.has(ref.slot))throw Error('unsupported preset slot');
  const u=units.find(u=>u.id===ref.unitId),k=key(ref.unitId,ref.slot);
  if(!u||!(u.kind==='character'?data.characterSlots:data.facilitySlots).includes(ref.slot)||targets.has(k))throw Error('invalid or duplicate target');
  if(!Object.hasOwn(levels,ref.unitId)||typeof levels[ref.unitId]!=='string'||!/^[1-9][0-9]*$/.test(levels[ref.unitId]))throw Error('owned unit level required');
  targets.add(k);
  const id=ref.itemId;if(id!==null&&(typeof id!=='string'||!id.trim()))throw Error('invalid reference');
  if(id!==null&&seen.has(id))throw Error('duplicate item reference');if(id!==null)seen.add(id);
  const x=byId.get(id);let reason=null;
  if(id===null)reason='empty';else if(!x)reason='missing';else if(x.location.kind==='overflow')reason='overflow';else if(data.categories.find(c=>c.id===x.category).slot!==ref.slot)reason='category';else if(!withinWearLevel(x.level,levels[ref.unitId]))reason='level';
  if(!reason)moves.set(id,{kind:'equipped',unitId:ref.unitId,slot:ref.slot});
  slots.push({unitId:ref.unitId,slot:ref.slot,itemId:reason?null:id,reason});
 }
 const projected=items.map(x=>moves.has(x.id)?{...x,location:moves.get(x.id)}:x.location.kind==='equipped'&&targets.has(key(x.location.unitId,x.location.slot))?{...x,location:{kind:'bag'}}:x);
 const counts=validateInventory(projected,data,units);
 return structuredClone({slots,projectedItems:projected,counts});
}
