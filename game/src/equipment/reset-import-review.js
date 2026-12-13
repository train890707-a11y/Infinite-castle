import {validateResetCheckpointImport} from './reset-checkpoint-import.js?v=021020';
// Isolated review only. Confirmation is NOT permission to overwrite or a persistent token.
// No storage adapter, migration, write or history reconciliation is implemented here.
export function createResetImportReview(data,units){
 const rules=structuredClone({data,units});
 let generation=0n,status='idle',candidate=null;
 const snapshot=()=>({status,reviewId:generation,preview:candidate?structuredClone(candidate):null,
  warning: candidate?'匯入可能覆蓋現有進度；本預覽不會寫入存檔。':null});
 async function prepare(json){
  const id=++generation;candidate=null;status='validating';
  try{
   const checked=await validateResetCheckpointImport(json,rules.data,rules.units);
   if(id!==generation)throw Error('stale import review');
   candidate=checked;status='ready';return snapshot();
  }catch(e){if(id===generation){candidate=null;status='invalid'}throw e}
 }
 function confirm(reviewId){
  if(reviewId!==generation||status!=='ready'||!candidate)throw Error('no current import review');
  const result={reviewId,json:candidate.json,checkpoint:structuredClone(candidate.checkpoint),confirmed:true};
  candidate=null;status='confirmed';return result;
 }
 function cancel(){++generation;candidate=null;status='cancelled';return snapshot()}
 return {prepare,snapshot,confirm,cancel};
}
