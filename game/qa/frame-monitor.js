// QA-only requestAnimationFrame cadence, not presented or game-rendered FPS.
export function createFrameMonitor({request,cancel,update}){
 let active=false,pending=null,generation=0,first=null,last=null,intervals=0,elapsed=0;
 const snapshot=()=>({active,intervals,elapsedMs:elapsed,callbackHz:intervals?1000*intervals/elapsed:null});
 function stop(){active=false;++generation;if(pending!==null)cancel(pending);pending=null;update(snapshot());return snapshot()}
 function start(){if(active)return snapshot();active=true;first=last=null;intervals=elapsed=0;const id=++generation;
  function frame(t){if(!active||id!==generation)return;pending=null;
   if(Number.isFinite(t)&&(last===null||t>last)){if(first===null)first=t;else{intervals++;elapsed=t-first}last=t}
   update(snapshot());if(active&&id===generation)pending=request(frame);
  }
  pending=request(frame);update(snapshot());return snapshot();
 }
 return {start,stop,snapshot};
}
