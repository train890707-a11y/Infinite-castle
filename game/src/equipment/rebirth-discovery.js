import {specialCatalog} from './catalog.js?v=02690';
import {acquireVictoryRewards} from './acquisition.js?v=02630';
import {equipmentUnlocks} from './unlocks.js?v=02740';
// Rebirth decisions 074/076: only confirmed acquisitions extend shared discovery.
// No main inventory/statistics, catalog visibility policy, persistence or end-round transaction.
export function acquireRebirthVictory(items,incoming,stones,roundStats,selected,sharedDiscoveries,data,units,{roundHighestCleared,victory,inBattle}={}){
 const unlocked=equipmentUnlocks(roundHighestCleared).autoDismantle;
 specialCatalog(data,units,sharedDiscoveries,{unlocked:false});
 const result=acquireVictoryRewards(items,incoming,stones,roundStats,selected,data,units,{unlocked,victory,inBattle});
 const discovered=new Set(sharedDiscoveries);
 for(const item of incoming)if(item.templateId!==null)discovered.add(item.templateId);
 return {...result,sharedDiscoveries:[...discovered]};
}
