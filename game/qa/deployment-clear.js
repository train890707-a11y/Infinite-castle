// Interface 037/039, technical 374: clear only synthetic draft, never assets.
import {deploymentDraft} from './deployment-draft.js';
import {committedDeploymentSummary} from './deployment-committed-view.js';
export function deploymentClear(initial,assets){
 const model=deploymentDraft(initial),roster=structuredClone(assets);
 let pending=false;
 const snapshot=()=>({...model.snapshot(),clearPending:pending,assets:structuredClone(roster),summary:committedDeploymentSummary(model.snapshot())});
 return {snapshot,begin(){if(!pending)model.begin();return snapshot()},requestClear(){if(model.snapshot().phase==='editing')pending=true;return snapshot()},resolveClear(yes){if(pending){if(typeof yes!=='boolean')throw new TypeError('explicit fixture choice required');if(yes)model.edit([]);pending=false}return snapshot()},requestLeave(){if(!pending)model.requestLeave();return snapshot()},resolveLeave(choice){if(!pending)model.resolve(choice);return snapshot()}};
}
export function mountDeploymentClear(elements,initial,assets){
 const {begin,clear,clearPrompt,confirmClear,cancelClear,leave,leavePrompt,save,discard,keep,committed,draft,assetOutput,summary,diagnostic}=elements;
 const model=deploymentClear(initial,assets);let disposed=false;
 function render(){const s=model.snapshot(),editing=s.phase==='editing'&&!s.clearPending,leaving=s.phase==='prompt';begin.disabled=disposed||s.phase!=='closed';clear.disabled=leave.disabled=disposed||!editing;clearPrompt.hidden=disposed||!s.clearPending;confirmClear.disabled=cancelClear.disabled=clearPrompt.hidden;leavePrompt.hidden=disposed||!leaving;[save,discard,keep].forEach(b=>b.disabled=leavePrompt.hidden);for(const [n,v] of [[committed,s.committed],[draft,s.draft],[assetOutput,s.assets],[summary,s.summary],[diagnostic,s]])n.textContent=JSON.stringify(v,null,2)}
 const bindings=[[begin,()=>model.begin()],[clear,()=>model.requestClear()],[confirmClear,()=>model.resolveClear(true)],[cancelClear,()=>model.resolveClear(false)],[leave,()=>model.requestLeave()],[save,()=>model.resolveLeave('save')],[discard,()=>model.resolveLeave('discard')],[keep,()=>model.resolveLeave('continue')]].map(([b,fn])=>[b,()=>{if(!disposed){fn();render()}}]);bindings.forEach(([b,h])=>b.addEventListener('click',h));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));render()}};
}
