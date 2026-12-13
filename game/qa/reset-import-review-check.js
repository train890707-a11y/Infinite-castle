import {createResetImportReview} from '../src/equipment/reset-import-review.js?v=021030';
import {sealResetCheckpoint} from '../src/equipment/reset-checkpoint-integrity.js?v=02910';
import {createResetSession} from '../src/equipment/reset-session.js?v=02890';
export async function resetImportReviewChecks(data,config){
 const units=config.units,results=[],u='CHR001',v='FAC01';
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const bad=async(f,message)=>{try{await f()}catch(e){if(message)eq(e.message,message);return}throw Error('expected rejection')};
 const check=async(name,f)=>{try{await f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const account={owned:[u,v],levels:{[u]:30n,[v]:30n},spent:{[u]:571n,[v]:199n},gold:10n**100n,active:null,draft:null};
 const session=createResetSession(account,[],data,units),initial=await sealResetCheckpoint(session.exportCheckpoint(),data,units);
 session.submit({operationId:'a',expectedSequence:0n,unitId:u,inBattle:false});
 const latest=await sealResetCheckpoint(session.exportCheckpoint(),data,units),create=()=>createResetImportReview(data,units);
 await check('未驗證不能確認',async()=>{const r=create();eq(r.snapshot().status,'idle');await bad(()=>r.confirm(r.snapshot().reviewId),'no current import review')});
 await check('驗證後顯示覆蓋警告及完整預覽',async()=>{const r=create(),p=await r.prepare(latest);eq(p.status,'ready');eq(p.preview.json,latest);eq(p.preview.checkpoint.sequence,1n);eq(p.warning.includes('覆蓋現有進度'),true)});
 await check('確認只回傳當次完整資料及防重資訊',async()=>{const r=create(),p=await r.prepare(latest),c=r.confirm(p.reviewId);eq(c.confirmed,true);eq(c.json,latest);eq(c.checkpoint.account.gold,account.gold+456n);eq(c.checkpoint.committedIds.join(','),'a');eq(r.snapshot().preview,null);eq(r.snapshot().status,'confirmed');eq(session.exportCheckpoint().sequence,1n)});
 await check('同一預覽不能重複確認',async()=>{const r=create(),p=await r.prepare(initial);r.confirm(p.reviewId);await bad(()=>r.confirm(p.reviewId),'no current import review')});
 await check('取消清除預覽並拒絕舊確認',async()=>{const r=create(),p=await r.prepare(initial);eq(r.cancel().status,'cancelled');eq(r.snapshot().preview,null);await bad(()=>r.confirm(p.reviewId),'no current import review')});
 await check('新選擇使舊確認失效',async()=>{const r=create(),a=await r.prepare(initial),b=await r.prepare(latest);await bad(()=>r.confirm(a.reviewId),'no current import review');eq(r.confirm(b.reviewId).json,latest)});
 await check('無效新選擇不保留上一有效預覽',async()=>{const r=create(),p=await r.prepare(initial);await bad(()=>r.prepare('broken'));eq(r.snapshot().status,'invalid');eq(r.snapshot().preview,null);await bad(()=>r.confirm(p.reviewId),'no current import review')});
 await check('摘要損壞不能確認',async()=>{const r=create(),e=JSON.parse(initial);e[3]='0'.repeat(64);await bad(()=>r.prepare(JSON.stringify(e)),'checkpoint integrity mismatch');await bad(()=>r.confirm(r.snapshot().reviewId),'no current import review')});
 await check('不相容版本不能確認',async()=>{const r=create(),e=JSON.parse(initial);e[1]=2;await bad(()=>r.prepare(JSON.stringify(e)),'invalid integrity envelope');eq(r.snapshot().status,'invalid')});
 await check('修改公開預覽不影響確認資料',async()=>{const r=create(),p=await r.prepare(latest);p.preview.checkpoint.account.gold=0n;p.preview.json=initial;const q=r.snapshot();q.preview.checkpoint.committedIds.length=0;const c=r.confirm(p.reviewId);eq(c.json,latest);eq(c.checkpoint.account.gold,account.gold+456n);eq(c.checkpoint.committedIds.join(','),'a')});
 await check('驗證尚未完成時不能確認',async()=>{const r=create(),p=r.prepare(initial);eq(r.snapshot().status,'validating');await bad(()=>r.confirm(r.snapshot().reviewId),'no current import review');const q=await p;eq(r.confirm(q.reviewId).json,initial)});
 await check('非同步取消不讓舊驗證復活',async()=>{const r=create(),p=r.prepare(initial);r.cancel();await bad(()=>p,'stale import review');eq(r.snapshot().status,'cancelled');eq(r.snapshot().preview,null)});
 await check('並行驗證只保留最新選擇',async()=>{const r=create(),a=r.prepare(initial),b=r.prepare(latest);const out=await Promise.allSettled([a,b]);eq(out[0].status,'rejected');eq(out[1].status,'fulfilled');eq(r.confirm(out[1].value.reviewId).json,latest)});
 await check('舊驗證失敗不清除新預覽',async()=>{const r=create(),a=r.prepare('broken'),b=r.prepare(latest);const out=await Promise.allSettled([a,b]);eq(out[0].status,'rejected');eq(out[1].status,'fulfilled');eq(r.confirm(out[1].value.reviewId).json,latest)});
 await check('規則快照隔離及舊檔確認不代表覆寫',async()=>{const d=structuredClone(data),us=structuredClone(units),r=createResetImportReview(d,us);us.length=0;const p=await r.prepare(initial);eq(r.confirm(p.reviewId).checkpoint.sequence,0n);eq(session.exportCheckpoint().sequence,1n)});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
