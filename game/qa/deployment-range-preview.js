// Interface 035: present supplied x-axis extent or special skill text, never infer combat range.
const MODES=['off','normal','active'];
function suppliedEntry(entry){
 if(!entry||typeof entry!=='object')throw new TypeError('explicit preview required');
 if(entry.kind==='interval'&&Number.isFinite(entry.minX)&&Number.isFinite(entry.maxX)&&entry.minX<=entry.maxX)return {kind:'interval',minX:entry.minX,maxX:entry.maxX};
 if(entry.kind==='text'&&typeof entry.text==='string'&&entry.text.trim())return {kind:'text',text:entry.text};
 throw new TypeError('invalid supplied preview');
}
export function suppliedRangePreview(data,mode){
 if(!MODES.includes(mode)||!data||typeof data.id!=='string'||!data.id||!Number.isFinite(data.x))throw new TypeError('invalid explicit preview');
 const normal=suppliedEntry(data.normal),active=suppliedEntry(data.active);
 return {id:data.id,x:data.x,mode,preview:mode==='off'?null:mode==='normal'?normal:active};
}
export function mountDeploymentRangePreview({mode,preview,output},data){
 const source=structuredClone(data);suppliedRangePreview(source,'off');mode.value='off';let disposed=false;
 const snapshot=()=>suppliedRangePreview(source,mode.value);
 function render(){if(disposed)return;const s=snapshot(),p=s.preview;preview.hidden=p===null;preview.textContent=p===null?'':p.kind==='text'?p.text:`x: ${p.minX} ～ ${p.maxX}`;output.textContent=JSON.stringify(s,null,2);}
 mode.addEventListener('change',render);render();return {snapshot,dispose(){if(disposed)return;disposed=true;mode.removeEventListener('change',render);mode.disabled=true;}};
}
