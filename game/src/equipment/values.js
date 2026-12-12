import {numbers} from '../utils/numbers.js?v=02580';
import {validateItem} from './validate.js?v=02580';
// Pure preview: fixed values use existing scientific representation, percent and pp retain their units.
export function equipmentValues(item,data,units){
  validateItem(item,data,units);
  const n=numbers(),level=BigInt(item.level),q=data.qualities.find(q=>q.id===item.quality);
  const factor=1+.5*n.bounded(level,500n);
  const value=(a)=>{const s=data.attributes[a.kind];const fixed=s.unit==='fixed';const v=s.base*a.ratio*(fixed?q.fixedFactor:q.percentFactor);
    return {kind:a.kind,unit:s.unit,value:fixed?n.mul(n.norm(v,0),n.growth(level,3,2)):v*factor};};
  return {core:value(item.core),extras:item.extras.map(value),intrinsicText:item.intrinsicText};
}
