import {selectResetCheckpoint} from './reset-checkpoint-recovery.js?v=02930';
// Read one consistent main/backup pair from an explicitly injected adapter.
// A recovered backup is a preview only; never initialize, repair or write here.
export async function loadResetCheckpoint(adapter,data,units){
 const rules=structuredClone({data,units});
 const pair=await adapter.read();
 if(!pair||![pair.main,pair.backup].every(v=>v===null||typeof v==='string'))throw Error('invalid stored checkpoint pair');
 return selectResetCheckpoint(pair.main,pair.backup,rules.data,rules.units);
}
