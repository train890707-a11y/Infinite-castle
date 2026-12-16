// Interface 037/133 and character skill decision 16: supplied target options only.
// One in-memory draft for two explicit layouts of the same synthetic units and their targets.
import {deploymentDraft} from './deployment-draft.js';
export const TARGETS=Object.freeze(['最接近據點','目前生命最高','目前生命最低','Boss優先','最接近自身']);
const clone=structuredClone;
export function deploymentTargetTactics(layouts,options,initialTargets){
 if(!Array.isArray(layouts)||layouts.length!==2||!Array.isArray(options)||!options.length||!Array.isArray(initialTargets))throw new TypeError('invalid supplied tactics fixture');
 const units=new Map();
 for(const r of options){if(!r||typeof r.id!=='string'||!r.id||units.has(r.id)||typeof r.name!=='string'||!r.name||!Array.isArray(r.allowed)||!r.allowed.length||r.allowed.some(x=>!TARGETS.includes(x))||new Set(r.allowed).size!==r.allowed.length)throw new TypeError('invalid supplied target options');units.set(r.id,clone(r));}
 const supplied=layouts.map(rows=>{
  const copy=deploymentDraft(rows).snapshot().committed;
  if(copy.length!==units.size||new Set(copy.map(r=>r.slotId)).size!==copy.length||new Set(copy.map(r=>r.unitId)).size!==copy.length||copy.some(r=>!units.has(r.unitId)))throw new TypeError('layout must cover the same supplied units');
  return copy;
 });
 const kinds=new Map(supplied[0].map(r=>[r.unitId,r.kind]));
 if(supplied[1].some(r=>kinds.get(r.unitId)!==r.kind))throw new TypeError('fixture unit kind mismatch');
 const targets=new Map();
 for(const r of initialTargets){if(!r||targets.has(r.id)||!units.get(r.id)?.allowed.includes(r.target))throw new TypeError('invalid supplied initial target');targets.set(r.id,r.target);}
 if(targets.size!==units.size)throw new TypeError('missing supplied initial target');
 const optionRows=[...units.values()];
 let committed={layout:0,deployment:clone(supplied[0]),targets:optionRows.map(r=>({id:r.id,target:targets.get(r.id)}))},draft=null,phase='closed',view=null;
 const snapshot=()=>clone({phase,view,committed,draft,options:optionRows});
 return {snapshot,
  begin(){if(phase==='closed'){draft=clone(committed);phase='editing';view=null;}return snapshot();},
  layout(index){if(phase==='editing'&&Number.isInteger(index)&&index>=0&&index<supplied.length){draft.layout=index;draft.deployment=clone(supplied[index]);}return snapshot();},
  open(id=null){if(phase==='editing'&&(id===null||units.has(id)))view={unitId:id};return snapshot();},
  close(){if(phase==='editing')view=null;return snapshot();},
  setTarget(id,target){if(phase==='editing'&&view&&(view.unitId===null||view.unitId===id)&&units.get(id)?.allowed.includes(target)){draft.targets=draft.targets.map(r=>r.id===id?{id,target}:r);}return snapshot();},
  requestLeave(){if(phase==='editing')phase='prompt';return snapshot();},
  resolve(choice){if(phase==='prompt'){
   if(choice==='continue')phase='editing';
   else if(choice==='save'||choice==='discard'){if(choice==='save')committed=clone(draft);draft=null;view=null;phase='closed';}
   else throw new TypeError('invalid fixture leave choice');
  }return snapshot();}
 };
}
export function mountDeploymentTargetTactics(elements,layouts,options,initialTargets){
 const {begin,layoutButtons,team,shortcuts,panel,rows,selects,close,editor,leave,prompt,save,discard,keep,committed,draft,output,heading}=elements;
 const model=deploymentTargetTactics(layouts,options,initialTargets),supplied=model.snapshot().options;
 if(layoutButtons.length!==2||[shortcuts,rows,selects].some(r=>r.length!==supplied.length))throw new TypeError('fixture controls mismatch');
 let disposed=false;
 function render(){
  const s=model.snapshot(),editing=!disposed&&s.phase==='editing',prompting=!disposed&&s.phase==='prompt',opened=editing&&s.view!==null;
  begin.disabled=disposed||s.phase!=='closed';editor.hidden=editor.inert=!editing;prompt.hidden=prompt.inert=!prompting;leave.disabled=!editing;team.disabled=!editing;
  layoutButtons.forEach((b,i)=>{b.disabled=!editing;b.setAttribute('aria-pressed',String(s.draft?.layout===i));});
  panel.hidden=panel.inert=!opened;close.disabled=!opened;
  heading.textContent=!opened?'':s.view.unitId===null?'全隊攻擊目標':supplied.find(r=>r.id===s.view.unitId).name+'：攻擊目標';
  supplied.forEach((r,i)=>{
   const show=opened&&(s.view.unitId===null||s.view.unitId===r.id);
   shortcuts[i].disabled=!editing;rows[i].hidden=rows[i].inert=!show;selects[i].disabled=!show;
   selects[i].value=(s.draft??s.committed).targets.find(t=>t.id===r.id).target;
  });
  [save,discard,keep].forEach(b=>b.disabled=!prompting);
  committed.textContent=JSON.stringify(s.committed,null,2);draft.textContent=JSON.stringify(s.draft,null,2);output.textContent=JSON.stringify(s,null,2);
 }
 const bindings=[[begin,'click',()=>model.begin()],[team,'click',()=>model.open()],...shortcuts.map((b,i)=>[b,'click',()=>model.open(supplied[i].id)]),...layoutButtons.map((b,i)=>[b,'click',()=>model.layout(i)]),...selects.map((b,i)=>[b,'change',()=>model.setTarget(supplied[i].id,b.value)]),[close,'click',()=>model.close()],[leave,'click',()=>model.requestLeave()],[save,'click',()=>model.resolve('save')],[discard,'click',()=>model.resolve('discard')],[keep,'click',()=>model.resolve('continue')]].map(([b,event,fn])=>[b,event,()=>{if(!disposed){fn();render();}}]);
 bindings.forEach(([b,event,h])=>b.addEventListener(event,h));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,event,h])=>b.removeEventListener(event,h));render();}};
}
