import {publicDropInfo} from '../src/equipment/drop-info.js?v=02730';
import {qualityWeights,dropRateBps} from '../src/equipment/drop-rates.js?v=02560';
export function dropInfoChecks(){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`)};
 const d=()=>publicDropInfo(),row=s=>d().baseDrops.find(x=>x.source===s),pool=s=>d().qualityPools.find(x=>x.source===s).qualityBps;
 check('五種基本掉落來源',()=>eq(d().baseDrops.map(x=>x.source),['normal','elite','ordinaryBoss','largeBoss','clear']));
 for(const [s,b] of Object.entries({normal:0,elite:500,ordinaryBoss:5000,largeBoss:10000,clear:200}))check(`${s} 基礎掉落`,()=>eq(row(s).rateBps,b));
 check('普通Boss首通額外1件',()=>eq(row('ordinaryBoss').firstClearExtra,1));
 check('大型Boss首通額外2件',()=>eq(row('largeBoss').firstClearExtra,2));
 check('其他來源無首通額外',()=>eq(['normal','elite','clear'].map(s=>row(s).firstClearExtra),[0,0,0]));
 check('三個基礎品質池',()=>eq(d().qualityPools.map(x=>x.source),['general','ordinaryBoss','largeBoss']));
 for(const [s,b] of Object.entries({general:[5000,3000,1300,500,170,30],ordinaryBoss:[2000,3500,2700,1200,500,100],largeBoss:[0,3500,3500,2200,600,200]}))check(`${s} 六品質基準`,()=>eq(Object.values(pool(s)),b));
 check('六品質順序',()=>{for(const p of d().qualityPools)eq(Object.keys(p.qualityBps),['normal','fine','rare','epic','legendary','mythic'])});
 check('每池精確100%',()=>{for(const p of d().qualityPools)eq(Object.values(p.qualityBps).reduce((a,b)=>a+b,0),10000)});
 check('與既有掉落函式一致',()=>{for(const s of ['elite','ordinaryBoss','largeBoss','clear'])eq(row(s).rateBps,dropRateBps(s,1n,1n,false))});
 check('與既有品質函式一致',()=>{for(const p of d().qualityPools){const q=qualityWeights(p.source,1n);eq(Object.values(p.qualityBps),q.weights.map(w=>w*10000/q.total))}});
 check('只公開基礎資料欄位',()=>{eq(Object.keys(d()),['baseDrops','qualityPools']);for(const x of d().baseDrops)eq(Object.keys(x),['source','rateBps','firstClearExtra']);for(const x of d().qualityPools)eq(Object.keys(x),['source','qualityBps'])});
 check('不依賴當前Wave及重刷參數',()=>eq(publicDropInfo({wave:10000,replay:true}),d()));
 check('回傳資料互相隔離',()=>{const x=d();x.baseDrops[0].rateBps=100;x.qualityPools[0].qualityBps.normal=0;eq(row('normal').rateBps,0);eq(pool('general').normal,5000)});
 check('重複查詢結果一致',()=>eq(d(),d()));
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
