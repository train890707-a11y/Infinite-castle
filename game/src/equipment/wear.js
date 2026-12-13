import {validateInventory,withinWearLevel} from './validate.js?v=02550';
// Isolated common-slot transactions. Caller supplies confirmed owned unit levels.
// Weapon eligibility, presets, battle effects and persistence are deliberately excluded.
const common=new Set(['armor','accessory','core','module']);
function ready(items,data,units,inBattle){if(inBattle!==false)throw Error('out-of-battle required');validateInventory(items,data,units);}
function find(items,id){const x=items.find(x=>x.id===id);if(!x)throw Error('unknown item');return x;}
function finish(items,data,units){validateInventory(items,data,units);return structuredClone(items);}
export function wearCommon(items,id,unitId,slot,levels,data,units,inBattle){
 ready(items,data,units,inBattle);
 const x=find(items,id),u=units.find(u=>u.id===unitId),c=data.categories.find(c=>c.id===x.category);
 if(!common.has(slot)||!u||c.slot!==slot||!(u.kind==='character'?data.characterSlots:data.facilitySlots).includes(slot))throw Error('unsupported slot or unit');
 if(!levels||!Object.hasOwn(levels,unitId)||!withinWearLevel(x.level,levels[unitId]))throw Error('unit not owned or level insufficient');
 if(x.location.kind==='overflow')throw Error('claim overflow first');
 const old=items.find(y=>y.location.kind==='equipped'&&y.location.unitId===unitId&&y.location.slot===slot);
 return finish(items.map(y=>y.id===id?{...y,location:{kind:'equipped',unitId,slot}}:y.id===old?.id?{...y,location:{kind:'bag'}}:y),data,units);
}
export function unwearCommon(items,id,data,units,inBattle){
 ready(items,data,units,inBattle);const x=find(items,id);
 if(x.location.kind!=='equipped'||!common.has(x.location.slot))throw Error('common equipped item required');
 return finish(items.map(y=>y.id===id?{...y,location:{kind:'bag'}}:y),data,units);
}
