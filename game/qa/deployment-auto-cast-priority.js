// Interface 037/040/133: explicit legal synthetic priority lists, not a casting scheduler.
import {deploymentAutoCastTactics} from './deployment-auto-cast-tactics.js';
export function deploymentAutoCastPriority(layouts,options,targets,switches,legalOrders,initialOrder){
 const model=deploymentAutoCastTactics(layouts,options,targets,switches),ids=model.snapshot().options.map(r=>r.id);
 const valid=a=>Array.isArray(a)&&a.length===ids.length&&new Set(a).size===ids.length&&a.every(id=>ids.includes(id));
 if(!Array.isArray(legalOrders)||!legalOrders.length||legalOrders.some(a=>!valid(a))||new Set(legalOrders.map(a=>JSON.stringify(a))).size!==legalOrders.length||!valid(initialOrder)||!legalOrders.some(a=>JSON.stringify(a)===JSON.stringify(initialOrder)))throw new TypeError('explicit legal priority orders required');
 const orders=structuredClone(legalOrders);let committed=structuredClone(initialOrder),draft=null;
 function snapshot(){const s=model.snapshot();return {...s,legalOrders:structuredClone(orders),committed:{...s.committed,priority:structuredClone(committed)},draft:s.draft===null?null:{...s.draft,priority:structuredClone(draft)}};}
 return {snapshot,
  begin(){if(model.snapshot().phase==='closed'){model.begin();draft=structuredClone(committed);}return snapshot();},
  layout(i){model.layout(i);return snapshot();},open(id=null){model.open(id);return snapshot();},close(){model.close();return snapshot();},setTarget(id,v){model.setTarget(id,v);return snapshot();},setEnabled(id,v){model.setEnabled(id,v);return snapshot();},
  setPriority(id,index){const s=model.snapshot();if(s.phase==='editing'&&s.view&&(s.view.unitId===null||s.view.unitId===id)&&ids.includes(id)&&Number.isInteger(index)&&index>=0&&index<orders.length){draft=structuredClone(orders[index]);}return snapshot();},
  requestLeave(){model.requestLeave();return snapshot();},resolve(choice){const before=model.snapshot().phase;model.resolve(choice);if(before==='prompt'&&model.snapshot().phase==='closed'){if(choice==='save')committed=structuredClone(draft);draft=null;}return snapshot();}
 };
}
export function mountDeploymentAutoCastPriority(elements,layouts,options,initialTargets,initialSwitches,legalOrders,initialOrder){
 const {begin,layoutButtons,team,shortcuts,panel,rows,selects,switches,priorities,close,editor,leave,prompt,save,discard,keep,committed,draft,output,heading}=elements;
 const model=deploymentAutoCastPriority(layouts,options,initialTargets,initialSwitches,legalOrders,initialOrder),supplied=model.snapshot().options;
 if(layoutButtons.length!==2||[shortcuts,rows,selects,switches,priorities].some(r=>r.length!==supplied.length))throw new TypeError('fixture controls mismatch');
 let disposed=false;
 function render(){
  const s=model.snapshot(),editing=!disposed&&s.phase==='editing',prompting=!disposed&&s.phase==='prompt',opened=editing&&s.view!==null;
  begin.disabled=disposed||s.phase!=='closed';editor.hidden=editor.inert=!editing;prompt.hidden=prompt.inert=!prompting;leave.disabled=!editing;team.disabled=!editing;
  layoutButtons.forEach((b,i)=>{b.disabled=!editing;b.setAttribute('aria-pressed',String(s.draft?.layout===i));});
  panel.hidden=panel.inert=!opened;close.disabled=!opened;
  heading.textContent=!opened?'':s.view.unitId===null?'全隊戰術設定':supplied.find(r=>r.id===s.view.unitId).name+'：戰術設定';
  supplied.forEach((r,i)=>{
   const show=opened&&(s.view.unitId===null||s.view.unitId===r.id);
   shortcuts[i].disabled=!editing;rows[i].hidden=rows[i].inert=!show;selects[i].disabled=!show;switches[i].disabled=!show;priorities[i].disabled=!show;
   priorities[i].value=String(s.legalOrders.findIndex(a=>JSON.stringify(a)===JSON.stringify((s.draft??s.committed).priority)));
   switches[i].checked=(s.draft??s.committed).autoCast.find(t=>t.id===r.id).enabled;
   selects[i].value=(s.draft??s.committed).targets.find(t=>t.id===r.id).target;
  });
  [save,discard,keep].forEach(b=>b.disabled=!prompting);
  committed.textContent=JSON.stringify(s.committed,null,2);draft.textContent=JSON.stringify(s.draft,null,2);output.textContent=JSON.stringify(s,null,2);
 }
 const bindings=[[begin,'click',()=>model.begin()],[team,'click',()=>model.open()],...shortcuts.map((b,i)=>[b,'click',()=>model.open(supplied[i].id)]),...layoutButtons.map((b,i)=>[b,'click',()=>model.layout(i)]),...selects.map((b,i)=>[b,'change',()=>model.setTarget(supplied[i].id,b.value)]),...switches.map((b,i)=>[b,'change',()=>model.setEnabled(supplied[i].id,b.checked)]),...priorities.map((b,i)=>[b,'change',()=>{if(/^(0|[1-9][0-9]*)$/.test(b.value))model.setPriority(supplied[i].id,Number(b.value));}]),[close,'click',()=>model.close()],[leave,'click',()=>model.requestLeave()],[save,'click',()=>model.resolve('save')],[discard,'click',()=>model.resolve('discard')],[keep,'click',()=>model.resolve('continue')]].map(([b,event,fn])=>[b,event,()=>{if(!disposed){fn();render();}}]);
 bindings.forEach(([b,event,h])=>b.addEventListener(event,h));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;bindings.forEach(([b,event,h])=>b.removeEventListener(event,h));render();}};
}
