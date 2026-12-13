import {exportResetCheckpoint} from './reset-checkpoint-export.js?v=021000';
// Decision 344: produce a JSON Blob from validated isolated checkpoint bytes.
// No storage writes, automatic downloads, naming policy or player integration.
export async function createResetCheckpointFile(adapter,data,units){
 const result=await exportResetCheckpoint(adapter,data,units);
 return {...result,blob:new Blob([result.json],{type:'application/json'})};
}
