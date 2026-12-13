import {openResetCheckpoint} from './reset-checkpoint-integrity.js?v=02910';
// Validation only, not authorization, confirmation, migration or commit.
// No storage dependency. Existing format and validation rules remain unchanged.
export async function validateResetCheckpointImport(json,data,units){
 const rules=structuredClone({data,units});
 const checkpoint=await openResetCheckpoint(json,rules.data,rules.units);
 return {json,checkpoint};
}
