// Decision 359/374: use the verified backing-store sizing in the QA battle renderer.
// Clear and redraw every time, but do not reset an unchanged backing store.
import {syncCanvasResolution} from './canvas-resolution.js?v=021180';
import {frontLaneHeight,drawFrontLanes} from '../src/ui/front-hp.js?v=02520r1qa';
export function drawBattleCanvas(cv,{hpRows,placement,slots,enemies},dpr=globalThis.devicePixelRatio||1){
 const c=cv.getContext('2d'),w=cv.clientWidth||800,h=180,totalHeight=h+frontLaneHeight(hpRows),px=x=>x*w*.95/100;
 const resolution=syncCanvasResolution(cv,w,totalHeight,dpr);
 const height=totalHeight+'px';if(cv.style.height!==height)cv.style.height=height;
 // The old renderer cleared via resizing. Clear all physical pixels explicitly now.
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
 c.setTransform(resolution.scaleX,0,0,resolution.scaleY,0,0);
 c.fillStyle='#b5d8ff';c.fillRect(0,20,20,140);
 for(const [id,unit] of Object.entries(placement)){
  if(hpRows.some(r=>r.slot===Number(id)))continue;
  const slot=slots.find(x=>x.id==id),x=px(slot.x),y=30+Number(id)%4*28;
  c.fillStyle='#68d5a0';c.fillRect(x,y,10,18);c.fillText(unit,x,y-5);
 }
 for(const e of enemies){c.fillStyle='#e57c77';c.fillRect(px(e.x),145-e.id%4*20,12,12);c.fillText(String(e.id),px(e.x),140-e.id%4*20)}
 drawFrontLanes(c,hpRows,w,h,px);
 return resolution;
}
