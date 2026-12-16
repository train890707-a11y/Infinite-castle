// Interface 034/037/130 and battlefield D01–08: one explicitly supplied purchase target.
// A synthetic in-memory transaction; no policy for buying later slots, no real account or battle.
import {deploymentSlots} from './deployment-slots.js';
import {deploymentDraft} from './deployment-draft.js';

const decimal=v=>typeof v==='string'&&/^(0|[1-9][0-9]*)$/.test(v);
export function deploymentSlotPurchase(rows,purchaseId,initialGold,initial,examples){
 let slots=deploymentSlots(rows),gold=initialGold,selected=null;
 if(!decimal(gold)||!slots.some(s=>s.id===purchaseId&&s.locked)||!Array.isArray(examples))throw new TypeError('invalid supplied purchase fixture');
 const model=deploymentDraft(initial);
 const open=rows=>rows.every(r=>slots.some(s=>s.id===r.slotId&&!s.locked));
 const supplied=examples.map(rows=>deploymentDraft(rows).snapshot().committed);
 if(!open(model.snapshot().committed)||supplied.some(rows=>rows.some(r=>!slots.some(s=>s.id===r.slotId))))throw new TypeError('invalid supplied configuration slots');
 function snapshot(){
  const d=model.snapshot(),s=slots.find(s=>s.id===selected),editing=d.phase==='editing';
  let offer=null;
  if(s?.locked){const inScope=s.id===purchaseId,waveMet=s.currentWave>=s.requiredWave,goldMet=BigInt(gold)>=BigInt(s.price);
   offer={id:s.id,inScope,requiredWave:s.requiredWave,completedWave:s.currentWave,price:s.price,waveMet,goldMet,canBuy:editing&&inScope&&waveMet&&goldMet};}
  return {...d,slots:structuredClone(slots),gold,selected,purchaseId,offer,availableExamples:supplied.map(rows=>editing&&open(rows))};
 }
 return {snapshot,
  begin(){if(model.snapshot().phase==='closed'){model.begin();selected=null;}return snapshot();},
  select(id){if(model.snapshot().phase==='editing'&&slots.some(s=>s.id===id))selected=id;return snapshot();},
  purchase(){const s=snapshot();if(s.offer?.canBuy){gold=(BigInt(gold)-BigInt(s.offer.price)).toString();slots=slots.map(r=>r.id===s.offer.id?{id:r.id,locked:false}:r);}return snapshot();},
  edit(index){if(snapshot().availableExamples[index]===true)model.edit(supplied[index]);return snapshot();},
  requestLeave(){model.requestLeave();return snapshot();},
  resolve(choice){const before=model.snapshot().phase;model.resolve(choice);if(before==='prompt'&&model.snapshot().phase==='closed')selected=null;return snapshot();}
 };
}

export function mountDeploymentSlotPurchase(elements,rows,purchaseId,gold,initial,examples){
 const {buttons,details,buy,balance,begin,edits,leave,editor,prompt,save,discard,keep,committed,draft,output}=elements;
 const model=deploymentSlotPurchase(rows,purchaseId,gold,initial,examples),ids=model.snapshot().slots.map(s=>s.id);
 if(buttons.length!==ids.length||edits.length!==examples.length)throw new TypeError('fixture buttons mismatch');
 let disposed=false;
 function render(){
  const s=model.snapshot(),editing=!disposed&&s.phase==='editing',leaving=!disposed&&s.phase==='prompt',slot=s.slots.find(r=>r.id===s.selected),offer=s.offer;
  begin.disabled=disposed||s.phase!=='closed';editor.hidden=editor.inert=!editing;prompt.hidden=prompt.inert=!leaving;
  buttons.forEach((b,i)=>{const r=s.slots[i];b.disabled=!editing;b.textContent=r.id+'：'+(r.locked?'鎖定':'可用');b.setAttribute('aria-pressed',String(s.selected===r.id));});
  details.hidden=!slot;details.textContent=!slot?'':!slot.locked?slot.id+'：可用':`${slot.id}：鎖定\nWave門檻：${offer.requiredWave}\n本據點已通關 Wave：${offer.completedWave}\n價格：${offer.price} 金幣\n${!offer.inScope?'未納入本測具，不判定購買資格':offer.waveMet&&offer.goldMet?'已符合本測具購買條件': [!offer.waveMet?'Wave門檻未達':'',!offer.goldMet?'金幣不足':''].filter(Boolean).join('；')}`;
  buy.hidden=!offer?.inScope;buy.disabled=!editing||!offer?.canBuy;balance.textContent=s.gold;leave.disabled=!editing;
  edits.forEach((b,i)=>b.disabled=!editing||!s.availableExamples[i]);[save,discard,keep].forEach(b=>b.disabled=!leaving);
  committed.textContent=JSON.stringify(s.committed,null,2);draft.textContent=JSON.stringify(s.draft,null,2);output.textContent=JSON.stringify(s,null,2);
 }
 const bindings=[[begin,()=>model.begin()],...buttons.map((b,i)=>[b,()=>model.select(ids[i])]),[buy,()=>model.purchase()],...edits.map((b,i)=>[b,()=>model.edit(i)]),[leave,()=>model.requestLeave()],[save,()=>model.resolve('save')],[discard,()=>model.resolve('discard')],[keep,()=>model.resolve('continue')]].map(([b,fn])=>[b,()=>{if(!disposed){fn();render();}}]);
 bindings.forEach(([b,h])=>b.addEventListener('click',h));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));render();}};
}
