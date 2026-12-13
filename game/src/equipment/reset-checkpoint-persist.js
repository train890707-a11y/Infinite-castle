import {openResetCheckpoint,sealResetCheckpoint} from './reset-checkpoint-integrity.js?v=02910';
import {restoreResetSession} from './reset-session.js?v=02890';
// Explicit adapter injection; no default database, no automatic recovery writes.
export async function submitResetCheckpoint(adapter,request,data,units){
 const input=structuredClone(request),rules=structuredClone({data,units});
 const pair=await adapter.read();
 const current=await openResetCheckpoint(pair.main,rules.data,rules.units);
 const session=restoreResetSession(current,rules.data,rules.units);
 const result=session.submit(input);
 const sealed=await sealResetCheckpoint(session.exportCheckpoint(),rules.data,rules.units);
 await adapter.compareAndSwap(pair,{main:sealed,backup:pair.main});
 return {...result,sealed};
}
