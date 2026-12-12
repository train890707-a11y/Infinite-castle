import {equipmentValues} from '../src/equipment/values.js?v=02580';
export function valueChecks(data,units){const results=[];const check=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};const near=(a,b)=>{if(!Number.isFinite(a)||Math.abs(a-b)>1e-10*Math.max(1,Math.abs(b)))throw Error(`${a} != ${b}`)};const item=(quality='normal',category='magic',kind='attackFixed',level='1',ratio=1)=>{const q=data.qualities.find(q=>q.id===quality),c=data.categories.find(c=>c.id===category);return {id:'sample',name:'sample',quality,category,level,core:{kind,ratio},extras:data.pools[c.slot].extra.slice(0,q.extraCount).map(kind=>({kind,ratio:1})),templateId:null,intrinsicText:null,source:'QA',acquiredAt:0,locked:false,location:{kind:'bag'}}};const calc=i=>equipmentValues(i,data,units);const fixed=r=>r.core.value.m*10**r.core.value.e;const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
check('Lv1固定攻擊',()=>near(fixed(calc(item())),3));
check('六品質固定核心倍率',()=>{for(const q of data.qualities)near(fixed(calc(item(q.id))),3*q.fixedFactor)});
check('六品質百分比倍率',()=>{for(const q of data.qualities)near(calc(item(q.id,'magic','attack')).core.value,5*q.percentFactor)});
check('核心倍率上下界',()=>{near(fixed(calc(item('normal','magic','attackFixed','1',.9))),2.7);near(fixed(calc(item('normal','magic','attackFixed','1',1.1))),3.3)});
check('Lv21固定成長',()=>near(fixed(calc(item('normal','magic','attackFixed','21'))),3*2**1.5));
check('Lv501百分比成長',()=>near(calc(item('normal','magic','attack','501')).core.value,6.25));
check('百分點保留單位',()=>{const r=calc(item('mythic','magic','critRate','501'));eq(r.core.unit,'pp');near(r.core.value,3*1.4*1.25)});
check('額外倍率上下界',()=>{const i=item('epic');i.extras[0].ratio=.6;i.extras[1].ratio=1.4;const r=calc(i);near(r.extras[0].value,5*1.2*.6);near(r.extras[1].value,5*1.2*1.4)});
check('額外同核心不合併',()=>{const r=calc(item('fine','magic','attack'));eq(r.core.kind,r.extras[0].kind);near(r.core.value,5);near(r.extras[0].value,5)});
check('六個固定基準',()=>{for(const [c,k,b] of [['magic','attackFixed',3],['light','hpFixed',30],['ring','healFixed',4.5],['ring','repairFixed',4.5],['facilityCore','facilityAttackFixed',2.4],['facilityCore','durabilityFixed',54]])near(fixed(calc(item('normal',c,k))),b)});
check('超大等級有限科學表示',()=>{const r=calc(item('normal','magic','attackFixed','1'+'0'.repeat(400)));if(!Number.isFinite(r.core.value.m)||r.core.value.e<590)throw Error('large level');});
check('超大等級百分比上界',()=>near(calc(item('mythic','magic','attack','1'+'0'.repeat(400))).core.value,10.5));
check('特殊固有效果文字不成長',()=>{for(const t of data.specialTemplates){const i=item(t.quality,t.category,t.core,'501');Object.assign(i,{templateId:t.id,name:t.name,intrinsicText:t.intrinsicText});eq(calc(i).intrinsicText,t.intrinsicText)}});
check('不修改輸入',()=>{const i=item('mythic'),before=JSON.stringify(i),d=JSON.stringify(data);calc(i);eq(JSON.stringify(i),before);eq(JSON.stringify(data),d)});
check('非法等級與倍率拒絕',()=>{bad(()=>calc(item('normal','magic','attackFixed','0')));bad(()=>calc(item('normal','magic','attackFixed','1',1.2)))});
check('元素未接入與固定額外拒絕',()=>{const i=item('fine');i.extras[0].kind='elementDamage';bad(()=>calc(i));i.extras[0].kind='attackFixed';bad(()=>calc(i))});
const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results}}
