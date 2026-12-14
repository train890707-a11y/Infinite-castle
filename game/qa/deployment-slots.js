// Interface 034, technical 374: supplied slot snapshot only, no purchase or deployment.
import {numbers} from '../src/utils/numbers.js';
const numeric=numbers();
export function deploymentSlots(rows){
 const integer=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(rows)||rows.length!==12||new Set(rows.map(r=>r?.id)).size!==12||rows.some(r=>!r||typeof r.id!=='string'||!r.id||typeof r.locked!=='boolean'||(r.locked&&(!integer(r.requiredWave)||!integer(r.currentWave)||typeof r.price!=='string'||!/^(0|[1-9]\d*)$/.test(r.price)))))throw new TypeError('invalid supplied slot snapshot');
 return rows.map(r=>r.locked?{id:r.id,locked:true,requiredWave:r.requiredWave,currentWave:r.currentWave,price:r.price}:{id:r.id,locked:false});
}
export function mountDeploymentSlots({buttons,details,output},rows){
 const slots=deploymentSlots(rows);let selected=null;
 function render(){slots.forEach((s,i)=>{buttons[i].textContent=s.id+'：'+(s.locked?'鎖定':'可用');buttons[i].setAttribute('aria-pressed',String(selected===s.id));});const s=slots.find(r=>r.id===selected);details.hidden=!s;details.textContent=!s?'':s.locked?`${s.id}：鎖定\nWave門檻：${s.requiredWave}\n目前Wave：${s.currentWave}\n價格：${numeric.format(s.price)}`:`${s.id}：可用`;output.textContent=JSON.stringify({slots,selected},null,2);}
 const handlers=slots.map(s=>()=>{selected=s.id;render()});buttons.forEach((b,i)=>b.addEventListener('click',handlers[i]));render();
 return {snapshot:()=>JSON.parse(JSON.stringify({slots,selected})),dispose(){buttons.forEach((b,i)=>b.removeEventListener('click',handlers[i]));}};
}
