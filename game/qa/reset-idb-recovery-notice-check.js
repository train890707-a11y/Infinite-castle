import {createResetCheckpointIDB,resetCheckpointQAPrefix} from '../src/equipment/reset-checkpoint-idb.js?v=02960';
import {loadResetRecoveryNotice} from '../src/equipment/reset-recovery-notice.js?v=021050';
import {makeFileFixture} from './reset-checkpoint-file-check.js?v=021070';
// Native fixture by default; Node injects memory fixtures. No existing database access.
export async function resetIDBRecoveryNoticeChecks(data,config,withFixture=withNativeFixture){
 const units=config.units,results=[],json=await makeFileFixture(data,units);
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const bad=async(f,message)=>{try{await f()}catch(e){if(message)eq(e.message,message);return}throw Error('expected rejection')};
 const load=a=>loadResetRecoveryNotice(a,data,units);
 const init=async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:json,backup:null});return a};
 const corrupt=async c=>{const a=await init(c);await a.compareAndSwap(await a.read(),{main:'broken',backup:json});a.close();return c()};
 const unchanged=async(a,p)=>{const q=await a.read();eq(q.main,p.main);eq(q.backup,p.backup)};
 const verify=r=>{eq(r.source,'backup');eq(r.sealed,json);eq(r.notice.source,'backup');eq(r.notice.savedAt,null);eq(r.notice.possibleProgressLoss,true);eq(r.notice.message.includes('時間未知'),true);eq(r.notice.message.includes('可能遺失'),true);eq(r.checkpoint.sequence,1n);eq(r.checkpoint.account.gold,10n**100n+456n);eq(r.checkpoint.committedIds.join(','),'a')};
 const check=async(name,f)=>{try{await withFixture(f);results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 await check('原生空儲存不顯示恢復通知',async c=>{const a=await c(),p=await a.read(),r=await load(a);eq(r.source,'empty');eq(r.notice,null);await unchanged(a,p)});
 await check('重開有效主檔無恢復通知',async c=>{const a=await init(c);a.close();const b=await c(),p=await b.read(),r=await load(b);eq(r.source,'main');eq(r.notice,null);eq(r.checkpoint.sequence,1n);await unchanged(b,p)});
 await check('重開損壞主檔恢復通知及精確資料',async c=>{const b=await corrupt(c),p=await b.read();verify(await load(b));await unchanged(b,p);b.close();const d=await c();await unchanged(d,p);verify(await load(d))});
 await check('有效主檔優先於損壞備份且無通知',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'bad',backup:null});await a.compareAndSwap(await a.read(),{main:json,backup:'bad'});const p=await a.read(),r=await load(a);eq(r.source,'main');eq(r.notice,null);await unchanged(a,p)});
 await check('不相容主檔拒絕且保留有效備份',async c=>{const a=await init(c),e=JSON.parse(json);e[1]=2;await a.compareAndSwap(await a.read(),{main:JSON.stringify(e),backup:json});const p=await a.read();await bad(()=>load(a),'incompatible main checkpoint');await unchanged(a,p)});
 await check('雙損壞拒絕且不改寫',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'bad',backup:null});await a.compareAndSwap(await a.read(),{main:'broken',backup:'bad'});const p=await a.read();await bad(()=>load(a),'no valid checkpoint');await unchanged(a,p)});
 await check('關閉連線拒絕讀取而重開可恢復',async c=>{const a=await corrupt(c);a.close();await bad(()=>load(a));verify(await load(await c()))});
 await check('單次原生唯讀及通知快照隔離',async c=>{const a=await corrupt(c),p=await a.read();let reads=0;const r=await load({read:async()=>{reads++;return a.read()},compareAndSwap:async()=>{throw Error('unexpected write')}});verify(r);eq(reads,1);r.notice.savedAt=123;r.checkpoint.account.gold=0n;verify(await load(a));await unchanged(a,p)});
 return {passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results};
}
async function withNativeFixture(f){
 const name=resetCheckpointQAPrefix+crypto.randomUUID(),handles=[];
 if((await indexedDB.databases()).some(x=>x.name===name))throw Error('fixture name collision');
 const connect=async()=>{const a=await createResetCheckpointIDB(name);handles.push(a);return a};
 try{await f(connect)}finally{for(const a of handles)a.close();await new Promise((ok,no)=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=ok;r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('cleanup blocked'))})}
}
