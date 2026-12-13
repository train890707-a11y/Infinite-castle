import {equipmentUnlocks} from '../src/equipment/unlocks.js?v=02740';
export function unlockChecks(){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`)};
 const expected=w=>({wear:true,drop:true,strengthen:w>=10,dismantle:w>=20,autoDismantle:w>=20,shop:w>=25,reroll:w>=50,craft:w>=50,specialCatalog:w>=50});
 for(const w of [0,1,9,10,19,20,24,25,49,50,51,100])check(`歷史最高通關 W${w}`,()=>eq(equipmentUnlocks(String(w)),expected(w)));
 check('超大歷史Wave',()=>eq(equipmentUnlocks('90071992547409931234567890'),expected(100)));
 for(const w of [-1,10,'-1','01','1.5','1e3','',null,undefined])check(`拒絕非法Wave ${String(w)} (${typeof w})`,()=>{let threw=false;try{equipmentUnlocks(w)}catch{threw=true}eq(threw,true)});
 check('結果獨立',()=>{const a=equipmentUnlocks('50');a.shop=false;eq(equipmentUnlocks('50'),expected(50))});
 check('忽略當前據點及重刷參數',()=>eq(equipmentUnlocks('50',{currentWave:1}),expected(50)));
 check('所有門檻單調',()=>{let prev=equipmentUnlocks('0');for(let w=1;w<=60;w++){const next=equipmentUnlocks(String(w));for(const k of Object.keys(prev))if(prev[k]&&!next[k])throw Error(k);prev=next}});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
