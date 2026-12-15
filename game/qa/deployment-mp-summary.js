// Interface 036: read-only supplied shared MP capacity and natural recovery.
import {mountDeploymentRoleSummary} from './deployment-role-summary.js';
export function suppliedMpSummary(data){
 if(!data||typeof data.capacity!=='string'||! /^(0|[1-9][0-9]*)$/.test(data.capacity)||typeof data.recoveryPerSecond!=='string'||! /^(0|[1-9][0-9]*)(\.[0-9]+)?$/.test(data.recoveryPerSecond))throw new TypeError('explicit decimal MP values required');
 return {capacity:data.capacity,recoveryPerSecond:data.recoveryPerSecond};
}
export function mountDeploymentMpSummary(elements,slots,lists,initial,transitions,assets,catalogue,roles,mp){
 const supplied=suppliedMpSummary(mp),{mpSummary}=elements;
 const flow=mountDeploymentRoleSummary(elements,slots,lists,initial,transitions,assets,catalogue,roles);
 mpSummary.textContent=JSON.stringify(supplied,null,2);
 let disposed=false;
 return {snapshot:()=>({flow:flow.snapshot(),mpSummary:{...supplied}}),dispose(){if(disposed)return;disposed=true;flow.dispose();}};
}
