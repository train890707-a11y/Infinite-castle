export function swordState(){let count=0,until=0;return {layers(time){return time<until?count:0},add(time){count=Math.min(5,(time<until?count:0)+1);until=time+6000}}}
