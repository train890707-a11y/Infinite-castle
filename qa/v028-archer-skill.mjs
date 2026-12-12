import assert from 'node:assert/strict';
import {skills} from '../game/src/battle/skills.js';
import {growth} from '../game/src/core/upgrades.js';
const make=(mp=100,mode='manual',scale=null,auras=null)=>skills({1:'CHR027'},[{id:1,x:30}],null,null,mode,scale,auras,...Array(13).fill(null),mp);
const e=(id,x,kind='G',pdef=0,windResist=0,hp=1000)=>({id,x,hp,template:{kind,pdef,windResist,mdef:999}});
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const results=[];function test(name,fn){try{fn();results.push({name,pass:true})}catch(err){results.push({name,pass:false,error:err.message})}}
function rolls(n){let seed=987654321;return Array.from({length:n},()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296})}
test('five distinct legal targets, ordered toward base',()=>{const s=make(),a=[e(6,60),e(1,10),e(2,20,'F'),e(3,30),e(4,40),e(5,50),e(7,0,'S'),e(8,96),e(9,1,'G',0,0,0)];assert.ok(s.cast(1,0,[...a,a[1]]));assert.deepEqual(s.snapshot(0,a).events.map(x=>x.id),[1,2,3,4,5]);eq(a[0].hp,1000)});
test('first 500%, later 350%, independently rolled',()=>{const s=make(),a=Array.from({length:5},(_,i)=>e(i,i+10));assert.ok(s.cast(1,0,a));const r=rolls(5);s.snapshot(0,a).events.forEach((v,i)=>{assert.equal(v.crit,r[i]<.15);eq(v.damage,11*(i?3.5:5)*(r[i]<.15?1.75:1))})});
test('per-target physical defense, penetration and wind resistance',()=>{const s=make(),a=Array.from({length:5},(_,i)=>e(i,i+10,'G',i*50,i*15));s.cast(1,20,a);s.snapshot(20,a).events.forEach((v,i)=>eq(v.damage,11*(i?3.5:5)*(rolls(5)[i]<.15?1.75:1)*100/(100+i*50*.75)*(1-i*.15)))});
test('35 MP and 22s cooldown boundaries',()=>{const s=make(),a=[e(1,20)];assert.ok(s.cast(1,0,a));eq(s.snapshot(0,a).mp,65);eq(s.snapshot(0,a).buttons[0].cd,22000);assert.equal(s.cast(1,21999,a),false);assert.ok(s.cast(1,22000,a));eq(s.snapshot(22000,a).mp,30)});
test('no legal target, insufficient MP, idle do not cast',()=>{const s=make();assert.equal(s.cast(1,0,[e(1,20,'S')]),false);eq(s.snapshot(0,[]).mp,100);assert.equal(make(34).cast(1,0,[e(1,20)]),false);assert.equal(make(100,'idle').cast(1,0,[e(1,20)]),false)});
test('kills counted once and range edge legal',()=>{const s=make(),a=[e(1,95,'F',0,0,1),e(2,95.01)];assert.ok(s.cast(1,0,a));assert.equal(s.snapshot(0,a).kills,1);eq(a[1].hp,1000);assert.equal(s.cast(1,22000,a),false)});
test('growth, aura, poison and weakness',()=>{const scale=growth({CHR027:21n});const s=make(100,'manual',scale,{buff:()=>({atk:1.5})}),v=e(1,20,'G',100,20);v.poisonUntil=1000;v.weakUntil=1000;s.cast(1,20,[v]);eq(s.snapshot(20,[v]).events[0].damage,11*scale.g('CHR027')*1.5*5*(rolls(1)[0]<.15?1.75:1)*100/(100+100*.9*.75)*.8*1.1)});
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
