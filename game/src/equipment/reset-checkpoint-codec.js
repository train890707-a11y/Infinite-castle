import {restoreResetSession} from './reset-session.js?v=02890';
// Independent checkpoint transport, not the game save format or a trust mechanism.
// Tag every node so arbitrary strings and object keys cannot collide with BigInt tags.
function pack(x){
 if(x===null)return ['null'];
 if(typeof x==='bigint')return ['bigint',String(x)];
 if(typeof x==='string'||typeof x==='boolean')return [typeof x,x];
 if(typeof x==='number'&&Number.isFinite(x))return ['number',Object.is(x,-0)?'-0':x];
 if(Array.isArray(x)&&Object.keys(x).length===x.length&&Array.from({length:x.length},(_,i)=>Object.hasOwn(x,i)).every(Boolean))return ['array',x.map(pack)];
 if(x&&typeof x==='object'&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null))return ['object',Object.entries(x).map(([k,v])=>[k,pack(v)])];
 throw Error('unsupported checkpoint value');
}
function unpack(n){
 if(!Array.isArray(n))throw Error('invalid checkpoint node');
 const [tag,v]=n;
 if(tag==='null'&&n.length===1)return null;
 if(n.length!==2)throw Error('invalid checkpoint node length');
 if(tag==='bigint'&&typeof v==='string'&&/^(0|-?[1-9][0-9]*)$/.test(v))return BigInt(v);
 if((tag==='string'||tag==='boolean')&&typeof v===tag)return v;
 if(tag==='number'&&(v==='-0'||typeof v==='number'&&Number.isFinite(v)))return v==='-0'?-0:v;
 if(tag==='array'&&Array.isArray(v))return v.map(unpack);
 if(tag==='object'&&Array.isArray(v)){
  const seen=new Set(),entries=[];
  for(const pair of v){if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||seen.has(pair[0]))throw Error('invalid checkpoint key');seen.add(pair[0]);entries.push([pair[0],unpack(pair[1])]);}
  return Object.fromEntries(entries);
 }
 throw Error('invalid checkpoint value');
}
export function encodeResetCheckpoint(checkpoint,data,units){
 const canonical=restoreResetSession(checkpoint,data,units).exportCheckpoint();
 return JSON.stringify(['reset-checkpoint',1,pack(canonical)]);
}
export function decodeResetCheckpoint(text,data,units){
 if(typeof text!=='string')throw Error('checkpoint text required');
 const root=JSON.parse(text);
 if(!Array.isArray(root)||root.length!==3||root[0]!=='reset-checkpoint'||root[1]!==1)throw Error('unsupported checkpoint format');
 return restoreResetSession(unpack(root[2]),data,units).exportCheckpoint();
}
