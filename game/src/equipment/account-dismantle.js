import {equipmentUnlocks} from './unlocks.js?v=02740';
import {dismantleWithStatistics,setAutoDismantleWithStatistics} from './dismantle-statistics.js?v=02760';
import {acquireVictoryRewards} from './acquisition.js?v=02630';
// Main-account historical progression is the sole unlock input. No save, RNG or replay IDs.
export function dismantleForAccount(items,ids,stones,stats,data,units,{highestCleared,inBattle,confirmed}={}){
 return dismantleWithStatistics(items,ids,stones,stats,data,units,{unlocked:equipmentUnlocks(highestCleared).dismantle,inBattle,confirmed});
}
export function setAutoDismantleForAccount(items,stones,stats,selected,data,units,{highestCleared,inBattle}={}){
 return setAutoDismantleWithStatistics(items,stones,stats,selected,data,units,{unlocked:equipmentUnlocks(highestCleared).autoDismantle,inBattle});
}
export function acquireVictoryForAccount(items,incoming,stones,stats,selected,data,units,{highestCleared,victory,inBattle}={}){
 return acquireVictoryRewards(items,incoming,stones,stats,selected,data,units,{unlocked:equipmentUnlocks(highestCleared).autoDismantle,victory,inBattle});
}
