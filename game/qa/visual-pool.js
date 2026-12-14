// Decisions 363/374: reusable synthetic short-lived visual records only.
// No combat objects, resource limits, persistence or production assets.
export function createVisualPool(){
 const free=[],active=new Map();let created=0,reused=0,released=0;
 function acquire({x,y,opacity}){
  if(![x,y,opacity].every(Number.isFinite)||opacity<0||opacity>1)throw new RangeError('invalid visual record');
  const record=free.pop();const object=record??{x:0,y:0,opacity:0};
  if(record)reused++;else created++;
  Object.assign(object,{x,y,opacity});const lease=Object.freeze({});active.set(lease,object);return lease;
 }
 function inspect(lease){const object=active.get(lease);return object?{...object}:null}
 // QA-only identity check; never expose a mutable pooled object or a stale lease.
 function identity(lease){const object=active.get(lease);return object?identities.get(object)??makeIdentity(object):null}
 const identities=new WeakMap();function makeIdentity(object){const id=Object.freeze({});identities.set(object,id);return id}
 function release(lease){const object=active.get(lease);if(!object)return false;active.delete(lease);Object.assign(object,{x:0,y:0,opacity:0});free.push(object);released++;return true}
 function clear(){for(const lease of active.keys())release(lease);free.length=0}
 function snapshot(){return {created,reused,released,active:active.size,idle:free.length}}
 return {acquire,inspect,identity,release,clear,snapshot};
}
