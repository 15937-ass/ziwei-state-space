// E183 acceptance supplement: audit-only, not a source of semantic licenses.
export function bindOld182(fixture, runLegacy) {
 const c=fixture.cases.find(x=>x.id==='figure8');
 const r=runLegacy(fixture).runs.find(x=>x.caseId==='figure8');
 if(!c||!r||r.claims.length!==c.claims.length)throw Error('E182 reference unavailable');
 return {states(caseArg,clausesArg,viewFor){
  if(caseArg!==c||clausesArg!==fixture.clauses)throw Error('E182 reference limited to frozen full-pool audit');
  const views=new Set(c.claims.map(viewFor));
  if(views.size!==1)throw Error('E182 reference requires one view');
  const view=[...views][0];
  if(!['Y1980','Y1981'].includes(view))throw Error('E182 reference view out of scope');
  return Object.fromEntries(r.claims.map(q=>{
   const cl=c.claims.find(x=>x.id===q.id);
   if(!cl)throw Error('E182 claim not found');
   if(view===c.currentPeriod||!cl.scopePeriod)return [q.id,q.current];
   if(view===cl.scopePeriod&&q.historical!==null)return [q.id,q.historical];
   throw Error('E182 frozen reference does not cover requested view');
  }));
 }};
}
export function score175(evaluate, main, controls){
 const items=[main.main[1],main.main[2],...controls.rows];
 if(items.length!==controls.scores.length)throw Error('E175 scoring shape mismatch');
 const rows=[];
 for(const [i,item] of items.entries()){
  const p=item.input,z=evaluate(p),s=controls.scores[i];
  if(s.name!==(item.name??p.target.period))throw Error('E175 scoring row mismatch');
  for(const q of s.answers){
   const layer=q.target.startsWith('D')?'D':'Y';
   if(!p.anchors.some(a=>a.layer===layer&&a.period===q.target))throw Error('E175 score scope mismatch');
   const actual=layer==='D'?z.limit.state:z.annual.state;
   rows.push({name:s.name,target:q.target,expected:q.expected,actual});
  }
 }
 return {fields:rows.length,exact:rows.filter(x=>x.actual===x.expected).length,rows};
}
export function natalControls(evaluate, fixture, prefix){
 const clone=x=>JSON.parse(JSON.stringify(x)),p=prefix(fixture,2),missing=clone(p),conflict=clone(p);
 missing.anchors=missing.anchors.filter(x=>x.layer!=='N');
 conflict.anchors.push({...conflict.anchors.find(x=>x.layer==='N'),root:10,stem:'己'});
 return [['base',p,['T','T','T']],['missing natal',missing,['U','U','U']],['conflicting natal',conflict,['C','C','C']],['restore',p,['T','T','T']]].map(([name,input,expected])=>{
  const z=evaluate(input);
  return {name,expected,actual:[z.limit.state,z.annual.state,z.double]};
 });
}
