import {certificate,choose} from './transfer_kernel_e157.mjs';
import {buildInput,openCross} from './cross_period_e153.mjs';
import {independent} from './stop_e155.mjs';
import {openCheckedExam} from './exam_e152_checked.mjs';
import {natalExam} from './exam_e152.mjs';
import {referenceNatal} from './score_e152.mjs';
import {openLimitYear,solve as limitSolve,reference as limitReference} from './limit_year_e156.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),mod=x=>(x+12)%12,policies=["direct","frozen","scrambled","full"],budgets=[1,2,3],names=["TL_GENERAL","FORM_WITNESS","TL_FORM","TL_WEAK"];
const matches=(r,a)=>r.chart===a.chart&&r.layer===a.layer&&r.period===a.period&&r.name===a.name;
const row=(a,s,v)=>({chart:a.chart,layer:a.layer,period:a.period,name:a.name,site:s,value:v,source:"scoped reply E157"});
const action=(i,n,l,p,sites)=>({chart:i.chart,name:n,layer:l,period:p,sites});
function domain(a){return [[],...a.sites.flatMap(s=>[[row(a,s,"T")],[row(a,s,"F")],[row(a,s,"T"),row(a,s,"F")],[row(a,mod(s+1),"F")],[row(a,s,"T"),row(a,mod(s+1),"F")]])];}
const semantic=x=>JSON.stringify(x.map(r=>[r.site,r.value]).sort());
function apply(i,a,v){const z=cp(i);z.rows=z.rows.filter(r=>!matches(r,a)).concat(cp(v));return z;}
function makeObserver(hidden,actions){const h=cp(hidden);return id=>{const a=actions.find(x=>x.id===id);if(!a)throw Error("illegal action");return cp(h.rows.filter(r=>matches(r,a)));};}
function sameRow(i,r){return [...(i.physical??[]),...i.rows].some(x=>equal(x,r));}
function scopeAudit(i,topic,a){
 let errors=[];
 if(topic==="finance"){
  const layers={N_CHANG_KE:"N",D_CHANG_JI:"D",D_QU_KE:"D",SAME_CHANG_CROSS_PERIOD:"D",D_OPPOSITE:"D",N_CLIP_D_JI:"D",Y_QU_JI:"Y",Y_FLOW_COLOCATION:"Y"};
  const proof=[];
  for(const [k,f] of Object.entries(a.facts)){
   const out={id:k,chart:i.chart,appliesLayer:layers[k],appliesPeriod:i.anchors[layers[k]]?.period??null,deps:f.deps};
   for(const x of f.deps){if(x.layer&&x.period!==i.anchors[x.layer]?.period)errors.push(k+":wrong fact period");for(const r of [...(x.rows??[]),...(x.physical?.rows??[]),...(x.tianji?.rows??[])])if(r.chart!==i.chart||!sameRow(i,r)||r.layer==="P"&&r.period!=="fixed"||r.layer!=="P"&&i.anchors[r.layer]?.period!==r.period)errors.push(k+":bad witness");if(x.anchor&&x.anchor.chart!==i.chart)errors.push(k+":anchor chart");}
   proof.push(out);
  }
  return {errors,proof};
 }
 const q=i.question,anchors=Object.values(i.anchors),proof=[];
 for(const c of a.claims){
  if(c.appliesPeriod!==q.period||c.chart!==undefined&&c.chart!==i.chart||c.appliesLayer!==undefined&&c.appliesLayer!==q.layer)errors.push(c.id+":bad applies");
  const ev=Array.isArray(c.evidence)?c.evidence:c.evidence.rows.concat(c.evidence.anchors,c.evidence.geometryRows??[]);
  for(const r of ev){if(r.chart!==i.chart||!sameRow(i,r)&&!anchors.some(x=>equal(x,r)))errors.push(c.id+":evidence not present");if(r.layer==="P"&&r.period!=="fixed"||r.layer!=="P"&&!anchors.some(x=>x.layer===r.layer&&x.period===r.period))errors.push(c.id+":bad evidence period");}
  if(c.factPeriod!==q.period&&c.factPeriod!=="fixed")errors.push(c.id+":unsupported fact period");proof.push(c);
 }
 if(topic==="limit")for(const p of a.paths){if(p.appliesPeriod!==q.period)errors.push(p.id+":path applies");if(p.id==="UPPER_INHERITANCE"&&p.state!=="X"&&(p.factPeriod!==i.anchors.natal.period||p.transferPermission!=="U"||p.state==="T"))errors.push("inheritance promoted");}
 return {errors,proof};
}
const cleanFinance=i=>({...i,rows:i.rows.filter(r=>r.chart===i.chart&&i.anchors[r.layer]?.period===r.period),physical:i.physical.filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed")});
const financeState=a=>Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.state]));
const natalState=a=>({...Object.fromEntries(names.map(k=>[k,a.claims.some(c=>c.id===k)?"T":"U"])),CARRIER:a.carrier?.state??(a.gate==="C"?"C":"U"),HOUR_COMPAT:a.physical?.hours.length?"T":a.physical?"C":"U",CONTEXT:a.gate==="OK"?"T":a.gate==="C"?"C":"U"});
const limitState=a=>({...Object.fromEntries(["SUN_GENERAL","SUN_NECESSARY","FORM_WITNESS","INTRO_PERIOD_CHANG","UPPER_PERIOD_PATTERN","UPPER_INHERITANCE","BORROW_PERIOD_SCOPE","INTRO_QU_ONLY_SCOPE"].map(k=>[k,a.paths.find(p=>p.id===k)?.state??"X"])),SOURCE_PATTERN:a.paths.find(p=>p.id==="UPPER_INHERITANCE")?.sourcePattern??"U",TEXT_TRANSFER:a.paths.find(p=>p.id==="UPPER_INHERITANCE")?.transferPermission??"U",CONTEXT:a.gate==="OK"?"T":a.gate==="C"?"C":"U"});
function adapter(topic,permission,data){
 const {p,t,e,b,c}=data,table={...t,version:"E051/初39"};
 const actual=i=>{
  let a,v,ref,state;
  if(topic==="finance"){const s=openCross(i,table,e.flowRows);v=s.consume(s.answer);a=s.answer;state=financeState(a);ref=equal(state,independent(cleanFinance(i),e.flowRows));}
  if(topic==="natal"){const s=openCheckedExam(i,permission,t,p,b,c);v=s.consume(s.answer);a=s.answer.answer;state=natalState(a);ref=equal(a.claims.map(x=>x.id).sort(),referenceNatal(i,permission,p).ids);}
  if(topic==="limit"){const s=openLimitYear(i,permission,t,p);v=s.consume(s.answer);a=s.answer;state=limitState(a);ref=equal(a.claims.map(x=>x.id).sort(),limitReference(i,permission,p,t).ids);}
  const audit=scopeAudit(i,topic,a),event=topic==="finance"?a.limits.event:a.globalConclusion;
  if(!v.audit.pass||!ref||audit.errors.length||event!=="U")throw Error(JSON.stringify({topic,consumer:v.audit.pass,ref,errors:audit.errors,event}));
  return {state,proof:audit.proof,answer:a};
 };
 // Hypothetical states only, independently checked on actual trajectory and completion witnesses.
 const hypot=i=>{
  if(topic==="finance")return independent(cleanFinance(i),e.flowRows);
  if(topic==="natal"){const a=natalExam(i,permission,t),z=natalState(a),r=referenceNatal(i,permission,p);if(!equal(a.claims.map(x=>x.id).sort(),r.ids))throw Error("hypothetical natal reference mismatch");return z;}
  const a=limitSolve(i,permission,t),r=limitReference(i,permission,p,t);if(!equal(a.claims.map(x=>x.id).sort(),r.ids))throw Error("hypothetical limit reference mismatch");return limitState(a);
 };
 return {actual,hypot};
}
function makeCase(topic,permission,base,actions,deps,variant){
 actions=actions.map((a,j)=>({...a,id:"a"+j}));
 const start=actions.reduce((i,a)=>apply(i,a,[]),base),hidden=cp(base);
 if(variant.index!==null){const a=actions[variant.index],orig=hidden.rows.find(r=>matches(r,a)&&r.value==="T"),s=orig?.site??a.sites[0];let v=variant.kind==="empty"?[]:variant.kind==="negative"?[row(a,s,"F")]:variant.kind==="conflict"?[row(a,s,"T"),row(a,s,"F")]:variant.kind==="other"?[row(a,s,"T"),row(a,mod(s+1),"F")]:[];hidden.rows=hidden.rows.filter(r=>!matches(r,a)).concat(v);}
 const dependency=Object.fromEntries(Object.entries(deps).map(([k,ns])=>[k,actions.filter(a=>ns.includes(a.name)).map(a=>a.id)]));
 const domains=Object.fromEntries(actions.map(a=>[a.id,domain(a)]));
 for(const a of actions)if(!domains[a.id].some(v=>semantic(v)===semantic(hidden.rows.filter(r=>matches(r,a)))))throw Error("actual outside frozen domain "+a.name);
 return {topic,permission,start,hidden,actions,dependency,domains};
}
function genericRun(s,ad,policy,budget,shared){
 const {start,actions,dependency,domains}=s,by=Object.fromEntries(actions.map(a=>[a.id,a])),observe=makeObserver(s.hidden,actions),truth=shared.truth;
 let i=cp(start),remaining=actions.map(a=>a.id),paid=0,search=0,steps=[],checked=0,current=ad.actual(i),cert;
 const dep=policy==="scrambled"?Object.fromEntries(Object.entries(dependency).map(([k,v])=>[k,v.map(id=>actions[(actions.findIndex(a=>a.id===id)+1)%actions.length].id)])):dependency;
 function makeCert(){
  const worlds=[];
  const enumerate=(q,k,choices)=>{
   if(k===remaining.length){const key=JSON.stringify(q);let v=shared.memo.get(key);if(!v){v=ad.hypot(q);shared.memo.set(key,v);}worlds.push({state:v,choices});search++;return;}
   const id=remaining[k];for(let j=0;j<domains[id].length;j++)enumerate(apply(q,by[id],domains[id][j]),k+1,[...choices,[id,j]]);
  };enumerate(i,0,[]);
  return certificate(current.state,worlds);
 }
 cert=makeCert();const initial={state:current.state,proof:current.proof,certificate:cert};
 while(paid<budget){
  // The policy is passed opaque reason IDs and action IDs only. No closures into the environment.
  const keys=Object.keys(cert),opaque=Object.fromEntries(keys.map((k,j)=>["r"+j,{pending:cert[k].pending}])),od=Object.fromEntries(keys.map((k,j)=>["r"+j,dep[k]??[]]));
  const id=choose(remaining.slice(),opaque,od,policy);if(id===null)break;
  const a=by[id],returned=observe(id);if(!returned.every(r=>matches(r,a)))throw Error("reply scope");
  const before=current.state;i=apply(i,a,returned);remaining=remaining.filter(x=>x!==id);paid++;
  current=ad.actual(i);cert=makeCert();steps.push({action:a,returned,before,after:current.state,proof:current.proof,certificate:cert});
 }
 for(const [k,v] of Object.entries(cert)){
  if(!v.possible.includes(truth.state[k]))throw Error("truth absent "+k);
  if(v.stable&&v.current!==truth.state[k])throw Error("false stable "+k);
  for(const w of v.witnesses){let q=i;for(const [id,j] of w.choices)q=apply(q,by[id],domains[id][j]);const key=JSON.stringify(q),z=shared.witness.get(key)??ad.actual(q).state;shared.witness.set(key,z);checked++;if(z[k]!==w.state)throw Error("witness mismatch "+k);}
 }
 const final=current.state,keys=Object.keys(truth.state),metrics={exact:keys.filter(k=>final[k]===truth.state[k]).length,denominator:keys.length,missedConflict:keys.filter(k=>truth.state[k]==="C"&&final[k]!=="C").length,missedSupport:keys.filter(k=>truth.state[k]==="T"&&final[k]!=="T").length,provisionalPositive:keys.filter(k=>final[k]==="T"&&truth.state[k]!=="T").length,falseStable:keys.filter(k=>cert[k].stable&&final[k]!==truth.state[k]).length,stablePositive:keys.filter(k=>cert[k].stable&&final[k]==="T").length};
 return {policy,budget,paid,search,checked,initial,steps,final,certificate:cert,remaining,stop:remaining.length?Object.values(cert).some(x=>x.pending)?"budget_or_pending":"finite_invariant":"query_exhausted",metrics,proof:current.proof};
}
const variants=n=>[{index:null,kind:"positive"},...Array.from({length:n},(_,index)=>["conflict","other","empty","negative"].map(kind=>({index,kind}))).flat()];
export function experiment(data){
 const {p,t,e,b,c,n,l,raw}=data,records=[],pairs=[],negative=[],groups=[];
 function runGroup(topic,permission,id,base,actions,dep){
  const ad=adapter(topic,permission,data),memo=new Map(),witness=new Map();let first=null,caseRows=[];
  for(const v of variants(actions.length)){
   const s=makeCase(topic,permission,base,actions,dep,v),truth=ad.actual(s.hidden),shared={truth,memo,witness};
   const traces=[];for(const budget of budgets)for(const policy of policies)traces.push(genericRun(s,ad,policy,budget,shared));
   const rec={topic,permission,group:id,variant:v,input:s.start,actions:s.actions,dependencies:s.dependency,domains:s.domains,truth:truth.state,truthProof:truth.proof,traces};
   records.push(rec);caseRows.push(rec);if(v.index===null)first=rec;else if(v.kind==="conflict"||v.kind==="other"){const changed=Object.keys(truth.state).filter(k=>truth.state[k]!==first.truth[k]),retained=Object.keys(truth.state).filter(k=>truth.state[k]==="T"&&first.truth[k]==="T");pairs.push({topic,permission,group:id,variant:v,changed,retained,restored:equal(ad.actual(base).state,first.truth),pass:equal(ad.actual(base).state,first.truth)});}
  }
  const full=ad.actual(base),a=actions.find(a=>a.layer!=="P")??actions[0],r=base.rows.find(r=>matches(r,a)&&r.value==="T");
  for(const [kind,wrong] of [["wrong period",{...r,period:r.period+"-wrong",value:"F"}],["foreign chart",{...r,chart:"foreign",value:"F"}]]){const i=cp(base);i.rows.push(wrong);const z=ad.actual(i);negative.push({topic,permission,group:id,kind,row:wrong,pass:equal(z.state,full.state),before:full.state,after:z.state});}
  // Consumer attacks on uncompressed proof are scored separately from actual evidence changes.
  const bad=cp(full.answer);
  if(topic==="finance"){const k=Object.keys(bad.facts).find(k=>bad.facts[k].state==="T"&&bad.facts[k].deps.some(x=>x.period));if(k){bad.facts[k].deps.find(x=>x.period).period="wrong";const s=openCross(base,{...t,version:"E051/初39"},e.flowRows);negative.push({topic,permission,group:id,kind:"consumer fact period",pass:!s.consume(bad).audit.pass});}}
  if(topic==="natal"){const s=openCheckedExam(base,permission,t,p,b,c),q=cp(s.answer);q.answer.claims[0].appliesPeriod="wrong";negative.push({topic,permission,group:id,kind:"consumer applies period",pass:!s.consume(q).audit.pass});}
  if(topic==="limit"){const s=openLimitYear(base,permission,t,p),q=cp(s.answer);if(q.claims.length){q.claims[0].appliesPeriod="wrong";negative.push({topic,permission,group:id,kind:"consumer applies period",pass:!s.consume(q).audit.pass});}}
  groups.push({topic,permission,group:id,cases:caseRows.length,uniqueCompletionInputs:memo.size,uniqueWitnessInputs:witness.size,identicalPrefix:caseRows.every(x=>equal(x.input,first.input))});
 }
 for(const m of ["table","observed"]){
  let i=buildInput(raw[2].input,"Y",m,p,[]);
  for(const [layer,name,site] of [["N","文昌化科",5],["D","文曲化科",9],["N","擎羊",6],["N","陀罗",4]])i.rows.push({chart:i.chart,layer,period:i.anchors[layer].period,name,site,value:"T",source:"explicit synthetic local control"});
  const acts=[action(i,"文昌化忌","D",i.anchors.D.period,[5]),action(i,"流昌","Y",i.anchors.Y.period,[9]),action(i,"擎羊","N",i.anchors.N.period,[6])];
  runGroup("finance",m,"A",i,acts,{D_CHANG_JI:["文昌化忌"],SAME_CHANG_CROSS_PERIOD:["文昌化忌"],D_OPPOSITE:["文昌化忌"],N_CLIP_D_JI:["文昌化忌","擎羊"],Y_FLOW_COLOCATION:["流昌"]});
 }
 for(const base of ["ziForm","wuForm"])for(const m of ["observed","derived"]){
  const i=n.bases[base],root=i.anchors.natal.root,ke=action(i,"天梁化科","N",i.anchors.natal.period,[root]),cq=action(i,"文昌","P","fixed",[mod(root+8)]),qu=action(i,"文曲","P","fixed",[mod(root+6)]);
  runGroup("natal",m,base+"-ke-cq",i,[ke,cq],{TL_GENERAL:["天梁化科"],FORM_WITNESS:["文昌"],TL_FORM:["天梁化科","文昌"],TL_WEAK:["天梁化科","文昌"]});
  runGroup("natal",m,base+"-cq-pair",i,[cq,qu],{FORM_WITNESS:["文昌","文曲"],TL_FORM:["文昌","文曲"],TL_WEAK:["文昌","文曲"]});
  runGroup("natal",m,base+"-ke-sun",i,[ke,action(i,"太阳","P","fixed",[mod(root+6)])],{TL_GENERAL:["天梁化科"],FORM_WITNESS:["太阳"],TL_FORM:["天梁化科","太阳"],TL_WEAK:["天梁化科","太阳"]});
 }
 for(const q of l.traces.filter(q=>q.kind.startsWith("period"))){
  const i=q.input,m=q.permission,root=i.anchors.natal.root,ke=action(i,"太阳化科","N",i.anchors.natal.period,[root]),cq=action(i,"文昌","P","fixed",[q.z===0?9:7]);
  runGroup("limit",m,[q.z,i.question.layer].join(":"),i,[ke,cq],{INTRO_PERIOD_CHANG:["文昌"],UPPER_INHERITANCE:["太阳化科"],SOURCE_PATTERN:["太阳化科"]});
 }
 const aggregate=[];for(const topic of ["finance","natal","limit"])for(const budget of budgets)for(const policy of policies){
  const rr=records.filter(r=>r.topic===topic).map(r=>r.traces.find(t=>t.policy===policy&&t.budget===budget));
  aggregate.push({topic,budget,policy,n:rr.length,paid:rr.reduce((s,x)=>s+x.paid,0),worst:Math.max(...rr.map(x=>x.paid)),search:rr.reduce((s,x)=>s+x.search,0),...Object.fromEntries(Object.keys(rr[0].metrics).map(k=>[k,rr.reduce((s,x)=>s+x.metrics[k],0)]))});
 }
 const paired=[];for(const topic of ["finance","natal","limit"])for(const budget of budgets){const rs=records.filter(r=>r.topic===topic),diff=rs.map(r=>{const a=r.traces.find(x=>x.policy==="direct"&&x.budget===budget),z=r.traces.find(x=>x.policy==="frozen"&&x.budget===budget);return {group:r.group,permission:r.permission,variant:r.variant,delta:z.paid-a.paid,newMissConflict:z.metrics.missedConflict>a.metrics.missedConflict,newMissSupport:z.metrics.missedSupport>a.metrics.missedSupport,deltaExact:z.metrics.exact-a.metrics.exact,firstDirect:a.steps[0]?.action.name??null,firstFrozen:z.steps[0]?.action.name??null};});paired.push({topic,budget,n:rs.length,less:diff.filter(x=>x.delta<0).length,equal:diff.filter(x=>x.delta===0).length,more:diff.filter(x=>x.delta>0).length,newMissConflict:diff.filter(x=>x.newMissConflict).length,newMissSupport:diff.filter(x=>x.newMissSupport).length,firstDifference:diff.find(x=>x.firstDirect!==x.firstFrozen||x.delta!==0)??null});}
 return {summary:{sourceGroups:1,groups:groups.length,cases:records.length,traces:records.reduce((a,r)=>a+r.traces.length,0),pairs:pairs.length,pairsPassed:pairs.filter(x=>x.pass).length,negative:negative.length,negativePassed:negative.filter(x=>x.pass).length,prefixGroups:groups.filter(x=>x.identicalPrefix).length,wrongStable:aggregate.reduce((s,x)=>s+x.falseStable,0)},groups,aggregate,paired,pairs,negative,records};
}

