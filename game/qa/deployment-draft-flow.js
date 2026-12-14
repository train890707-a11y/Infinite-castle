// Interface 030/031/037, technical 374. Explicit fixture transitions only.
import {mountDeploymentConfirm} from './deployment-confirm.js';
import {deploymentDraft} from './deployment-draft.js';
const copy=rows=>deploymentDraft(rows).snapshot().committed;
const key=(before,intent)=>JSON.stringify([before,intent]);
export function suppliedTransitions(rows){
 const map=new Map();
 for(const {before,intent,after} of rows){
  const i=copy([intent])[0],k=key(copy(before),i);
  if(map.has(k))throw new TypeError('duplicate fixture transition');
  map.set(k,copy(after));
 }
 return (draft,intent)=>{if(!intent)return null;const next=map.get(key(copy(draft),copy([intent])[0]));return next===undefined?null:copy(next)};
}
export function mountDeploymentDraftFlow(elements,slots,lists,initial,transitions){
 const {begin,leave,save,discard,keep,prompt,editor,committed,draft,diagnostic,confirm,receipt}=elements;
 const model=deploymentDraft(initial),lookup=suppliedTransitions(transitions);
 let flow=null,disposed=false,status='idle';
 function render(){const s=model.snapshot();const editing=s.phase==='editing';editor.hidden=!editing||disposed;editor.inert=!editing||disposed;begin.disabled=disposed||s.phase!=='closed';leave.disabled=disposed||!editing;prompt.hidden=disposed||s.phase!=='prompt';[save,discard,keep].forEach(b=>b.disabled=prompt.hidden);committed.textContent=JSON.stringify(s.committed,null,2);draft.textContent=JSON.stringify(s.draft,null,2);diagnostic.textContent=JSON.stringify({...s,status},null,2);}
 function accept(){if(disposed||model.snapshot().phase!=='editing'||!flow)return;const {picker}=flow.snapshot().flow;if(!picker?.selected)return;const intent=flow.snapshot().receipt;if(!intent||intent.slotId!==picker.slotId||intent.unitId!==picker.selected||intent.kind!==picker.kind)return;const next=lookup(model.snapshot().draft,intent);if(next===null){status='unmapped';}else{model.edit(next);status='fixture-applied';}render();}
 function start(){if(model.snapshot().phase!=='closed'||disposed)return;flow=mountDeploymentConfirm(elements,slots,lists);confirm.addEventListener('click',accept);model.begin();status='idle';render();}
 function close(){confirm.removeEventListener('click',accept);flow?.dispose();flow=null;receipt.textContent='null';status='idle';}
 function resolve(choice){if(model.snapshot().phase!=='prompt')return;model.resolve(choice);if(choice!=='continue')close();render();}
 const bindings=[[begin,start],[leave,()=>{model.requestLeave();render()}],[save,()=>resolve('save')],[discard,()=>resolve('discard')],[keep,()=>resolve('continue')]];
 bindings.forEach(([b,h])=>b.addEventListener('click',h));receipt.textContent='null';render();
 return {snapshot:()=>({...model.snapshot(),status,selection:flow?.snapshot()??null}),dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));close();render();}};
}
