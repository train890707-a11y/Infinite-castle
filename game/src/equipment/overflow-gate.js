import {validateInventory} from './validate.js?v=02550';
// Only the overflow restriction; other battle and supply requirements remain independent.
export function overflowGate(items,data,units){
 const {overflow}=validateInventory(items,data,units);
 const blocked=overflow>0;
 return {overflowCount:overflow,blocksNewBattle:blocked,blocksShop:blocked,blocksCraft:blocked};
}
