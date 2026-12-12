import {createEquipmentItem} from '../src/equipment/item.js?v=02590';
import {validateInventory} from '../src/equipment/validate.js?v=02550';
import {equipmentValues} from '../src/equipment/values.js?v=02580';
export function itemChecks(data,units){const results=[];const check=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};const args={id:'qa-1',quality:'normal',source:'QA',acquiredAt:0,draws:[0,0,.5]};const make=(o={})=>createEquipmentItem(data,units,{...args,...o});
check('普通裝備完整實體',()=>{const i=make();eq(i.name,'普通魔法');eq(i.level,'1');eq(i.quality,'normal');eq(i.category,'magic');eq(i.core.kind,'attackFixed');eq(i.core.ratio,1);eq(i.extras.length,0)});
check('初始位置與鎖定',()=>{const i=make();eq(i.location.kind,'bag');eq(i.locked,false);eq(i.templateId,null);eq(i.intrinsicText,null)});
check('來源與時間保留',()=>{const i=make({source:'clear',acquiredAt:123});eq(i.source,'clear');eq(i.acquiredAt,123)});
check('13類完整實體',()=>{const weights=[81,81,81,81,81,135,135,135,130,130,130,150,150];let n=0;for(let j=0;j<weights.length;j++){const i=make({draws:[(n+weights[j]/2)/1500,0,.5]});eq(i.category,data.categories[j].id);eq(i.name,'普通'+data.categories[j].name);n+=weights[j]}});
check('各欄核心等權邊界',()=>{for(const u of [0,.27,.54,.8,.9]){const i=make({draws:[u,.999,.5]});const c=data.categories.find(c=>c.id===i.category);eq(i.core.kind,data.pools[c.slot].core.at(-1))}});
check('核心倍率下界與上界',()=>{eq(make({draws:[0,0,0]}).core.ratio,.9);if(make({draws:[0,0,.999999]}).core.ratio>=1.1)throw Error('upper bound')});
check('直接接既有數值計算',()=>{const r=equipmentValues(make(),data,units);eq(r.core.unit,'fixed');eq(r.core.value.m,3);eq(r.core.value.e,0)});
check('可驗證背包實體',()=>eq(validateInventory([make(),make({id:'qa-2'})],data,units).bag,2));
check('重複ID由清單拒絕',()=>bad(()=>validateInventory([make(),make()],data,units)));
check('未定額外池不生成偏差物品',()=>{for(const q of data.qualities.slice(1))bad(()=>make({quality:q.id}))});
check('非法品質拒絕',()=>bad(()=>make({quality:'unknown'})));
check('非法來源時間ID拒絕',()=>{bad(()=>make({id:''}));bad(()=>make({source:''}));bad(()=>make({acquiredAt:-1}))});
check('抽樣輸入檢查',()=>{for(const draws of [[0,0],[0,0,1],[NaN,0,0],[0,-1,.5]])bad(()=>make({draws}))});
check('固定輸入可重現且不修改資料',()=>{const before=JSON.stringify(data),a=JSON.stringify(args);eq(JSON.stringify(make()),JSON.stringify(make()));eq(JSON.stringify(data),before);eq(JSON.stringify(args),a)});
const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results}}
