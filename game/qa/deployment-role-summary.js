// Interface 036/037: count only supplied committed character primary roles.
import {PRIMARY_ROLES,mountDeploymentRoleFilter} from './deployment-role-filter.js';
import {committedDeploymentSummary} from './deployment-committed-view.js';
function roleMap(roles){
 if(!Array.isArray(roles))throw new TypeError('explicit roles required');
 const map=new Map();for(const r of roles){if(typeof r.id!=='string'||!r.id||map.has(r.id)||!PRIMARY_ROLES.includes(r.role))throw new TypeError('invalid supplied role');map.set(r.id,r.role);}return map;
}
export function committedRoleSummary(snapshot,roles){
 const map=roleMap(roles),s=committedDeploymentSummary(snapshot),counts=Object.fromEntries(PRIMARY_ROLES.map(r=>[r,0]));
 for(const r of s.rows){if(r.kind!=='character')continue;if(!map.has(r.unitId))throw new TypeError('missing supplied role');counts[map.get(r.unitId)]++;}
 return {characters:s.characters,counts};
}
export function mountDeploymentRoleSummary(elements,slots,lists,initial,transitions,assets,catalogue,roles){
 const supplied=structuredClone(roles),map=roleMap(supplied);committedRoleSummary({committed:initial},supplied);
 for(const list of Object.values(lists))for(const u of list)if(u.kind==='character'&&!map.has(u.id))throw new TypeError('missing supplied role');
 for(const t of transitions)committedRoleSummary({committed:t.after},supplied);
 const {scope,roleSummary}=elements,flow=mountDeploymentRoleFilter(elements,slots,lists,initial,transitions,assets,catalogue,supplied);
 let disposed=false;
 function project(){return committedRoleSummary(flow.snapshot().flow.flow.flow.flow,supplied);}
 function render(){if(!disposed)roleSummary.textContent=JSON.stringify(project(),null,2);}
 scope.addEventListener('click',render);render();
 return {snapshot:()=>({flow:flow.snapshot(),roleSummary:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);flow.dispose();}};
}
