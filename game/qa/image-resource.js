// Decisions 360/362/374. Isolated on-demand image cache; no game art or persistence.
export function createImageResources({createImage=()=>new Image()}={}){
 const entries=new Map();let requests=0,hits=0,loads=0,failures=0;
 function get(src){
  if(typeof src!=='string'||!src.trim())throw new TypeError('invalid image source');
  requests++;
  if(entries.has(src)){hits++;return entries.get(src).promise}
  const entry={status:'pending',promise:null};
  let resolve,reject;entry.promise=new Promise((a,b)=>{resolve=a;reject=b});entries.set(src,entry);loads++;
  let image;
  const detach=()=>{if(image){image.onload=null;image.onerror=null}};
  function fail(){if(entry.status!=='pending')return;entry.status='failed';detach();entries.delete(src);failures++;reject(new Error('image load failed'))}
  function done(){if(entry.status!=='pending')return;entry.status='ready';detach();resolve(image)}
  try{image=createImage();image.onload=done;image.onerror=fail;image.src=src}catch{fail()}
  return entry.promise;
 }
 function snapshot(){let pending=0,ready=0;for(const e of entries.values())if(e.status==='pending')pending++;else ready++;return {requests,hits,loads,failures,pending,ready}}
 return {get,snapshot};
}
