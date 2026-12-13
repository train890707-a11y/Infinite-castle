import {presetChecks} from './preset-check.js?v=02700';
import {catalogChecks} from './catalog-check.js?v=02700';
import {browseChecks} from './browse-check.js?v=02700';
import {shopChecks} from './shop-check.js?v=02700';
import {rerollChecks} from './reroll-check.js?v=02700';
import {strengthenChecks} from './strengthen-check.js?v=02700';
import {wearChecks} from './wear-check.js?v=02700';
import {acquisitionChecks} from './acquisition-check.js?v=02700';
import {autoDismantleChecks} from './auto-dismantle-check.js?v=02700';
import {dismantleChecks} from './dismantle-check.js?v=02700';
import {inventoryChecks} from './inventory-check.js?v=02700';
import {itemChecks} from './item-check.js?v=02700';
import {valueChecks} from './values-check.js?v=02700';
import {generationChecks} from './generation-check.js?v=02700';
import {dropRateChecks} from './drop-rates-check.js?v=02700';
import {equipmentChecks} from './equipment-check.js?v=02700';
const button=document.getElementById('run'),status=document.getElementById('result'),details=document.getElementById('details');
async function read(path){const r=await fetch(path);if(!r.ok)throw Error(`HTTP ${r.status}: ${path}`);return r.json()}
button.onclick=async()=>{button.disabled=true;status.textContent='執行中';details.textContent='';try{const [data,initial]=await Promise.all([read('../data/equipment.json?v=02700'),read('../data/initial.json?v=02700')]);const a=equipmentChecks(data,initial.units),b=dropRateChecks(),c=generationChecks(data),d=valueChecks(data,initial.units),e=itemChecks(data,initial.units),f=inventoryChecks(data,initial.units),g=dismantleChecks(data,initial.units),h=autoDismantleChecks(data,initial.units),i=acquisitionChecks(data,initial.units),j=wearChecks(data,initial.units),k=strengthenChecks(data,initial.units),l=rerollChecks(data,initial.units),m=shopChecks(data,initial.units),n=browseChecks(data,initial.units),o=catalogChecks(data,initial.units),p=presetChecks(data,initial.units),r={passed:p.passed+o.passed+a.passed+b.passed+c.passed+d.passed+e.passed+f.passed+g.passed+h.passed+i.passed+j.passed+k.passed+l.passed+m.passed+n.passed,failed:p.failed+o.failed+a.failed+b.failed+c.failed+d.failed+e.failed+f.failed+g.failed+h.failed+i.failed+j.failed+k.failed+l.failed+m.failed+n.failed,results:[...a.results,...b.results,...c.results,...d.results,...e.results,...f.results,...g.results,...h.results,...i.results,...j.results,...k.results,...l.results,...m.results,...n.results,...o.results,...p.results]};status.textContent=`${r.failed?'FAIL':'PASS'} ${r.passed}/${r.passed+r.failed}`;details.textContent=JSON.stringify(r,null,2)}catch(e){status.textContent='FAIL';details.textContent=String(e.message)}finally{button.disabled=false}};
