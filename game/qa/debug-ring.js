// Decisions 371/374: isolated, bounded synthetic debug records; no game integration.
export function createDebugRing(capacity){
 if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('invalid capacity');
 const slots=new Array(capacity);let start=0,size=0;
 function append(message){
  if(typeof message!=='string')throw new TypeError('expected string');
  if(size<capacity){slots[(start+size)%capacity]=message;size++;}
  else{slots[start]=message;start=(start+1)%capacity;}
 }
 function snapshot(){return Array.from({length:size},(_,i)=>slots[(start+i)%capacity]);}
 function clear(){slots.fill(undefined);start=0;size=0;}
 return {append,snapshot,clear};
}
export function runDebugRingChecks(){
 const r=createDebugRing(3),rows=[];
 const record=(name,expected)=>{const actual=r.snapshot();rows.push({name,expected,actual,pass:JSON.stringify(actual)===JSON.stringify(expected)});};
 record('initial',[]);r.append('A');r.append('B');record('partial',['A','B']);r.append('C');record('full',['A','B','C']);r.append('D');record('wrap',['B','C','D']);r.append('E');r.append('F');r.append('G');record('multiple wraps',['E','F','G']);
 const detached=r.snapshot();detached[0]='changed';record('detached snapshot',['E','F','G']);
 let rejected=false;try{r.append(123)}catch(e){rejected=e instanceof TypeError;}record('invalid append unchanged',['E','F','G']);rows.at(-1).pass&&=rejected;
 r.clear();record('clear',[]);r.append('H');record('reuse',['H']);
 return {status:rows.every(row=>row.pass)?'PASS':'FAIL',rows};
}
