import {previewCommonPreset} from './preset.js?v=02700';
// Atomic isolated transaction: recompute using current inputs, never trust an old preview.
// Caller owns persistence and full-team submission; neither is performed here.
export function applyCommonPreset(items,references,levels,data,units,inBattle){
 const {slots,projectedItems,counts}=previewCommonPreset(items,references,levels,data,units,inBattle);
 return {items:projectedItems,references:slots.map(({unitId,slot,itemId})=>({unitId,slot,itemId})),slots,counts};
}
