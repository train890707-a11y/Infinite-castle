import {resetUnitTransaction} from './reset-transaction.js?v=02870';
import {validateInventory,withinWearLevel} from './validate.js?v=02550';
// Decisions 217/219/220/241/245/340: isolated in-memory single-account session.
// Only the current committed snapshot is used. No storage, routing or player UI.
export function createResetSession(account,items,data,units){
 return openResetSession({account,items,sequence:0n,committedIds:[]},data,units);
}
// Trusted latest in-memory checkpoint only; not a save format or rollback/authentication mechanism.
export function restoreResetSession(checkpoint,data,units){
 const c=structuredClone(checkpoint);
 if(!c||typeof c.sequence!=='bigint'||c.sequence<0n||!Array.isArray(c.committedIds)||
    BigInt(c.committedIds.length)!==c.sequence||c.committedIds.some(id=>typeof id!=='string'||!id.trim())||
    new Set(c.committedIds).size!==c.committedIds.length)throw Error('invalid checkpoint sequence or IDs');
 const a=c.account;
 if(!a||typeof a.gold!=='bigint'||a.gold<0n||!Array.isArray(a.owned)||new Set(a.owned).size!==a.owned.length||
    !a.levels||!a.spent||!Object.hasOwn(a,'active'))throw Error('invalid checkpoint account');
 for(const id of a.owned){
  if(!units.some(u=>u.id===id)||!Object.hasOwn(a.levels,id)||!Object.hasOwn(a.spent,id)||
     typeof a.levels[id]!=='bigint'||a.levels[id]<1n||typeof a.spent[id]!=='bigint'||a.spent[id]<0n||
     (a.levels[id]===1n?a.spent[id]!==0n:a.spent[id]===0n))throw Error('invalid checkpoint investment');
 }
 validateInventory(c.items,data,units);
 for(const item of c.items)if(item.location.kind==='equipped'){
  const id=item.location.unitId;
  if(!a.owned.includes(id)||!withinWearLevel(item.level,String(a.levels[id])))throw Error('invalid checkpoint equipment');
 }
 return openResetSession(c,data,units);
}
function openResetSession({account,items,sequence,committedIds},data,units){
 let current=structuredClone({account,items,sequence});
 const rules=structuredClone({data,units}),committed=new Set(committedIds);
 const snapshot=()=>structuredClone(current);
 const exportCheckpoint=()=>structuredClone({...current,committedIds:[...committed]});
 function submit({operationId,expectedSequence,unitId,inBattle}={}){
  if(typeof operationId!=='string'||!operationId.trim())throw Error('operation ID required');
  if(committed.has(operationId))throw Error('duplicate operation');
  if(typeof expectedSequence!=='bigint'||expectedSequence!==current.sequence)throw Error('stale sequence');
  const result=resetUnitTransaction(current.items,unitId,current.account,rules.data,rules.units,inBattle);
  const next={account:result.account,items:result.items,sequence:current.sequence+1n};
  const response=structuredClone({...next,operationId,refund:result.refund,removed:result.removed,counts:result.counts});
  committed.add(operationId);current=next;
  return response;
 }
 return {snapshot,submit,exportCheckpoint};
}
