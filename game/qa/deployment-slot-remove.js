// Interface 030/031/032/036/037/039, technical 374: one synthetic draft, explicit transitions only.
import {mountDeploymentConfirm} from './deployment-confirm.js';
import {deploymentDraft} from './deployment-draft.js';
import {suppliedTransitions} from './deployment-draft-flow.js';
import {committedDeploymentSummary} from './deployment-committed-view.js';
export function mountDeploymentSlotRemove(elements,slots,lists,initial,transitions,assets){
 const {begin,leave,save,discard,keep,prompt,editor,committed,draft,diagnostic,confirm,receipt,clear,clearPrompt,confirmClear,cancelClear,assetOutput,total,characters,facilities,summary,remove,occupied}=elements;
 const model=deploymentDraft(initial),lookup=suppliedTransitions(transitions),roster=structuredClone(assets);
 let flow=null,disposed=false,pending=false,status='idle';
 const snapshot=()=>({...model.snapshot(),status,clearPending:pending,assets:structuredClone(roster),summary:committedDeploymentSummary(model.snapshot()),selection:flow?.snapshot()??null});
 const editable=()=>!disposed&&!pending&&model.snapshot().phase==='editing';
 function selectedRow(){const slot=flow?.snapshot().flow.slots.selected;const rows=model.snapshot().draft?.filter(r=>r.slotId===slot)??[];return rows.length===1?rows[0]:null;}
 function removeSelected(){if(!editable())return;const row=selectedRow();if(!row)return;model.edit(model.snapshot().draft.filter(r=>r.slotId!==row.slotId));status='fixture-removed';render();}
 function render(){const s=snapshot(),editing=editable();editor.hidden=editor.inert=!editing;const row=editing?selectedRow():null;remove.disabled=!row;occupied.textContent=JSON.stringify(row,null,2);begin.disabled=disposed||s.phase!=='closed';clear.disabled=leave.disabled=!editing;clearPrompt.hidden=disposed||!pending;confirmClear.disabled=cancelClear.disabled=clearPrompt.hidden;prompt.hidden=disposed||s.phase!=='prompt';[save,discard,keep].forEach(b=>b.disabled=prompt.hidden);for(const [node,value] of [[committed,s.committed],[draft,s.draft],[assetOutput,s.assets],[summary,s.summary],[diagnostic,{phase:s.phase,committed:s.committed,draft:s.draft,status:s.status,clearPending:s.clearPending}]])node.textContent=JSON.stringify(value,null,2);total.textContent=String(s.summary.total);characters.textContent=String(s.summary.characters);facilities.textContent=String(s.summary.facilities);}
 function accept(){if(!editable()||!flow)return;const s=flow.snapshot(),p=s.flow.picker,i=s.receipt;if(!p?.selected||!i||i.slotId!==p.slotId||i.unitId!==p.selected||i.kind!==p.kind)return;const next=lookup(model.snapshot().draft,i);if(next===null)status='unmapped';else{model.edit(next);status='fixture-applied'}render();}
 function start(){if(disposed||model.snapshot().phase!=='closed')return;flow=mountDeploymentConfirm(elements,slots,lists);confirm.addEventListener('click',accept);elements.buttons.forEach(b=>b.addEventListener('click',render));model.begin();status='idle';render();}
 function close(){confirm.removeEventListener('click',accept);elements.buttons.forEach(b=>b.removeEventListener('click',render));flow?.dispose();flow=null;receipt.textContent='null';status='idle';pending=false;}
 function resolve(choice){if(disposed||pending||model.snapshot().phase!=='prompt')return;model.resolve(choice);if(choice!=='continue')close();render();}
 function requestClear(){if(!editable())return;pending=true;render();}
 function resolveClear(yes){if(disposed||!pending)return;if(yes){model.edit([]);status='fixture-cleared'}pending=false;render();}
 // Native inert blocks pointer and focus; capture additionally blocks dispatched editor clicks while suspended.
 function guard(event){if(!editable()){event.stopImmediatePropagation();event.preventDefault();}}
 editor.addEventListener('click',guard,true);
 const bindings=[[begin,start],[leave,()=>{if(editable()){model.requestLeave();render()}}],[save,()=>resolve('save')],[discard,()=>resolve('discard')],[keep,()=>resolve('continue')],[remove,removeSelected],[clear,requestClear],[confirmClear,()=>resolveClear(true)],[cancelClear,()=>resolveClear(false)]];
 bindings.forEach(([b,h])=>b.addEventListener('click',h));receipt.textContent='null';render();
 return {snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));editor.removeEventListener('click',guard,true);close();render();}};
}
