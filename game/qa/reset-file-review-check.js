import {createResetFileReview} from '../src/equipment/reset-file-review.js?v=021090';
import {makeFileFixture} from './reset-checkpoint-file-check.js?v=021070';
export async function resetFileReviewChecks(data,config){
 const units=config.units,json=await makeFileFixture(data,units),file=new Blob([json]),create=()=>createResetFileReview(data,units),results=[];
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const check=async(name,f)=>{try{await f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const bad=async f=>{try{await f()}catch{return}throw Error('expected rejection')};
 await check('檔案預覽及覆蓋警告',async()=>{const r=create(),p=await r.prepare(file);eq(p.status,'ready');eq(p.preview.json,json);eq(p.warning.includes('覆蓋'),true)});
 await check('確認原樣資料與精確大數',async()=>{const r=create(),p=await r.prepare(file),c=r.confirm(p.reviewId);eq(c.json,json);eq(c.checkpoint.account.gold,10n**100n+456n);eq(c.checkpoint.sequence,1n);eq(c.checkpoint.committedIds.join(','),'a');eq(r.snapshot().preview,null)});
 await check('未驗證與重複確認拒絕',async()=>{const r=create();await bad(()=>r.confirm(0n));const p=await r.prepare(file);r.confirm(p.reviewId);await bad(()=>r.confirm(p.reviewId))});
 await check('取消後舊確認拒絕',async()=>{const r=create(),p=await r.prepare(file);r.cancel();await bad(()=>r.confirm(p.reviewId));eq(r.snapshot().preview,null)});
 await check('新選擇使舊確認失效',async()=>{const r=create(),a=await r.prepare(file),b=await r.prepare(file);await bad(()=>r.confirm(a.reviewId));eq(r.confirm(b.reviewId).json,json)});
 await check('非法編碼清除舊預覽',async()=>{const r=create(),p=await r.prepare(file);await bad(()=>r.prepare(new Blob([new Uint8Array([192,175])])));eq(r.snapshot().status,'invalid');eq(r.snapshot().preview,null);await bad(()=>r.confirm(p.reviewId))});
 await check('摘要及版本錯誤不能確認',async()=>{const r=create();for(const i of [1,3]){const e=JSON.parse(json);e[i]=i===1?2:'0'.repeat(64);await bad(()=>r.prepare(new Blob([JSON.stringify(e)])));await bad(()=>r.confirm(r.snapshot().reviewId))}});
 await check('讀檔中不可確認且取消不復活',async()=>{const r=create(),p=r.prepare(file);await bad(()=>r.confirm(r.snapshot().reviewId));r.cancel();await bad(()=>p);eq(r.snapshot().status,'cancelled')});
 await check('較舊慢速讀檔不得覆蓋新預覽',async()=>{const r=create(),slow=new Blob([json]);let release;const gate=new Promise(x=>release=x);slow.arrayBuffer=async()=>{await gate;return file.arrayBuffer()};const a=r.prepare(slow),b=await r.prepare(file);release();await bad(()=>a);eq(r.confirm(b.reviewId).json,json)});
 await check('公開預覽修改不影響確認',async()=>{const r=create(),p=await r.prepare(file);p.preview.checkpoint.account.gold=0n;p.preview.json='bad';eq(r.confirm(p.reviewId).json,json)});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
