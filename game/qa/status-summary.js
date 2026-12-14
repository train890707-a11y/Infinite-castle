// Interface 025: presentation of supplied, ordered status snapshots only.
export function summarizeStatuses(rows){
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.name!=='string'||!r.name||typeof r.remainingMs!=='number'||!Number.isFinite(r.remainingMs)||r.remainingMs<0))throw new TypeError('invalid status snapshot');
 const all=rows.map(({name,remainingMs})=>({name,remainingMs}));
 return {visible:all.slice(0,3).map(r=>({...r})),extra:Math.max(0,all.length-3),all};
}
export function mountStatusSummary({summary,details,toggle,output},rows){
 const state=summarizeStatuses(rows);let expanded=false;
 function render(){summary.textContent=state.visible.map(r=>r.name).join('、')+(state.extra?' ＋'+state.extra:'');details.textContent=state.all.map(r=>r.name+'：'+r.remainingMs+' ms').join('\n');details.hidden=!expanded;toggle.setAttribute('aria-expanded',String(expanded));output.textContent=JSON.stringify({...state,expanded},null,2);}
 function click(){expanded=!expanded;render();}
 toggle.addEventListener('click',click);render();
 return {snapshot:()=>JSON.parse(JSON.stringify({...state,expanded})),dispose(){toggle.removeEventListener('click',click);}};
}
