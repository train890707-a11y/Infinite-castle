import {createResetCheckpointIDB,resetCheckpointQAPrefix} from '../src/equipment/reset-checkpoint-idb.js?v=02960';
import {exportResetCheckpoint} from '../src/equipment/reset-checkpoint-export.js?v=021000';
import {submitResetCheckpoint} from '../src/equipment/reset-checkpoint-persist.js?v=02950';
import {sealResetCheckpoint,openResetCheckpoint} from '../src/equipment/reset-checkpoint-integrity.js?v=02910';
import {createResetSession} from '../src/equipment/reset-session.js?v=02890';
// Shared cases; Node injects a memory fixture, browser uses native IDB.
export async function resetIDBExportChecks(data,config,withFixture=withNativeFixture){
 const units=config.units,results=[],u='CHR001',v='FAC01';
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const bad=async(f,message)=>{try{await f()}catch(e){if(message)eq(e.message,message);return}throw Error('expected rejection')};
 const account={owned:[u,v],levels:{[u]:30n,[v]:30n},spent:{[u]:571n,[v]:199n},gold:10n**100n,active:null,draft:null};
 const original=await sealResetCheckpoint(createResetSession(account,[],data,units).exportCheckpoint(),data,units);
 const exp=a=>exportResetCheckpoint(a,data,units);
 const init=async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:original,backup:null});return a};
 const unchanged=async(a,p)=>{const q=await a.read();eq(q.main,p.main);eq(q.backup,p.backup)};
 const act={operationId:'a',expectedSequence:0n,unitId:u,inBattle:false};
 const check=async(name,f)=>{try{await withFixture(f);results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 await check('空儲存拒絕匯出',async c=>{const a=await c(),p=await a.read();await bad(()=>exp(a),'no checkpoint to export');await unchanged(a,p)});
 await check('重開後主檔JSON原樣匯出',async c=>{const a=await init(c);a.close();const b=await c(),p=await b.read(),r=await exp(b);eq(r.json,original);eq(r.source,'main');eq(r.possibleProgressLoss,false);await unchanged(b,p)});
 await check('交易後重開匯出大數及操作ID',async c=>{const a=await init(c),t=await submitResetCheckpoint(a,act,data,units);a.close();const b=await c(),p=await b.read(),r=await exp(b),k=await openResetCheckpoint(r.json,data,units);eq(r.json,t.sealed);eq(k.account.gold,account.gold+456n);eq(k.sequence,1n);eq(k.committedIds.join(','),'a');await unchanged(b,p)});
 await check('損壞主檔匯出備份並保留風險',async c=>{const a=await init(c);await a.compareAndSwap(await a.read(),{main:'broken',backup:original});a.close();const b=await c(),p=await b.read(),r=await exp(b);eq(r.json,original);eq(r.source,'backup');eq(r.possibleProgressLoss,true);await unchanged(b,p)});
 await check('有效主檔優先於損壞備份',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'bad',backup:null});await a.compareAndSwap(await a.read(),{main:original,backup:'bad'});const p=await a.read();eq((await exp(a)).json,original);await unchanged(a,p)});
 await check('不相容主檔拒絕匯出',async c=>{const a=await init(c),e=JSON.parse(original);e[1]=2;await a.compareAndSwap(await a.read(),{main:JSON.stringify(e),backup:original});const p=await a.read();await bad(()=>exp(a),'incompatible main checkpoint');await unchanged(a,p)});
 await check('雙損壞拒絕匯出',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'bad',backup:null});await a.compareAndSwap(await a.read(),{main:'broken',backup:'bad'});const p=await a.read();await bad(()=>exp(a),'no valid checkpoint');await unchanged(a,p)});
 await check('關閉連線讀取錯誤傳遞',async c=>{const a=await init(c);a.close();await bad(()=>exp(a));const b=await c();eq((await exp(b)).json,original)});
 await check('單次原生讀取且不呼叫寫入',async c=>{const a=await init(c),p=await a.read();let reads=0;const r=await exp({read:async()=>{reads++;return a.read()},compareAndSwap:async()=>{throw Error('unexpected write')}});eq(reads,1);eq(r.json,original);await unchanged(a,p)});
 await check('雙連線匯出快照與後續提交隔離',async c=>{const a=await init(c),b=await c();let captured,release;const ready=new Promise(r=>captured=r),gate=new Promise(r=>release=r);const pending=exp({read:async()=>{const p=await b.read();captured();await gate;return p}});let t;try{await Promise.race([ready,pending]);t=await submitResetCheckpoint(a,act,data,units)}finally{release();await pending.catch(()=>{})}eq((await pending).json,original);eq((await exp(b)).json,t.sealed);const p=await b.read();eq(p.backup,original);eq(p.main,t.sealed)});
 return {passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results};
}
async function withNativeFixture(f){
 const name=resetCheckpointQAPrefix+crypto.randomUUID(),handles=[];
 // Never open or delete a name that existed before this fixture.
 if((await indexedDB.databases()).some(x=>x.name===name))throw Error('fixture name collision');
 const connect=async()=>{const a=await createResetCheckpointIDB(name);handles.push(a);return a};
 try{await f(connect)}finally{for(const a of handles)a.close();await new Promise((ok,no)=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=ok;r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('cleanup blocked'))})}
}
