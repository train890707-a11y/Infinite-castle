import {validateInventory} from './validate.js?v=02550';
import {dismantle} from './dismantle.js?v=02610';
const qualities=['normal','fine','rare','epic','legendary','mythic'];
export const defaultAutoDismantle=()=>[];
// Setting change scans existing bag only. Acquisition and registration are separate future transactions.
export function setAutoDismantle(items,balance,selected,data,units,{unlocked,inBattle}={}){
  if(inBattle!==false||unlocked!==true)throw Error('auto dismantle unavailable');
  if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(q=>!qualities.includes(q)))throw Error('invalid quality selection');
  if(typeof balance!=='string'||!/^(0|[1-9][0-9]*)$/.test(balance))throw Error('invalid stone balance');
  validateInventory(items,data,units);
  const selection=qualities.filter(q=>selected.includes(q));
  const ids=items.filter(x=>x.location.kind==='bag'&&x.locked===false&&selection.includes(x.quality)).map(x=>x.id);
  const result=ids.length?dismantle(items,ids,balance,data,units,{unlocked,inBattle,confirmed:true}):{items:structuredClone(items),stones:balance,receipt:{count:0,stones:'0',counts:{}}};
  return {...result,selected:selection};
}
