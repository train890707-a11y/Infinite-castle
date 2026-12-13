import {unlockChecks} from '../game/qa/unlocks-check.js';const r=unlockChecks();console.log(JSON.stringify(r,null,2));if(r.failed)process.exitCode=1;
