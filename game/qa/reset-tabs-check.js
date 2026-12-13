import {createResetCheckpointIDB,resetCheckpointQAPrefix} from '../src/equipment/reset-checkpoint-idb.js?v=02960';
import {submitResetCheckpoint} from '../src/equipment/reset-checkpoint-persist.js?v=02950';
import {sealResetCheckpoint,openResetCheckpoint} from '../src/equipment/reset-checkpoint-integrity.js?v=02910';
import {createResetSession} from '../src/equipment/reset-session.js?v=02890';
export function inventoryEvidence(before,after){
 const normalize=rows=>rows.map(({name,version})=>{if(typeof name!=='string'||!Number.isInteger(version))throw Error('invalid database metadata');return {name,version}}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:a.version-b.version);
 const a=normalize(before),b=normalize(after),remaining=b.filter(x=>x.name.startsWith(resetCheckpointQAPrefix));
 return {before:a,after:b,identical:JSON.stringify(a)===JSON.stringify(b),noQA96Remaining:remaining.length===0,qa96Remaining:remaining};
}
export async function resetTabsChecks(data,units,adapter,remote,name){
 const results=[],u='CHR001',v='FAC01';
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const check=async(name,f)=>{await f();results.push({name,pass:true})};
 const account={owned:[u,v],levels:{[u]:30n,[v]:30n},spent:{[u]:571n,[v]:199n},gold:10n**100n,active:null,draft:null};
 const initial=await sealResetCheckpoint(createResetSession(account,[],data,units).exportCheckpoint(),data,units);
 const act=(o={})=>({operationId:'a',expectedSequence:0n,unitId:u,inBattle:false,...o});
 const submit=r=>submitResetCheckpoint(adapter,r,data,units);
 await adapter.compareAndSwap(await adapter.read(),{main:initial,backup:null});
 await remote('open',{name});
 await check('獨立文件讀取相同初始主檔',async()=>eq((await remote('read')).main,initial));
 await remote('hold',{request:act({operationId:'b',unitId:v}),data,units});
 const first=await submit(act());
 await check('本頁提交成功並保留備份',async()=>{eq(first.sequence,1n);eq((await adapter.read()).backup,initial)});
 const stale=await remote('release');
 await check('獨立文件舊快照比較交換拒絕',async()=>{eq(stale.ok,false);eq(stale.error,'checkpoint conflict')});
 await check('舊交易拒絕後主備份保持',async()=>{const p=await remote('read');eq(p.main,first.sealed);eq(p.backup,initial)});
 await remote('hold',{request:act({operationId:'a',expectedSequence:1n,unitId:v}),data,units});
 const dup=await remote('release');
 await check('獨立文件重複操作ID拒絕',async()=>eq(dup.ok,false));
 await remote('hold',{request:act({operationId:'b',expectedSequence:1n,unitId:v}),data,units});
 const next=await remote('release');
 await check('獨立文件最新序號成功續接',async()=>{eq(next.ok,true);eq(next.value.sequence,2n)});
 await check('本頁讀回最新主檔及上一份備份',async()=>{const p=await adapter.read();eq(p.backup,first.sealed);eq(p.main,next.value.sealed);const c=await openResetCheckpoint(p.main,data,units);eq(c.account.gold,account.gold+615n);eq(c.committedIds.join(','),'a,b')});
 return {passed:results.length,failed:0,results};
}
