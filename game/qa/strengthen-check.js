import {strengthenRate,previewStrengthen} from '../src/equipment/strengthen.js?v=02650';
export function strengthenChecks(data,units){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const u=units.find(x=>x.kind==='character').id;const a={id:'a',name:'a',quality:'normal',category:'light',level:'1',core:{kind:data.pools.armor.core[0],ratio:1},extras:[],templateId:null,intrinsicText:null,source:'QA',acquiredAt:0,locked:false,location:{kind:'bag'}};
 const opts={unlocked:true,inBattle:false},p=(xs=[a],levels={[u]:'1'},o=opts,id='a')=>previewStrengthen(xs,id,levels,data,units,o),w=level=>({...a,level,location:{kind:'equipped',unitId:u,slot:'armor'}});
 for(const [n,r] of [['2',100],['20',100],['21',95],['50',95],['51',90],['100',90],['101',80],['999999999999999999999',80]])check('目標Lv'+n+' 成功率'+r+'%',()=>eq(strengthenRate(n),r));
 check('非法目標拒絕',()=>{for(const n of ['0','1','02','2.5',2,null])bad(()=>strengthenRate(n))});
 check('背包下一級',()=>{const x=p();eq(x.currentLevel,'1');eq(x.targetLevel,'2');eq(x.successPercent,100)});
 check('依目標而非目前等級',()=>eq(p([{...a,level:'20'}]).successPercent,95));
 check('背包無玩法等級上限',()=>eq(p([{...a,level:'999999999999999999999'}]).targetLevel,'1000000000000000000000'));
 check('鎖定不阻止強化資格',()=>eq(p([{...a,locked:true}]).targetLevel,'2'));
 check('穿戴下一級差20合法',()=>eq(p([w('20')]).targetLevel,'21'));
 check('穿戴下一級差21拒絕',()=>bad(()=>p([w('21')])));
 check('穿戴大數邊界',()=>{const n=999999999999999999999n;eq(p([w(String(n+19n))],{[u]:String(n)}).targetLevel,String(n+20n));bad(()=>p([w(String(n+20n))],{[u]:String(n)}))});
 check('持有等級缺失拒絕',()=>bad(()=>p([w('1')],{})));
 check('暫存拒絕',()=>bad(()=>p([{...a,location:{kind:'overflow'}}])));
 check('未解鎖拒絕',()=>bad(()=>p([a],{}, {unlocked:false,inBattle:false})));
 check('戰鬥或暫停拒絕',()=>bad(()=>p([a],{}, {unlocked:true,inBattle:true})));
 check('未知ID及重複ID拒絕',()=>{bad(()=>p([a],{},opts,'missing'));bad(()=>p([a,a]))});
 check('預覽不修改原物及不產生扣款',()=>{const before=JSON.stringify(a);const x=p();eq(JSON.stringify(a),before);eq(Object.keys(x).sort().join(','),'currentLevel,id,successPercent,targetLevel')});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
