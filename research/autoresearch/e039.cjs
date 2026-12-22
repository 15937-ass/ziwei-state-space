const fs=require('node:fs'),path=require('node:path');
function run(c,rows){
 const T="T",F="F",U="U";
 const and=a=>a.includes(F)?F:a.every(v=>v===T)?T:U;
 const or=a=>a.includes(T)?T:a.every(v=>v===F)?F:U;
 const modes=["typed","scope_drop","relation_coarse","actor_coarse","all_coarse"];
 const coarse=k=>k.startsWith("hua:")?"coarse:any_transform":k.startsWith("rel:sha_")?"coarse:sha_presence":k.startsWith("rel:")&&k.endsWith("_clamp")?"coarse:any_clamp":k;
 const key=(k,m)=>((m==="scope_drop"||m==="all_coarse")&&k.startsWith("palace:"))?"$true":((m==="actor_coarse"||m==="all_coarse")&&k.startsWith("hua:"))?coarse(k):((m==="relation_coarse"||m==="all_coarse")&&k.startsWith("rel:"))?coarse(k):k;
 function evaluate(a,b,x,m){const g=k=>x[key(k,m)]??U;return and([...a.map(g),...(b.length?[or(b.map(g))]:[])])}
 function oracle(a,b,x){const fields=[...a,...b];const missing=fields.filter(k=>(x[k]??U)===U);const vals=new Set();for(let i=0;i<2**missing.length;i++){const z={...x};missing.forEach((k,j)=>z[k]=i&(1<<j)?T:F);vals.add(a.every(k=>z[k]===T)&&(!b.length||b.some(k=>z[k]===T)))}return vals.size===2?U:vals.has(true)?T:F}
 const stat=Object.fromEntries(modes.map(m=>[m,{exact:0,false_permits:0,permit_F:0,permit_U:0,retained_T:0}]));
 const ref={T:0,F:0,U:0};
 const tests=[];
 const perCard={};
 const p=new Map(rows.map(r=>[r[0],r]));
 let linked=0,exhaustive=0,mismatch=0;
 for(const r of c.cards){
  const [id,theme,system,pid,lines,aa,b]=r;
  if(pid){if(p.get(pid)?.[1]!=="141")throw Error("p09 linkage");linked++}
  const a=["palace:"+theme,"system:"+system,...aa];
  const fields=[...a,...b];
  const full=Object.fromEntries(fields.map(k=>[k,T]));
  full.$true=T;
  function addCoarse(x){const z={...x};for(const k of fields){const q=coarse(k);if(q!==k)z[q]=or(fields.filter(s=>coarse(s)===q).map(s=>x[s]??U))}return z}
  const cases=[{kind:"all_true",x:addCoarse(full)}];
  for(const k of fields){for(const v of [F,U]){const x=addCoarse({...full,[k]:v});cases.push({kind:v===F?"false":"unknown",atom:k,x});if(coarse(k)!==k)cases.push({kind:"coarse_distractor_"+v,atom:k,x:{...x,[coarse(k)]:T}})}}
  if(b.length){for(const k of b){const x={...full};for(const q of b)x[q]=q===k?T:F;cases.push({kind:"one_OR_branch",atom:k,x:addCoarse(x)})}const x={...full};for(const q of b)x[q]=F;cases.push({kind:"all_OR_false",x:addCoarse(x)});cases.push({kind:"unlisted_clamp",x:{...addCoarse(x),"coarse:any_clamp":T}})}
  const count={T:0,F:0,U:0};
  for(const q of cases){const expected=oracle(a,b,q.x);const pred=Object.fromEntries(modes.map(m=>[m,evaluate(a,b,q.x,m)]));ref[expected]++;count[expected]++;for(const m of modes){const s=stat[m],v=pred[m];s.exact+=+(v===expected);s.false_permits+=+(v===T&&expected!==T);s.permit_F+=+(v===T&&expected===F);s.permit_U+=+(v===T&&expected===U);s.retained_T+=+(v===T&&expected===T)}tests.push({id,kind:q.kind,atom:q.atom??null,x:q.x,expected,pred,final_outcome:null})}
  perCard[id]=count;
  for(let i=0;i<3**fields.length;i++){let n=i;const x={};for(const k of fields){x[k]=[T,F,U][n%3];n=Math.floor(n/3)}exhaustive++;mismatch+=+(evaluate(a,b,x,"typed")!==oracle(a,b,x))}
 }
 return {cards:c.cards.length,career:linked,wealth:c.cards.length-linked,ref,stat,perCard,tests,exhaustive:{checks:exhaustive,mismatch},pairs:c.pairs.map(([a,b,f])=>({a,b,f,common_independent_target:false})),comparisons:c.comparisons,independent_expert_targets:0,complete_cross_theme_target_pairs:0,source_groups:1,decision:"Logic operator reuse only; no independently evaluated predictive transfer, no training."}
}
const c=JSON.parse(fs.readFileSync(path.join(__dirname,'E039.config.json'),'utf8'));
const p=fs.readFileSync(path.join(__dirname,'p09.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const r=run(c,p),v=run({...c,cards:[...c.cards].reverse()},p);
if(r.exhaustive.mismatch||r.stat.typed.exact!==r.tests.length||r.stat.typed.false_permits||JSON.stringify(r.stat)!==JSON.stringify(v.stat)||r.career!==8)throw Error('validation');
r.validation={oracle_agreement:true,reverse_card_aggregate_invariant:true,p09_ids_verified:8};console.log(JSON.stringify(r,null,2));
