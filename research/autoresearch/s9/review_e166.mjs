import * as ref from './conflict_reference_e158.mjs';
export function experiment(ref,prior,t,parts){
 const {repairReference,consistency,localReference,scoped,key,maps,reasons}=ref;
 const same=(a,b)=>key(a)===key(b), uniq=a=>[...new Set(a)], cp=x=>JSON.parse(JSON.stringify(x));
 const check=(b,m)=>{if(!b)throw Error(m);};
 const pred=r=>({chart:r.chart,layer:r.layer,period:r.period,name:r.name,site:r.site});
 const ak=r=>key(pred(r)), source="E166 independent simulated review";
 const actsOf=(i,opts)=>{const k=new Set(opts.flatMap(o=>o.removed.map(ak))),m=new Map();for(const r of i.rows)if(k.has(ak(r))){m.delete(ak(r));m.set(ak(r),pred(r));}return [...m.values()];};
 const rawWithout=(i,o)=>{const s=new Set(o.removed.map(key));return {...i,rows:i.rows.filter(r=>!s.has(key(r)))}};
 const reply=(a,value)=>({...a,value,source});
 const validReply=(a,r,i)=>!!r&&same(pred(r),a)&&r.chart===i.chart&&r.source===source&&!i.rows.some(x=>x.source===r.source)&&["T","F"].includes(r.value);
 const sig=o=>key(o.states), distinct=xs=>uniq(xs.map(sig)).length;
 function build(i,m,receipts,mode){
  const r=repairReference(i,m,prior,t,receipts,mode);return {r,actions:actsOf(i,r.options)};
 }
 function joint(i,m,opts,returns){
  return opts.flatMap(o=>{
   const q=rawWithout(i,o),x={...q,rows:[...q.rows,...returns]},c=consistency(x,m,prior,t);
   if(!c.valid)return [];
   const z=localReference(x,m,prior,t);
   return [{unit:o.unit,geometry:c.geometry,hours:z.hours,states:o.states,reviewStates:Object.fromEntries(reasons.map(k=>[k,z.items[k].state]))}];
  });
 }
 const layouts=maps(prior),major=Object.keys(layouts[0]),hpos=(name,h)=>name==="文昌"?(10-h+12)%12:(4+h)%12;
 // Independent finite position enumeration, including all joint paid returns.
 function possible(i,o,returns){
  const q=rawWithout(i,o),r=scoped(q),matches=(a,s)=>(s===a.site)===(a.value==="T");
  const g=returns.filter(a=>a.layer==="P"&&major.includes(a.name)),h=returns.filter(a=>a.layer==="P"&&["文昌","文曲"].includes(a.name)),mark=returns.filter(a=>a.layer==="N"&&a.name==="天梁化科");
  check(g.length+h.length+mark.length===returns.length,"unhandled predicate");
  return o.geometry.some(z=>g.every(a=>matches(a,layouts[z][a.name])))&&o.hours.some(n=>h.every(a=>matches(a,hpos(a.name,n))))&&Array.from({length:12},(_,s)=>s).some(s=>[...r.filter(a=>a.layer==="N"&&a.name==="天梁化科"),...mark].every(a=>matches(a,s)));
 }
 function choose(actions,branches,kind){
  if(!actions.length)return null;if(kind==="last")return actions.at(-1);
  const rank=a=>Math.max(...["T","F"].map(v=>{const b=branches[ak(a)][v];return kind==="layout"?uniq(b.flatMap(o=>o.geometry)).length:distinct(b);}));
  return actions.slice().sort((a,b)=>rank(a)-rank(b)||ak(a).localeCompare(ak(b)))[0];
 }
 // Caller must spend before provider is invoked. No receipt is stored in policy state beforehand.
 function pay(i,m,opts,a,budget,provider,trail=[]){
  if(budget<1)return {paid:0,accepted:false,remaining:opts.map(o=>o.unit),adopted:false};
  const r=provider(a);
  if(!validReply(a,r,i))return {paid:1,accepted:false,remaining:opts.map(o=>o.unit),adopted:false};
  const b=joint(i,m,opts,[...trail,r]);
  return {paid:1,accepted:true,remaining:b.map(o=>o.unit),conditional:b.length>0&&distinct(b)===1,postReviewSame:b.length>0&&uniq(b.map(o=>key(o.reviewStates))).length===1,states:b.map(o=>o.states),reviewStates:b.map(o=>o.reviewStates),adopted:false,globalConclusion:"U"};
 }
 const cases=[],controls=[],first=[],totals={};let branchChecks=0,optionChecks=0,allPaths=0,jointChecks=0,decisionDifferences=0,postReviewMixed=0;
 const add=(name,ok,detail)=>{controls.push({name,ok,detail});check(ok,name+" "+key(detail));};
 for(const part of parts)for(const x of part.records){
  const i=x.input,m=x.permission??part.permission, receipts=x.receipts??[];
  for(const mode of ["row","bundle"]){
   const {r,actions}=build(i,m,receipts,mode),old=x.answer.repairs[mode];
   check(same(r,old),"frozen diagnosis mismatch "+x.id+" "+mode);optionChecks++;
   if(!r.classification.startsWith("multiple")&&!x.id.includes("contradictions")&&!x.id.includes("bundle"))continue;
   const opts=r.options, tag=[part.base,m,x.id,mode], branches={};
   for(const a of actions){branches[ak(a)]={};for(const v of ["T","F"]){
    const rr=[reply(a,v)],b=joint(i,m,opts,rr);branches[ak(a)][v]=b;
    const expected=opts.filter(o=>possible(i,o,rr)).map(o=>o.unit);
    check(same(b.map(o=>o.unit),expected),"independent single branch "+key([tag,a,v,b,expected]));branchChecks++;
   }}
   const mixed=distinct(opts)>1, one=actions.filter(a=>["T","F"].every(v=>distinct(branches[ak(a)][v])<=1));
   const witnesses=actions.map(a=>({action:a,pairs:["T","F"].flatMap(v=>{const b=branches[ak(a)][v];for(let j=0;j<b.length;j++)for(let k=j+1;k<b.length;k++)if(sig(b[j])!==sig(b[k]))return [{value:v,units:[b[j].unit,b[k].unit]}];return [];})}));
   const noCheckWitness=mixed?opts.flatMap((o,j)=>opts.slice(j+1).filter(p=>sig(o)!==sig(p)).map(p=>[o.unit,p.unit]))[0]:null;
   if(mixed)check(one.length>0||witnesses.every(w=>w.pairs.length),"one check lower bound");
   const runs={};
   for(const kind of ["last","layout","answer","all"]){
    const a=choose(actions,branches,kind==="all"?"last":kind),paths=[];
    if(!opts.length||!mixed&&kind!=="all"||!a){paths.push({paid:0,remaining:opts.map(o=>o.unit),conditional:opts.length>0&&distinct(opts)===1,adopted:false});}
    else if(kind!=="all"){
     for(const v of ["T","F"]){const b=branches[ak(a)][v];if(!b.length)continue;
      let calls=0;const res=pay(i,m,opts,a,1,()=>{calls++;return reply(a,v);});check(calls===1&&same(res.remaining,b.map(o=>o.unit)),"paid filtering");
      paths.push({action:a,value:v,...res});if(!res.postReviewSame)postReviewMixed++;
     }
    }else{
     const walk=(j,trail,os)=>{
      if(j===actions.length){const b=joint(i,m,opts,trail);paths.push({paid:j,trail,remaining:b.map(o=>o.unit),conditional:b.length>0&&distinct(b)===1,postReviewSame:b.length>0&&uniq(b.map(o=>key(o.reviewStates))).length===1,adopted:false});return;}
      const q=actions[j];for(const v of ["T","F"]){
       const rr=[...trail,reply(q,v)],b=joint(i,m,opts,rr),expected=opts.filter(o=>possible(i,o,rr)).map(o=>o.unit);
       check(same(b.map(o=>o.unit),expected),"independent joint branch "+key([tag,rr]));jointChecks++;
       if(b.length){const res=pay(i,m,opts,q,1,()=>reply(q,v),trail);check(same(res.remaining,expected),"full paid filtering");walk(j+1,rr,b);}
      }
     };walk(0,[],opts);
    }
    runs[kind]={chosen:kind==="all"?null:(mixed?a:null),paths,worst:Math.max(...paths.map(p=>p.paid)),stable:paths.every(p=>p.conditional),adopted:false};allPaths+=paths.length;
    const z=totals[kind]??={groups:0,stable:0,mixed:0,mixedStable:0,worstSum:0,mixedWorstSum:0,adopted:0};z.groups++;z.stable+=Number(runs[kind].stable);z.mixed+=Number(mixed);z.mixedStable+=Number(mixed&&runs[kind].stable);z.worstSum+=runs[kind].worst;z.mixedWorstSum+=mixed?runs[kind].worst:0;
   }
   if(mixed&&(!same(runs.last.chosen,runs.layout.chosen)||!same(runs.last.chosen,runs.answer.chosen)))decisionDifferences++;
   if(opts.length){
    const a=actions[0],v=["T","F"].find(v=>branches[ak(a)][v].length);
    if(a&&v){
     const good=reply(a,v),before=key(i);let calls=0;
     const denied=pay(i,m,opts,a,0,()=>{calls++;return good;});
     add("zero budget no release",calls===0&&denied.paid===0&&!denied.accepted,{tag,a});
     const bad=[null,{...good,source:opts[0].removed[0].source},{...good,chart:"other-chart"},{...good,period:"wrong-period"},{...good,value:"U"}];
     for(const b of bad){const z=pay(i,m,opts,a,1,()=>b);add("reject unavailable/untrusted paid receipt",z.paid===1&&!z.accepted&&same(z.remaining,opts.map(o=>o.unit)),{tag,receipt:b});}
     add("valid receipt restore",pay(i,m,opts,a,1,()=>good).accepted&&key(i)===before,{tag,a,v});
     const wrong={...good,chart:"other-chart"};
     if(first.length===0)first.push({kind:"deliberate source-only prototype",tag,action:a,receipt:wrong,prototypeAccepted:wrong.source===source,correctedAccepted:pay(i,m,opts,a,1,()=>wrong).accepted});
     if(opts.length===2&&actions.length===2){
      const rev={...i,rows:[...i.rows,i.rows.find(r=>ak(r)===ak(a))]},z=actsOf(rev,opts);
      add("actual last write order, duplicate not new evidence",ak(z.at(-1))===ak(a)&&same(repairReference(rev,m,prior,t,receipts,mode),r),{tag,action:a});
     }
    }
   }else add("zero candidate never stable or repaired",Object.values(runs).every(z=>!z.stable&&!z.adopted),{tag});
   cases.push({tag,classification:r.classification,options:opts,actions,branches,oneCheck:one.map(ak),noCheckWitness,witnesses,runs});
  }
 }
 return {summary:{cases:cases.length,optionChecks,branchChecks,jointChecks,allPaths,decisionDifferences,postReviewMixed,controls:controls.length,passed:controls.filter(x=>x.ok).length,mixed:cases.filter(c=>c.classification==="multiple_different_answers").length,same:cases.filter(c=>c.classification==="multiple_same_answer").length,zero:cases.filter(c=>c.classification==="no_one_unit_repair").length,unique:cases.filter(c=>c.classification==="unique_hypothesis").length,oneCheckMixed:cases.filter(c=>c.classification==="multiple_different_answers"&&c.oneCheck.length).length,totals},cases,controls,first};
}
