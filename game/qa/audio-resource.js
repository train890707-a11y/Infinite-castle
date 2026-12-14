// Decisions 361/362/374: isolated on-demand decoded audio cache and playback.
// No gameplay, storage, final sound assets, or automatic playback policy.
export function createAudioResources({createContext=()=>new AudioContext(),loadBytes=async src=>{const r=await fetch(src);if(!r.ok)throw Error('audio fetch failed');return r.arrayBuffer()}}={}){
 const entries=new Map(),active=new Map();let context,nextId=0,requests=0,hits=0,loads=0,failures=0,plays=0,stops=0,ends=0;
 const validate=src=>{if(typeof src!=='string'||!src.trim())throw new TypeError('invalid audio source')};
 const ctx=()=>context??(context=createContext());
 function get(src){
  validate(src);requests++;
  if(entries.has(src)){hits++;return entries.get(src).promise}
  const entry={status:'pending',promise:null};loads++;
  // Defer work until the entry is installed; synchronous factory failures also reject.
  entry.promise=Promise.resolve().then(async()=>{const c=ctx(),bytes=await loadBytes(src),buffer=await c.decodeAudioData(bytes);entry.status='ready';return buffer}).catch(error=>{entries.delete(src);failures++;throw error});
  entries.set(src,entry);return entry.promise;
 }
 async function play(src){
  validate(src);
  // Resume within the caller's gesture, before awaiting any resource load.
  const c=ctx(),resume=c.state==='running'?Promise.resolve():c.resume();
  const [,buffer]=await Promise.all([resume,get(src)]);
  const source=c.createBufferSource(),id=++nextId;let resolve,finished=false;
  const ended=new Promise(r=>{resolve=r}),entry={source,reason:'ended'};
  function finish(){if(finished)return;finished=true;active.delete(id);source.onended=null;source.disconnect();if(entry.reason==='ended')ends++;resolve(entry.reason)}
  source.onended=finish;
  try{source.buffer=buffer;source.connect(c.destination);active.set(id,entry);source.start();plays++}catch(error){active.delete(id);source.onended=null;source.disconnect();throw error}
  return {id,ended};
 }
 function stop(id){const entry=active.get(id);if(!entry)return false;entry.reason='stopped';try{entry.source.stop()}catch(error){entry.reason='ended';throw error}active.delete(id);stops++;return true}
 function snapshot(){let pending=0,ready=0;for(const e of entries.values())if(e.status==='pending')pending++;else ready++;return {requests,hits,loads,failures,pending,ready,active:active.size,plays,stops,ends}}
 return {get,play,stop,snapshot};
}
