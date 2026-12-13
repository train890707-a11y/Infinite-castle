import {openResetCheckpoint,sealResetCheckpoint} from './reset-checkpoint-integrity.js?v=02910';
import {restoreResetSession} from './reset-session.js?v=02890';
// In-memory single authority: serialize requests, compare against latest sequence,
// publish only a fully sealed result. Not IndexedDB or cross-tab persistence.
export async function createResetCheckpointStore(initial,data,units){
 const rules=structuredClone({data,units});
 let current=await openResetCheckpoint(initial,rules.data,rules.units), sealed=initial, backup=null, tail=Promise.resolve();
 const read=()=>({checkpoint:structuredClone(current),sealed,backup});
 function submit(request){
  // Capture primitive request values before waiting in the queue.
  let input;
  try{input=structuredClone(request)}catch(e){return Promise.reject(e)}
  const task=tail.then(async()=>{
   const session=restoreResetSession(current,rules.data,rules.units);
   const result=session.submit(input);
   const next=session.exportCheckpoint();
   const envelope=await sealResetCheckpoint(next,rules.data,rules.units);
   backup=sealed;current=next;sealed=envelope;
   return {...result,sealed:envelope};
  });
  tail=task.catch(()=>{});
  return task;
 }
 return {read,submit};
}
