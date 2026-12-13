import {previewResetRefund} from './reset-refund.js?v=02860';
// Atomic single-account transaction result. Caller owns routing and persistence.
export function resetUnitTransaction(items,unitId,account,data,units,inBattle){
 if(typeof account?.gold!=='bigint'||account.gold<0n||account.draft!=null)throw Error('invalid account or pending deployment');
 const p=previewResetRefund(items,unitId,account,data,units,inBattle);
 const next=structuredClone(account);
 next.levels[unitId]=1n;next.spent[unitId]=0n;next.gold+=BigInt(p.refund);
 return {account:next,items:p.items,removed:p.removed,refund:p.refund,counts:p.counts};
}
