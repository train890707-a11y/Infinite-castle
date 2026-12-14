// Interface 113/114, technical 374: isolated settings, no audio output or storage.
export function createAudioSettings(initial){
 const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
 if(!initial||!valid(initial.music)||!valid(initial.effects))throw new RangeError('explicit volumes required');
 let music=initial.music,effects=initial.effects;
 const snapshot=()=>({music,effects});
 return {snapshot,set(channel,value){if(!['music','effects'].includes(channel)||!valid(value))throw new RangeError('invalid volume');if(channel==='music')music=value;else effects=value;return snapshot();},mute(){music=effects=0;return snapshot();}};
}
export function mountAudioSettings({music,effects,mute,output},initial){
 const state=createAudioSettings(initial);
 function render(){const s=state.snapshot();music.value=String(s.music);effects.value=String(s.effects);output.textContent=JSON.stringify(s,null,2);}
 function update(channel,control){try{if(control.value==='')throw new RangeError('empty value');state.set(channel,Number(control.value));}finally{render();}}
 const onMusic=()=>update('music',music),onEffects=()=>update('effects',effects),onMute=()=>{state.mute();render();};
 music.addEventListener('input',onMusic);effects.addEventListener('input',onEffects);mute.addEventListener('click',onMute);render();
 return {snapshot:state.snapshot,dispose(){music.removeEventListener('input',onMusic);effects.removeEventListener('input',onEffects);mute.removeEventListener('click',onMute);}};
}
