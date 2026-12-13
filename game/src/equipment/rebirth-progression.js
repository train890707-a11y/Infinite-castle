import {equipmentUnlocks} from './unlocks.js?v=02740';
import {previewSupply,shopCost} from './shop.js?v=02670';
import {lowProgressQuarter,dropRateBps} from './drop-rates.js?v=02560';
// Rebirth design decisions 076,081,082: caller supplies only this round's historical H.
// Shared catalog access, persistence and snapshot timing are deliberately outside this slice.
export function rebirthEquipmentProgression(roundHighestCleared){
 const {specialCatalog,...unlock}=equipmentUnlocks(roundHighestCleared);
 return {...unlock,shopUnitGold:shopCost(roundHighestCleared)};
}
export function rebirthSupply(items,data,units,{roundHighestCleared,kind,gold,stones,quantity,inBattle}={}){
 equipmentUnlocks(roundHighestCleared);
 return previewSupply(items,data,units,{wave:roundHighestCleared,kind,gold,stones,quantity,inBattle});
}
export function rebirthDropProgress(wave,roundHighestCleared){
 equipmentUnlocks(roundHighestCleared);
 return lowProgressQuarter(wave,BigInt(roundHighestCleared));
}
export function rebirthDropRate(source,wave,roundHighestCleared,replay){
 equipmentUnlocks(roundHighestCleared);
 return dropRateBps(source,wave,BigInt(roundHighestCleared),replay);
}
