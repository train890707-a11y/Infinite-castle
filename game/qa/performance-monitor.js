// Decision 372: QA-only timing and explicitly scoped snapshot counts.
// No simulation input, scheduling, storage, or device performance policy.
export function createPerformanceMonitor(now=()=>performance.now()){
 let steps=0,samples=0,total=0,last=null,max=null;
 function measureStep(step){
  const start=now();const result=step();const elapsed=now()-start;steps++;
  if(Number.isFinite(elapsed)&&elapsed>=0){samples++;total+=elapsed;last=elapsed;max=max===null?elapsed:Math.max(max,elapsed)}
  return result;
 }
 const length=a=>Array.isArray(a)?a.length:0;
 function snapshot(s){
  const retainedEvents={attack:length(s.events),burn:length(s.burnEvents),magic:length(s.magic?.events),defense:length(s.defense?.events),summon:length(s.summons?.events)};
  const objectCounts={enemies:length(s.enemies),summons:length(s.summons?.units),frontlineRecords:['guard','barrier','black','zombie','tiger','turtle','golem'].filter(k=>s[k]!=null).length};
  return {steps,timingSamples:samples,lastLogicMs:last,meanLogicMs:samples?total/samples:null,maxLogicMs:max,retainedEvents,objectCounts};
 }
 return {measureStep,snapshot};
}
