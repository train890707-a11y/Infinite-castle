// Run only from the frozen, re-extracted candidate. No real save access.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {numbers} from '../game/src/utils/numbers.js';
import {selfTest} from '../game/src/utils/self-test.js';
import {validate} from '../game/src/core/validate.js';
import {createController} from '../game/src/core/controller.js';
import {upgrades,growth,upgradeTest} from '../game/src/core/upgrades.js';
import {codec,saveTest} from '../game/src/core/storage.js';
import {schedule,simulation,test} from '../game/src/battle/spawn.js';
import {attacks,attackTest} from '../game/src/battle/attacks.js';
import {knight,meleeTest} from '../game/src/battle/knight.js';
import {barrier,barrierTest} from '../game/src/battle/barrier.js';
import {defense,defenseTest} from '../game/src/battle/defense.js';
import {skills,skillTest} from '../game/src/battle/skills.js';
import {rewards,outcome,rewardTest} from '../game/src/battle/rewards.js';
import {integration} from '../game/src/core/integration.js';
import {golem,reflection} from '../game/src/battle/golem.js';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const config=JSON.parse(read('../game/data/initial.json')),data=JSON.parse(read('../game/data/enemies.json'));
const numeric=numbers(),up=upgrades(numeric),c=codec(config,up);
const results=[];let currentPassed=0;
function run(name,fn){currentPassed=0;try{const r=fn();const passed=typeof r==='number'?r:r.count;results.push({name,passed,failed:0,...(r?.rows?{rows:r.rows}:{})});}catch(e){const m=String(e.message);const n=m.match(/(?:^|\s)(\d+)(?:\s|$)/);results.push({name,passed:currentPassed|| (n?Number(n[1])-1:null),failed:1,firstFailure:m,stack:e.stack});}}
function golemTest(){let n=0;const ok=(v,label,actual)=>{if(!v)throw Error('golem '+(n+1)+' '+label+' actual '+JSON.stringify(actual));n++;currentPassed=n;};const slots=[{id:1,x:30}],p={1:'CHR025'},rock=golem(p,slots);ok(rock.snapshot().hp===260&&rock.snapshot().energy===0,'initial');ok(Math.abs(rock.damage(16.5,true,0,0)-8.5)<1e-8,'magic damage');ok(rock.snapshot().energy===10,'energy');rock.damage(1,false,0,499);ok(rock.snapshot().energy===10,'CD');rock.damage(1,false,0,500);ok(rock.snapshot().energy===12,'physical');rock.damage(1,true,0,1000,false);ok(rock.snapshot().energy===12,'DOT');for(let t=1500;t<=6500;t+=500)rock.damage(1,true,0,t);ok(rock.snapshot().energy===100,'cap');ok(rock.cast(7000)===3.5,'mult');ok(rock.snapshot().energy===0&&Math.abs(rock.snapshot().shield-104)<1e-8,'shield');let hp=rock.snapshot().hp;rock.damage(12,false,0,7500);ok(rock.snapshot().hp===hp&&Math.abs(rock.snapshot().shield-94)<1e-8,'absorb');rock.move(17000,[]);ok(rock.snapshot().shield===0,'expire');const fresh=golem(p,slots);ok(fresh.cast(0)===1.5&&fresh.snapshot().shield===52,'zero energy');
// Preserved correction: defense has 9 optional arguments between pillar and rock.
const mkDef=b=>defense(null,null,false,...Array(9).fill(null),b);
const d=mkDef(rock);ok(d.livingFront().some(x=>x.id==='golem'),'livingFront contains golem',d.livingFront());ok(d.healTarget('golem',20),'heal');
const mkSkill=(b,sl,d)=>skills(p,sl,null,d,'manual',...Array(14).fill(null),b);
const ss=mkSkill(rock,slots,d);ok(ss.cast(1,18000,[]),'cast');ok(ss.snapshot(18000,[]).mp===20,'MP');const r=reflection(true);ok(r.gain(10,0,1)===null,'reflect');ok(r.gain(20,500,2)===2,'reflect');ok(r.gain(30,1000,3)===null,'reflect CD');ok(r.gain(1,2500,4)===4,'reflect after CD');ok(reflection().gain(100,0,1)===null,'locked');
const spawnText=read('../game/src/battle/spawn.js'),main=read('../game/src/main.js'),storage=read('../game/src/core/storage.js');ok(spawnText.includes('rock?.intercept')&&main.includes('pets,rock,null,focus,forbidden,curse);const w')&&main.includes('protect,pets,rock,{baseId:config.base.id,wave:Number(game.snapshot().wave)});const sword'),'wiring');ok(storage.includes('schemaVersion:30'),'schema');const sl=[{id:1,x:98}],b=golem(p,sl),dd=mkDef(b),aa=attacks(p,sl,...Array(11).fill(null),b),mm=mkSkill(b,sl,dd),battle=simulation([{at:0,template:{id:'E001',kind:'G',hp:10000,atk:12,range:5,speed:5,interval:1000,points:1}}],aa,null,dd,mm,...Array(7).fill(null),b);for(let i=0;i<80;i++)battle.step();ok(battle.snapshot().golem?.held.length===1,'integrated intercept',battle.snapshot().golem);ok(battle.snapshot().golem.energy>0,'integrated energy',battle.snapshot().golem);ok(battle.snapshot().golem.hp<260,'integrated damage');ok(battle.cast(1),'integrated cast');ok(battle.snapshot().golem.energy===0&&battle.snapshot().golem.shield>=52,'integrated shield');return n;}
run('golem: reconstructed 28 assertions',golemTest);
run('numbers/config',()=>selfTest(numeric,config,validate));
run('spawn',()=>test(data,schedule,simulation));
run('attacks',()=>attackTest(attacks,simulation,schedule,data));
run('knight',()=>meleeTest(knight));
run('barrier',()=>barrierTest(barrier));
run('rewards',()=>rewardTest(numeric,rewards,outcome));
run('upgrades',()=>upgradeTest(numeric,upgrades,growth));
run('save',()=>saveTest(c,createController,config,up));
run('schema 24→25 migration (new independent test)',()=>{let n=0;const ok=(v,label)=>{if(!v)throw Error('migration '+(n+1)+' '+label);n++;currentPassed=n};const g=createController(config,up),legacy=c.encode(g.snapshot());delete legacy.levels.CHR025;delete legacy.spent.CHR025;const migrated=c.decode(legacy,false,24);ok(migrated.levels.CHR025===1n,'new level defaults to 1');ok(migrated.spent.CHR025===0n,'new invested amount defaults to 0');ok(migrated.gold===g.snapshot().gold,'gold preserved');ok(!migrated.owned.includes('CHR025'),'no accidental ownership');return n});
run('skills',()=>skillTest(skills));run('defense',()=>defenseTest(defense));
run('Wave 1–10 integration',()=>integration({numeric,up,growth,create:createController,codec,schedule,simulation,attacks,knight,defense,skills,rewards,outcome,data,config}));
const report={passed:results.reduce((s,x)=>s+(x.passed??0),0),failed:results.reduce((s,x)=>s+x.failed,0),results};console.log(JSON.stringify(report,null,2));if(report.failed)process.exitCode=1;
