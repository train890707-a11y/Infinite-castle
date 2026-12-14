// Interface 030/031, technical 374: read-only supplied slot and unit selection.
import {deploymentSlots} from './deployment-slots.js';
export function deploymentPickerSnapshot(slots,slotId,units){
 const rows=deploymentSlots(slots),slot=rows.find(s=>s.id===slotId);
 if(!slot||slot.locked||!Array.isArray(units)||new Set(units.map(u=>u?.id)).size!==units.length||units.some(u=>!u||typeof u.id!=='string'||!u.id||!['character','facility'].includes(u.kind)||typeof u.name!=='string'||!u.name||typeof u.detail!=='string'))throw new TypeError('invalid supplied picker snapshot');
 return {slotId,units:units.map(({id,kind,name,detail})=>({id,kind,name,detail}))};
}
export function mountDeploymentPicker({tabs,grid,details,output},slots,slotId,units){
 const state=deploymentPickerSnapshot(slots,slotId,units);let kind='character',selected=null,handlers=[];
 function clearGrid(){for(const [b,h] of handlers)b.removeEventListener('click',h);handlers=[];grid.replaceChildren();}
 function render(){
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(kind===['character','facility'][i])));
  clearGrid();for(const u of state.units.filter(u=>u.kind===kind)){
   const b=grid.ownerDocument.createElement('button');b.type='button';b.textContent=u.name;b.dataset.unitId=u.id;b.setAttribute('aria-pressed',String(selected===u.id));const h=()=>{selected=u.id;render()};b.addEventListener('click',h);handlers.push([b,h]);grid.append(b);
  }
  const u=state.units.find(u=>u.id===selected);details.hidden=!u;details.textContent=u?u.name+'\n'+u.detail:'';output.textContent=JSON.stringify({...state,kind,selected},null,2);
 }
 const tabHandlers=['character','facility'].map(k=>()=>{if(kind!==k){kind=k;selected=null;render()}});tabs.forEach((b,i)=>b.addEventListener('click',tabHandlers[i]));render();
 return {snapshot:()=>JSON.parse(JSON.stringify({...state,kind,selected})),dispose(){tabs.forEach((b,i)=>b.removeEventListener('click',tabHandlers[i]));clearGrid();}};
}
