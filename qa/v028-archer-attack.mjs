import assert from 'node:assert/strict';
import {attacks} from '../game/src/battle/attacks.js';
const create=(scale=null,auras=null)=>attacks({1:'CHR027'},[{id:1,x:30}],null,scale,null,auras);
const e=(id,x,kind='G',hp=1000,pdef=0,mdef=0)=>({id,x,hp,template:{kind,pdef,mdef}});
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const results=[];function test(name,fn){try{fn();results.push({name,pass:true})}catch(err){results.push({name,pass:false,error:err.message});}}
test('closest to base, not lowest HP or closest to archer; single target',()=>{const a=create(),near=e(3,5),middle=e(1,30,'F',20),far=e(2,70);a.step(0,[far,middle,near]);eq(near.hp,989);eq(middle.hp,20);eq(far.hp,1000);assert.equal(a.snapshot().events[0].id,3)});
test('flying valid; spirit, dead and out-of-range excluded',()=>{const a=create(),spirit=e(1,0,'S'),dead=e(2,1,'G',0),fly=e(3,95,'F'),outside=e(4,95.01);a.step(0,[outside,spirit,dead,fly]);eq(fly.hp,989);eq(spirit.hp,1000);eq(outside.hp,1000)});
test('no legal target does not consume attack interval',()=>{const a=create(),spirit=e(1,10,'S'),outside=e(2,96);a.step(0,[spirit,outside]);assert.equal(a.snapshot().hits,0);const ground=e(3,20);a.step(20,[ground]);assert.equal(a.snapshot().hits,1)});
test('equal distance tie uses stable enemy ID',()=>{const a=create(),first=e(1,20),second=e(2,20);a.step(0,[second,first]);assert.equal(a.snapshot().events[0].id,1)});
test('1250ms attack interval, exact boundary',()=>{const a=create(),v=e(1,40);a.step(0,[v]);a.step(1249,[v]);assert.equal(a.snapshot().hits,1);a.step(1250,[v]);assert.equal(a.snapshot().hits,2);a.step(2499,[v]);assert.equal(a.snapshot().hits,2);a.step(2500,[v]);assert.equal(a.snapshot().hits,3)});
test('11 base damage, physical defense only',()=>{const a=create(),v=e(1,40,'G',1000,100,900);a.step(0,[v]);eq(v.hp,994.5);eq(a.snapshot().events[0].damage,5.5);assert.equal(a.snapshot().events[0].crit,false)});
test('unaffected by elemental resistances',()=>{const a=create(),v=e(1,40);Object.assign(v.template,{fireResist:100,iceResist:100,lightningResist:100,lightResist:100,darkResist:100});a.step(0,[v]);eq(v.hp,989)});
test('existing weakness and poison physical defense effects',()=>{const a=create(),v=e(1,40,'G',1000,100);v.poisonUntil=2000;v.weakUntil=2000;a.step(20,[v]);eq(1000-v.hp,11*100/190*1.1)});
test('level and aura growth use existing engine',()=>{const a=create({g:()=>2},{buff:()=>({atk:1.5,speed:2})}),v=e(1,40);a.step(0,[v]);eq(v.hp,967);a.step(624,[v]);assert.equal(a.snapshot().hits,1);a.step(625,[v]);assert.equal(a.snapshot().hits,2)});
test('kill count once; no attacking dead enemy',()=>{const a=create(),v=e(1,40,'G',1);a.step(0,[v]);eq(v.hp,0);a.step(1250,[v]);assert.equal(a.snapshot().kills,1);assert.equal(a.snapshot().hits,1)});
test('deterministic 15% critical threshold and 175% damage: 1000 attacks',()=>{const a=create(),v=e(1,40,'G',1e9);let seed=123456789,crits=0;for(let i=0;i<1000;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const want=(seed>>>0)/4294967296<.15;a.step(i*10000,[v]);const event=a.snapshot().events.at(-1);assert.equal(event.crit,want,`attack ${i+1}`);eq(event.damage,want?19.25:11);if(want)crits++;}assert.equal(a.snapshot().hits,1000);assert.ok(crits>0&&crits<1000);console.error(`critical count ${crits}/1000`)});
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
