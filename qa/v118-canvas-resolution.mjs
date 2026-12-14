import assert from 'node:assert/strict';
import {syncCanvasResolution as sync} from '../game/qa/canvas-resolution.js';
const results=[];function check(name,f){try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
function fixture(w=300,h=150){const writes=[];return {writes,get width(){return w},set width(v){writes.push(['width',v]);w=v},get height(){return h},set height(v){writes.push(['height',v]);h=v}}}
check('DPR1尺寸及變換',()=>{const c=fixture(),s=sync(c,320,180,1);assert.deepEqual(c.writes,[['width',320],['height',180]]);assert.equal(s.scaleX,1);assert.equal(s.scaleY,1)});
check('相同尺寸不寫入',()=>{const c=fixture(320,180);assert.deepEqual(sync(c,320,180),{width:320,height:180,dpr:1,scale:1,pixelWidth:320,pixelHeight:180,widthChanged:false,heightChanged:false,scaleX:1,scaleY:1});assert.deepEqual(c.writes,[])});
check('DPR2及3上限',()=>{const c=fixture(320,180);sync(c,320,180,2);assert.deepEqual(c.writes,[['width',640],['height',360]]);c.writes.length=0;sync(c,320,180,4);assert.deepEqual(c.writes,[['width',960],['height',540]]);c.writes.length=0;sync(c,320,180,5);assert.deepEqual(c.writes,[])});
check('僅高度改變',()=>{const c=fixture(640,360);const s=sync(c,320,200,2);assert.deepEqual(c.writes,[['height',400]]);assert.equal(s.widthChanged,false);assert.equal(s.heightChanged,true)});
check('僅寬度改變',()=>{const c=fixture(640,360);sync(c,321,180,2);assert.deepEqual(c.writes,[['width',642]])});
check('小數CSS尺寸與實際比例',()=>{const c=fixture(),s=sync(c,320.2,200.2,3);assert.equal(s.pixelWidth,961);assert.equal(s.pixelHeight,601);assert.equal(s.scaleX,961/320.2);assert.equal(s.scaleY,601/200.2);c.writes.length=0;const t=sync(c,320.21,200.21,3);assert.deepEqual(c.writes,[]);assert.notEqual(t.scaleX,s.scaleX)});
check('DPR低於1保留',()=>{const c=fixture();const s=sync(c,320,180,.5);assert.equal(s.pixelWidth,160);assert.equal(s.pixelHeight,90)});
check('非法輸入先拒絕不寫入',()=>{const c=fixture();for(const a of [[0,180,1],[320,-1,1],[320,180,0],[320,180,Infinity],[NaN,180,1],['320',180,1],[.01,180,1],[Number.MAX_VALUE,180,3]])assert.throws(()=>sync(c,...a));assert.deepEqual(c.writes,[])});
check('實例及回傳快照隔離',()=>{const a=fixture(),b=fixture();const s=sync(a,320,180);s.pixelWidth=99;assert.equal(a.width,320);assert.equal(b.width,300);assert.equal(sync(a,320,180).widthChanged,false)});
const failed=results.filter(x=>!x.pass).length;console.log(JSON.stringify({passed:results.length-failed,failed,results},null,2));if(failed)process.exitCode=1;
