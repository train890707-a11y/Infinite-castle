import {previewResetEquipment} from './reset-level.js?v=02850';
// Decisions 078–080: read a single account's actual level-up debit ledger.
// No cost reconstruction, account selection, mutation, credit or persistence.
export function previewResetRefund(items,unitId,account,data,units,inBattle){
 if(inBattle!==false||!account||account.active!==null)throw Error('out-of-battle required');
 if(!Array.isArray(account.owned)||!account.owned.includes(unitId)||!units.some(u=>u.id===unitId))throw Error('owned unit required');
 if(!account.levels||!Object.hasOwn(account.levels,unitId)||!account.spent||!Object.hasOwn(account.spent,unitId))throw Error('actual investment required');
 const level=account.levels[unitId],spent=account.spent[unitId];
 if(typeof level!=='bigint'||level<=1n||typeof spent!=='bigint'||spent<=0n)throw Error('invalid level or investment');
 const equipment=previewResetEquipment(items,unitId,{[unitId]:String(level)},data,units,inBattle);
 return {...equipment,currentLevel:String(level),actualSpent:String(spent),refund:String(spent*80n/100n)};
}
