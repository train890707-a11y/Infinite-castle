// Interface 028/112; technical 321/374. Isolated setting only, no renderer or save integration.
export const qualities=Object.freeze(['full','simplified','minimum']);
export function createEffectQuality(){
 let quality='simplified';
 return {snapshot:()=>({quality}),set(value){if(!qualities.includes(value))throw new RangeError('invalid effect quality');quality=value;return {quality};}};
}
export function mountEffectQuality({select,output}){
 const state=createEffectQuality();
 function render(){const snapshot=state.snapshot();select.value=snapshot.quality;output.textContent=JSON.stringify(snapshot,null,2);}
 function change(){try{state.set(select.value);}finally{render();}}
 select.addEventListener('change',change);render();
 return {snapshot:state.snapshot,dispose(){select.removeEventListener('change',change);}};
}
