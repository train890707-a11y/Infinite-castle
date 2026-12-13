import {validateResetCheckpointImport} from './reset-checkpoint-import.js?v=021020';
// Read-only file validation; no storage access or overwrite authorization.
export async function validateResetCheckpointFile(file,data,units){
 const rules=structuredClone({data,units});
 if(!(file instanceof Blob))throw Error('invalid checkpoint file');
 const json=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());
 return validateResetCheckpointImport(json,rules.data,rules.units);
}