// Independent-of-case-name archive and paired criteria. Full semantic rows retained in dictionary.
export function summarizeChecks(x){
 const all=x.records.flatMap(r=>r.traces),prefix=[],pairResults=[];
 for(const g of x.groups){
  const rs=x.records.filter(r=>r.topic===g.topic&&r.permission===g.permission&&r.group===g.group);
  const passes=[];for(const policy of policies)for(const budget of budgets){
   const actions=rs.map(r=>r.traces.find(z=>z.policy===policy&&z.budget===budget).steps[0]?.action.id??null);
   passes.push(actions.every(a=>a===actions[0]));
  }
  prefix.push({topic:g.topic,permission:g.permission,group:g.group,pass:passes.every(Boolean),comparisons:passes.length});
  const base=rs.find(r=>r.variant.kind==="positive");
  for(const r of rs.filter(r=>["conflict","other"].includes(r.variant.kind))){
   const a=r.actions[r.variant.index],k=Object.keys(base.truth),changed=k.filter(k=>base.truth[k]!==r.truth[k]),retained=k.filter(k=>base.truth[k]==="T"&&r.truth[k]==="T");
   const same=r.variant.kind==="conflict",retention= g.topic==="finance"?(a.name==="文昌化忌"?r.truth.Y_FLOW_COLOCATION==="T"&&r.truth.N_CHANG_KE==="T":r.truth.D_OPPOSITE==="T"):
     g.topic==="natal"?(a.name==="天梁化科"?r.truth.FORM_WITNESS==="T":a.name==="文昌"||a.name==="文曲"?r.truth.TL_GENERAL==="T":r.truth.TL_GENERAL==="T"):
     a.name==="太阳化科"?r.truth.INTRO_PERIOD_CHANG==="T":r.truth.SOURCE_PATTERN==="T";
   const otherNoChange=equal(base.truth,r.truth);
   pairResults.push({topic:g.topic,permission:g.permission,group:g.group,action:a,variant:r.variant.kind,changed,retained,retention,otherNoChange,pass:same?retention&&changed.length>0:otherNoChange});
  }
 }
 const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const keys=new Map(),disagreements=[];
 for(const r of x.records){const i=r.input,k=JSON.stringify(canon({topic:r.topic,permission:r.permission,input:{...i,rows:i.rows.slice().sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))},actions:r.actions,dependencies:r.dependencies,actualReturns:r.traces.find(z=>z.policy==="full"&&z.budget===3).steps.map(s=>[s.action.id,s.returned])})),v=JSON.stringify(canon(r.truth));if(keys.has(k)&&keys.get(k)!==v)disagreements.push([r.group,r.variant]);keys.set(k,v);}
 const perTopic={};for(const topic of ["finance","natal","limit"]){const rs=x.records.filter(r=>r.topic===topic),same=pairResults.filter(r=>r.topic===topic&&r.variant==="conflict"),other=pairResults.filter(r=>r.topic===topic&&r.variant==="other"),z=rs.flatMap(r=>r.traces);perTopic[topic]={cases:rs.length,conflictPairs:same.length,conflictPairsPassed:same.filter(r=>r.pass).length,otherPairs:other.length,otherPairsPassed:other.filter(r=>r.pass).length,verifiedWitnesses:z.reduce((s,r)=>s+r.checked,0),maxCost:Math.max(...z.map(r=>r.paid))};}
 return {prefix,pairResults,perTopic,grouping:{records:x.records.length,groups:keys.size,duplicates:x.records.length-keys.size,disagreements},summary:{prefixGroups:prefix.length,prefixPassed:prefix.filter(x=>x.pass).length,paired:pairResults.length,pairedPassed:pairResults.filter(x=>x.pass).length,terminalWitnessChecks:all.reduce((s,x)=>s+x.checked,0),uniqueWitnessInputs:x.groups.reduce((s,x)=>s+x.uniqueWitnessInputs,0),uniqueHypotheticalInputs:x.groups.reduce((s,x)=>s+x.uniqueCompletionInputs,0),semanticPromotions:x.records.filter(r=>r.topic==="limit").flatMap(r=>r.traces).filter(z=>z.final.TEXT_TRANSFER==="T"||z.final.UPPER_INHERITANCE==="T").length}};
}
export function packGroup(records){
 const pools={input:[],actions:[],dependencies:[],domains:[],state:[],proof:[],certificate:[],step:[]},maps=Object.fromEntries(Object.keys(pools).map(k=>[k,new Map()]));
 const intern=(k,x)=>{const s=JSON.stringify(x),m=maps[k];if(m.has(s))return m.get(s);const id=pools[k].length;m.set(s,id);pools[k].push(x);return id;};
 const pack=r=>({...r,input:intern("input",r.input),actions:intern("actions",r.actions),dependencies:intern("dependencies",r.dependencies),domains:intern("domains",r.domains),truth:intern("state",r.truth),truthProof:intern("proof",r.truthProof),traces:r.traces.map(t=>({...t,initial:{state:intern("state",t.initial.state),proof:intern("proof",t.initial.proof),certificate:intern("certificate",t.initial.certificate)},steps:t.steps.map(s=>intern("step",{...s,before:intern("state",s.before),after:intern("state",s.after),proof:intern("proof",s.proof),certificate:intern("certificate",s.certificate)})),final:intern("state",t.final),certificate:intern("certificate",t.certificate),proof:intern("proof",t.proof)}))});
 return {schema:"E157 v1 dictionary. Each index is in same named pool, step.before/after and truth/final use state pool. No evidence rows removed.",records:records.map(pack),pools};
}

