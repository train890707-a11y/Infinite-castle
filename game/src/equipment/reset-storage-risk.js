// Decision 355: informational notice only; no storage inspection or writes.
// Local backup is not an external backup. No scheduling or enforcement policy.
export function getResetStorageRiskNotice(){
 return {
  localDataLossPossible:true,
  localMainAndBackupMayBeLostTogether:true,
  externalJSONBackupRecommended:true,
  message:'瀏覽器可能清除網站資料，本機主存檔與本機備份可能同時遺失。請將完整JSON備份另存至網站儲存之外。外部備份不保證永遠可用。'
 };
}
