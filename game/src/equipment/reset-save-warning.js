// Decision 351: persistent write failure evidence in an isolated instance.
// No automatic retry, storage discovery, battle restriction or warning clearance policy.
export function observeResetSaveFailures(adapter){
 let failed=false;
 const snapshot=()=>({failed,warning:failed?'存檔寫入失敗，進度可能未儲存。':null});
 const observed={read:(...args)=>adapter.read(...args),async compareAndSwap(...args){
  try{return await adapter.compareAndSwap(...args)}catch(e){failed=true;throw e}
 }};
 return {adapter:observed,snapshot};
}
