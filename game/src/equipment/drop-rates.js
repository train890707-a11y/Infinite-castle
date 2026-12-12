// Equipment design V1.0 §6. Pure probability rules: no RNG, loot, persistence or battle integration.
const pools=Object.freeze({general:Object.freeze([5000,3000,1300,500,170,30]),ordinaryBoss:Object.freeze([2000,3500,2700,1200,500,100]),largeBoss:Object.freeze([0,3500,3500,2200,600,200])});
const rates=Object.freeze({elite:500,ordinaryBoss:5000,largeBoss:10000,clear:200});
function integer(x,min){if(typeof x!=='bigint'||x<min)throw Error('invalid Wave');return x}
export function qualityWeights(source,wave){
 if(!Object.hasOwn(pools,source))throw Error('unknown quality source');
 integer(wave,1n);const p=pools[source],steps=Number(wave/500n>20n?20n:wave/500n),low=p[0]+p[1]+p[2],high=10000-low;
 // Exact integer weights: denominator = 10000*20*low. No rounding or probability drift.
 return {weights:p.map((v,i)=>i<3?v*(20*low-steps*high):v*(20+steps)*low),total:10000*20*low};
}
export function lowProgressQuarter(wave,highest){
 integer(wave,1n);integer(highest,0n);const h=highest===0n?1n:highest;
 return wave*2n>=h?4:wave*4n>=h?3:wave*10n>=h?2:1;
}
// Caller supplies the already-selected progression snapshot; its timing remains undecided.
export function dropRateBps(source,wave,highest,replay){
 if(!Object.hasOwn(rates,source))throw Error('unknown drop source');
 if(typeof replay!=='boolean')throw Error('invalid replay flag');
 return rates[source]*lowProgressQuarter(wave,highest)/4/(replay?2:1);
}
export function firstClearGuarantee(source,first){
 if(!Object.hasOwn(rates,source))throw Error('unknown drop source');
 if(typeof first!=='boolean')throw Error('invalid first flag');
 return first?(source==='ordinaryBoss'?1:source==='largeBoss'?2:0):0;
}
