// Interface 026/146: presentation of supplied snapshots only; no combat or storage.
export function battleProgress(input){
 const keys=['killed','present','unspawned','summoned','timeMs'];
 if(!input||!keys.every(k=>Number.isSafeInteger(input[k])&&input[k]>=0)||!(input.limitMs===null||(Number.isSafeInteger(input.limitMs)&&input.limitMs>=0)))throw new TypeError('invalid progress snapshot');
 return {killed:input.killed,present:input.present,unspawned:input.unspawned,summoned:input.summoned,timeMs:input.timeMs,limitMs:input.limitMs};
}
export function mountBattleProgress({killed,present,unspawned,summoned,time,limit,output},initial){
 let state=battleProgress(initial);
 function render(){killed.textContent=String(state.killed);present.textContent=String(state.present);unspawned.textContent=String(state.unspawned);summoned.textContent=String(state.summoned);time.textContent=state.timeMs+' ms';limit.textContent=state.limitMs===null?'不適用':state.limitMs+' ms';output.textContent=JSON.stringify(state,null,2);}
 render();return {snapshot:()=>({...state}),update(input){state=battleProgress(input);render();return {...state};}};
}
