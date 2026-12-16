// Interface 018: explicit synthetic phase and unlock, not a battle transition.
export function modeSelection(phase,autoUnlocked,initial){
 const modes=['manual','idle','auto'];
 if(!['prebattle','battle'].includes(phase)||typeof autoUnlocked!=='boolean'||!modes.includes(initial)||(initial==='auto'&&!autoUnlocked))throw new TypeError('invalid explicit mode fixture');
 let current=initial;const allowed=autoUnlocked?modes:modes.slice(0,2);
 const snapshot=()=>({phase,autoUnlocked,allowed:[...allowed],current});
 return {snapshot,select(mode){if(phase==='prebattle'&&allowed.includes(mode))current=mode;return snapshot();}};
}
export function mountModeSelection({buttons,current,output},phase,autoUnlocked,initial){
 const model=modeSelection(phase,autoUnlocked,initial),modes=['manual','idle','auto'],labels=['手動','完全放置','自動施法'];
 if(!Array.isArray(buttons)||buttons.length!==3)throw new TypeError('three controls required');let disposed=false;
 function render(){const s=model.snapshot();current.textContent=labels[modes.indexOf(s.current)];buttons.forEach((b,i)=>{b.disabled=disposed||phase==='battle'||!s.allowed.includes(modes[i]);b.hidden=phase==='battle';b.setAttribute('aria-pressed',String(s.current===modes[i]));});output.textContent=JSON.stringify(s,null,2);}
 const handlers=buttons.map((b,i)=>()=>{if(!disposed){model.select(modes[i]);render();}});buttons.forEach((b,i)=>b.addEventListener('click',handlers[i]));render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;buttons.forEach((b,i)=>b.removeEventListener('click',handlers[i]));render();}};
}
