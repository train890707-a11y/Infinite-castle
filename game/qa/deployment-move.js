// Interface 032/037: move one occupied fixture slot to an empty slot only with supplied eligibility.
import {deploymentDraft} from './deployment-draft.js';
export function suppliedMove(rows,from,to,legal){
 const draft=deploymentDraft(rows).snapshot().committed;
 if(typeof from!=='string'||typeof to!=='string'||!from||!to||from===to||typeof legal!=='boolean')throw new TypeError('invalid explicit move');
 const a=draft.filter(r=>r.slotId===from),b=draft.filter(r=>r.slotId===to);
 if(a.length!==1||b.length!==0||!legal)return {applied:false,rows:draft};
 return {applied:true,rows:draft.map(r=>r.slotId===from?{...r,slotId:to}:r)};
}
export function mountDeploymentMove({begin,move,leave,save,discard,keep,editor,prompt,output},initial,assets,authorization){
 const model=deploymentDraft(initial),roster=structuredClone(assets),auth=structuredClone(authorization);
 // This fixture supplies one fixed move and explicit eligibility; no real eligibility calculation.
 suppliedMove(initial,auth.from,auth.to,auth.legal);
 let disposed=false,status='idle';
 const snapshot=()=>({...model.snapshot(),assets:structuredClone(roster),status});
 function render(){const s=snapshot(),editing=!disposed&&s.phase==='editing',prompting=!disposed&&s.phase==='prompt';begin.disabled=disposed||s.phase!=='closed';editor.hidden=editor.inert=!editing;move.disabled=!editing||status!=='idle';leave.disabled=!editing;prompt.hidden=!prompting;for(const b of [save,discard,keep])b.disabled=!prompting;output.textContent=JSON.stringify(s,null,2);}
 function run(){const s=model.snapshot();if(s.phase!=='editing')return;const r=suppliedMove(s.draft,auth.from,auth.to,auth.legal);if(r.applied)model.edit(r.rows);status=r.applied?'fixture-moved':'fixture-rejected';}
 // Authorizations describe the initial occupants only. A second move is not inferred.
 const bindings=[[begin,()=>{if(model.snapshot().phase==='closed'){model.begin();status=JSON.stringify(model.snapshot().draft)===original?'idle':'fixture-unmapped';}}],[move,()=>{if(status==='idle')run();}],[leave,()=>model.requestLeave()],[save,()=>model.resolve('save')],[discard,()=>model.resolve('discard')],[keep,()=>model.resolve('continue')]].map(([b,fn])=>[b,()=>{if(!disposed){fn();render();}}]);
 // After a committed move, the supplied authorization is no longer applicable.
 // Only allow the explicit original configuration; never reuse a stale result.
 const original=JSON.stringify(model.snapshot().committed);
 bindings.forEach(([b,h])=>b.addEventListener('click',h));render();
 return {snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));render();}};
}
