// E159 wider E155 Example A. Fixed direct order; no new cases or ranking.
// State possible sets: frozen independent E155 layer-equivalence certificate.
// Proof/constraint fields split by dependency: exactly one N/D/Y scope per field.
// Enumerate each layer independently; other layers blank, fixed physical evidence retained.
// Check full actual projection against the union of layer projections on every actual prefix.
import {actions,domains,apply} from './stop_e155.mjs';
import {buildInput} from './cross_period_e153.mjs';
import {project,projection} from './stop_goal_e159.mjs';
import {key} from './conflict_reference_e158.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>key(a)===key(b),val=(x,k)=>x[k]??null;
const by=Object.fromEntries(actions.map(a=>[a.id,a])),L=['N','D','Y'];
const order={table:['Nstem','Dstem','Ystem','Dji','Yji','Yflow','Nsheep','Ntuo','Nke','Dke'],observed:['Dji','Yji','Yflow','Nke','Nsheep','Ntuo','Dke','Nstem','Dstem','Ystem']};
const deps={N_CHANG_KE:['N'],D_CHANG_JI:['D'],D_QU_KE:['D'],SAME_CHANG_CROSS_PERIOD:['N','D'],D_OPPOSITE:['D','D'],N_CLIP_D_JI:['D','N','N'],Y_QU_JI:['Y'],Y_FLOW_COLOCATION:['Y','Y']};
const goals=['state','evidence','conflicts'];
function scopedFields(i,d,as,audit=false){
 const r=project(i,'finance',i.permission,d,as.filter(a=>a.name).map(a=>({...a,chart:i.chart,period:i.anchors[a.layer].period})),{audit});
 const e={},c={},owner={};
 for(const [k,v] of Object.entries(r.evidence)){
  if(k.startsWith('basis:'))v.forEach((x,j)=>{const f='e:'+k+':'+j;e[f]=x;owner[f]=deps[k.slice(6)][j];});
  else {const f='e:'+k;e[f]=v;owner[f]=by[k.slice(8)].layer;}
 }
 for(const a of as.filter(x=>!x.name)){const f='e:stem:'+a.id;e[f]={stem:i.anchors[a.layer].stem??null,anchorSource:i.anchors[a.layer].source??null};owner[f]=a.layer;}
 for(const [k,v] of Object.entries(r.conflicts)){const f='c:'+k;c[f]=v;owner[f]=k.startsWith('pair:')?by[k.slice(5)].layer:k.split(':')[1];}
 return {state:r.status,evidence:e,conflicts:c,owner,checks:r.checks};
}
const response=(i,a)=>a.name?i.rows.filter(r=>r.chart===i.chart&&r.layer===a.layer&&r.period===i.anchors[a.layer]?.period&&r.name===a.name):i.anchors[a.layer].stem??null;
function* combos(i,as,j=0,chosen=[]){if(j===as.length){yield [i,chosen];return;}const a=as[j];for(const [k,v] of domains(i,a).entries())yield* combos(apply(i,a,v),as,j+1,[...chosen,[a.id,k]]);}
const flatten=(v,g)=>g==='state'?v.state:{...v.state,...v[g]};
export function runExampleA(raw,d,archive){
 const permission=archive.permission,errors=[],records=[],memo=new Map(),witnesses=[];
 const extras=[['Nke','T'],['Dke','T'],['Nsheep','T'],['Ntuo','T']];
 const scenarios=[['actual',[],{}],['complete',extras,{}],['historical two conflicts',[...extras,['Nsheep','F'],['Yflow','F']],{}],['D alternative',extras.filter(x=>x[0]!=='Dke'),{Dstem:'甲',Dji:[],Dke:[]}],['same-site D negative',extras,{Dji:[1,2]}],['other-site D negative',extras,{Dji:[1,4]}],['same-site Y negative',extras,{Yji:[1,2]}],['other-site Y negative',extras,{Yji:[1,4]}],['empty marks',extras,{Nke:[],Dji:[],Dke:[],Yji:[],Yflow:[]}],['empty stems',extras,{Nstem:null,Dstem:null,Ystem:null}],['same site F only',extras,{Dji:[2],Yji:[2]}],['not due',extras,{},'D']];
 const check=(ok,detail)=>{if(!ok&&errors.length<30)errors.push(detail);};
 let evaluations=0,actualPrefixes=0;
 for(const [label,extra,patch,phase='Y'] of scenarios){
  let hidden=buildInput(raw,phase,permission,d.p,[]);
  for(const [id,v] of extra){const a=by[id];if(hidden.anchors[a.layer])hidden.rows.push({chart:hidden.chart,layer:a.layer,period:hidden.anchors[a.layer].period,name:a.name,site:a.site,value:v,source:'scoped synthetic control'});}
  for(const [id,v] of Object.entries(patch)){const a=by[id];if(hidden.anchors[a.layer])hidden=apply(hidden,a,a.name&&Array.isArray(v)?v.flatMap(k=>domains(hidden,a)[k]):v);}
  const start=cp(hidden);start.rows=[];for(const a of Object.values(start.anchors))delete a.stem;
  const as=order[permission].map(id=>by[id]).filter(a=>hidden.anchors[a.layer]),old=archive.records.find(r=>r.policy==='direct'&&r.label===label);
  const inputs=[start],returns=[];for(const a of as){const v=response(hidden,a);returns.push([a.id,v]);inputs.push(apply(inputs.at(-1),a,v));}
  const actual=inputs.map(i=>{actualPrefixes++;const z=scopedFields(i,d,as,true);check(z.checks.every(q=>q.pass),{label,stage:'actual',checks:z.checks});return z;});
  const truth=actual.at(-1);check(eq(truth.state,old.truth),{label,stage:'truth',got:truth.state,expected:old.truth});
  for(let j=0;j<=old.paid;j++){const expected=j===0?Object.fromEntries(Object.entries(old.initial.facts).map(([k,v])=>[k,v[0]])):old.steps[j-1].after;check(eq(actual[j].state,expected),{label,j,stage:'historical prefix'});if(j)check(as[j-1].id===old.steps[j-1].action,{label,j,stage:'order'});}
  function local(i,l){const z=cp(i);z.rows=z.rows.filter(r=>r.layer===l);for(const k of L)if(k!==l&&z.anchors[k])delete z.anchors[k].stem;const k=key([l,z]);if(!memo.has(k)){evaluations++;const q=scopedFields(z,d,as);check(q.checks.every(x=>x.pass),{label,stage:'local oracle',layer:l});memo.set(k,q);}return memo.get(k);}
  const certs=[];
  for(let j=0;j<=as.length;j++){
   const i=inputs[j],cur=actual[j],remaining=as.slice(j),hist=j===0?old.initial:j<=old.paid?old.steps[j-1].certificate:old.steps.at(-1).certificate;
   const statePending=Object.entries(hist.facts).filter(([k,v])=>v[3]==='counterproof_or_support_pending'||v[3]==='requires_observation').map(([k])=>k);
   const sets={evidence:new Map(),conflicts:new Map()},cost={localWorlds:0,oldStateEvaluations:j<=old.paid?hist.cost.evaluations:0};
   for(const l of L.filter(l=>i.anchors[l])){
    const initial=local(i,l);
    for(const g of ['evidence','conflicts']){
     const keys=[...new Set([...Object.keys(cur[g]),...Object.keys(initial[g])])].filter(k=>(cur.owner[k]??initial.owner[k])===l);
     for(const k of keys)check(eq(val(cur[g],k),val(initial[g],k)),{label,j,stage:'factorization',field:k});
    }
    for(const [z,choices] of combos(i,remaining.filter(a=>a.layer===l))){
     cost.localWorlds++;const q=local(z,l);
     for(const g of ['evidence','conflicts']){
      const keys=[...new Set([...Object.keys(cur[g]),...Object.keys(q[g])])].filter(k=>(cur.owner[k]??q.owner[k])===l);
      for(const k of keys)if(!eq(val(cur[g],k),val(q[g],k))&&!sets[g].has(k))sets[g].set(k,{field:k,layer:l,choices,alternative:val(q[g],k),current:val(cur[g],k)});
     }
    }
   }
   // Missing Y scope is not due, never interpreted as negative.
   const pending={state:statePending,evidence:[...statePending,...sets.evidence.keys()],conflicts:[...statePending,...sets.conflicts.keys()]};
   const unknown=Object.keys(cur.state).filter(k=>cur.state[k]==='U'&&!statePending.includes(k));
   certs.push({pending,unknown,cost,witnesses:{evidence:[...sets.evidence.values()],conflicts:[...sets.conflicts.values()]}});
  }
  const stops=Object.fromEntries(goals.map(g=>[g,certs.findIndex(x=>!x.pending[g].length)]));check(stops.state===old.paid,{label,stage:'state stop',stops,old:old.paid});
  // Replay witnesses at first old stop on full same-prefix completions, not just isolated layers.
  const at=old.paid;
  for(const g of ['evidence','conflicts'])for(const w of certs[at].witnesses[g]){
   const rest=as.slice(at),choice=Object.fromEntries(w.choices);let z=cp(inputs[at]);
   for(const a of rest)z=apply(z,a,Object.hasOwn(choice,a.id)?domains(z,a)[choice[a.id]]:a.name?[]:null);
   const q=scopedFields(z,d,as,true),pass=eq(val(q[g],w.field),w.alternative)&&!eq(val(q[g],w.field),w.current)&&q.checks.every(x=>x.pass);
   check(pass,{label,stage:'full witness',g,w});witnesses.push({label,g,...w,pass});
  }
  const metrics=[];
  for(const g of goals)for(const budget of [3,6,10])for(const policy of ['old','goal','full']){
   const paid=Math.min(budget,policy==='old'?old.paid:policy==='goal'?stops[g]:as.length),a=flatten(actual[paid],g),z=flatten(truth,g),keys=[...new Set([...Object.keys(a),...Object.keys(z)])],diff=keys.filter(k=>!eq(val(a,k),val(z,k))),pending=certs[paid].pending[g];
   const falseStable=diff.filter(k=>!pending.includes(k)).length;
   check(!falseStable,{label,stage:'false stable',g,budget,policy,diff,pending});
   metrics.push({goal:g,budget,policy,paid,fields:keys.length,miss:diff.length,unanswered:pending.length,falseStable,missedC:Object.keys(truth.state).filter(k=>truth.state[k]==='C'&&actual[paid].state[k]!=='C').length,missedSupport:Object.keys(truth.state).filter(k=>truth.state[k]==='T'&&actual[paid].state[k]!=='T').length,missedConflictFields:g==='conflicts'?diff.filter(k=>k.startsWith('c:')&&z[k]!=null&&!(Array.isArray(z[k])&&!z[k].length)).length:0,internalLocalWorlds:certs.slice(0,paid+1).reduce((n,x)=>n+x.cost.localWorlds,0),unknown:certs[paid].unknown});
  }
  records.push({label,phase,oldPaid:old.paid,fullPaid:as.length,stops,returns,truth:truth.state,metrics,certificates:certs.map(x=>({pending:x.pending,unknown:x.unknown,cost:x.cost})),oldStopWitnesses:certs[at].witnesses});
 }
 return {permission,records,errors,evaluations,actualPrefixes,witnesses};
}
