// Interface 033: explicit synthetic position tags only, never placement eligibility.
import {mountDeploymentRoleFilter} from './deployment-role-filter.js';
export const POSITIONS=Object.freeze(['核心','後衛','前衛']);
function positionMap(rows){
 if(!Array.isArray(rows))throw new TypeError('explicit positions required');
 const map=new Map();for(const r of rows){if(!r||typeof r.id!=='string'||!r.id||map.has(r.id)||!Array.isArray(r.positions)||!r.positions.length||r.positions.some(p=>!POSITIONS.includes(p))||new Set(r.positions).size!==r.positions.length)throw new TypeError('invalid supplied positions');map.set(r.id,new Set(r.positions));}return map;
}
export function positionMatches(ids,positions,mode){
 if(!Array.isArray(ids)||!['all',...POSITIONS].includes(mode))throw new TypeError('invalid position filter');
 const map=positionMap(positions);if(ids.some(id=>!map.has(id)))throw new TypeError('missing supplied positions');return ids.filter(id=>mode==='all'||map.get(id).has(mode));
}
export function mountDeploymentPositionFilter(elements,slots,lists,initial,transitions,assets,catalogue,roles,positions){
 const supplied=structuredClone(positions),map=positionMap(supplied);for(const list of Object.values(lists))for(const u of list)if(!map.has(u.id))throw new TypeError('missing supplied positions');
 const {scope,search,statusFilter,roleFilter,positionFilter,positionOutput,grid,confirm,editor}=elements;
 const flow=mountDeploymentRoleFilter(elements,slots,lists,initial,transitions,assets,catalogue,roles);
 let active=null,disposed=false;positionFilter.value='all';
 function project(){const s=flow.snapshot(),v=s.role;return {mode:positionFilter.value,slotId:v.slotId,kind:v.kind,visible:positionMatches(v.visible,supplied,positionFilter.value),editable:!disposed&&s.flow.status.editable};}
 function render(){const s=flow.snapshot(),slot=s.role.slotId;if(slot!==active){active=slot;positionFilter.value='all';}const v=project(),p=s.flow.flow.flow.flow.selection?.flow.picker??null;positionFilter.disabled=!v.editable;for(const b of grid.children)b.hidden=!v.visible.includes(b.dataset.unitId);confirm.disabled=!v.editable||!p?.selected||!v.visible.includes(p.selected);positionOutput.textContent=JSON.stringify(v,null,2);}
 function guard(e){const v=project(),p=flow.snapshot().flow.flow.flow.flow.selection?.flow.picker??null,t=e.target,b=Array.from(grid.children).find(n=>n===t||n.contains?.(t));if((t===confirm&&(!v.editable||!v.visible.includes(p?.selected)))||(b&&(!v.editable||!v.visible.includes(b.dataset.unitId)))){e.preventDefault();e.stopImmediatePropagation();}}
 function update(){if(project().editable)render();}
 scope.addEventListener('click',render);search.addEventListener('input',update);statusFilter.addEventListener('change',update);roleFilter.addEventListener('change',update);positionFilter.addEventListener('change',update);editor.addEventListener('click',guard,true);render();
 return {snapshot:()=>({flow:flow.snapshot(),position:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);search.removeEventListener('input',update);statusFilter.removeEventListener('change',update);roleFilter.removeEventListener('change',update);positionFilter.removeEventListener('change',update);editor.removeEventListener('click',guard,true);flow.dispose();render();}};
}
