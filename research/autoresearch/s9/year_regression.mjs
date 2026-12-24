import {same} from './core.mjs';
import {yearRelation,answerAcrossYears} from './year_applicability.mjs';
const stems="甲乙丙丁戊己庚辛壬癸",branches="子丑寅卯辰巳午未申酉戌亥";
const norm=n=>(n%60+60)%60;
const sort=a=>[...a].sort();
const summ=x=>({support:sort(x.claims.map(c=>c.id)),limits:sort(x.limits.map(c=>c.id))});
const selected=(a,b)=>({support:sort(a),limits:sort(b)});
const row=(layer,period,name,site,source,chart="A",value="T")=>({layer,period,name,site,source,chart,value});
function make(f,c){
 const b=f.base[c.base],e=c.edit,from="S",to=c.delta===0?from:"T",chart=e.noChart?undefined:"A";
 const yr=(period,n,source)=>({period,cycle:n,stem:stems[n%10],branch:branches[n%12],root:n%12,source,chart:"A",layer:"Y"});
 const a=yr(from,b.cycle,"source-year"),t=yr(to,norm(b.cycle+c.delta),"target-year");
 if(e.sourceStem)a.stem=e.sourceStem;if(e.sourceBranch)a.branch=e.sourceBranch;if(e.sourceChart)a.chart=e.sourceChart;
 if(e.targetStem)t.stem=e.targetStem;if(e.targetRoot!==undefined)t.root=e.targetRoot;
 const annuals=from===to?[a]:[a,t];
 let rows=b.fixed.filter(([n])=>!(e.omitFixed??[]).includes(n)).map(([n,s],i)=>row("P","fixed",n,s,"fixed-"+n));
 if(!e.omitOverlay)for(const [n,s] of b.overlays)rows.push(row(e.overlayLayer??"Y",e.overlayPeriod??from,e.overlayName??n,e.overlaySite??s,"overlay",e.overlayChart??"A"));
 if(e.negative)rows.push(row("Y",from,b.overlays[0][0],b.overlays[0][1],"negative","A","F"));
 const link=(from,to,delta,source,active=true,value="T",chart="A")=>({from,to,delta,source,active,value,chart});
 let links=[];
 if(from!==to){
  switch(e.link){
   case "missing":break;
   case "retracted":links.push(link(from,to,c.delta,"order",false));break;
   case "conflict":links.push(link(from,to,c.delta,"order"),link(from,to,c.delta,"counter",true,"F"));break;
   case "reverse":links.push(link(to,from,-c.delta,"order"));break;
   case "wrong":links.push(link(from,to,c.delta+1,"order"));break;
   case "foreign":links.push(link(from,to,c.delta,"order",true,"T","B"));break;
   case "duplicate":links.push(link(from,to,c.delta,"order"),link(from,to,c.delta,"order"));break;
   default:links.push(link(from,to,c.delta,"order"));
  }
 }
 if(e.unrelated){const n=norm(b.cycle-1),pr=yr("P0",n,"prior-year");annuals.push(pr);links.push(link("P0",to,1,"other-order",e.unrelated!=="retracted"));rows.push(row("Y","P0",n%10===1?"紫微化科":n%10===2?"文昌化科":"太阴化科",5,"unrelated"));}
 if(e.duplicate)rows=[...rows,...rows.map(x=>({...x}))];if(e.reverse){rows.reverse();annuals.reverse();links.reverse();}
 return {question:{goal:c.goal,important:c.important,period:to,layer:"Y",role:e.role??"life"},chart,annuals,links,rows,from,to};
}
// Independent positive-only condition evaluator; no calls to shared core, answerQuestion, yearRelation or compiler.
function independent(inp,book,table){
 const {question:q,chart,annuals,rows,links}=inp;
 const valid=a=>a&&chart==="A"&&a.chart===chart&&a.layer==="Y"&&a.source&&a.cycle>=0&&a.cycle<60&&Number.isInteger(a.cycle)&&a.stem===stems[a.cycle%10]&&a.branch===branches[a.cycle%12]&&a.root===a.cycle%12;
 const a=annuals.find(x=>x.period===q.period);if(!valid(a)||q.role!=="life")return selected([],[]);
 const has=(l,p,n,sites)=>{
  const r=rows.filter(x=>x.chart===chart&&x.layer===l&&x.period===p&&x.name===n),ss=[...new Set(r.filter(x=>x.value==="T").map(x=>x.site))];
  return ss.length===1&&sites.includes(ss[0])&&!r.some(x=>x.value==="F"&&x.site===ss[0]);
 };
 const fixed=(n,s)=>has("P","fixed",n,s),carrier=(a,n,kind,col)=>table.mutagen[a.cycle%10][col]===n&&fixed(n,[a.root])&&has("Y",a.period,n+"化"+kind,[a.root]);
 const sup=[],lim=[],view=[a.root,(a.root+4)%12,(a.root+6)%12,(a.root+8)%12];
 if(q.goal==="exam"){
  if(carrier(a,"文昌","科",2))sup.push("C_K");
  if(carrier(a,"武曲","科",2))lim.push("W_K_limit");
  if(carrier(a,"文昌","忌",3))sup.push("C_J_WARN");
  if([3,9].includes(a.root)&&fixed("太阳",[a.root])&&fixed("天梁",[a.root])&&fixed("文昌",view)){sup.push("Y_L");if(fixed("禄存",view))sup.push("Y_CL")}
 }
 if(["exam","preparation"].includes(q.goal)&&q.important===true)for(const b of annuals.filter(x=>x.period!==a.period&&valid(x))){
  const rel=links.filter(l=>l.chart===chart&&l.source&&l.active===true&&((l.from===b.period&&l.to===a.period)||(l.from===a.period&&l.to===b.period))).map(l=>({delta:l.from===b.period?l.delta:-l.delta,value:l.value??"T"}));
  if(rel.some(x=>x.value==="T"&&x.delta===1)&&!rel.some(x=>x.value==="T"&&x.delta!==1||x.value==="F"&&x.delta===1)&&norm(b.cycle+1)===a.cycle&&carrier(b,"文昌","科",2))sup.push("C_K_PREP");
 }
 return selected(sup,lim);
}
function metric(g,e){const a=[...g.support,...g.limits],b=[...e.support,...e.limits];return {correct:same(g,selected(e.support,e.limits)),miss:b.filter(x=>!a.includes(x)).length,extra:a.filter(x=>!b.includes(x)).length,required:b.length,hit:b.filter(x=>a.includes(x)).length}}
export function scoreYears(f,timebook,book,table){
 const runs=[],checks=[];
 const check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(detail?{detail}:{})});
 for(const c of f.cases){
  const inp=make(f,c),args={...inp,rulebook:book,timebook,table},a=answerAcrossYears(args),rel=yearRelation({...inp,from:inp.from,to:inp.to});
  const modes={typed:summ(a),strict:summ(answerAcrossYears({...args,mode:"strict"})),unbounded:summ(answerAcrossYears({...args,mode:"unbounded"})),independent:independent(inp,book,table)};
  const metrics=Object.fromEntries(Object.entries(modes).map(([m,x])=>[m,metric(x,c.expected)]));
  runs.push({id:c.id,inputs:inp,expected:c.expected,answer:a,relation:rel,modes,metrics});
  check("manual "+c.id,metrics.typed.correct,{actual:modes.typed,expected:c.expected});
  check("independent "+c.id,metrics.independent.correct);
  check("relative year "+c.id,rel.relation===c.expected.relation,{actual:rel.relation,expected:c.expected.relation});
  check("no outcome promotion "+c.id,a.globalConclusion==="U"&&a.claims.every(x=>x.strength!=="certain"));
  check("no copied row "+c.id,[...a.claims,...a.limits].every(x=>x.evidence.length&&x.evidence.every(r=>inp.rows.some(y=>y.chart===inp.chart&&y.name===r.name&&y.layer===r.layer&&y.period===r.period&&y.site===r.site&&y.source===r.source&&y.value===r.value))&&x.appliesPeriod===inp.to));
  check("prior scope only "+c.id,a.claims.filter(x=>x.factPeriod!==inp.to).every(x=>x.id==="C_K_PREP"&&x.relation==="previous"&&x.yearProof.length&&x.claim==="preparation_support"));
 }
 const get=id=>runs.find(x=>x.id===id);
 const pairs=f.pairs.map(([a,b])=>{const x=get(a),y=get(b),changed=!same(selected(x.expected.support,x.expected.limits),selected(y.expected.support,y.expected.limits)),actual=!same(x.modes.typed,y.modes.typed);check("paired change "+a+"/"+b,changed===actual&&x.metrics.typed.correct&&y.metrics.typed.correct);return {a,b,changed,actual}});
 const trajectory=f.trajectories.map(t=>({id:t.id,steps:t.steps.map((id,i)=>{const a=get(id),b=i?get(t.steps[i-1]):null,now=[...a.modes.typed.support,...a.modes.typed.limits],old=b?[...b.modes.typed.support,...b.modes.typed.limits]:[];return {id,relation:a.relation.relation,retained:now.filter(x=>old.includes(x)),added:now.filter(x=>!old.includes(x)),removed:old.filter(x=>!now.includes(x)),facts:a.answer.claims.map(x=>({id:x.id,fact:x.factPeriod,applies:x.appliesPeriod})),stop:a.answer.stop};})}));
 const a=get("ck_previous");
 for(const id of ["ck_duplicate","ck_reverse","ck_dup_link","ck_reverse_link"])check("same info order "+id,same(a.answer.claims,get(id).answer.claims)&&same(a.relation,get(id).relation));
 check("strict misses explicit exception",a.metrics.strict.miss===1);
 check("unbounded wrongly carries remote",get("ck_remote").metrics.unbounded.extra===1);
 check("ji and wu no prior license",get("ji_previous").metrics.unbounded.extra===1&&get("wu_previous").metrics.unbounded.extra===1);
 check("same-year independent on link retraction",same(get("yl_prior_unrelated").modes.typed,get("yl_prior_retracted").modes.typed)&&same(get("ck_same_extra_unrelated").modes.typed,get("ck_same_extra_retracted").modes.typed));
 // Additional interface controls are separate from the pre-frozen 52 scored cases.
 const prior=get("ck_reverse_link").inputs,malformed={...prior,links:prior.links.map(l=>({...l,delta:String(l.delta)}))};
 const run=x=>answerAcrossYears({...x,rulebook:book,timebook,table});
 const rel=x=>yearRelation({...x,from:x.from,to:x.to});
 check("malformed reverse numeric string refused",rel(malformed).relation==="conflict"&&run(malformed).claims.length===0);
 const invalidValue={...prior,links:prior.links.map(l=>({...l,value:"U"}))};
 check("malformed link value refused",rel(invalidValue).relation==="conflict"&&run(invalidValue).claims.length===0);
 const duplicateAnchor={...prior,annuals:[...prior.annuals,{...prior.annuals.find(x=>x.period===prior.from),root:8,source:"contradictory"}]};
 check("conflicting epoch evidence not used",rel(duplicateAnchor).relation==="unknown"&&run(duplicateAnchor).claims.length===0);
 const wb=get("wu_previous").inputs,alteredWu={...wb,rows:wb.rows.map(x=>({...x,name:x.name==="武曲"?"文昌":x.name==="武曲化科"?"文昌化科":x.name}))};
 const alteredBook={...book,carrier:{...book.carrier,ke:book.carrier.ke.map((n,i)=>i===0?"文昌":n)}};
 const mismatch=answerAcrossYears({...alteredWu,rulebook:alteredBook,timebook,table});
 check("mismatched Ke/Ji tables refuse mixed provenance",mismatch.claims.length===0&&mismatch.stop.includes("carrier tables inconsistent"));
 const rollover={chart:"A",from:"a",to:"b",annuals:[{chart:"A",layer:"Y",period:"a",cycle:59,stem:"癸",branch:"亥",root:11,source:"a"},{chart:"A",layer:"Y",period:"b",cycle:0,stem:"甲",branch:"子",root:0,source:"b"}],links:[{chart:"A",from:"a",to:"b",delta:1,active:true,source:"relative"}]};
 check("cycle wrap and wrong direction",yearRelation(rollover).relation==="previous"&&yearRelation({...rollover,from:"b",to:"a"}).relation==="other");
 const validPrior=get("ck_previous").answer.claims[0];
 check("prior role not moved into target role",validPrior.sourceAnchor.root===0&&validPrior.targetAnchor.root===1&&validPrior.evidence.some(x=>x.layer==="Y"&&x.period==="S"&&x.site===0)&&validPrior.evidence.every(x=>x.period!=="T"));
 // Independent source-year witness comparison uses manual case facts and explicit expected scope, not the solver's proof.
 for(const c of f.cases){
  const x=get(c.id);
  const expected=selected(c.expected.support,c.expected.limits);
  const ok=[...x.answer.claims,...x.answer.limits].every(z=>{
   if(z.id==="C_K_PREP")return z.factPeriod===x.inputs.from&&z.appliesPeriod===x.inputs.to&&z.sourceAnchor.stem==="丙"&&z.evidence.some(r=>r.name==="文昌化科"&&r.period===x.inputs.from)&&z.strength==="bounded_tendency";
   if(z.id==="C_J_WARN")return z.factPeriod===x.inputs.to&&z.sourceAnchor.stem==="辛"&&z.evidence.some(r=>r.name==="文昌化忌"&&r.period===x.inputs.to)&&z.strength==="caution_only";
   return z.factPeriod===x.inputs.to&&z.appliesPeriod===x.inputs.to&&z.sourceAnchor.period===x.inputs.to;
  });
  check("independent fact/target scope "+c.id,ok&&same(x.modes.typed,expected));
 }
 const summary=Object.fromEntries(["typed","strict","unbounded","independent"].map(m=>{const a=runs.map(x=>x.metrics[m]),sum=k=>a.reduce((n,x)=>n+x[k],0);return [m,{correct:a.filter(x=>x.correct).length,total:a.length,required:sum("required"),hit:sum("hit"),miss:sum("miss"),extra:sum("extra")}]}));
 return {experiment:"E138",input_commit:f.input_commit,summary,runs,pairs,trajectory,checks,decision:{method:"direct recompute with rule-specific time scope",sourceScope:"previous-year Wen Chang Ke only for important exam; bounded preparation support",civilCalendar:"not reconstructed; sexagenary congruence plus explicit relative proof only",outcome:"U"}};
}
