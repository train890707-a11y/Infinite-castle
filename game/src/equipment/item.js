// Only normal-quality items have a fully resolved affix pool. No RNG persistence or inventory mutation.
import {sampleCategory,sampleCore} from './generation.js?v=02570';
import {validateItem} from './validate.js?v=02550';
export function createEquipmentItem(data,units,{id,quality,source,acquiredAt,draws}){
 const q=data.qualities.find(x=>x.id===quality);
 if(!q)throw Error('unknown quality');
 if(q.extraCount!==0)throw Error('complete extra affix pool pending');
 if(!Array.isArray(draws)||draws.length!==3)throw Error('expected three uniform draws');
 const category=sampleCategory(data,draws[0]);
 const c=data.categories.find(x=>x.id===category);
 const item={id,name:q.name+c.name,quality,category,level:'1',core:sampleCore(data,category,draws[1],draws[2]),extras:[],templateId:null,intrinsicText:null,source,acquiredAt,locked:false,location:{kind:'bag'}};
 validateItem(item,data,units);return item;
}
