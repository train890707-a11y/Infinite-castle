import {encodeResetCheckpoint,decodeResetCheckpoint} from './reset-checkpoint-codec.js?v=02900';
// SHA-256 detects corruption, not authenticity or rollback. No persistence.
async function digest(payload){
 const bytes=new TextEncoder().encode(payload);
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function sealResetCheckpoint(checkpoint,data,units){
 const payload=encodeResetCheckpoint(checkpoint,data,units);
 return JSON.stringify(['reset-checkpoint-sha256',1,payload,await digest(payload)]);
}
export async function openResetCheckpoint(text,data,units){
 if(typeof text!=='string')throw Error('integrity text required');
 const envelope=JSON.parse(text);
 if(!Array.isArray(envelope)||envelope.length!==4||envelope[0]!=='reset-checkpoint-sha256'||envelope[1]!==1||typeof envelope[2]!=='string'||typeof envelope[3]!=='string'||!/^[0-9a-f]{64}$/.test(envelope[3]))throw Error('invalid integrity envelope');
 const payload=envelope[2];
 if(await digest(payload)!==envelope[3])throw Error('checkpoint integrity mismatch');
 return decodeResetCheckpoint(payload,data,units);
}
