// Interface 036/037, technical 374: read-only projection of supplied committed fixtures.
import {deploymentDraft} from './deployment-draft.js';
import {mountDeploymentDraftFlow} from './deployment-draft-flow.js';
export function committedDeploymentSummary(snapshot){
 const rows=deploymentDraft(snapshot.committed).snapshot().committed;
 return {total:rows.length,characters:rows.filter(r=>r.kind==='character').length,facilities:rows.filter(r=>r.kind==='facility').length,rows};
}
export function mountDeploymentCommittedView(elements,slots,lists,initial,transitions){
 const {scope,total,characters,facilities,summary}=elements;
 const flow=mountDeploymentDraftFlow(elements,slots,lists,initial,transitions);
 let disposed=false;
 function project(){return committedDeploymentSummary(flow.snapshot())}
 function render(){if(disposed)return;const s=project();total.textContent=String(s.total);characters.textContent=String(s.characters);facilities.textContent=String(s.facilities);summary.textContent=JSON.stringify(s,null,2)}
 // Read after child handlers; the scope remains stable when the editor rebuilds.
 scope.addEventListener('click',render);render();
 return {snapshot:()=>({flow:flow.snapshot(),summary:project()}),dispose(){if(disposed)return;disposed=true;scope.removeEventListener('click',render);flow.dispose()}};
}
