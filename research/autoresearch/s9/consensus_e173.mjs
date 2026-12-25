import * as ref from './conflict_reference_e158.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>ref.key(a)===ref.key(b),uniq=a=>[...new Set(a)],check=(v,m)=>{if(!v)throw Error(m)};
const remove=(i,rows)=>{const k=new Set(rows.map(ref.key));return {...i,rows:i.rows.filter(r=>!k.has(ref.key(r)))}};
const intersect=xs=>xs.length?xs[0].filter(r=>xs.every(s=>s.some(q=>eq(q,r)))):[];
function evaluator(prior,t){
 const cache=new Map();
 function state(i,m,id,rows){
  const k=ref.key([i.chart,i.anchors,i.question,m,id,rows]);
  if(!cache.has(k))cache.set(k,ref.localReference({...i,rows},m,prior,t).items[id]?.state??"U");
  return cache.get(k);
 }
 function proof(i,m,id,rows){
  if(state(i,m,id,rows)==="T"){
   let p=rows.slice(),changed=true;
   while(changed){changed=false;for(const r of p.slice()){const q=p.filter(v=>!eq(v,r));if(state(i,m,id,q)==="T"){p=q;changed=true}}}
   return p;
  }
  check(rows.length<=16,"finite domain");
  for(let mask=0;mask<2**rows.length;mask++){const q=rows.filter((_,j)=>Math.floor(mask/2**j)%2);if(state(i,m,id,q)==="T")return q}
  return null;
 }
 return {state,proof,size:()=>cache.size};
}
export function explain(i,m,receipts,mode,prior,t,rules,ev=evaluator(prior,t)){
 const d=ref.repairReference(i,m,prior,t,receipts,mode);
 const branches=d.options.map(o=>{
  const q=remove(i,o.removed),loc=ref.localReference(q,m,prior,t);
  check(ref.consistency(q,m,prior,t).valid&&eq(loc.supported,o.supported),"diagnosis mismatch");
  return {unit:o.unit,removed:o.removed,geometry:o.geometry,hours:o.hours,items:loc.items};
 });
 const items={};
 for(const id of ref.reasons){
  const yes=branches.filter(b=>b.items[id].state==="T"),all=branches.length>0&&yes.length===branches.length;
  const category=!d.trigger?"not_needed":!branches.length?"blocked":all?"common":yes.length?"possible_only":"not_supported";
  const shared=all?intersect(yes.map(b=>b.items[id].rows)):[],proof=all?ev.proof(i,m,id,shared):null;
  items[id]={category,conditional:true,states:uniq(branches.map(b=>b.items[id].state)).sort(),rule:{id,...rules.claims[id]},
   sharedRows:shared,sharedProof:proof,evidenceStatus:!all?"not_common":proof!==null?"shared_sufficient":"different_or_insufficient_shared_evidence",
   supporting:yes.map(b=>({unit:b.unit,rows:b.items[id].rows,required:b.items[id].required,proof:ev.proof(i,m,id,b.items[id].rows)})),
   opposed:branches.filter(b=>b.items[id].state!=="T").map(b=>({unit:b.unit,state:b.items[id].state}))};
 }
 return {chart:i.chart,question:i.question,anchor:i.anchors?.natal??null,permission:m,mode,classification:d.classification,trigger:d.trigger,candidateCount:branches.length,
 branches:branches.map(({items,...b})=>({...b,states:Object.fromEntries(ref.reasons.map(id=>[id,items[id].state]))})),
 items,common:ref.reasons.filter(id=>items[id].category==="common"),possibleOnly:ref.reasons.filter(id=>items[id].category==="possible_only"),
 sharedProofClaims:ref.reasons.filter(id=>items[id].evidenceStatus==="shared_sufficient"),rejected:d.rejected,globalConclusion:"U",adopted:false,newActualClaims:[]};
}
export function openConsensus(i,m,receipts,mode,prior,t,rules){
 const raw=cp(i),rc=cp(receipts),calc=()=>explain(raw,m,rc,mode,prior,t,rules),answer=calc();
 return {answer,consume:a=>{try{return {pass:eq(a,calc())&&a.globalConclusion==="U"&&!a.adopted&&!a.newActualClaims.length}}catch{return {pass:false}}}};
}
function independent(i,m,id,options,prior,t){
 if(!options.length||!options.every(o=>o.supported.includes(id)))return false;
 const sets=options.map(o=>ref.localReference(remove(i,o.removed),m,prior,t).items[id].rows);
 const pool=sets[0].filter(r=>sets.slice(1).every(s=>s.some(q=>eq(q,r))));
 check(pool.length<=16,"reference bound");
 for(let mask=2**pool.length-1;mask>=0;mask--){
  const q=pool.filter((_,j)=>Math.floor(mask/2**j)%2);
  if(ref.localReference({...i,rows:q},m,prior,t).items[id].state==="T")return true;
 }
 return false;
}
export function experiment(prior,t,rules,parts,e166){
 const ev=evaluator(prior,t),records=[],controls=[],first=[],classes={},paired=Object.fromEntries(["reject","first","last","intersection","allChoices"].map(k=>[k,{n:0,miss:0,falseCommon:0}]));
 const s={contracts:0,checks:0,passed:0,triggered:0,nonempty:0,multiple:0,zero:0,notNeeded:0,common:0,possibleOnly:0,shared:0,different:0,unsupported:0,blocked:0,oldCross:0,proofDeletion:0,proofRestoration:0,rawDeletion:0,rawRestoration:0};
 const ck=(v,m)=>{s.checks++;check(v,m);s.passed++},ctrl=(tag,name,v,detail)=>{controls.push({tag,name,pass:!!v,detail});ck(v,name)};
 function score(k,ids,common){const q=paired[k];q.n++;q.miss+=common.filter(id=>!ids.includes(id)).length;q.falseCommon+=ids.filter(id=>!common.includes(id)).length}
 for(const part of parts)for(const x of part.records)for(const mode of ["row","bundle"]){
  const i=x.input,m=x.permission??part.permission,receipts=x.receipts??[],tag=[part.base,m,x.id,mode],old=x.answer.repairs[mode],raw=cp(i);
  const now=ref.repairReference(i,m,prior,t,receipts,mode),a=explain(i,m,receipts,mode,prior,t,rules,ev),removalTests=[];
  s.contracts++;classes[a.classification]=(classes[a.classification]??0)+1;
  ck(eq(now,old),"E158 replay");
  const prev=e166.flatMap(z=>z.cases).find(c=>eq(c.tag,tag));
  if(prev){ck(eq(prev.options,now.options),"E166 replay");s.oldCross++}
  if(a.trigger)s.triggered++;else s.notNeeded++;
  if(a.candidateCount){s.nonempty++;s.multiple+=+(a.candidateCount>1)}else s.zero+=+a.trigger;
  const common=ref.reasons.filter(id=>old.options.length&&old.options.every(o=>o.supported.includes(id))),union=ref.reasons.filter(id=>old.options.some(o=>o.supported.includes(id)));
  ck(eq(common,a.common)&&eq(a.possibleOnly,union.filter(id=>!common.includes(id))),"independent reason sets");
  ck(eq(a.common,old.certain)&&eq(union,old.possible),"E158 reason sets");
  ck(a.globalConclusion==="U"&&!a.adopted&&!a.newActualClaims.length,"conditional boundary");
  if(a.trigger){for(const [k,ids] of [["reject",[]],["first",old.options[0]?.supported??[]],["last",old.options.at(-1)?.supported??[]],["intersection",a.common]])score(k,ids,common);
   for(const o of old.options)score("allChoices",o.supported,common)}
  for(const id of ref.reasons){
   const v=a.items[id];if(v.category==="common")s.common++;if(v.category==="possible_only")s.possibleOnly++;if(v.category==="not_supported")s.unsupported++;if(v.category==="blocked")s.blocked++;
   const shared=independent(i,m,id,old.options,prior,t);
   ck((v.sharedProof!==null)===shared,"independent common proof");
   if(common.includes(id)){if(shared)s.shared++;else s.different++}
   ck(v.supporting.every(z=>z.proof!==null&&ev.state(i,m,id,z.proof)==="T"&&z.proof.every(r=>z.rows.some(q=>eq(q,r)))),"branch proof");
   if(v.sharedProof!==null){
    ck(v.sharedProof.every(r=>v.supporting.every(z=>z.rows.some(q=>eq(q,r))))&&ev.state(i,m,id,v.sharedProof)==="T","shared proof");
    for(const [j,row] of v.sharedProof.entries()){
     const less=v.sharedProof.filter((_,k)=>k!==j),after=ev.state(i,m,id,less);
     ck(after!=="T","proof deletion");s.proofDeletion++;
     ck(ev.state(i,m,id,v.sharedProof)==="T","proof restore");s.proofRestoration++;
     const changed=remove(i,[row]),z=explain(changed,m,receipts,mode,prior,t,rules,ev),rr=ref.repairReference(changed,m,prior,t,receipts,mode);
     ck(eq(z.common,rr.certain)&&eq(z.possibleOnly,rr.possible.filter(k=>!rr.certain.includes(k)))&&z.globalConclusion==="U","raw deletion");s.rawDeletion++;
     const back=explain(i,m,receipts,mode,prior,t,rules,ev);ck(eq(a,back),"raw restore");s.rawRestoration++;
     if(j===1&&!first.some(f=>f.kind==="actual harness failure replay")){
      const decorated=cp(a);decorated.items[id].removalTests=[removalTests.at(-1)];
      ck(!eq(decorated,back)&&eq(a,back),"first failure replay");
      first.push({kind:"actual harness failure replay",tag,id,input:i,decoration:decorated.items[id].removalTests,before:false,after:true});
     }
     removalTests.push({id,row,certificateAfter:after,certificateRestored:"T",rawAfter:{classification:z.classification,category:z.items[id].category,evidenceStatus:z.items[id].evidenceStatus},rawRestored:v.category});
    }
   }
  }
  ck(eq(i,raw),"input unchanged");records.push({tag,input:i,receipts,answer:a,removalTests});
 }
 for(const part of parts){
  const x=part.records.find(r=>r.id==="multiple hour repairs same positive reasons"),i=cp(x.input),m=part.permission,cs=i.rows.filter(r=>r.name==="文昌");
  check(cs.length===2,"same-name fixture");cs[1].source=cs[0].source;
  for(const mode of ["row","bundle"]){
   const tag=[part.base,m,mode],a=explain(i,m,[],mode,prior,t,rules,ev),v=a.items.FORM_WITNESS;
   const literal=uniq(v.supporting[0].rows.map(r=>r.source)).filter(k=>v.supporting.every(z=>z.rows.some(r=>r.source===k)));
   const wrong=v.supporting.every(z=>z.rows.filter(r=>r.name==="文昌").every(r=>literal.includes(r.source)));
   ctrl(tag,"same source name different physical record",v.category==="common"&&v.sharedProof===null&&wrong,{literal,shared:v.sharedRows,supporting:v.supporting});
   if(!first.some(f=>f.kind==="source-name-only mutant"))first.push({kind:"source-name-only mutant",tag,input:i,before:{sharedProof:wrong,sourceNames:literal},after:v});
   const ke=i.rows.find(r=>r.name==="天梁化科"),z=explain(remove(i,[ke]),m,[],mode,prior,t,rules,ev);
   ctrl(tag,"mark removal restoration",a.common.includes("TL_GENERAL")&&!z.common.includes("TL_GENERAL")&&eq(a,explain(i,m,[],mode,prior,t,rules,ev)),{before:a.common,after:z.common,restored:a.common});
   const noisy={...i,rows:[...i.rows.slice().reverse(),cp(cs[0]),{...cs[0],chart:"foreign"},{...cs[0],period:"foreign"},{...cs[0],source:""}]};
   ctrl(tag,"duplicate reorder and invalid scope",eq(a,explain(noisy,m,[],mode,prior,t,rules,ev)),{});
   const session=openConsensus(i,m,[],mode,prior,t,rules);
   ctrl(tag,"original response accepted",session.consume(session.answer).pass,{});
   const changes=[z=>{z.globalConclusion="T"},z=>{z.adopted=true},z=>{z.newActualClaims=["FORM_WITNESS"]},z=>{z.items.FORM_WITNESS.sharedProof=z.items.FORM_WITNESS.supporting[0].proof},z=>{z.items.FORM_WITNESS.supporting.pop()},z=>{z.possibleOnly.push("TL_WEAK")}];
   for(const [j,f] of changes.entries()){const z=cp(session.answer);f(z);ctrl(tag,"altered response rejected",!session.consume(z).pass,{j})}
  }
  const x0=part.records.find(r=>r.id==="two contradictions no receipt"),a0=explain(x0.input,m,[],"row",prior,t,rules,ev);
  const vacuous=ref.reasons.filter(id=>a0.branches.every(b=>b.states[id]==="T"));
  ctrl([part.base,m,"row"],"empty set not universal truth",vacuous.length===4&&!a0.common.length&&!a0.candidateCount&&Object.values(a0.items).every(v=>v.category==="blocked"),{vacuous,after:a0.common});
  if(!first.some(f=>f.kind==="empty-every mutant"))first.push({kind:"empty-every mutant",input:x0.input,permission:m,before:vacuous,after:a0});
 }
 ck(s.contracts===168&&s.oldCross===72,"domain size");ck(s.common===s.shared+s.different&&s.different>0&&!paired.intersection.falseCommon&&!paired.intersection.miss,"partition");
 return {summary:{...s,classes,paired,internalCacheEntries:ev.size(),controls:controls.length},records,controls,first};
}
