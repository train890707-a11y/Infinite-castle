// Interface 036/037: explicit per-unit active skill MP, committed rows only.
import {mountDeploymentMpSummary} from './deployment-mp-summary.js';
import {committedDeploymentSummary} from './deployment-committed-view.js';
function costMap(costs){
 if(!Array.isArray(costs))throw new TypeError('explicit active skill costs required');
 const map=new Map();for(const r of costs){if(!r||typeof r.id!=='string'||!r.id||map.has(r.id)||typeof r.manaCost!=='string'||! /^(0|[1-9][0-9]*)(\.[0-9]+)?$/.test(r.manaCost))throw new TypeError('invalid supplied skill MP');map.set(r.id,r.manaCost);}return map;
}
export function committedSkillMpSummary(snapshot,costs){
 const map=costMap(costs),s=committedDeploymentSummary(snapshot);
 return s.rows.map(r=>{if(!map.has(r.unitId))throw new TypeError('missing supplied active skill MP');return {...r,manaCost:map.get(r.unitId)};});
}
export function mountDeploymentSkillMpSummary(elements,slots,lists,initial,transitions,assets,catalogue,roles,mp,costs){
 const supplied=structuredClone(costs);committedSkillMpSummary({committed:initial},supplied);
 for(const t of transitions)committedSkillMpSummary({committed:t.after},supplied);
 const {scope,skillMpSummary}=elements,flow=mountDeploymentMpSummary(elements,slots,lists,initial,transitions,assets,catalogue,roles,mp);
 let disposed=false;
 function project(){return committedSkillMpSummary(flow.snapshot().flow.flow.flow.flow.flow.flow,supplied);}
 function render(){if(!disposed)skillMpSummary.textContent=JSON.stringify(project(),null,2);}
 scope.addEventListener('click',render);render();
 return {snapshot:()=>({flow:flow.snapshot(),skillMpSummary:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);flow.dispose();}};
}
