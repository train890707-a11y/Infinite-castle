import {getResetStorageRiskNotice} from '../src/equipment/reset-storage-risk.js?v=021060';
export async function resetStorageRiskChecks(){
 const results=[];
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const check=async(name,f)=>{try{await f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 await check('明示本機資料可能遺失',()=>{const r=getResetStorageRiskNotice();eq(r.localDataLossPossible,true);eq(r.message.includes('可能清除網站資料'),true)});
 await check('本機主備份可能同時遺失',()=>{const r=getResetStorageRiskNotice();eq(r.localMainAndBackupMayBeLostTogether,true);eq(r.message.includes('主存檔與本機備份可能同時遺失'),true)});
 await check('建議完整外部JSON備份',()=>{const r=getResetStorageRiskNotice();eq(r.externalJSONBackupRecommended,true);eq(r.message.includes('完整JSON備份另存至網站儲存之外'),true)});
 await check('不保證外部備份永久可用',()=>eq(getResetStorageRiskNotice().message.includes('不保證永遠可用'),true));
 await check('通知快照修改隔離',()=>{const a=getResetStorageRiskNotice();a.localDataLossPossible=false;a.localMainAndBackupMayBeLostTogether=false;a.externalJSONBackupRecommended=false;a.message='';const b=getResetStorageRiskNotice();eq(b.localDataLossPossible,true);eq(b.localMainAndBackupMayBeLostTogether,true);eq(b.externalJSONBackupRecommended,true);eq(b.message.length>0,true)});
 await check('獨立呼叫結果穩定且可序列化',()=>eq(JSON.stringify(getResetStorageRiskNotice()),JSON.stringify(getResetStorageRiskNotice())));
 await check('不呼叫注入儲存或安排提醒',()=>{const trap=new Proxy({}, {get(){throw Error('unexpected dependency access')}});eq(JSON.stringify(getResetStorageRiskNotice(trap)),JSON.stringify(getResetStorageRiskNotice()))});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
