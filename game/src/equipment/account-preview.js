import {equipmentUnlocks} from './unlocks.js?v=02740';
import {previewStrengthen} from './strengthen.js?v=02650';
import {previewStrengthenBatch} from './strengthen-batch.js?v=02750';
import {previewReroll} from './reroll.js?v=02660';
import {previewSupply} from './shop.js?v=02670';
import {specialCatalog} from './catalog.js?v=02690';
// Main-account historical progression is authoritative; no persistence or transactions.
export function strengthenForAccount(items,id,levels,data,units,{highestCleared,inBattle}={}){
 return previewStrengthen(items,id,levels,data,units,{unlocked:equipmentUnlocks(highestCleared).strengthen,inBattle});
}
export function strengthenBatchForAccount(items,id,levels,data,units,{highestCleared,inBattle,quantity}={}){
 return previewStrengthenBatch(items,id,levels,data,units,{unlocked:equipmentUnlocks(highestCleared).strengthen,inBattle,quantity});
}
export function rerollForAccount(items,id,data,units,{highestCleared,inBattle}={}){
 return previewReroll(items,id,data,units,{unlocked:equipmentUnlocks(highestCleared).reroll,inBattle});
}
export function supplyForAccount(items,data,units,{highestCleared,inBattle,kind,gold,stones,quantity}={}){
 equipmentUnlocks(highestCleared);
 return previewSupply(items,data,units,{wave:highestCleared,inBattle,kind,gold,stones,quantity});
}
export function catalogForAccount(data,units,discovered,{highestCleared}={}){
 return specialCatalog(data,units,discovered,{unlocked:equipmentUnlocks(highestCleared).specialCatalog});
}
