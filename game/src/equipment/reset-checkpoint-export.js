import {loadResetCheckpoint} from './reset-checkpoint-load.js?v=02980';
// Export the validated, complete isolated reset checkpoint in its existing JSON format.
// No new envelope, no write, no player save integration or import.
export async function exportResetCheckpoint(adapter,data,units){
 const loaded=await loadResetCheckpoint(adapter,data,units);
 if(loaded.source==='empty')throw Error('no checkpoint to export');
 return {json:loaded.sealed,source:loaded.source,possibleProgressLoss:loaded.possibleProgressLoss};
}
