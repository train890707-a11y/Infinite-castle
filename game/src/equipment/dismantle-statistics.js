import {dismantle} from './dismantle.js?v=02610';
import {setAutoDismantle} from './auto-dismantle.js?v=02620';
import {equipmentStatistics} from './statistics.js?v=02720';
// Atomic pure transaction result: only completed dismantles increment existing statistics.
// No persisted transaction IDs, rewards, or changes to acquisition history.
function withStatistics(result,stats,data,units){
 const next=structuredClone(stats);
 for(const [q,count] of Object.entries(result.receipt.counts)){
  const previous=Object.hasOwn(next.dismantled,q)?next.dismantled[q]:'0';
  next.dismantled[q]=(BigInt(previous)+BigInt(count)).toString();
 }
 equipmentStatistics(next,data,units);
 return {...result,stats:next};
}
export function dismantleWithStatistics(items,ids,balance,stats,data,units,options={}){
 equipmentStatistics(stats,data,units);
 return withStatistics(dismantle(items,ids,balance,data,units,options),stats,data,units);
}
export function setAutoDismantleWithStatistics(items,balance,stats,selected,data,units,options={}){
 equipmentStatistics(stats,data,units);
 return withStatistics(setAutoDismantle(items,balance,selected,data,units,options),stats,data,units);
}
