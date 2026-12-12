import {validateInventory} from './validate.js?v=02550';
// Pure operations on an isolated inventory. No persistence, rewards or automatic overflow.
export const emptyInventory=()=>[];
function ready(inBattle){if(inBattle!==false)throw Error('inventory operations require explicit out-of-battle state')}
function find(items,id){const i=items.findIndex(x=>x.id===id);if(i<0)throw Error('unknown item');return i}
function verify(items,data,units){validateInventory(items,data,units);return items}
export function addToBag(items,item,data,units,inBattle){ready(inBattle);verify(items,data,units);if(item?.location?.kind!=='bag')throw Error('bag item required');return verify([...items,structuredClone(item)],data,units)}
export function setItemLock(items,id,locked,data,units,inBattle){ready(inBattle);verify(items,data,units);if(typeof locked!=='boolean')throw Error('boolean lock required');const i=find(items,id);return verify(items.map((x,j)=>j===i?{...x,locked}:x),data,units)}
export function claimOverflow(items,ids,data,units,inBattle){ready(inBattle);verify(items,data,units);if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('unique selection required');for(const id of ids)if(items[find(items,id)].location.kind!=='overflow')throw Error('overflow item required');const selected=new Set(ids);return verify(items.map(x=>selected.has(x.id)?{...x,location:{kind:'bag'}}:x),data,units)}
// Eligibility only; unlock state supplied explicitly by caller, no stone credit or deletion.
export function canDismantle(item,unlocked){return unlocked===true&&item?.locked===false&&['bag','overflow'].includes(item?.location?.kind)}
