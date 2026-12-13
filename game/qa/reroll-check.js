import {rerollCost,previewReroll} from '../src/equipment/reroll.js?v=02660';
export function rerollChecks(data,units){
 const results=[];const check=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const a={id:'a',name:'a',quality:'fine',category:'light',level:'1',core:{kind:data.pools.armor.core[0],ratio:1},extras:[{kind:data.pools.armor.extra[0],ratio:1}],templateId:null,intrinsicText:null,source:'QA',acquiredAt:0,locked:false,location:{kind:'bag'}};
 const opts={unlocked:true,inBattle:false},p=(xs=[a],o=opts,id='a')=>previewReroll(xs,id,data,units,o);
 for(const [q,s,g] of [['fine','1','100'],['rare','2','200'],['epic','4','400'],['legendary','6','600'],['mythic','10','1000']])check(q+' Lv1 成本',()=>{const r=rerollCost(q,'1');eq(r.stones,s);eq(r.gold,g)});
 check('等級線性金幣成本',()=>{eq(rerollCost('fine','2').gold,'105');eq(rerollCost('mythic','21').gold,'2000')});
 check('洗鍊石不隨等級',()=>eq(rerollCost('epic','99999').stones,'4'));
 check('超大等級精確金幣',()=>eq(rerollCost('mythic','999999999999999999999').gold,'50000000000000000000900'));
 check('非法等級拒絕',()=>{for(const n of ['0','01','-1','1.5',1,null])bad(()=>rerollCost('fine',n))});
 check('普通及未知品質拒絕',()=>{for(const q of ['normal','unknown','toString'])bad(()=>rerollCost(q,'1'))});
 check('背包預覽',()=>{const r=p();eq(r.id,'a');eq(r.extraCount,1);eq(r.gold,'100');eq(r.stones,'1')});
 check('鎖定仍可洗鍊',()=>eq(p([{...a,locked:true}]).gold,'100'));
 check('穿戴可洗鍊',()=>eq(p([{...a,location:{kind:'equipped',unitId:units.find(x=>x.kind==='character').id,slot:'armor'}}]).gold,'100'));
 check('暫存拒絕',()=>bad(()=>p([{...a,location:{kind:'overflow'}}])));
 check('未解鎖拒絕',()=>bad(()=>p([a],{...opts,unlocked:false})));
 check('戰鬥暫停拒絕',()=>bad(()=>p([a],{...opts,inBattle:true})));
 check('缺少明確操作狀態拒絕',()=>bad(()=>p([a],{unlocked:true})));
 check('未知及重複ID拒絕',()=>{bad(()=>p([a],opts,'missing'));bad(()=>p([a,a]))});
 check('普通實體拒絕',()=>bad(()=>p([{...a,quality:'normal',extras:[]}])));
 check('全額外詞條數預覽',()=>{const x={...a,quality:'mythic',extras:data.pools.armor.extra.slice(0,3).map(kind=>({kind,ratio:1}))};eq(p([x]).extraCount,3)});
 check('特殊裝備保留固有效果',()=>{const t=data.specialTemplates.find(t=>t.quality==='legendary');const c=data.categories.find(c=>c.id===t.category);const x={...a,quality:t.quality,category:t.category,name:t.name,templateId:t.id,intrinsicText:t.intrinsicText,core:{kind:t.core,ratio:1},extras:data.pools[c.slot].extra.slice(0,3).map(kind=>({kind,ratio:1}))};const before=JSON.stringify(x);eq(p([x]).stones,'6');eq(JSON.stringify(x),before)});
 check('重複預覽一致且不改原物',()=>{const before=JSON.stringify(a);eq(JSON.stringify(p()),JSON.stringify(p()));eq(JSON.stringify(a),before)});
 check('不回傳交易或抽選結果',()=>eq(Object.keys(p()).sort().join(','),'extraCount,gold,id,level,quality,stones'));
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
