import {strengthenForRebirth,strengthenBatchForRebirth,rerollForRebirth} from '../src/equipment/rebirth-preview.js?v=02840';
export function rebirthPreviewChecks(data,units){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const u=units.find(x=>x.kind==='character').id;
 const a={id:'a',name:'a',quality:'fine',category:'light',level:'1',core:{kind:data.pools.armor.core[0],ratio:1},extras:[{kind:data.pools.armor.extra[0],ratio:1}],templateId:null,intrinsicText:null,source:'QA',acquiredAt:0,locked:false,location:{kind:'bag'}};
 const opts={roundHighestCleared:'50',inBattle:false,quantity:'10'};
 const single=(o={},xs=[a])=>strengthenForRebirth(xs,'a',{[u]:'1'},data,units,{...opts,...o});
 const batch=(o={},xs=[a])=>strengthenBatchForRebirth(xs,'a',{[u]:'1'},data,units,{...opts,...o});
 const roll=(o={},xs=[a])=>rerollForRebirth(xs,'a',data,units,{...opts,...o});
 check('重生W9單件強化拒絕',()=>bad(()=>single({roundHighestCleared:'9',unlocked:true})));
 check('重生W10單件強化',()=>eq(single({roundHighestCleared:'10',unlocked:false}).targetLevel,'2'));
 check('重生W9批量拒絕',()=>bad(()=>batch({roundHighestCleared:'9',unlocked:true})));
 check('重生W10批量',()=>eq(batch({roundHighestCleared:'10'}).targetLevel,'11'));
 check('重生W49洗鍊拒絕',()=>bad(()=>roll({roundHighestCleared:'49',unlocked:true})));
 check('重生W50洗鍊',()=>eq(roll({unlocked:false}).gold,'100'));
 check('穿戴上限保持',()=>{const w={...a,level:'20',location:{kind:'equipped',unitId:u,slot:'armor'}};eq(batch({},[w]).targetLevel,'21');bad(()=>single({},[{...w,level:'21'}]))});
 check('鎖定仍可強化洗鍊',()=>{eq(single({},[{...a,locked:true}]).targetLevel,'2');eq(roll({},[{...a,locked:true}]).gold,'100')});
 check('MAX強化仍未接入',()=>bad(()=>batch({quantity:'MAX'})));
 check('H0不繼承主遊戲',()=>{for(const f of [single,batch,roll])bad(()=>f({roundHighestCleared:'0',highestCleared:'2000',unlocked:true}))});
 check('低關重刷不取消資格',()=>{eq(single({currentWave:'1'}).targetLevel,'2');eq(roll({currentWave:'1'}).stones,'1')});
 check('超大本輪H',()=>{const roundHighestCleared='999999999999999999999999999999';eq(batch({roundHighestCleared}).targetLevel,'11');eq(roll({roundHighestCleared}).gold,'100')});
 check('非法本輪H拒絕',()=>{for(const roundHighestCleared of [undefined,null,50,'-1','01','2.5'])for(const f of [single,batch,roll])bad(()=>f({roundHighestCleared,highestCleared:'2000'}))});
 check('戰鬥中預覽拒絕',()=>{for(const f of [single,batch,roll])bad(()=>f({inBattle:true}))});
 check('暫存維持限制',()=>{const xs=[{...a,location:{kind:'overflow'}}];for(const f of [single,batch,roll])bad(()=>f({},xs))});
 check('主遊戲低進度不限制本輪',()=>{eq(single({highestCleared:'0'}).targetLevel,'2');eq(roll({highestCleared:'0'}).gold,'100')});
 check('唯讀及回傳獨立',()=>{const before=JSON.stringify([a,data,units]);const r=batch();r.steps[0].successPercent=0;eq(batch().steps[0].successPercent,100);roll();single();eq(JSON.stringify([a,data,units]),before)});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
