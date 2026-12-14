// Interface 033/037: read-only draft deployment membership, not eligibility.
import {mountDeploymentNameSearch} from './deployment-name-search.js';
export function deploymentStatusMatches(ids,kind,draft,mode){
 if(!['all','deployed','undeployed'].includes(mode))throw new TypeError('invalid filter');
 if(!Array.isArray(ids)||!Array.isArray(draft))throw new TypeError('explicit arrays required');
 const deployed=new Set(draft.filter(r=>r.kind===kind).map(r=>r.unitId));
 return ids.filter(id=>mode==='all'||deployed.has(id)===(mode==='deployed'));
}
export function mountDeploymentStatusFilter(elements,slots,lists,initial,transitions,assets,catalogue){
 const {scope,search,statusFilter,statusOutput,grid,confirm,editor}=elements;
 const flow=mountDeploymentNameSearch(elements,slots,lists,initial,transitions,assets,catalogue);
 let active=null,disposed=false;statusFilter.value='all';
 function project(){const s=flow.snapshot(),p=s.flow.flow.selection?.flow.picker??null,editable=!disposed&&s.search.editable;
  const mode=statusFilter.value,visible=p?deploymentStatusMatches(s.search.visible,p.kind,s.flow.flow.draft??[],mode):[];
  return {mode,slotId:p?.slotId??null,kind:p?.kind??null,visible,editable};}
 function render(){const s=flow.snapshot(),p=s.flow.flow.selection?.flow.picker??null,slot=p?.slotId??null;if(slot!==active){active=slot;statusFilter.value='all';}
  const view=project();statusFilter.disabled=!view.editable;for(const b of grid.children)b.hidden=!view.visible.includes(b.dataset.unitId);
  confirm.disabled=!view.editable||!p?.selected||!view.visible.includes(p.selected);statusOutput.textContent=JSON.stringify(view,null,2);}
 function guard(e){const v=project(),p=flow.snapshot().flow.flow.selection?.flow.picker??null,t=e.target,b=Array.from(grid.children).find(n=>n===t||n.contains?.(t));
  if((t===confirm&&(!v.editable||!v.visible.includes(p?.selected)))||(b&&(!v.editable||!v.visible.includes(b.dataset.unitId)))){e.preventDefault();e.stopImmediatePropagation();}}
 function change(){if(project().editable)render();}
 scope.addEventListener('click',render);search.addEventListener('input',change);statusFilter.addEventListener('change',change);editor.addEventListener('click',guard,true);render();
 return {snapshot:()=>({flow:flow.snapshot(),status:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);search.removeEventListener('input',change);statusFilter.removeEventListener('change',change);editor.removeEventListener('click',guard,true);flow.dispose();render();}};
}
