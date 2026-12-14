// Interface 112/114/024; technical 322/374: display-only synthetic fixture.
// Caller supplies the initial boolean; this does not define a game default.
export function createDamageNumberVisibility(initial){
 if(typeof initial!=='boolean')throw new TypeError('expected boolean');
 let enabled=initial;
 return {snapshot:()=>({enabled}),set(value){if(typeof value!=='boolean')throw new TypeError('expected boolean');enabled=value;return {enabled};}};
}
export function mountDamageNumberVisibility({toggle,damageNumbers,output},initial){
 const state=createDamageNumberVisibility(initial);
 function render(){const {enabled}=state.snapshot();toggle.checked=enabled;damageNumbers.hidden=!enabled;output.textContent=JSON.stringify({enabled},null,2);}
 function change(){try{state.set(toggle.checked);}finally{render();}}
 toggle.addEventListener('change',change);render();
 return {snapshot:state.snapshot,dispose(){toggle.removeEventListener('change',change);}};
}
