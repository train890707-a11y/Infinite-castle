import {createResetCheckpointIDB,resetCheckpointQAPrefix} from '../src/equipment/reset-checkpoint-idb.js?v=02960';
import {loadResetCheckpoint} from '../src/equipment/reset-checkpoint-load.js?v=02980';
import {submitResetCheckpoint} from '../src/equipment/reset-checkpoint-persist.js?v=02950';
import {sealResetCheckpoint} from '../src/equipment/reset-checkpoint-integrity.js?v=02910';
import {createResetSession} from '../src/equipment/reset-session.js?v=02890';
// Factory injection allows Node to exercise the same cases without claiming native IDB.
export async function resetIDBLoadChecks(data,config,withFixture=withNativeFixture){
 const units=config.units,results=[],u='CHR001',v='FAC01';
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const bad=async(f,message)=>{try{await f()}catch(e){if(message)eq(e.message,message);return}throw Error('expected rejection')};
 const account={owned:[u,v],levels:{[u]:30n,[v]:30n},spent:{[u]:571n,[v]:199n},gold:10n**100n,active:null,draft:null};
 const initial=await sealResetCheckpoint(createResetSession(account,[],data,units).exportCheckpoint(),data,units);
 const load=a=>loadResetCheckpoint(a,data,units);
 const init=async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:initial,backup:null});return a};
 const unchanged=async(a,p)=>{const q=await a.read();eq(q.main,p.main);eq(q.backup,p.backup)};
 const check=async(name,f)=>{try{await withFixture(f);results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 await check('空儲存唯讀載入',async c=>{const a=await c(),p=await a.read();eq((await load(a)).source,'empty');await unchanged(a,p)});
 await check('重開後主檔唯讀載入',async c=>{const a=await init(c);a.close();const b=await c(),p=await b.read(),r=await load(b);eq(r.source,'main');eq(r.checkpoint.account.gold,account.gold);await unchanged(b,p)});
 await check('成功交易後重開讀回大數及操作ID',async c=>{const a=await init(c);await submitResetCheckpoint(a,{operationId:'a',expectedSequence:0n,unitId:u,inBattle:false},data,units);a.close();const b=await c(),p=await b.read(),r=await load(b);eq(r.checkpoint.sequence,1n);eq(r.checkpoint.committedIds.join(','),'a');eq(r.checkpoint.account.gold,account.gold+456n);await unchanged(b,p)});
 await check('損壞主檔重開後唯讀恢復備份',async c=>{const a=await init(c);await a.compareAndSwap(await a.read(),{main:'broken',backup:initial});a.close();const b=await c(),p=await b.read(),r=await load(b);eq(r.source,'backup');eq(r.possibleProgressLoss,true);eq(r.sealed,initial);await unchanged(b,p);await bad(()=>submitResetCheckpoint(b,{operationId:'a',expectedSequence:0n,unitId:u,inBattle:false},data,units));await unchanged(b,p)});
 await check('不相容主檔拒絕且保留有效備份',async c=>{const a=await init(c),e=JSON.parse(initial);e[1]=2;await a.compareAndSwap(await a.read(),{main:JSON.stringify(e),backup:initial});const p=await a.read();await bad(()=>load(a),'incompatible main checkpoint');await unchanged(a,p)});
 await check('雙損壞拒絕且不寫入',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'bad',backup:null});await a.compareAndSwap(await a.read(),{main:'broken',backup:'bad'});const p=await a.read();await bad(()=>load(a),'no valid checkpoint');await unchanged(a,p)});
 await check('有效主檔優先於損壞備份',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'bad',backup:null});await a.compareAndSwap(await a.read(),{main:initial,backup:'bad'});const p=await a.read();eq((await load(a)).source,'main');await unchanged(a,p)});
 await check('關閉連線讀取失敗不被吞掉',async c=>{const a=await init(c);a.close();await bad(()=>load(a));const b=await c();eq((await load(b)).sealed,initial)});
 await check('雙連線已讀快照與後續交易隔離',async c=>{const a=await init(c),b=await c();let captured,release;const ready=new Promise(r=>captured=r),gate=new Promise(r=>release=r);const pending=load({read:async()=>{const p=await b.read();captured();await gate;return p}});try{await Promise.race([ready,pending]);await submitResetCheckpoint(a,{operationId:'a',expectedSequence:0n,unitId:u,inBattle:false},data,units)}finally{release();await pending.catch(()=>{})}eq((await pending).checkpoint.sequence,0n);eq((await load(b)).checkpoint.sequence,1n)});
 return {passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results};
}
async function withNativeFixture(f){
 const name=resetCheckpointQAPrefix+crypto.randomUUID(),handles=[];
 // Never open or delete a name that existed before this fixture.
 if((await indexedDB.databases()).some(x=>x.name===name))throw Error('fixture name collision');
 const connect=async()=>{const a=await createResetCheckpointIDB(name);handles.push(a);return a};
 try{await f(connect)}finally{for(const a of handles)a.close();await new Promise((ok,no)=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=ok;r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('cleanup blocked'))})}
}
