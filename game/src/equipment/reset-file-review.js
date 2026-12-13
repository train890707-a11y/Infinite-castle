import {validateResetCheckpointFile} from './reset-checkpoint-file-import.js?v=021080';
import {createResetImportReview} from './reset-import-review.js?v=021030';
// QA-only review; no storage or authorization to overwrite.
export function createResetFileReview(data,units){
 const rules=structuredClone({data,units}),review=createResetImportReview(rules.data,rules.units);
 let generation=0n,status='idle';
 const snapshot=()=>{const r=review.snapshot();return {status,reviewId:generation,preview:status==='ready'?r.preview:null,warning:status==='ready'?r.warning:null}};
 async function prepare(file){
  const id=++generation;review.cancel();status='validating';
  try{const r=await validateResetCheckpointFile(file,rules.data,rules.units);if(id!==generation)throw Error('stale file review');await review.prepare(r.json);if(id!==generation)throw Error('stale file review');status='ready';return snapshot()}
  catch(e){if(id===generation){review.cancel();status='invalid'}throw e}
 }
 function confirm(id){if(id!==generation||status!=='ready')throw Error('no current file review');const r=review.confirm(review.snapshot().reviewId);status='confirmed';return {...r,reviewId:id}}
 function cancel(){++generation;review.cancel();status='cancelled';return snapshot()}
 return {prepare,snapshot,confirm,cancel};
}
