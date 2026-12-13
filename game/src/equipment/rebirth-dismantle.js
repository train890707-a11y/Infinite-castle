import {equipmentUnlocks} from './unlocks.js?v=02740';
import {dismantleWithStatistics,setAutoDismantleWithStatistics} from './dismantle-statistics.js?v=02760';
// Decisions 074/076: only this round's history and assets are used.
export function dismantleForRebirth(items,ids,stones,roundStats,data,units,{roundHighestCleared,inBattle,confirmed}={}){
 return dismantleWithStatistics(items,ids,stones,roundStats,data,units,{unlocked:equipmentUnlocks(roundHighestCleared).dismantle,inBattle,confirmed});
}
export function setAutoDismantleForRebirth(items,stones,roundStats,selected,data,units,{roundHighestCleared,inBattle}={}){
 return setAutoDismantleWithStatistics(items,stones,roundStats,selected,data,units,{unlocked:equipmentUnlocks(roundHighestCleared).autoDismantle,inBattle});
}
