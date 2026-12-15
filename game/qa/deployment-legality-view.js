// Interface 038: display explicit eligibility results for the supplied draft; never derive eligibility.
export function suppliedLegalityView(draft,results,onlyLegal=false){
 if(!Array.isArray(draft)||!Array.isArray(results)||typeof onlyLegal!=='boolean')throw new TypeError('explicit draft and eligibility required');
 const seen=new Set();const rows=results.map(r=>{
  if(!r||typeof r.id!=='string'||!r.id||seen.has(r.id)||typeof r.name!=='string'||!r.name||typeof r.legal!=='boolean'||typeof r.reason!=='string'||(!r.legal&&!r.reason.trim()))throw new TypeError('invalid supplied eligibility');
  seen.add(r.id);return {id:r.id,name:r.name,legal:r.legal,reason:r.reason};
 });
 return {draft:structuredClone(draft),onlyLegal,rows:[...rows.filter(r=>r.legal),...(!onlyLegal?rows.filter(r=>!r.legal):[])]};
}
export function mountDeploymentLegalityView({scenario,onlyLegal,grid,output},fixtures){
 const supplied=structuredClone(fixtures);
 if(!Array.isArray(supplied)||!supplied.length||new Set(supplied.map(f=>f.id)).size!==supplied.length)throw new TypeError('explicit scenarios required');
 for(const f of supplied){if(typeof f.id!=='string'||!f.id)throw new TypeError('invalid scenario');suppliedLegalityView(f.draft,f.results);}
 scenario.value=supplied[0].id;onlyLegal.checked=false;let disposed=false;
 function project(){const f=supplied.find(f=>f.id===scenario.value);if(!f)throw new TypeError('unknown scenario');return {scenario:f.id,...suppliedLegalityView(f.draft,f.results,onlyLegal.checked)};}
 function render(){if(disposed)return;const v=project();grid.replaceChildren();for(const r of v.rows){const b=grid.ownerDocument.createElement('button');b.type='button';b.dataset.unitId=r.id;b.disabled=!r.legal;b.textContent=r.name+(r.legal?'｜合法':'｜非法：'+r.reason);b.setAttribute('aria-disabled',String(!r.legal));grid.append(b);}output.textContent=JSON.stringify(v,null,2);}
 scenario.addEventListener('change',render);onlyLegal.addEventListener('change',render);render();
 return {snapshot:project,dispose(){if(disposed)return;disposed=true;scenario.removeEventListener('change',render);onlyLegal.removeEventListener('change',render);scenario.disabled=onlyLegal.disabled=true;for(const b of grid.children)b.disabled=true;}};
}
