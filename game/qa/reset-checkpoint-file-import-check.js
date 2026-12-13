import {validateResetCheckpointFile} from '../src/equipment/reset-checkpoint-file-import.js?v=021080';
import {makeFileFixture} from './reset-checkpoint-file-check.js?v=021070';
export async function resetCheckpointFileImportChecks(data,config){
 const units=config.units,results=[],json=await makeFileFixture(data,units),blob=new Blob([json],{type:'application/json'});
 const eq=(a,b)=>{if(a!==b)throw Error('unexpected value')};
 const check=async(name,f)=>{try{await f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const bad=async f=>{try{await f()}catch(e){return}throw Error('expected rejection')};
 const validate=b=>validateResetCheckpointFile(b,data,units);
 await check('外部檔案原樣驗證及大數交易ID',async()=>{const r=await validate(blob);eq(r.json,json);eq(r.checkpoint.sequence,1n);eq(r.checkpoint.committedIds.join(','),'a');eq(r.checkpoint.account.gold,10n**100n+456n)});
 await check('不依賴檔案MIME判定合法性',async()=>eq((await validate(new Blob([json]))).json,json));
 await check('非法UTF8拒絕而非替換字元',async()=>bad(()=>validate(new Blob([new Uint8Array([0xc0,0xaf])]))));
 await check('空檔及非JSON拒絕',async()=>{await bad(()=>validate(new Blob([])));await bad(()=>validate(new Blob(['broken'])))});
 await check('摘要損壞拒絕',async()=>{const e=JSON.parse(json);e[3]='0'.repeat(64);await bad(()=>validate(new Blob([JSON.stringify(e)])))});
 await check('不相容版本拒絕',async()=>{const e=JSON.parse(json);e[1]=2;await bad(()=>validate(new Blob([JSON.stringify(e)])))});
 await check('非檔案輸入拒絕',async()=>{await bad(()=>validate(null));await bad(()=>validate(json))});
 await check('公開預覽修改不污染檔案或下次驗證',async()=>{const r=await validate(blob);r.checkpoint.account.gold=0n;eq((await validate(blob)).checkpoint.account.gold,10n**100n+456n);eq(await blob.text(),json)});
 await check('非同步讀檔前規則快照隔離',async()=>{const d=structuredClone(data),us=structuredClone(units),p=validateResetCheckpointFile(blob,d,us);us.length=0;eq((await p).json,json)});
 await check('讀檔錯誤原樣傳遞',async()=>{const e=Error('fixture read failure'),b=new Blob([json]);b.arrayBuffer=async()=>{throw e};try{await validate(b)}catch(x){eq(x,e);return}throw Error('expected rejection')});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
