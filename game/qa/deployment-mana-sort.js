// Interface 033: sort supplied manaCosts only; no mana cost calculation or eligibility.
import {mountDeploymentRoleFilter} from './deployment-role-filter.js';
function manaMap(rows){
 if(!Array.isArray(rows))throw new TypeError('explicit manaCosts required');
 const map=new Map();for(const r of rows){if(typeof r.id!=='string'||!r.id||map.has(r.id)||typeof r.manaCost!=='string'||! /^[1-9][0-9]*$/.test(r.manaCost))throw new TypeError('invalid supplied manaCost');map.set(r.id,BigInt(r.manaCost));}return map;
}
export function sortByMana(ids,manaCosts,mode){
 if(!Array.isArray(ids)||!['original','asc','desc'].includes(mode))throw new TypeError('invalid sort');
 const map=manaMap(manaCosts);if(ids.some(id=>!map.has(id)))throw new TypeError('missing supplied manaCost');
 return [...ids].sort((a,b)=>{if(mode==='original')return 0;const x=map.get(a),y=map.get(b);return x===y?0:(x<y?-1:1)*(mode==='asc'?1:-1);});
}
export function mountDeploymentManaSort(elements,slots,lists,initial,transitions,assets,catalogue,roles,manaCosts){
 const supplied=structuredClone(manaCosts),map=manaMap(supplied);for(const list of Object.values(lists))for(const u of list)if(!map.has(u.id))throw new TypeError('missing supplied manaCost');
 const {scope,search,statusFilter,roleFilter,manaSort,manaOutput,grid}=elements;
 const flow=mountDeploymentRoleFilter(elements,slots,lists,initial,transitions,assets,catalogue,roles);
 let active=null,disposed=false;manaSort.value='original';
 function project(){const s=flow.snapshot(),v=s.role,editable=!disposed&&s.flow.status.editable;return {mode:manaSort.value,slotId:v.slotId,kind:v.kind,visible:sortByMana(v.visible,supplied,manaSort.value),editable};}
 function render(){const s=flow.snapshot(),slot=s.role.slotId;if(slot!==active){active=slot;manaSort.value='original';}const v=project();manaSort.disabled=!v.editable;
  const p=s.flow.flow.flow.flow.selection?.flow.picker??null;
  const original=p?.units.filter(u=>u.kind===p.kind).map(u=>u.id)??[];
  const order=[...v.visible,...original.filter(id=>!v.visible.includes(id))];const nodes=Array.from(grid.children);
  const desired=order.map(id=>nodes.find(b=>b.dataset.unitId===id)).filter(Boolean);
  // Keep actual DOM order (keyboard order too), reuse buttons and their handlers.
  if(desired.some((b,i)=>b!==nodes[i]))for(const b of desired)grid.append(b);
  for(const b of nodes)b.textContent=p.units.find(u=>u.id===b.dataset.unitId).name+' · '+map.get(b.dataset.unitId).toString()+' MP';
  manaOutput.textContent=JSON.stringify(v,null,2);
 }
 function update(){if(project().editable)render();}
 scope.addEventListener('click',render);search.addEventListener('input',update);statusFilter.addEventListener('change',update);roleFilter.addEventListener('change',update);manaSort.addEventListener('change',update);render();
 return {snapshot:()=>({flow:flow.snapshot(),sort:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);search.removeEventListener('input',update);statusFilter.removeEventListener('change',update);roleFilter.removeEventListener('change',update);manaSort.removeEventListener('change',update);flow.dispose();render();}};
}
