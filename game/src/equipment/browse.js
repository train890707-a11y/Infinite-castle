import {validateInventory,validateItem} from './validate.js?v=02680';
import {equipmentValues} from './values.js?v=02680';
// Read-only bag projection. No selection, recommendation, or transaction.
export function browseBag(items,data,units,options={}){
  validateInventory(items,data,units);
  const {quality,category,core,extra,locked,special,sort='time',direction='desc'}=options;
  if(!['time','quality','level'].includes(sort)||!['asc','desc'].includes(direction))throw Error('invalid sort');
  for(const [v,valid] of [[quality,data.qualities.map(q=>q.id)],[category,data.categories.map(c=>c.id)],[core,Object.keys(data.attributes)],[extra,Object.keys(data.attributes)]])if(v!==undefined&&!valid.includes(v))throw Error('invalid filter');
  for(const v of [locked,special])if(v!==undefined&&typeof v!=='boolean')throw Error('invalid boolean filter');
  const rank=new Map(data.qualities.map((q,i)=>[q.id,i]));
  const key=x=>sort==='level'?BigInt(x.level):sort==='quality'?rank.get(x.quality):x.acquiredAt;
  return items.filter(x=>x.location.kind==='bag'&&(quality===undefined||x.quality===quality)&&(category===undefined||x.category===category)&&(core===undefined||x.core.kind===core)&&(extra===undefined||x.extras.some(a=>a.kind===extra))&&(locked===undefined||x.locked===locked)&&(special===undefined||(x.templateId!==null)===special)).sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*(direction==='asc'?1:-1)}).map(x=>structuredClone(x));
}
// Two independent attribute lists; no total score, inferred combat effect or recommendation.
export function compareEquipment(left,right,data,units){
  const side=x=>{validateItem(x,data,units);return {id:x.id,name:x.name,quality:x.quality,category:x.category,level:x.level,...equipmentValues(x,data,units)};};
  return {left:side(left),right:side(right)};
}
