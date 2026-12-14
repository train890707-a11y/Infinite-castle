// Interface 030/031/034, technical 374: compose supplied QA snapshots, no transaction.
import {deploymentSlots,mountDeploymentSlots} from './deployment-slots.js';
import {deploymentPickerSnapshot,mountDeploymentPicker} from './deployment-picker.js';
export function mountDeploymentFlow({buttons,slotDetails,slotOutput,pickerRegion,tabs,grid,details,output},rows,unitsBySlot){
 const slots=deploymentSlots(rows);
 if(!unitsBySlot||typeof unitsBySlot!=='object'||Array.isArray(unitsBySlot))throw new TypeError('explicit candidate lists required');
 const lists=new Map();
 for(const s of slots.filter(s=>!s.locked)){
  if(!Object.hasOwn(unitsBySlot,s.id))throw new TypeError('missing candidate list');
  lists.set(s.id,deploymentPickerSnapshot(slots,s.id,unitsBySlot[s.id]).units);
 }
 const slotPanel=mountDeploymentSlots({buttons,details:slotDetails,output:slotOutput},slots);
 let picker=null,active=null,disposed=false;
 function clearPicker(){
  picker?.dispose();picker=null;active=null;pickerRegion.hidden=true;
  tabs.forEach(b=>b.setAttribute('aria-pressed','false'));grid.replaceChildren();details.hidden=true;details.textContent='';output.textContent='null';
 }
 clearPicker();
 function sync(){
  const id=slotPanel.snapshot().selected;
  if(!lists.has(id)){clearPicker();return;}
  if(active===id)return;
  clearPicker();picker=mountDeploymentPicker({tabs,grid,details,output},slots,id,lists.get(id));active=id;pickerRegion.hidden=false;
 }
 // The slot module's handlers run first; this layer reads its selected snapshot.
 buttons.forEach(b=>b.addEventListener('click',sync));
 return {snapshot:()=>({slots:slotPanel.snapshot(),picker:picker?.snapshot()??null}),dispose(){if(disposed)return;disposed=true;buttons.forEach(b=>b.removeEventListener('click',sync));slotPanel.dispose();clearPicker();}};
}
