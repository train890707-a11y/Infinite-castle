// Decisions 366/374: isolated cache of existing character/facility growth factors.
// A single current level per known ID; no player state, combat modifiers or new level limits.
import {numbers} from '../src/utils/numbers.js';
import {growth,upgrades} from '../src/core/upgrades.js';
export function createAttributeGrowthCache(){
 const numeric=numbers(),ids=upgrades(numeric).costs,entries=new Map();let hits=0,computations=0,updates=0;
 function factor(id,level){
  if(typeof id!=='string'||!Object.hasOwn(ids,id)||! /^(CHR|FAC)/.test(id))throw new RangeError('unknown character/facility');
  const l=numeric.positive(level),old=entries.get(id);
  if(old?.level===l){hits++;return old.value}
  const value=growth({[id]:l}).g(id); // Existing formula and numeric representation, unchanged.
  computations++;if(old)updates++;
  entries.set(id,{level:l,value});return value;
 }
 const snapshot=()=>({size:entries.size,hits,computations,updates});
 function clear(){entries.clear();hits=computations=updates=0;return snapshot()}
 return {factor,snapshot,clear};
}
