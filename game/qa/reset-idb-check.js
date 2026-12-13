import {createResetCheckpointIDB,resetCheckpointQAPrefix} from '../src/equipment/reset-checkpoint-idb.js?v=02960';
import {submitResetCheckpoint} from '../src/equipment/reset-checkpoint-persist.js?v=02950';
import {sealResetCheckpoint,openResetCheckpoint} from '../src/equipment/reset-checkpoint-integrity.js?v=02910';
import {createResetSession} from '../src/equipment/reset-session.js?v=02890';
export async function resetIDBChecks(data,config){
 const units=config.units,results=[],u='CHR001',v='FAC01';
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const bad=async f=>{try{await f()}catch{return}throw Error('expected rejection')};
 const account={owned:[u,v],levels:{[u]:30n,[v]:30n},spent:{[u]:571n,[v]:199n},gold:10n**100n,active:null,draft:null};
 const sealed=await sealResetCheckpoint(createResetSession(account,[],data,units).exportCheckpoint(),data,units);
 const act=(o={})=>({operationId:'a',expectedSequence:0n,unitId:u,inBattle:false,...o});
 const check=async(name,f)=>{const dbName=resetCheckpointQAPrefix+crypto.randomUUID(),handles=[];
  const connect=async()=>{const a=await createResetCheckpointIDB(dbName);handles.push(a);return a};
  try{await f(connect);results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}
  finally{for(const h of handles)h.close();await new Promise((ok,no)=>{const r=indexedDB.deleteDatabase(dbName);r.onsuccess=ok;r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('cleanup blocked'))})}
 };
 const init=async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:sealed,backup:null});return a};
 const submit=(a,r=act())=>submitResetCheckpoint(a,r,data,units);
 const open=t=>openResetCheckpoint(t,data,units);
 await check('拒絕非隔離名稱',async()=>{for(const n of ['InfiniteCastleGame','InfiniteCastleDeveloperQA1','',null])await bad(()=>createResetCheckpointIDB(n))});
 await check('空資料庫',async c=>{const a=await c(),p=await a.read();eq(p.main,null);eq(p.backup,null)});
 await check('初始化後重新開啟',async c=>{const a=await init(c);a.close();const b=await c();eq((await b.read()).main,sealed)});
 await check('成功提交及主備份輪替',async c=>{const a=await init(c),r=await submit(a),p=await a.read();eq(p.main,r.sealed);eq(p.backup,sealed);eq((await open(p.main)).account.gold,account.gold+456n)});
 await check('兩連線同序號競爭',async c=>{const a=await init(c),b=await c();const r=await Promise.allSettled([submit(a),submit(b,act({operationId:'b',unitId:v}))]);eq(r.filter(x=>x.status==='fulfilled').length,1);eq((await open((await b.read()).main)).sequence,1n)});
 await check('過期主備份比較拒絕',async c=>{const a=await init(c),b=await c(),p=await b.read();await submit(a);const latest=await a.read();await bad(()=>b.compareAndSwap(p,{main:p.main,backup:p.main}));eq((await b.read()).main,latest.main);eq((await b.read()).backup,latest.backup)});
 await check('非法輪替交易中止且不寫入',async c=>{const a=await init(c),p=await a.read();await bad(()=>a.compareAndSwap(p,{main:p.main,backup:null}));eq((await a.read()).main,p.main);eq((await a.read()).backup,p.backup);eq((await submit(a)).sequence,1n)});
 await check('錯誤預期備份拒絕',async c=>{const a=await init(c),p=await a.read();await bad(()=>a.compareAndSwap({...p,backup:'bad'},{main:p.main,backup:p.main}));eq((await a.read()).backup,null)});
 await check('重開後拒絕重複ID且可合法續接',async c=>{const a=await init(c);await submit(a);a.close();const b=await c();await bad(()=>submit(b,act({expectedSequence:1n,unitId:v})));const r=await submit(b,act({operationId:'b',expectedSequence:1n,unitId:v}));eq(r.sequence,2n);eq((await open((await b.read()).backup)).sequence,1n)});
 await check('已關閉連線拒絕操作',async c=>{const a=await init(c);a.close();await bad(()=>a.read());await bad(()=>a.compareAndSwap({main:sealed,backup:null},{main:sealed,backup:sealed}));const b=await c();eq((await b.read()).main,sealed)});
 await check('損壞主檔不被交易覆蓋',async c=>{const a=await c();await a.compareAndSwap(await a.read(),{main:'broken',backup:null});await bad(()=>submit(a));eq((await a.read()).main,'broken')});
 await check('讀取快照隔離',async c=>{const a=await init(c),p=await a.read();p.main='bad';eq((await a.read()).main,sealed)});
 return {passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results};
}
