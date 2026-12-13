import {strengthenForAccount,strengthenBatchForAccount,rerollForAccount} from './account-preview.js?v=02800';
// Decisions 076: only this round's historical progression, not main-account flags.
export function strengthenForRebirth(items,id,levels,data,units,{roundHighestCleared,inBattle}={}){
 return strengthenForAccount(items,id,levels,data,units,{highestCleared:roundHighestCleared,inBattle});
}
export function strengthenBatchForRebirth(items,id,levels,data,units,{roundHighestCleared,inBattle,quantity}={}){
 return strengthenBatchForAccount(items,id,levels,data,units,{highestCleared:roundHighestCleared,inBattle,quantity});
}
export function rerollForRebirth(items,id,data,units,{roundHighestCleared,inBattle}={}){
 return rerollForAccount(items,id,data,units,{highestCleared:roundHighestCleared,inBattle});
}
