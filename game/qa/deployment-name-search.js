// Interface 033: view-only name filtering; no eligibility or configuration changes.
import {mountDeploymentOccupiedDetail} from './deployment-occupied-detail.js';
export function nameMatches(units,kind,query){
 if(typeof query!=='string')throw new TypeError('query must be text');
 const needle=query.trim().toLowerCase();
 return units.filter(u=>u.kind===kind&&u.name.toLowerCase().includes(needle)).map(u=>u.id);
}
export function mountDeploymentNameSearch(elements,slots,lists,initial,transitions,assets,catalogue){
 const {scope,search,searchOutput,grid,confirm,editor,pickerRegion}=elements;
 const flow=mountDeploymentOccupiedDetail(elements,slots,lists,initial,transitions,assets,catalogue);
 let active=null,disposed=false;
 function state(){const s=flow.snapshot().flow,p=s.selection?.flow.picker??null;return {p,editable:!disposed&&s.phase==='editing'&&!s.clearPending&&p!==null};}
 function projection(){const {p,editable}=state(),query=search.value;return {query,slotId:p?.slotId??null,kind:p?.kind??null,visible:p?nameMatches(p.units,p.kind,query):[],editable};}
 function render(){const {p,editable}=state();if(p?.slotId!==active){active=p?.slotId??null;search.value='';}const s=projection();search.disabled=!editable;
  for(const b of grid.children)b.hidden=!s.visible.includes(b.dataset.unitId);
  confirm.disabled=!editable||!p.selected||!s.visible.includes(p.selected);
  searchOutput.textContent=JSON.stringify(s,null,2);
 }
 function guard(event){const {p,editable}=state();const target=event.target;if(target===confirm&&(!editable||!nameMatches(p.units,p.kind,search.value).includes(p.selected))){event.preventDefault();event.stopImmediatePropagation();return;}const b=Array.from(grid.children).find(n=>n===target||n.contains?.(target));if(b&&(!editable||b.hidden)){event.preventDefault();event.stopImmediatePropagation();}}
 function input(){if(!state().editable)return;render();}
 scope.addEventListener('click',render);search.addEventListener('input',input);editor.addEventListener('click',guard,true);render();
 return {snapshot:()=>({flow:flow.snapshot(),search:projection()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);search.removeEventListener('input',input);editor.removeEventListener('click',guard,true);flow.dispose();render();}};
}
