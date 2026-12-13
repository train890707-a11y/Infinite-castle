import {acquisitionChecks} from './acquisition-check.js?v=02630';
import {autoDismantleChecks} from './auto-dismantle-check.js?v=02630';
import {dismantleChecks} from './dismantle-check.js?v=02630';
import {inventoryChecks} from './inventory-check.js?v=02630';
import {itemChecks} from './item-check.js?v=02630';
import {valueChecks} from './values-check.js?v=02630';
import {generationChecks} from './generation-check.js?v=02630';
import {dropRateChecks} from './drop-rates-check.js?v=02630';
import {equipmentChecks} from './equipment-check.js?v=02630';
const button=document.getElementById('run'),status=document.getElementById('result'),details=document.getElementById('details');
async function read(path){const r=await fetch(path);if(!r.ok)throw Error(`HTTP ${r.status}: ${path}`);return r.json()}
button.onclick=async()=>{button.disabled=true;status.textContent='執行中';details.textContent='';try{const [data,initial]=await Promise.all([read('../data/equipment.json?v=02630'),read('../data/initial.json?v=02630')]);const a=equipmentChecks(data,initial.units),b=dropRateChecks(),c=generationChecks(data),d=valueChecks(data,initial.units),e=itemChecks(data,initial.units),f=inventoryChecks(data,initial.units),g=dismantleChecks(data,initial.units),h=autoDismantleChecks(data,initial.units),i=acquisitionChecks(data,initial.units),r={passed:a.passed+b.passed+c.passed+d.passed+e.passed+f.passed+g.passed+h.passed+i.passed,failed:a.failed+b.failed+c.failed+d.failed+e.failed+f.failed+g.failed+h.failed+i.failed,results:[...a.results,...b.results,...c.results,...d.results,...e.results,...f.results,...g.results,...h.results,...i.results]};status.textContent=`${r.failed?'FAIL':'PASS'} ${r.passed}/${r.passed+r.failed}`;details.textContent=JSON.stringify(r,null,2)}catch(e){status.textContent='FAIL';details.textContent=String(e.message)}finally{button.disabled=false}};
