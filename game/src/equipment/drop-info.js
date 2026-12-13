import {qualityWeights,dropRateBps,firstClearGuarantee} from './drop-rates.js?v=02560';
// Public base probabilities only. No current Wave, replay modifiers, RNG or special pool data.
export function publicDropInfo(){
 const qualities=['normal','fine','rare','epic','legendary','mythic'];
 const sources=['elite','ordinaryBoss','largeBoss','clear'];
 const baseDrops=[{source:'normal',rateBps:0,firstClearExtra:0},...sources.map(source=>({source,rateBps:dropRateBps(source,1n,1n,false),firstClearExtra:firstClearGuarantee(source,true)}))];
 const qualityPools=['general','ordinaryBoss','largeBoss'].map(source=>{
  const {weights,total}=qualityWeights(source,1n);
  return {source,qualityBps:Object.fromEntries(qualities.map((q,i)=>{const bps=weights[i]*10000/total;if(!Number.isInteger(bps))throw Error('non-integral base probability');return [q,bps]}))};
 });
 return {baseDrops,qualityPools};
}
