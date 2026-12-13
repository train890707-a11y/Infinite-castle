import {resetStorageRiskChecks} from '../game/qa/reset-storage-risk-check.js';
const r=await resetStorageRiskChecks();console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;
