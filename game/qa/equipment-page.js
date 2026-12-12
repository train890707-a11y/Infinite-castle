import {generationChecks} from './generation-check.js?v=02570';
import {dropRateChecks} from './drop-rates-check.js?v=02570';
import {equipmentChecks} from './equipment-check.js?v=02570';
const button=document.getElementById('run'),status=document.getElementById('result'),details=document.getElementById('details');
async function read(path){const r=await fetch(path);if(!r.ok)throw Error(`HTTP ${r.status}: ${path}`);return r.json()}
button.onclick=async()=>{button.disabled=true;status.textContent='執行中';details.textContent='';try{const [data,initial]=await Promise.all([read('../data/equipment.json?v=02570'),read('../data/initial.json?v=02570')]);const a=equipmentChecks(data,initial.units),b=dropRateChecks(),c=generationChecks(data),r={passed:a.passed+b.passed+c.passed,failed:a.failed+b.failed+c.failed,results:[...a.results,...b.results,...c.results]};status.textContent=`${r.failed?'FAIL':'PASS'} ${r.passed}/${r.passed+r.failed}`;details.textContent=JSON.stringify(r,null,2)}catch(e){status.textContent='FAIL';details.textContent=String(e.message)}finally{button.disabled=false}};
