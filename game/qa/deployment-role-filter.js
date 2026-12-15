// Interface 033; character design 01/02; supplied primary roles only, not eligibility.
import {mountDeploymentStatusFilter} from './deployment-status-filter.js';
export const PRIMARY_ROLES=Object.freeze(['輸出型','防禦型','控制型','治療型','輔助型','召喚型','經濟型']);
function roleMap(rows){
 if(!Array.isArray(rows))throw new TypeError('explicit roles required');
 const map=new Map();for(const r of rows){if(typeof r.id!=='string'||!r.id||!PRIMARY_ROLES.includes(r.role)||map.has(r.id))throw new TypeError('invalid supplied role');map.set(r.id,r.role);}return map;
}
export function primaryRoleMatches(ids,kind,roles,mode){
 if(!Array.isArray(ids)||!['all',...PRIMARY_ROLES].includes(mode))throw new TypeError('invalid role filter');
 const map=roleMap(roles);return ids.filter(id=>kind!=='character'||mode==='all'||map.get(id)===mode);
}
export function mountDeploymentRoleFilter(elements,slots,lists,initial,transitions,assets,catalogue,roles){
 const supplied=structuredClone(roles);roleMap(supplied);
 const {scope,search,statusFilter,roleFilter,roleOutput,grid,confirm,editor}=elements;
 const flow=mountDeploymentStatusFilter(elements,slots,lists,initial,transitions,assets,catalogue);
 let active=null,disposed=false;roleFilter.value='all';
 function project(){const s=flow.snapshot(),v=s.status,kind=v.kind,editable=!disposed&&v.editable&&kind==='character';return {mode:roleFilter.value,slotId:v.slotId,kind,visible:primaryRoleMatches(v.visible,kind,supplied,roleFilter.value),editable};}
 function render(){const s=flow.snapshot(),slot=s.status.slotId;if(slot!==active){active=slot;roleFilter.value='all';}const v=project(),p=s.flow.flow.flow.selection?.flow.picker??null;
  roleFilter.disabled=!v.editable;for(const b of grid.children)b.hidden=!v.visible.includes(b.dataset.unitId);
  confirm.disabled=disposed||!s.status.editable||!p?.selected||!v.visible.includes(p.selected);roleOutput.textContent=JSON.stringify(v,null,2);}
 function guard(e){const s=flow.snapshot(),v=project(),p=s.flow.flow.flow.selection?.flow.picker??null,t=e.target,b=Array.from(grid.children).find(n=>n===t||n.contains?.(t));if((t===confirm&&(!s.status.editable||disposed||!v.visible.includes(p?.selected)))||(b&&(disposed||!s.status.editable||!v.visible.includes(b.dataset.unitId)))){e.preventDefault();e.stopImmediatePropagation();}}
 function update(){if(flow.snapshot().status.editable&&!disposed)render();}
 function roleChange(){if(project().editable)render();}
 scope.addEventListener('click',render);search.addEventListener('input',update);statusFilter.addEventListener('change',update);roleFilter.addEventListener('change',roleChange);editor.addEventListener('click',guard,true);render();
 return {snapshot:()=>({flow:flow.snapshot(),role:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);search.removeEventListener('input',update);statusFilter.removeEventListener('change',update);roleFilter.removeEventListener('change',roleChange);editor.removeEventListener('click',guard,true);flow.dispose();render();}};
}