export function scopeBoundary(data){
 const records=[];
 for(const base of ["ziForm","wuForm"])for(const permission of ["observed","derived"]){
  const i=cp(data.n.bases[base]),r=i.rows.find(r=>r.layer==="P"&&r.name==="太阳"&&r.value==="T"),changed=cp(i);
  changed.rows.push({...r,value:"F",source:"scoped reply E157"});
  const local={...cp(i),rows:i.rows.filter(r=>["天梁","天梁化科"].includes(r.name))};
  const ad=adapter("natal",permission,data),snap=x=>{const z=ad.actual(x);return {state:z.state,gate:z.answer.gate,claims:z.answer.claims,stop:z.answer.stop,globalConclusion:z.answer.globalConclusion};};
  const full=snap(i),conflict=snap(changed),subset=snap(local),restored=snap(i);
  const pass=full.state.TL_GENERAL==="T"&&conflict.gate==="C"&&conflict.state.TL_GENERAL!=="T"&&subset.state.TL_GENERAL==="T"&&equal(full,restored);
  records.push({base,permission,fullInput:i,conflictInput:changed,independentSubsetInput:local,full,conflict,subset,restored,pass,interpretation:"old E152 global layout gate rejects contradictory major star before local carrier; subset only diagnostic, NOT permission to discard conflict or assert full-chart answer"});
 }
 return {total:records.length,reproduced:records.filter(r=>r.pass).length,records};
}
