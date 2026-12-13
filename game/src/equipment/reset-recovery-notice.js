import {loadResetCheckpoint} from './reset-checkpoint-load.js?v=02980';
// Isolated read-only recovery notice. This checkpoint format has no savedAt.
// Do not fabricate timestamps, repair storage, or change recovery policy.
export async function loadResetRecoveryNotice(adapter,data,units){
 const loaded=await loadResetCheckpoint(adapter,data,units);
 const notice=loaded.source==='backup'?{source:'backup',savedAt:null,possibleProgressLoss:loaded.possibleProgressLoss,message:'已讀取有效備份；備份儲存時間未知，可能遺失部分進度。'}:null;
 return {...loaded,notice};
}
