// Interface 030/031/037, technical 374: capture confirmation intent only.
import {mountDeploymentFlow} from './deployment-flow.js';
export function mountDeploymentConfirm(elements,rows,lists){
 const {buttons,pickerRegion,confirm,receipt}=elements;
 const flow=mountDeploymentFlow(elements,rows,lists);
 let last=null,disposed=false;
 const selection=()=>{const p=flow.snapshot().picker;const u=p?.units.find(u=>u.id===p.selected&&u.kind===p.kind);return u?{slotId:p.slotId,unitId:u.id,kind:u.kind}:null;};
 function sync(){confirm.disabled=disposed||selection()===null;receipt.textContent=JSON.stringify(last,null,2);}
 function accept(){if(disposed)return;const intent=selection();if(intent===null)return;last=intent;sync();}
 // Picker tab handlers are rebuilt on slot changes; observe their bubbling after target handlers.
 const sources=[...buttons,pickerRegion];
 sources.forEach(n=>n.addEventListener('click',sync));confirm.addEventListener('click',accept);sync();
 return {snapshot:()=>({flow:flow.snapshot(),receipt:last?{...last}:null}),dispose(){if(disposed)return;disposed=true;sources.forEach(n=>n.removeEventListener('click',sync));confirm.removeEventListener('click',accept);flow.dispose();sync();}};
}
