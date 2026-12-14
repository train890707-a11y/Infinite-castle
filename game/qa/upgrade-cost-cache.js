// Decision 369/374: isolated exact legal upgrade-cost cache. No player state.
import {numbers} from '../src/utils/numbers.js';
import {upgrades} from '../src/core/upgrades.js';
export function createUpgradeCostCache({capacity=128}={}){
 if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('invalid cache capacity');
 const numeric=numbers(),u=upgrades(numeric),cache=new Map();let hits=0,misses=0,evictions=0;
 const snapshot=()=>({capacity,size:cache.size,hits,misses,evictions});
 function cost(id,level,count=1){
  if(typeof id!=='string'||!Object.hasOwn(u.costs,id)||![1,10].includes(count))throw new RangeError('illegal upgrade id/count');
  const l=numeric.positive(level);
  if(id==='mp'&&l+BigInt(count)>5000n)throw new RangeError('MP upgrade exceeds existing limit');
  const key=id+':'+l.toString()+':'+count;
  if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);hits++;return v}
  // Use the existing exact BigInt formula; do not cache rejected/failed computations.
  const v=u.cost(id,l,count);misses++;
  if(cache.size===capacity){cache.delete(cache.keys().next().value);evictions++}
  cache.set(key,v);return v;
 }
 function clear(){cache.clear();hits=misses=evictions=0;return snapshot()}
 return {cost,snapshot,clear};
}
