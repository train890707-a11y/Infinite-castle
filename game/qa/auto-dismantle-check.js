import {defaultAutoDismantle,setAutoDismantle} from '../src/equipment/auto-dismantle.js?v=02620';
import {createEquipmentItem} from '../src/equipment/item.js?v=02590';
export function autoDismantleChecks(data,units){
 const results=[];const check=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};
 const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const make=(id,quality='normal',kind='bag',locked=false)=>{const x=createEquipmentItem(data,units,{id,quality:'normal',source:'QA',acquiredAt:0,draws:[.3,0,.5]});const q=data.qualities.find(q=>q.id===quality),c=data.categories.find(c=>c.id===x.category);return {...x,quality,extras:data.pools[c.slot].extra.slice(0,q.extraCount).map(kind=>({kind,ratio:1})),locked,location:{kind}}};
 const opts={unlocked:true,inBattle:false};const run=(xs,qs,b='0',o=opts)=>setAutoDismantle(xs,b,qs,data,units,o);
 const qs=['normal','fine','rare','epic','legendary','mythic'],all=qs.map(q=>make(q,q)),a=all[0];
 check('預設六品質皆不勾且獨立',()=>{const x=defaultAutoDismantle();x.push('normal');eq(defaultAutoDismantle().length,0)});
 check('空設定不分解',()=>{const r=run(all,[],'8');eq(r.items.length,6);eq(r.stones,'8');eq(r.receipt.count,0)});
 for(const [i,n] of [1,3,5,10,20,40].entries())check(`${qs[i]} 自動分解`,()=>{const r=run(all,[qs[i]]);eq(r.stones,String(n));eq(r.items.length,5);eq(r.items.some(x=>x.id===qs[i]),false)});
 check('全品質立即掃描合計79石',()=>{const r=run(all,qs);eq(r.stones,'79');eq(r.items.length,0);eq(r.receipt.count,6)});
 check('多選不影響其他品質及順序',()=>{const r=run(all,['rare','normal']);eq(r.items.map(x=>x.id).join(','),'fine,epic,legendary,mythic');eq(r.selected.join(','),'normal,rare')});
 check('鎖定保護',()=>{const r=run([{...a,locked:true}],qs);eq(r.items.length,1);eq(r.stones,'0')});
 check('穿戴保護',()=>{const x={...a,location:{kind:'equipped',unitId:'CHR001',slot:data.categories.find(c=>c.id===a.category).slot}};eq(run([x],qs).items.length,1)});
 check('既有暫存不納入背包掃描',()=>eq(run([{...a,location:{kind:'overflow'}}],qs).items.length,1));
 check('已登錄特殊裝備不額外保護',()=>{const t=data.specialTemplates[0],c=data.categories.find(c=>c.id===t.category),q=data.qualities.find(q=>q.id===t.quality);const x={...a,quality:t.quality,category:t.category,name:t.name,templateId:t.id,intrinsicText:t.intrinsicText,core:{kind:t.core,ratio:1},extras:data.pools[c.slot].extra.slice(0,q.extraCount).map(kind=>({kind,ratio:1}))};eq(run([x],[t.quality]).items.length,0)});
 check('未解鎖拒絕',()=>bad(()=>run(all,qs,'0',{...opts,unlocked:false})));
 check('戰鬥及暫停拒絕',()=>bad(()=>run(all,qs,'0',{...opts,inBattle:true})));
 check('未提供狀態拒絕',()=>bad(()=>run(all,qs,'0',{})));
 check('未知及重複品質拒絕',()=>{for(const x of [['unknown'],['normal','normal'],null])bad(()=>run(all,x))});
 check('非法餘額即使不分解也拒絕',()=>bad(()=>run(all,[],'-1')));
 check('重複ID原子拒絕',()=>bad(()=>run([a,a],qs)));
 check('大數精確結算',()=>eq(run([a],qs,'999999999999999999999').stones,'1000000000000000000000'));
 check('成功與失敗不修改原資料',()=>{const old=JSON.stringify(all);bad(()=>run(all,['invalid']));const r=run(all,['normal']);r.items[0].core.ratio=.9;eq(JSON.stringify(all),old)});
 check('重複掃描不重複給石',()=>{const r=run(all,qs);eq(run(r.items,qs,r.stones).stones,'79')});
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
