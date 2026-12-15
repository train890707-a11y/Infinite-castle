// Interface 032/037: replace one occupied facility fixture slot with a supplied undeployed facility only with explicit eligibility.
import {deploymentDraft} from './deployment-draft.js';
export function suppliedFacilityReplace(rows,assets,slotId,unitId,legal){
 const draft=deploymentDraft(rows).snapshot().committed;
 if(typeof slotId!=='string'||!slotId||typeof unitId!=='string'||!unitId||typeof legal!=='boolean'||!Array.isArray(assets))throw new TypeError('invalid explicit replacement');
 const occupied=draft.filter(r=>r.slotId===slotId),incoming=assets.filter(r=>r&&r.id===unitId);
 if(occupied.length!==1||occupied[0].kind!=='facility'||incoming.length!==1||incoming[0].kind!=='facility'||draft.some(r=>r.kind==='facility'&&r.unitId===unitId)||!legal)return {applied:false,rows:draft};
 return {applied:true,rows:draft.map(r=>r.slotId===slotId?{slotId,unitId,kind:'facility'}:r)};
}
export function mountDeploymentFacilityReplace({begin,replace,leave,save,discard,keep,editor,prompt,output},initial,assets,authorization){
 const model=deploymentDraft(initial),roster=structuredClone(assets),auth=structuredClone(authorization);
 // This fixture supplies one fixed replacement and explicit eligibility; no real eligibility calculation.
 suppliedFacilityReplace(initial,roster,auth.slotId,auth.unitId,auth.legal);
 let disposed=false,status='idle';
 const snapshot=()=>({...model.snapshot(),assets:structuredClone(roster),status});
 function render(){const s=snapshot(),editing=!disposed&&s.phase==='editing',prompting=!disposed&&s.phase==='prompt';begin.disabled=disposed||s.phase!=='closed';editor.hidden=editor.inert=!editing;replace.disabled=!editing||status!=='idle';leave.disabled=!editing;prompt.hidden=!prompting;for(const b of [save,discard,keep])b.disabled=!prompting;output.textContent=JSON.stringify(s,null,2);}
 function run(){const s=model.snapshot();if(s.phase!=='editing')return;const r=suppliedFacilityReplace(s.draft,roster,auth.slotId,auth.unitId,auth.legal);if(r.applied)model.edit(r.rows);status=r.applied?'fixture-replaced':'fixture-rejected';}
 // Authorizations describe the initial occupants only. A second replacement is not inferred.
 const bindings=[[begin,()=>{if(model.snapshot().phase==='closed'){model.begin();status=JSON.stringify(model.snapshot().draft)===original?'idle':'fixture-unmapped';}}],[replace,()=>{if(status==='idle')run();}],[leave,()=>model.requestLeave()],[save,()=>model.resolve('save')],[discard,()=>model.resolve('discard')],[keep,()=>model.resolve('continue')]].map(([b,fn])=>[b,()=>{if(!disposed){fn();render();}}]);
 // After a committed replacement, the supplied authorization is no longer applicable.
 // Only allow the explicit original configuration; never reuse a stale result.
 const original=JSON.stringify(model.snapshot().committed);
 bindings.forEach(([b,h])=>b.addEventListener('click',h));render();
 return {snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,h])=>b.removeEventListener('click',h));render();}};
}
