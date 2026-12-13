// Decision 368: isolated rendering scheduler; no inventory mutation or player policy.
export function createBagBatch({request,cancel,clear,append,update,batchSize=50}){
 if(!Number.isSafeInteger(batchSize)||batchSize<1)throw Error('invalid batch size');
 let generation=0,pending=null,rows=[],rendered=0,active=false;
 const snapshot=()=>({active,total:rows.length,rendered});
 function stop(){++generation;if(pending!==null)cancel(pending);pending=null;active=false;return snapshot()}
 function start(input){
  const copy=structuredClone(input);if(!Array.isArray(copy))throw Error('invalid rows');
  stop();rows=copy;rendered=0;active=rows.length>0;const id=generation;clear();update(snapshot());
  function batch(){if(id!==generation||!active)return;pending=null;
   const end=Math.min(rendered+batchSize,rows.length);append(structuredClone(rows.slice(rendered,end)));rendered=end;active=rendered<rows.length;update(snapshot());if(active&&id===generation)pending=request(batch);
  }
  if(active&&id===generation)pending=request(batch);return snapshot();
 }
 function cancelRender(){stop();update(snapshot());return snapshot()}
 return {start,cancel:cancelRender,snapshot};
}
