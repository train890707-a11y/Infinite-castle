// Interface 037, technical 374: explicit synthetic configurations only.
// No legality, replacement, payment, persistence or battle integration.
function copy(rows){
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.slotId!=='string'||!r.slotId||typeof r.unitId!=='string'||!r.unitId||!['character','facility'].includes(r.kind)))throw new TypeError('invalid supplied fixture configuration');
 return rows.map(({slotId,unitId,kind})=>({slotId,unitId,kind}));
}
export function deploymentDraft(initial){
 let committed=copy(initial),draft=null,phase='closed';
 const snapshot=()=>({phase,committed:copy(committed),draft:draft===null?null:copy(draft)});
 return {snapshot,begin(){if(phase==='closed'){draft=copy(committed);phase='editing'}return snapshot()},
  edit(rows){if(phase==='editing')draft=copy(rows);return snapshot()},
  requestLeave(){if(phase==='editing')phase='prompt';return snapshot()},
  resolve(choice){if(phase==='prompt'){
   if(choice==='continue')phase='editing';
   else if(choice==='save'||choice==='discard'){if(choice==='save')committed=copy(draft);draft=null;phase='closed'}
   else throw new TypeError('invalid fixture leave choice');
  }return snapshot()}};
}
export function mountDeploymentDraft({begin,edits,leave,save,discard,keep,prompt,committed,draft,output},initial,examples){
 const model=deploymentDraft(initial),supplied=examples.map(copy);if(edits.length!==supplied.length)throw new TypeError('fixture buttons mismatch');
 let disposed=false;
 const render=()=>{const s=model.snapshot();begin.disabled=disposed||s.phase!=='closed';edits.forEach(b=>b.disabled=disposed||s.phase!=='editing');leave.disabled=disposed||s.phase!=='editing';prompt.hidden=s.phase!=='prompt'||disposed;[save,discard,keep].forEach(b=>b.disabled=disposed||s.phase!=='prompt');committed.textContent=JSON.stringify(s.committed,null,2);draft.textContent=JSON.stringify(s.draft,null,2);output.textContent=JSON.stringify(s,null,2)};
 const bindings=[[begin,()=>model.begin()],...edits.map((b,i)=>[b,()=>model.edit(supplied[i])]),[leave,()=>model.requestLeave()],[save,()=>model.resolve('save')],[discard,()=>model.resolve('discard')],[keep,()=>model.resolve('continue')]].map(([b,fn])=>[b,()=>{if(!disposed){fn();render()}}]);
 bindings.forEach(([b,h])=>b.addEventListener('click',h));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));render()}};
}
