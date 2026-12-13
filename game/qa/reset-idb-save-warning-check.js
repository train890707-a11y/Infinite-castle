import {createResetCheckpointIDB,resetCheckpointQAPrefix} from '../src/equipment/reset-checkpoint-idb.js?v=02960';
import {observeResetSaveFailures} from '../src/equipment/reset-save-warning.js?v=021040';
import {makeFileFixture} from './reset-checkpoint-file-check.js?v=021070';
// Native fixture by default; Node injects shared memory, not native transactions.
export async function resetIDBSaveWarningChecks(data,config,withFixture=withNativeFixture){
 const units=config.units,results=[],json=await makeFileFixture(data,units);
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const bad=async(f,message)=>{try{await f()}catch(e){if(message)eq(e.message,message);return e}throw Error('expected rejection')};
 const init=async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:json,backup:null});return a};
 const same=async(a,p)=>{const q=await a.read();eq(q.main,p.main);eq(q.backup,p.backup)};
 const warning=o=>{eq(o.snapshot().failed,true);eq(o.snapshot().warning,'存檔寫入失敗，進度可能未儲存。')};
 const check=async(name,f)=>{try{await withFixture(f);results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 await check('原生有效交易不產生警告',async c=>{const a=await c(),o=observeResetSaveFailures(a);eq(o.snapshot().failed,false);eq(o.snapshot().warning,null);await o.adapter.compareAndSwap(await o.adapter.read(),{main:json,backup:null});eq(o.snapshot().failed,false);eq((await a.read()).main,json)});
 await check('原生過期比較交易拒絕及警告',async c=>{const a=await init(c),o=observeResetSaveFailures(a),p=await a.read();await bad(()=>o.adapter.compareAndSwap({main:null,backup:null},{main:json,backup:null}),'checkpoint conflict');warning(o);await same(a,p)});
 await check('原生非法備份輪替交易拒絕及警告',async c=>{const a=await init(c),o=observeResetSaveFailures(a),p=await a.read();await bad(()=>o.adapter.compareAndSwap(p,{main:json,backup:null}),'invalid checkpoint rotation');warning(o);await same(a,p)});
 await check('關閉連線寫入拒絕且重開資料原樣',async c=>{const a=await init(c),o=observeResetSaveFailures(a),p=await a.read();a.close();await bad(()=>o.adapter.compareAndSwap(p,{main:json,backup:json}));warning(o);await same(await c(),p)});
 await check('關閉連線讀取拒絕不誤報寫入失敗',async c=>{const a=await init(c),o=observeResetSaveFailures(a),p=await a.read();a.close();await bad(()=>o.adapter.read());eq(o.snapshot().failed,false);eq(o.snapshot().warning,null);await same(await c(),p)});
 await check('原生拒絕只呼叫一次且讀取不清警告',async c=>{const a=await init(c),p=await a.read();let writes=0;const o=observeResetSaveFailures({...a,compareAndSwap:async(...args)=>{writes++;return a.compareAndSwap(...args)}});await bad(()=>o.adapter.compareAndSwap({main:null,backup:null},{main:json,backup:null}),'checkpoint conflict');eq(writes,1);await o.adapter.read();warning(o);await same(a,p)});
 await check('後續合法原生交易不強制停止或清警告',async c=>{const a=await init(c),o=observeResetSaveFailures(a),p=await a.read();await bad(()=>o.adapter.compareAndSwap(p,{main:json,backup:null}),'invalid checkpoint rotation');await o.adapter.compareAndSwap(p,{main:json,backup:json});warning(o);await same(a,{main:json,backup:json});a.close();await same(await c(),{main:json,backup:json})});
 await check('獨立連線觀察器及公開快照隔離',async c=>{const a=await init(c),b=await c(),o=observeResetSaveFailures(a),q=observeResetSaveFailures(b),p=await a.read();await bad(()=>o.adapter.compareAndSwap(p,{main:json,backup:null}),'invalid checkpoint rotation');const s=o.snapshot();s.failed=false;s.warning=null;warning(o);eq(q.snapshot().failed,false);await same(b,p)});
 return {passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results};
}
async function withNativeFixture(f){
 const name=resetCheckpointQAPrefix+crypto.randomUUID(),handles=[];
 if((await indexedDB.databases()).some(x=>x.name===name))throw Error('fixture name collision');
 const connect=async()=>{const a=await createResetCheckpointIDB(name);handles.push(a);return a};
 try{await f(connect)}finally{for(const a of handles)a.close();await new Promise((ok,no)=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=ok;r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('cleanup blocked'))})}
}
