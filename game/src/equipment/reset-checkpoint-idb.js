// QA-only IndexedDB adapter. No live game or existing battle QA database access.
export const resetCheckpointQAPrefix='InfiniteCastleResetCheckpointQA96-';
export async function createResetCheckpointIDB(name){
 if(typeof name!=='string'||!/^InfiniteCastleResetCheckpointQA96-[a-zA-Z0-9-]{1,80}$/.test(name))throw Error('isolated QA database required');
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open(name,1);let blocked=false;
  r.onupgradeneeded=()=>r.result.createObjectStore('checkpoints');
  r.onblocked=()=>{blocked=true;reject(Error('checkpoint database blocked'))};
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{if(blocked)r.result.close();else resolve(r.result)};
 });
 db.onversionchange=()=>db.close();
 function transaction(mode,apply){return new Promise((resolve,reject)=>{
  const t=db.transaction('checkpoints',mode),s=t.objectStore('checkpoints');
  let result,reason;
  t.oncomplete=()=>resolve(result);
  t.onabort=()=>reject(reason||t.error||Error('checkpoint transaction aborted'));
  const r=s.get('pair');
  r.onsuccess=()=>{try{
   const pair=r.result===undefined?{main:null,backup:null}:r.result;
   if(!pair||![pair.main,pair.backup].every(v=>v===null||typeof v==='string'))throw Error('invalid stored checkpoint pair');
   result=apply(pair,s);
  }catch(e){reason=e;t.abort()}};
 });}
 const read=()=>transaction('readonly',pair=>({...pair}));
 async function compareAndSwap(expected,next){
  if(!expected||!next||![expected.main,expected.backup,next.main,next.backup].every(v=>v===null||typeof v==='string'))throw Error('invalid checkpoint pair');
  const before={main:expected.main,backup:expected.backup},after={main:next.main,backup:next.backup};
  return transaction('readwrite',(pair,s)=>{
   if(pair.main!==before.main||pair.backup!==before.backup)throw Error('checkpoint conflict');
   if(typeof after.main!=='string'||after.backup!==pair.main)throw Error('invalid checkpoint rotation');
   s.put(after,'pair');return {...after};
  });
 }
 return {read,compareAndSwap,close:()=>db.close()};
}
