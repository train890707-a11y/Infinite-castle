// Interface 020: cycle explicitly supplied unlocked speeds; no battle clock or purchase rules.
export function speedCycle(unlocked,initial){
 if(!Array.isArray(unlocked)||!unlocked.includes(1)||new Set(unlocked).size!==unlocked.length||unlocked.some(x=>![1,2,3].includes(x))||!unlocked.includes(initial))throw new TypeError('invalid explicit speed fixture');
 const speeds=[...unlocked].sort((a,b)=>a-b);let current=initial;
 const snapshot=()=>({unlocked:[...speeds],current});
 return {snapshot,cycle(){current=speeds[(speeds.indexOf(current)+1)%speeds.length];return snapshot();}};
}
export function mountSpeedCycle({button,output},unlocked,initial){
 const model=speedCycle(unlocked,initial);let disposed=false;
 function render(){const s=model.snapshot();button.textContent=s.current+'×';button.disabled=disposed;output.textContent=JSON.stringify(s,null,2);}
 function click(){if(!disposed){model.cycle();render();}}
 button.addEventListener('click',click);render();
 return {snapshot:model.snapshot,dispose(){if(disposed)return;disposed=true;button.removeEventListener('click',click);render();}};
}
