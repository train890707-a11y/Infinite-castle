// Decisions 367/374: isolated FAC09 single-target search; no combat integration.
const eligible=(x,e)=>e.hp>0&&['G','S'].includes(e.template.kind)&&!e.template.boss&&Math.abs(e.x-x)<=20;
const order=(a,b)=>a.x-b.x||a.id-b.id;
// Reference: existing FAC09 normal attack in game/src/battle/attacks.js.
export const referenceTarget=(x,enemies)=>enemies.filter(e=>eligible(x,e)).sort(order)[0];
export function scanTarget(x,enemies){
 let best;
 for(const e of enemies){if(eligible(x,e)&&(!best||order(e,best)<0))best=e;}
 return best;
}
const enemy=(id,x,kind='G',hp=100,boss=false)=>({id,x,hp,template:{kind,boss}});
export function fixedCases(){
 const cases=[['empty',50,[]],['ineligible',50,[enemy(1,50,'F'),enemy(2,50,'G',0),enemy(3,50,'G',100,true),enemy(4,29.999),enemy(5,70.001)]],['inclusive range',50,[enemy(1,70,'S'),enemy(2,30)]],['not nearest',50,[enemy(1,49),enemy(2,31)]],['tie ID',50,[enemy(9,40),enemy(2,40,'S')]],['duplicate key stable',50,[enemy(2,40,'S'),enemy(2,40)]],['mixed forty',50,Array.from({length:40},(_,i)=>enemy(40-i,30+(i%9)*5,['G','S','F'][i%3],i%7?100:0,i%11===0))]];
 return cases;
}
export function runTargetChecks(){
 const rows=fixedCases().map(([name,x,arr])=>{const before=JSON.stringify(arr),expected=referenceTarget(x,arr),actual=scanTarget(x,arr);return {name,count:arr.length,expectedIndex:expected?arr.indexOf(expected):-1,actualIndex:actual?arr.indexOf(actual):-1,unchanged:before===JSON.stringify(arr),pass:expected===actual&&before===JSON.stringify(arr)}});
 return {status:rows.every(r=>r.pass)?'PASS':'FAIL',rows};
}
