import {openResetCheckpoint} from './reset-checkpoint-integrity.js?v=02910';
// Read-only selection of supplied main/backup envelopes. No database, writes or rollback guarantee.
// A recognizable but unsupported main envelope is never replaced with a backup.
export async function selectResetCheckpoint(main,backup,data,units){
 const rules=structuredClone({data,units});
 if(main===null&&backup===null)return {source:'empty',checkpoint:null,sealed:null,possibleProgressLoss:false};
 if(typeof main==='string'){
  let header;try{header=JSON.parse(main)}catch{}
  if(Array.isArray(header)&&header[0]==='reset-checkpoint-sha256'&&header[1]!==1)throw Error('incompatible main checkpoint');
  try{return {source:'main',checkpoint:await openResetCheckpoint(main,rules.data,rules.units),sealed:main,possibleProgressLoss:false}}catch(e){
   // The decoder reaches this error only after the envelope digest is verified.
   if(e.message==='unsupported checkpoint format'){
    let payload;try{payload=JSON.parse(header[2])}catch{}
    if(Array.isArray(payload)&&payload[0]==='reset-checkpoint'&&payload[1]!==1)throw Error('incompatible main checkpoint');
   }
  }
 }
 if(typeof backup==='string'){
  try{return {source:'backup',checkpoint:await openResetCheckpoint(backup,rules.data,rules.units),sealed:backup,possibleProgressLoss:true}}catch{}
 }
 throw Error('no valid checkpoint');
}
