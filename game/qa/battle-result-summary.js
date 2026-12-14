// Interface 029/115, technical 374: supplied completed result only; no settlement.
import {numbers} from '../src/utils/numbers.js';
const numeric=numbers();
export function battleResultSummary(input){
 const nonnegative=v=>Number.isSafeInteger(v)&&v>=0;
 if(!input||!['victory','defeat'].includes(input.result)||!nonnegative(input.timeMs)||typeof input.gold!=='string'||!/^(0|[1-9]\d*)$/.test(input.gold)||!nonnegative(input.equipmentCount))throw new TypeError('invalid completed result snapshot');
 return {result:input.result,timeMs:input.timeMs,gold:input.gold,equipmentCount:input.equipmentCount};
}
export function mountBattleResultSummary({result,time,gold,equipment,details,toggle,output},initial){
 let state=battleResultSummary(initial),expanded=false;
 function render(){result.textContent=state.result==='victory'?'勝利':'失敗';time.textContent=state.timeMs+' ms';gold.textContent=numeric.format(state.gold);equipment.textContent=String(state.equipmentCount);details.textContent=JSON.stringify(state,null,2);details.hidden=!expanded;toggle.setAttribute('aria-expanded',String(expanded));output.textContent=JSON.stringify({...state,expanded},null,2);}
 function click(){expanded=!expanded;render();}
 toggle.addEventListener('click',click);render();
 return {snapshot:()=>({...state,expanded}),update(input){const next=battleResultSummary(input);state=next;render();return {...state,expanded};},dispose(){toggle.removeEventListener('click',click);}};
}
