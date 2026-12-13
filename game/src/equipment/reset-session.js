import {resetUnitTransaction} from './reset-transaction.js?v=02870';
// Decisions 217/219/220/241/245/340: isolated in-memory single-account session.
// Only the current committed snapshot is used. No storage, routing or player UI.
export function createResetSession(account,items,data,units){
 let current=structuredClone({account,items,sequence:0n});
 const rules=structuredClone({data,units}),committed=new Set();
 const snapshot=()=>structuredClone(current);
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
 return {snapshot,submit};
}
