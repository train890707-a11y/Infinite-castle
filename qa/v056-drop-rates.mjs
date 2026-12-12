import {dropRateChecks} from '../game/qa/drop-rates-check.js';
const result=dropRateChecks();console.log(JSON.stringify(result,null,2));if(result.failed)process.exitCode=1;
