// Decisions 373/371/374: independent synthetic debug panel using the V126 ring.
import {createDebugRing} from './debug-ring.js?v=021260';
export function mountDebugPanel({input,append,clear,output,count},capacity=3){
 const ring=createDebugRing(capacity);
 function render(){const rows=ring.snapshot();output.textContent=JSON.stringify(rows,null,2);count.textContent=String(rows.length);}
 function add(){ring.append(input.value);input.value='';render();}
 function reset(){ring.clear();input.value='';render();}
 append.addEventListener('click',add);clear.addEventListener('click',reset);render();
 return {snapshot:()=>ring.snapshot(),dispose(){append.removeEventListener('click',add);clear.removeEventListener('click',reset);}};
}
