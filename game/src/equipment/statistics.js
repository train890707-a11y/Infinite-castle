import {validateCatalog} from './validate.js?v=02550';
const qualities=['normal','fine','rare','epic','legendary','mythic'];
const decimal=v=>typeof v==='string'&&/^(0|[1-9][0-9]*)$/.test(v);
function counts(map,allowed){if(!map||typeof map!=='object'||Array.isArray(map)||![Object.prototype,null].includes(Object.getPrototypeOf(map)))throw Error('invalid statistic map');for(const [k,v] of Object.entries(map))if(!decimal(v)||(allowed&&!allowed.includes(k)))throw Error('invalid statistic entry');return Object.fromEntries(Object.entries(map));}
const total=m=>Object.values(m).reduce((a,v)=>a+BigInt(v),0n).toString();
// Read only existing acquisition statistics; no inferred transaction counters or rewards.
export function equipmentStatistics(stats,data,units){
 validateCatalog(data,units);
 if(!stats||!decimal(stats.highestLevel)||!Array.isArray(stats.discovered)||new Set(stats.discovered).size!==stats.discovered.length)throw Error('invalid statistics');
 const ids=data.specialTemplates.map(t=>t.id);if(stats.discovered.some(id=>!ids.includes(id)))throw Error('invalid discovery');
 const quality=counts(stats.quality,qualities),source=counts(stats.source),special=counts(stats.special,ids),dismantled=counts(stats.dismantled,qualities);
 const complete=m=>Object.fromEntries(qualities.map(q=>[q,Object.hasOwn(m,q)?m[q]:'0']));
 return {acquired:{total:total(quality),quality:complete(quality),source},specialAcquired:total(special),dismantled:{total:total(dismantled),quality:complete(dismantled)},highestLevel:stats.highestLevel};
}
