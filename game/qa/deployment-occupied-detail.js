// Interface 032/037, technical 374: read-only supplied details for occupied draft row.
import {mountDeploymentSlotRemove} from './deployment-slot-remove.js';
export function occupiedDetail(snapshot,catalogue){
 if(snapshot.phase!=='editing'||snapshot.clearPending)return null;
 const slot=snapshot.selection?.flow.slots.selected;
 const rows=snapshot.draft?.filter(r=>r.slotId===slot)??[];
 if(rows.length!==1)return null;
 const row=rows[0],matches=catalogue.filter(u=>u.id===row.unitId&&u.kind===row.kind);
 if(matches.length!==1)return null;
 const {name,detail}=matches[0];if(typeof name!=='string'||typeof detail!=='string')return null;
 return {slotId:row.slotId,unitId:row.unitId,kind:row.kind,name,detail};
}
export function mountDeploymentOccupiedDetail(elements,slots,lists,initial,transitions,assets,catalogue){
 const {scope,inspect,detailPanel,closeDetail,detailOutput}=elements;
 const supplied=structuredClone(catalogue),flow=mountDeploymentSlotRemove(elements,slots,lists,initial,transitions,assets);
 let opened=null,disposed=false;
 const current=()=>occupiedDetail(flow.snapshot(),supplied);
 function render(){const d=current();if(disposed||d===null||JSON.stringify(d)!==opened)opened=null;inspect.disabled=disposed||d===null;detailPanel.hidden=opened===null;closeDetail.disabled=detailPanel.hidden;detailOutput.textContent=JSON.stringify(opened===null?null:d,null,2);}
 function show(){if(disposed)return;const d=current();opened=d===null?null:JSON.stringify(d);render();}
 function close(){opened=null;render();}
 // Scope is stable across editor rebuild; read after child handlers.
 scope.addEventListener('click',render);inspect.addEventListener('click',show);closeDetail.addEventListener('click',close);render();
 return {snapshot:()=>({flow:flow.snapshot(),detail:opened===null?null:current()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);inspect.removeEventListener('click',show);closeDetail.removeEventListener('click',close);flow.dispose();render();}};
}
