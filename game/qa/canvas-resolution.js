// Decisions 359/374: isolated backing-store sizing, using the existing QA DPR cap.
// No automatic quality policy, drawing, gameplay, or persistence.
export function syncCanvasResolution(canvas,width,height,dpr=1){
 if(![width,height,dpr].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0))throw new RangeError('invalid dimensions or DPR');
 const scale=Math.min(dpr,3),pixelWidth=Math.round(width*scale),pixelHeight=Math.round(height*scale);
 if(!Number.isSafeInteger(pixelWidth)||!Number.isSafeInteger(pixelHeight)||pixelWidth<1||pixelHeight<1)throw new RangeError('invalid backing dimensions');
 const widthChanged=canvas.width!==pixelWidth,heightChanged=canvas.height!==pixelHeight;
 if(widthChanged)canvas.width=pixelWidth;
 if(heightChanged)canvas.height=pixelHeight;
 return {width,height,dpr,scale,pixelWidth,pixelHeight,widthChanged,heightChanged,scaleX:pixelWidth/width,scaleY:pixelHeight/height};
}
