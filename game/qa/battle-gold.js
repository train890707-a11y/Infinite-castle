// Interface 027/115, technical 374: display of supplied settled amounts only.
import {numbers} from '../src/utils/numbers.js';
const numeric=numbers();
export function battleGold(input){
 const valid=v=>typeof v==='string'&&/^(0|[1-9]\d*)$/.test(v);
 if(!input||!valid(input.balance)||!valid(input.earned))throw new TypeError('explicit decimal amounts required');
 return {balance:input.balance,earned:input.earned};
}
export function mountBattleGold({balance,earned,output},initial){
 let state=battleGold(initial);
 function render(){balance.textContent=numeric.format(state.balance);earned.textContent=numeric.format(state.earned);output.textContent=JSON.stringify(state,null,2);}
 render();return {snapshot:()=>({...state}),update(input){state=battleGold(input);render();return {...state};}};
}
