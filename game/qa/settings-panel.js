// Interface 111/112/113/114; technical 374. Isolated composition only.
import {mountEffectQuality} from './effect-quality.js?v=021280';
import {mountDamageNumberVisibility} from './damage-number-visibility.js?v=021290';
import {mountAudioSettings} from './audio-settings.js?v=021300';
export const categories=Object.freeze(['display','audio','general','storage','info']);
export function mountSettingsPanel({buttons,panels,quality,damage,audio},initial){
 if(!initial||!categories.includes(initial.category)||typeof initial.damage!=='boolean'||!initial.audio||!['music','effects'].every(k=>typeof initial.audio[k]==='number'&&Number.isFinite(initial.audio[k])&&initial.audio[k]>=0&&initial.audio[k]<=100))throw new RangeError('explicit fixture settings required');
 const q=mountEffectQuality(quality),d=mountDamageNumberVisibility(damage,initial.damage),a=mountAudioSettings(audio,initial.audio);
 let category=initial.category;
 function render(){for(const k of categories){panels[k].hidden=k!==category;buttons[k].setAttribute('aria-pressed',String(k===category));}}
 function select(k){if(!categories.includes(k))throw new RangeError('invalid category');category=k;render();}
 const handlers=categories.map(k=>()=>select(k));categories.forEach((k,i)=>buttons[k].addEventListener('click',handlers[i]));render();
 return {snapshot:()=>({category,quality:q.snapshot().quality,damage:d.snapshot().enabled,audio:a.snapshot()}),select,dispose(){categories.forEach((k,i)=>buttons[k].removeEventListener('click',handlers[i]));q.dispose();d.dispose();a.dispose();}};
}
