import {createResetCheckpointFile} from '../src/equipment/reset-checkpoint-file.js?v=021070';
import {validateResetCheckpointImport} from '../src/equipment/reset-checkpoint-import.js?v=021020';
import {sealResetCheckpoint} from '../src/equipment/reset-checkpoint-integrity.js?v=02910';
import {createResetSession} from '../src/equipment/reset-session.js?v=02890';
export async function makeFileFixture(data,units){
 const u='CHR001',v='FAC01';
 const account={owned:[u,v],levels:{[u]:30n,[v]:30n},spent:{[u]:571n,[v]:199n},gold:10n**100n,active:null,draft:null};
 const s=createResetSession(account,[],data,units);s.submit({operationId:'a',expectedSequence:0n,unitId:u,inBattle:false});
 return sealResetCheckpoint(s.exportCheckpoint(),data,units);
}
export async function resetCheckpointFileChecks(data,config){
 const units=config.units,results=[],json=await makeFileFixture(data,units);
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const check=async(name,f)=>{try{await f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const fixture=(main,backup)=>({read:async()=>({main,backup}),compareAndSwap:async()=>{throw Error('unexpected write')}});
 const file=a=>createResetCheckpointFile(a,data,units);
 const bad=async f=>{try{await f()}catch(e){return}throw Error('expected rejection')};
 await check('JSON Blob MIME及原樣UTF8位元組',async()=>{const r=await file(fixture(json,null));eq(r.blob.type,'application/json');eq(await r.blob.text(),json);eq(r.blob.size,new TextEncoder().encode(json).length);eq(Array.from(new Uint8Array(await r.blob.arrayBuffer())).join(','),Array.from(new TextEncoder().encode(json)).join(','))});
 await check('檔案可原樣重新驗證大數及交易ID',async()=>{const r=await file(fixture(json,null)),p=await validateResetCheckpointImport(await r.blob.text(),data,units);eq(p.checkpoint.sequence,1n);eq(p.checkpoint.committedIds.join(','),'a');eq(p.checkpoint.account.gold,10n**100n+456n)});
 await check('備份來源及風險保留且檔案原樣',async()=>{const r=await file(fixture('broken',json));eq(r.source,'backup');eq(r.possibleProgressLoss,true);eq(await r.blob.text(),json)});
 await check('主檔優先且無進度風險',async()=>{const r=await file(fixture(json,'bad'));eq(r.source,'main');eq(r.possibleProgressLoss,false)});
 await check('空儲存及雙損壞不產生檔案',async()=>{await bad(()=>file(fixture(null,null)));await bad(()=>file(fixture('bad','bad')))});
 await check('不相容主檔拒絕產生檔案',async()=>{const e=JSON.parse(json);e[1]=2;await bad(()=>file(fixture(JSON.stringify(e),json)))});
 await check('單次唯讀且不呼叫寫入',async()=>{let reads=0;const r=await file({read:async()=>{reads++;return {main:json,backup:null}},compareAndSwap:async()=>{throw Error('unexpected write')}});eq(reads,1);eq(await r.blob.text(),json)});
 await check('獨立Blob不受公開結果修改影響',async()=>{const a=await file(fixture(json,null));a.json='changed';a.source='backup';const b=await file(fixture(json,null));eq(await a.blob.text(),json);eq(await b.blob.text(),json);eq(b.source,'main')});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
