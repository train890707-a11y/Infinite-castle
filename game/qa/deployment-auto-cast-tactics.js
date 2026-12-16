// Interface 037/040/133: explicit auto-cast switches, sharing the target/deployment transaction.
// No priority editing, purchase, skill execution or actual eligibility calculation.
import {deploymentTargetTactics} from './deployment-target-tactics.js';
export function deploymentAutoCastTactics(layouts,options,initialTargets,initialSwitches){
 const model=deploymentTargetTactics(layouts,options,initialTargets), ids=model.snapshot().options.map(r=>r.id);
 if(!Array.isArray(initialSwitches)||initialSwitches.length!==ids.length)throw new TypeError('explicit switches required');
 const map=new Map();for(const r of initialSwitches){if(!r||!ids.includes(r.id)||map.has(r.id)||typeof r.enabled!=='boolean')throw new TypeError('invalid supplied switch');map.set(r.id,r.enabled);}
 let committed=ids.map(id=>({id,enabled:map.get(id)})),draft=null;
 function snapshot(){const s=model.snapshot();return {...s,committed:{...s.committed,autoCast:structuredClone(committed)},draft:s.draft===null?null:{...s.draft,autoCast:structuredClone(draft)}};}
 return {snapshot,
  begin(){if(model.snapshot().phase==='closed'){model.begin();draft=structuredClone(committed);}return snapshot();},
  layout(i){model.layout(i);return snapshot();},open(id=null){model.open(id);return snapshot();},close(){model.close();return snapshot();},setTarget(id,value){model.setTarget(id,value);return snapshot();},
  setEnabled(id,enabled){const s=model.snapshot();if(s.phase==='editing'&&s.view&&(s.view.unitId===null||s.view.unitId===id)&&ids.includes(id)&&typeof enabled==='boolean')draft=draft.map(r=>r.id===id?{id,enabled}:r);return snapshot();},
  requestLeave(){model.requestLeave();return snapshot();},
  resolve(choice){const before=model.snapshot().phase;model.resolve(choice);if(before==='prompt'&&model.snapshot().phase==='closed'){if(choice==='save')committed=structuredClone(draft);draft=null;}return snapshot();}
 };
}
export function mountDeploymentAutoCastTactics(elements,layouts,options,initialTargets,initialSwitches){
 const {begin,layoutButtons,team,shortcuts,panel,rows,selects,switches,close,editor,leave,prompt,save,discard,keep,committed,draft,output,heading}=elements;
 const model=deploymentAutoCastTactics(layouts,options,initialTargets,initialSwitches),supplied=model.snapshot().options;
 if(layoutButtons.length!==2||[shortcuts,rows,selects,switches].some(r=>r.length!==supplied.length))throw new TypeError('fixture controls mismatch');
 let disposed=false;
 function render(){
  const s=model.snapshot(),editing=!disposed&&s.phase==='editing',prompting=!disposed&&s.phase==='prompt',opened=editing&&s.view!==null;
  begin.disabled=disposed||s.phase!=='closed';editor.hidden=editor.inert=!editing;prompt.hidden=prompt.inert=!prompting;leave.disabled=!editing;team.disabled=!editing;
  layoutButtons.forEach((b,i)=>{b.disabled=!editing;b.setAttribute('aria-pressed',String(s.draft?.layout===i));});
  panel.hidden=panel.inert=!opened;close.disabled=!opened;
  heading.textContent=!opened?'':s.view.unitId===null?'全隊戰術設定':supplied.find(r=>r.id===s.view.unitId).name+'：戰術設定';
  supplied.forEach((r,i)=>{
   const show=opened&&(s.view.unitId===null||s.view.unitId===r.id);
   shortcuts[i].disabled=!editing;rows[i].hidden=rows[i].inert=!show;selects[i].disabled=!show;switches[i].disabled=!show;
   switches[i].checked=(s.draft??s.committed).autoCast.find(t=>t.id===r.id).enabled;
   selects[i].value=(s.draft??s.committed).targets.find(t=>t.id===r.id).target;
  });
  [save,discard,keep].forEach(b=>b.disabled=!prompting);
  committed.textContent=JSON.stringify(s.committed,null,2);draft.textContent=JSON.stringify(s.draft,null,2);output.textContent=JSON.stringify(s,null,2);
 }
 const bindings=[[begin,'click',()=>model.begin()],[team,'click',()=>model.open()],...shortcuts.map((b,i)=>[b,'click',()=>model.open(supplied[i].id)]),...layoutButtons.map((b,i)=>[b,'click',()=>model.layout(i)]),...selects.map((b,i)=>[b,'change',()=>model.setTarget(supplied[i].id,b.value)]),...switches.map((b,i)=>[b,'change',()=>model.setEnabled(supplied[i].id,b.checked)]),[close,'click',()=>model.close()],[leave,'click',()=>model.requestLeave()],[save,'click',()=>model.resolve('save')],[discard,'click',()=>model.resolve('discard')],[keep,'click',()=>model.resolve('continue')]].map(([b,event,fn])=>[b,event,()=>{if(!disposed){fn();render();}}]);
 bindings.forEach(([b,event,h])=>b.addEventListener(event,h));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,event,h])=>b.removeEventListener(event,h));render();}};
}
