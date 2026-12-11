export function numbers(){
 const integer=(v)=>{if(typeof v==="bigint")return v;if(typeof v==="string"&&/^(0|[1-9]\d*)$/.test(v))return BigInt(v);if(typeof v==="number"&&Number.isSafeInteger(v)&&v>=0)return BigInt(v);throw new TypeError("需要精確非負整數")};
 const positive=v=>{const n=integer(v);if(n<1n)throw new RangeError("等級或Wave必須大於0");return n};
 function root(n,k){n=integer(n);if(!Number.isSafeInteger(k)||k<1)throw new RangeError("root degree");if(n<2n||k===1)return n;const p=BigInt(k);let x=1n<<BigInt(Math.ceil(n.toString(2).length/k));while(true){const y=((p-1n)*x+n/x**(p-1n))/p;if(y>=x)return x;x=y;}}
 function scaledPowerFloor(n,d,p,q,a=1n,b=1n){n=integer(n);d=positive(d);a=integer(a);b=positive(b);if(!Number.isSafeInteger(p)||p<0||!Number.isSafeInteger(q)||q<1)throw new RangeError("power");return root((a**BigInt(q)*n**BigInt(p))/(b**BigInt(q)*d**BigInt(p)),q)}
 const growthFloor=(level,p,q,a=1n,b=1n)=>scaledPowerFloor(positive(level)+19n,20n,p,q,a,b);
 const levelCost=(level,a,b=1n)=>growthFloor(level,7,5,a,b);
 const goldFloor=(wave,a,b=1n)=>growthFloor(wave,13,10,a,b);
 function batchCost(level,count,a,b=1n){level=positive(level);count=integer(count);if(count>1000n)throw new RangeError("目前單批工具上限1000，非玩法等級上限");let total=0n;for(let i=0n;i<count;i++)total+=levelCost(level+i,a,b);return total;}
 function sci(v){v=integer(v);const s=v.toString();if(v===0n)return {m:0,e:0};return {m:Number(s.slice(0,15))/10**(Math.min(s.length,15)-1),e:s.length-1}}
 function norm(m,e){if(!Number.isFinite(m)||m<0||!Number.isSafeInteger(e))throw new RangeError("戰鬥數值非法");if(m===0)return {m:0,e:0};let k=Math.floor(Math.log10(m));let z=m/10**k;if(!Number.isFinite(z)||z===0)throw new RangeError("戰鬥數值超出介面");if(z>=10){z/=10;k++}if(z<1){z*=10;k--}if(!Number.isSafeInteger(e+k))throw new RangeError("exponent");return {m:z,e:e+k}}
 function growth(level,p,q){const s=sci(positive(level)+19n);const log=(Math.log10(s.m/20)+s.e)*p/q;const e=Math.floor(log);return norm(10**(log-e),e)}
 function mul(a,b){return norm(a.m*b.m,a.e+b.e)}
 function compare(a,b){if(a.m===0||b.m===0)return Math.sign(a.m-b.m);return a.e===b.e?Math.sign(a.m-b.m):Math.sign(a.e-b.e)}
 function add(a,b){if(a.m===0)return {...b};if(b.m===0)return {...a};if(compare(a,b)<0)[a,b]=[b,a];return norm(a.m+b.m*10**Math.max(-324,b.e-a.e),a.e)}
 function sub(a,b){if(compare(a,b)<=0)return {m:0,e:0};if(b.m===0)return {...a};return norm(a.m-b.m*10**Math.max(-324,b.e-a.e),a.e)}
 function bounded(level,k){const n=positive(level)-1n;k=positive(k);return Number(n*1000000000000000n/(n+k))/1e15}
 function format(v){v=integer(v);const s=v.toString();if(s.length<=3)return s;const i=Math.floor((s.length-1)/3),units=["","K","M","B","T","Qa","Qi","Sx","Sp","Oc","No"];const digits=i<units.length?s.length-i*3:1;const frac=s.slice(digits,digits+2).replace(/0+$/,"");return s.slice(0,digits)+(frac?"."+frac:"")+(i<units.length?units[i]:"e"+(s.length-1))}
 return {integer,positive,root,scaledPowerFloor,growthFloor,levelCost,goldFloor,batchCost,sci,norm,growth,mul,compare,add,sub,bounded,format};
}
