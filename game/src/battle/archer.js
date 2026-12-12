// One instance per battle; ordinary primary attacks alone update focus.
export function precisionFocus(){
  let layers=0,until=0;
  function expire(time){if(time>=until){layers=0;until=0}}
  return {
    rate(time){expire(time);return (15+5*layers)/100},
    ordinary(time,crit){expire(time);if(crit){layers=0;until=0}else{layers=Math.min(5,layers+1);until=time+10000}},
    snapshot(time){expire(time);return {layers,until,rate:(15+5*layers)/100}}
  };
}
