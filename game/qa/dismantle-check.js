import {previewDismantle,dismantle} from '../src/equipment/dismantle.js?v=02610';
import {createEquipmentItem} from '../src/equipment/item.js?v=02590';
export function dismantleChecks(data,units){
 const results=[];const check=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};
 const eq=(a,b)=>{if(a!==b)throw Error(`${a} != ${b}`)};const bad=f=>{try{f()}catch{return}throw Error('expected rejection')};
 const make=(id,quality='normal',kind='bag',locked=false)=>{const x=createEquipmentItem(data,units,{id,quality:'normal',source:'QA',acquiredAt:0,draws:[.3,0,.5]});const q=data.qualities.find(q=>q.id===quality),c=data.categories.find(c=>c.id===x.category);return {...x,quality,extras:data.pools[c.slot].extra.slice(0,q.extraCount).map(kind=>({kind,ratio:1})),locked,location:{kind}}};
 const opts={unlocked:true,inBattle:false,confirmed:true};const pre=(xs,ids,o=opts)=>previewDismantle(xs,ids,data,units,o);const run=(xs,ids,b='0',o=opts)=>dismantle(xs,ids,b,data,units,o);
 const qualities=['normal','fine','rare','epic','legendary','mythic'];const all=qualities.map(q=>make(q,q));const a=all[0],b=make('overflow','rare','overflow'),c=make('locked','normal','bag',true);
 for(const [i,n] of [1,3,5,10,20,40].entries())check(`${qualities[i]} 分解石數`,()=>eq(pre(all,[qualities[i]]).stones,String(n)));
 check('六品質批次合計79石',()=>{const r=pre(all,qualities);eq(r.stones,'79');eq(r.count,6);eq(r.counts.mythic,1)});
 check('等級不影響分解收益',()=>eq(pre([{...a,level:'999999999999999999999'}],[a.id]).stones,'1'));
 check('預覽不修改清單',()=>{const old=JSON.stringify(all);pre(all,qualities);eq(JSON.stringify(all),old)});
 check('確認後移除指定裝備並給石',()=>{const r=run([a,b],[a.id],'5');eq(r.stones,'6');eq(r.items.length,1);eq(r.items[0].id,b.id);eq(r.receipt.count,1)});
 check('暫存可分解',()=>{const r=run([a,b],[b.id]);eq(r.stones,'5');eq(r.items[0].id,a.id)});
 check('鎖定或穿戴不可分解',()=>{bad(()=>run([a,c],[a.id,c.id]));const equipped={...a,location:{kind:'equipped',unitId:'CHR001',slot:data.categories.find(x=>x.id===a.category).slot}};bad(()=>run([equipped],[a.id]))});
 check('鎖定暫存不可分解',()=>bad(()=>run([{...b,locked:true}],[b.id])));
 check('未解鎖拒絕',()=>bad(()=>run([a],[a.id],'0',{...opts,unlocked:false})));
 check('戰鬥及暫停拒絕',()=>{bad(()=>pre([a],[a.id],{...opts,inBattle:true}));bad(()=>run([a],[a.id],'0',{...opts,inBattle:true}));bad(()=>pre([a],[a.id],{unlocked:true}))});
 check('無確認拒絕',()=>bad(()=>run([a],[a.id],'0',{...opts,confirmed:false})));
 check('空選擇、重複及未知ID拒絕',()=>{for(const ids of [[],[a.id,a.id],['missing']])bad(()=>run([a],ids))});
 check('非法既有清單拒絕',()=>bad(()=>run([a,a],[a.id])));
 check('非法石餘額拒絕',()=>{for(const b of [-1,'-1','1.5','01',1])bad(()=>run([a],[a.id],b))});
 check('大數洗鍊石精確加算',()=>eq(run([a],[a.id],'999999999999999999999999').stones,'1000000000000000000000000'));
 check('失敗原子性及成功不修改原清單',()=>{const xs=[a,b,c],old=JSON.stringify(xs);bad(()=>run(xs,[a.id,c.id]));const r=run(xs,[a.id]);r.items[0].core.ratio=.9;eq(JSON.stringify(xs),old)});
 check('不給金幣或其他資源',()=>eq(Object.keys(run([a],[a.id])).sort().join(','),'items,receipt,stones'));
 const failed=results.filter(x=>!x.pass).length;return {passed:results.length-failed,failed,results};
}
