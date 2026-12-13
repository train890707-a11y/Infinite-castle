import {createController} from '../core/controller.js?v=02510';
import {overflowGate} from './overflow-gate.js?v=02770';
// Adapter for a controller supplied with a live equipment inventory. No save schema changes.
// Check every beginBattle dispatch, including retries; all other actions use the original controller.
export function createEquipmentAwareController(config,up,restored,{data,readItems}={}){
 if(!data||typeof readItems!=='function')throw Error('equipment context required');
 const controller=createController(config,up,restored);
 return {snapshot:controller.snapshot,dispatch(action){
  if(action?.type==='beginBattle'&&overflowGate(readItems(),data,config.units).blocksNewBattle)return false;
  return controller.dispatch(action);
 }};
}
