import {previewStrengthen,strengthenRate} from './strengthen.js?v=02650';
// Fixed-count target plan only: no price, affordability, RNG, or mutation.
export function previewStrengthenBatch(items,id,levels,data,units,{quantity,unlocked,inBattle}={}){
 if(!['1','10','100','1000'].includes(quantity))throw Error('fixed batch quantity required; MAX depends on unresolved cost');
 const first=previewStrengthen(items,id,levels,data,units,{unlocked,inBattle});
 const item=items.find(x=>x.id===id),current=BigInt(first.currentLevel),requested=current+BigInt(quantity);
 const limit=item.location.kind==='equipped'?BigInt(levels[item.location.unitId])+20n:null;
 const target=limit!==null&&limit<requested?limit:requested;
 const steps=[];for(let n=current+1n;n<=target;n++)steps.push({targetLevel:n.toString(),successPercent:strengthenRate(n.toString())});
 return {id,currentLevel:first.currentLevel,requestedTarget:requested.toString(),targetLevel:target.toString(),limitedByWear:target<requested,steps};
}
