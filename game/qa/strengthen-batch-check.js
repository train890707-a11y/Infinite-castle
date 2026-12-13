import {previewStrengthenBatch} from '../src/equipment/strengthen-batch.js?v=02750';
export function strengthenBatchChecks(data,units){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const u=units.find(x=>x.kind==='character').id,a={id:'a',name:'a',quality:'normal',category:'light',level:'1',core:{kind:data.pools.armor.core[0],ratio:1},extras:[],templateId:null,intrinsicText:null,source:'QA',acquiredAt:0,locked:false,location:{kind:'bag'}};
 const p=(quantity='10',item=a,levels={[u]:'1'},opts={unlocked:true,inBattle:false},items=[item],id='a')=>previewStrengthenBatch(items,id,levels,data,units,{quantity,...opts});
 const w=level=>({...a,level,location:{kind:'equipped',unitId:u,slot:'armor'}});
 for(const q of ['1','10','100','1000'])check(`固定+${q}`,()=>{const r=p(q);eq(r.steps.length,Number(q));eq(r.targetLevel,String(1+Number(q)));eq(r.requestedTarget,r.targetLevel);eq(r.limitedByWear,false)});
 for(const [l,rates] of [['19',[100,95]],['49',[95,90]],['99',[90,80]]])check(`跨越Lv${l}成功率`,()=>eq(p('10',{...a,level:l}).steps.slice(0,2).map(s=>s.successPercent),rates));
 check('逐級目標不跳級',()=>eq(p('10').steps.map(s=>s.targetLevel),Array.from({length:10},(_,i)=>String(i+2))));
 check('穿戴上限截斷',()=>{const r=p('100',w('19'));eq(r.targetLevel,'21');eq(r.requestedTarget,'119');eq(r.limitedByWear,true);eq(r.steps.length,2)});
 check('恰好上限',()=>eq(p('1',w('20')).limitedByWear,false));
 check('已達上限拒絕',()=>bad(()=>p('1',w('21'))));
 check('超大背包等級',()=>eq(p('10',{...a,level:'900719925474099312345'}).targetLevel,'900719925474099312355'));
 check('超大穿戴上限',()=>{const n=900719925474099312345n;eq(p('10',w(String(n+19n)),{[u]:String(n)}).targetLevel,String(n+20n))});
 check('鎖定允許',()=>eq(p('1',{...a,locked:true}).targetLevel,'2'));
 check('暫存拒絕',()=>bad(()=>p('1',{...a,location:{kind:'overflow'}})));
 check('未解鎖拒絕',()=>bad(()=>p('1',a,{}, {unlocked:false,inBattle:false})));
 check('戰鬥及暫停拒絕',()=>bad(()=>p('1',a,{}, {unlocked:true,inBattle:true})));
 check('缺失單位等級拒絕',()=>bad(()=>p('1',w('1'),{})));
 check('未知及重複實體拒絕',()=>{bad(()=>p('1',a,{},undefined,[a],'missing'));bad(()=>p('1',a,{},undefined,[a,a]))});
 check('MAX及非法數量未接入',()=>{for(const q of ['MAX','0','2','10000',10,null])bad(()=>p(q))});
 check('唯讀及結果獨立',()=>{const before=JSON.stringify(a),r=p();r.steps[0].successPercent=0;eq(p().steps[0].successPercent,100);eq(JSON.stringify(a),before)});
 check('無成本或抽選結果',()=>eq(Object.keys(p()).sort(),['id','currentLevel','requestedTarget','targetLevel','limitedByWear','steps'].sort()));
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
