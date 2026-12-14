// Decision 369/374: segment the existing numeric tool only. No player transaction.
import {numbers} from '../src/utils/numbers.js';
const numeric=numbers();
export function createSegmentedCost({segmentSize=50}={}){
 if(!Number.isSafeInteger(segmentSize)||segmentSize<1||segmentSize>1000)throw new RangeError('invalid segment size');
 let state=null;
 const snapshot=()=>state?{status:state.status,count:state.count,processed:state.processed,segments:state.segments,partial:state.partial,result:state.status==='complete'?state.partial:null}:{status:'idle',count:0,processed:0,segments:0,partial:0n,result:null};
 function start({level,count,a,b=1n}){
  const l=numeric.positive(level),n=numeric.integer(count);
  if(n>1000n)throw new RangeError('目前單批工具上限1000，非玩法等級上限');
  const coeff=numeric.integer(a),divisor=numeric.positive(b);
  state={status:n===0n?'complete':'running',level:l,count:Number(n),a:coeff,b:divisor,processed:0,segments:0,partial:0n};
  return snapshot();
 }
 function step(){
  if(!state||state.status!=='running')return snapshot();
  const length=Math.min(segmentSize,state.count-state.processed);
  const part=numeric.batchCost(state.level+BigInt(state.processed),BigInt(length),state.a,state.b);
  state.partial+=part;state.processed+=length;state.segments++;
  if(state.processed===state.count)state.status='complete';
  return snapshot();
 }
 function cancel(){if(state?.status==='running')state.status='cancelled';return snapshot()}
 return {start,step,cancel,snapshot};
}
