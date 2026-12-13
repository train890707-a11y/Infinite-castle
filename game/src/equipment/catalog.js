import {validateCatalog} from './validate.js?v=02550';
// Read-only projection of registered discoveries. Caller supplies existing shared discovery records.
export function specialCatalog(data,units,discovered,{unlocked}={}){
 if(typeof unlocked!=='boolean')throw Error('invalid unlock state');
 validateCatalog(data,units);
 if(!Array.isArray(discovered)||new Set(discovered).size!==discovered.length||discovered.some(id=>!data.specialTemplates.some(t=>t.id===id)))throw Error('invalid discoveries');
 if(!unlocked)return {unlocked:false,entries:[]};
 const found=new Set(discovered);
 return {unlocked:true,entries:data.specialTemplates.map(t=>{
  if(!found.has(t.id))return {name:'？',quality:t.quality};
  const c=data.categories.find(c=>c.id===t.category),q=data.qualities.find(q=>q.id===t.quality);
  return {name:t.name,quality:t.quality,category:t.category,core:{kind:t.core,...structuredClone(data.attributes[t.core]),ratioRange:[...data.coreRatio]},extraCount:q.extraCount,extraRatioRange:[...data.extraRatio],intrinsicText:t.intrinsicText,exclusiveUnit:t.exclusiveUnit,source:t.boss===null?{kind:'sharedBoss'}:{kind:'specificBoss',boss:t.boss}};
 })};
}
