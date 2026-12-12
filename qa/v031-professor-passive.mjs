import assert from 'node:assert/strict';
import {skills} from '../game/src/battle/skills.js';
import {attacks} from '../game/src/battle/attacks.js';
import {growth} from '../game/src/core/upgrades.js';
import {summons} from '../game/src/battle/summons.js';
import {simulation} from '../game/src/battle/spawn.js';
const slots=[{id:1,x:30},{id:2,x:30},{id:3,x:30}], e=()=>({id:1,x:40,hp:10000,template:{kind:'G',mdef:0,pdef:0}});
const mk=(id,prof=true,scale=null,mode='manual')=>skills({1:id,...(prof?{2:'CHR030'}:{})},slots,null,null,mode,scale,null,null,null,null,null,null,null,null,null,null,null,null,null,100);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const results=[];function test(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.stack})}}
function cast(id,prof,scale=null){const s=mk(id,prof,scale),enemy=e();assert.equal(s.cast(1,0,[enemy]),true);return {s,enemy,damage:10000-enemy.hp,button:s.snapshot(0,[enemy]).buttons[0]}}
test('other deployed character direct damage +10%, cooldown -8pp, cost unchanged',()=>{const a=cast('CHR001',false),b=cast('CHR001',true);eq(b.damage,a.damage*1.1);eq(b.button.cd,11040);eq(b.button.cost,a.button.cost)});
test('queued active hits get bonus independently',()=>{const a=cast('CHR001',false),b=cast('CHR001',true);for(let t=20;t<=600;t+=20){a.s.step(t,[a.enemy]);b.s.step(t,[b.enemy])}eq(10000-b.enemy.hp,(10000-a.enemy.hp)*1.1)});
test('facility excluded',()=>{const a=cast('FAC01',false),b=cast('FAC01',true);eq(a.damage,b.damage);eq(a.button.cd,b.button.cd)});
test('undeployed professor no bonus',()=>{const a=cast('CHR001',false);eq(a.button.cd,12000)});
test('basic attacks unchanged',()=>{const enemy=e(),enemy2=e(),a=attacks({1:'CHR001'},slots),b=attacks({1:'CHR001',2:'CHR030'},slots);a.step(0,[enemy]);b.step(0,[enemy2]);eq(a.snapshot().events.find(v=>v.slot===1).damage,b.snapshot().events.find(v=>v.slot===1).damage)});
test('cooldown additive points with real growth',()=>{const g=growth({CHR001:21n}),a=cast('CHR001',false,g),b=cast('CHR001',true,g);eq(a.button.cd-b.button.cd,960)});
test('cooldown not rewritten on repeated snapshots or rejected cast',()=>{const {s,enemy}=cast('CHR001',true);eq(s.snapshot(500,[enemy]).buttons[0].cd,10540);assert.equal(s.cast(1,500,[enemy]),false);eq(s.snapshot(500,[enemy]).buttons[0].cd,10540)});
test('simulation shared cast entry and idle blocks active',()=>{const magic=mk('CHR001'),sim=simulation([{at:0,template:{kind:'G',hp:10000,mdef:0,speed:100,range:0}}],null,null,null,magic);for(let i=0;i<5;i++)sim.step();assert.equal(sim.cast(1),true);eq(sim.snapshot().magic.buttons[0].cd,11040);const idle=mk('CHR001',true,null,'idle');assert.equal(idle.cast(1,0,[e()]),false);assert.equal(idle.snapshot(0,[e()]).buttons[0].cd,0)});
test('special active archer damage',()=>{const a=cast('CHR027',false),b=cast('CHR027',true);eq(b.damage,a.damage*1.1);eq(a.button.cd-b.button.cd,1760)});
test('summoned unit attacks unchanged',()=>{const a=summons({1:'CHR024'},slots),b=summons({1:'CHR024',2:'CHR030'},slots),x=e(),y=e();a.cast(0);b.cast(0);a.step(0,[x]);b.step(0,[y]);eq(x.hp,y.hp);assert.ok(x.hp<10000)});
const failed=results.filter(r=>!r.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
