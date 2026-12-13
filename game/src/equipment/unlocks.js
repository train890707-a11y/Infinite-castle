// Pure projection from the historical highest cleared Wave of the relevant progression scope.
// Main account history only; rebirth catalog access and persistence are not implemented.
export function equipmentUnlocks(highestCleared){
 if(typeof highestCleared!=='string'||!/^(0|[1-9][0-9]*)$/.test(highestCleared))throw Error('invalid historical highest cleared Wave');
 const w=BigInt(highestCleared);
 return {wear:true,drop:true,strengthen:w>=10n,dismantle:w>=20n,autoDismantle:w>=20n,shop:w>=25n,reroll:w>=50n,craft:w>=50n,specialCatalog:w>=50n};
}
