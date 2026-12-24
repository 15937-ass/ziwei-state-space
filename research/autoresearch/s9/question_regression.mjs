import {same,canonical} from './core.mjs';
import {answerQuestion} from './question.mjs';
const ordered=a=>[...a].sort();
const summary=a=>({supports:ordered(a.claims.map(x=>x.id)),limits:ordered(a.limits.map(x=>x.id))});
const selection=(rules,goal)=>rules.rules.filter(r=>r.goals.includes(goal));
const idAnswer=(rr)=>({supports:ordered(rr.filter(r=>r.kind!=="limit").map(r=>r.id)),limits:ordered(rr.filter(r=>r.kind==="limit").map(r=>r.id))});
const rawRow=(layer,name,site,period,chart,source,value="T")=>({layer,name,site,period,chart,source,value});
function input(f,e,c){
 const base=c.base==="figure"?{stem:e.anchors.annual.stem,root:e.anchors.annual.root,rows:e.rows.map(({layer,name,site,period})=>[layer,name,site,period])}:f.baseConditions[c.base];
 const ed=c.edit,period=l=>l==="P"?"fixed":l==="Y"?"Y1":"D1";
 let rows=base.rows.map(([l,n,s,p],i)=>rawRow(l,n,s,p??period(l),"A","r"+i));
 rows=rows.filter(r=>!(ed.omit??[]).some(([l,n])=>l===r.layer&&n===r.name)).map(r=>{
  const m=(ed.move??[]).find(([l,n])=>l===r.layer&&n===r.name),t=(ed.retag??[]).find(([l,n])=>l===r.layer&&n===r.name);
  return {...r,site:m?m[2]:r.site,layer:t?t[2]:r.layer,period:t?t[3]:r.period};
 });
 for(const [i,[l,n,s]] of (ed.extra??[]).entries())rows.push(rawRow(l,n,s,period(l),"A","extra"+i));
 for(const [i,[l,n,s]] of (ed.foreign??[]).entries())rows.push(rawRow(l,n,s,period(l),"B","foreign"+i));
 for(const [i,[l,n,s]] of (ed.negative??[]).entries())rows.push(rawRow(l,n,s,period(l),"A","neg"+i,"F"));
 if(ed.duplicate)rows=[...rows,...rows.map(r=>({...r}))];
 if(ed.reverse)rows.reverse();
 const annual={layer:"Y",period:"Y1",root:ed.root??base.root,stem:ed.stem??base.stem,chart:"A",source:"anchor"};
 return {question:{goal:c.goal??undefined,layer:"Y",period:ed.questionPeriod??"Y1",role:ed.role??"life"},anchors:{annual},rows,chart:"A"};
}
function starOnly(inp,book){
 const ns=new Set(inp.rows.filter(r=>r.value==="T").map(r=>r.name));
 const pass=c=>c.op==="pair"||c.op==="centerPair"?c.names.every(n=>ns.has(n)):c.op==="carrier"?ns.has(c.name+"化科"):ns.has(c.name);
 return idAnswer(selection(book,inp.question.goal).filter(r=>r.conditions.every(pass)));
}
// Independent straightforward condition evaluation, no shared geometry/inspect/answerQuestion.
function independent(inp,book){
 const {question:q,anchors:{annual:a},chart}=inp;
 if(!q.goal||q.role!=="life"||q.layer!=="Y"||a?.layer!==q.layer||a.period!==q.period||a.chart!==chart||!a.source)return idAnswer([]);
 const view=[a.root,(a.root+4)%12,(a.root+6)%12,(a.root+8)%12];
 const has=(layer,period,name,s)=>{
  const matching=inp.rows.filter(r=>r.chart===chart&&r.layer===layer&&r.period===period&&r.name===name);
  const ps=[...new Set(matching.filter(r=>r.value==="T"&&r.site!==null).map(r=>r.site))];
  return ps.length===1&&s.includes(ps[0])&&!matching.some(r=>r.value==="F"&&r.site===ps[0]);
 };
 const hit=(name,s)=>has("P","fixed",name,s);
 const ok=c=>{
  const sites=c.where==="center"?[a.root]:view;
  switch(c.op){
   case "pair":return sites.some(s=>c.names.every(n=>hit(n,[s])));
   case "centerPair":return c.sites.includes(a.root)&&c.names.every(n=>hit(n,[a.root]));
   case "star":return hit(c.name,sites);
   case "carrier":return book.carrier.ke[book.carrier.stems.indexOf(a.stem)]===c.name&&hit(c.name,sites)&&has("Y",q.period,c.name+"化科",sites);
   default:throw Error("unknown condition");
  }
 };
 return idAnswer(book.rules.filter(r=>r.goals.includes(q.goal)&&r.conditions.every(ok)));
}
function measure(got,expected){
 const g=[...got.supports,...got.limits],e=[...expected.supports,...expected.limits];
 return {correct:same(got,expected),hit:e.filter(x=>g.includes(x)).length,required:e.length,miss:e.filter(x=>!g.includes(x)).length,extra:g.filter(x=>!e.includes(x)).length};
}
export function scoreQuestion(f,book,old){
 const runs=[],checks=[];
 const check=(id,pass,detail=null)=>checks.push({id,pass:!!pass,...(detail?{detail}:{})});
 for(const c of f.cases){
  const inp=input(f,old,c),a=answerQuestion({...inp,rulebook:book}),actual=summary(a);
  const alternatives={typed:actual,independent:independent(inp,book),question_layer:idAnswer(selection(book,inp.question.goal).filter(()=>inp.question.layer==="Y")),star_only:starOnly(inp,book),all_unknown:idAnswer([])};
  const metrics=Object.fromEntries(Object.entries(alternatives).map(([k,v])=>[k,measure(v,c.expected)]));
  runs.push({id:c.id,group:c.group,question:inp.question,inputs:inp,expected:c.expected,answer:a,alternatives,metrics});
  check("manual answer "+c.id,metrics.typed.correct,{got:actual,expected:c.expected});
  check("independent recompute "+c.id,metrics.independent.correct);
  check("no unsupported global inference "+c.id,a.globalConclusion==="U"&&a.claims.every(x=>x.strength!=="certain"));
  check("all claimed paths traceable "+c.id,[...a.claims,...a.limits].every(x=>x.source&&x.evidence.length&&x.evidence.every(r=>inp.rows.some(y=>y.chart===inp.chart&&y.source===r.source&&y.layer===r.layer&&y.period===r.period&&y.name===r.name&&y.site===r.site&&y.value===r.value))));
  check("missing target asks not default "+c.id,c.goal?true:a.next==="clarify_target"&&a.evaluated.length===0);
 }
 const get=id=>runs.find(r=>r.id===id);
 const pairs=f.paired.map(([a,b])=>{
  const x=get(a),y=get(b),expectedChange=!same(x.expected,y.expected),actualChange=!same(summary(x.answer),summary(y.answer));
  const pass=expectedChange===actualChange&&x.metrics.typed.correct&&y.metrics.typed.correct;
  check("pair "+a+"/"+b,pass);return {a,b,expectedChange,actualChange,pass};
 });
 const full=get("fig_recognition");
 for(const id of ["fig_dup","fig_reverse","fig_irrelevant"]){
  const y=get(id);
  check("stable answer and evidence "+id,same(full.answer.claims,y.answer.claims)&&same(full.answer.limits,y.answer.limits));
 }
 check("explicit denial distinct from missing",get("fig_explicit_no_lu").answer.evaluated.find(x=>x.id==="Q_L").v==="F"&&get("fig_del_lu").answer.evaluated.find(x=>x.id==="Q_L").v==="U");
 check("contradiction not support",get("fig_conflict_lu").answer.evaluated.find(x=>x.id==="Q_L").v==="C");
 check("scope boundary not negative",get("fig_credential").answer.claims.length===0&&get("fig_credential").answer.limits.length===1&&get("fig_credential").answer.globalConclusion==="U");
 const leakage=[];
 for(const [a,b] of [["fig_recognition","fig_no_basis"],["ck","ck_no_ke"],["yl","yl_no_wen"],["dual","dual_no_wen"]]){
  const x=get(a),y=get(b);
  const swapped=answerQuestion({...x.inputs,rows:y.inputs.rows,rulebook:book});
  const pass=same(summary(swapped),y.expected)&&!same(summary(swapped),x.expected);
  check("within question/layer swapped evidence "+a+"/"+b,pass);
  leakage.push({a,b,swapped:summary(swapped),pass});
 }
 const modes=Object.keys(runs[0].metrics);
 const aggregate=xs=>Object.fromEntries(modes.map(m=>{const z=xs.map(x=>x.metrics[m]),sum=k=>z.reduce((a,b)=>a+b[k],0);return [m,{correct:z.filter(x=>x.correct).length,total:z.length,hit:sum("hit"),required:sum("required"),miss:sum("miss"),extra:sum("extra")}]}));
 return {experiment:"E137",input_commit:f.input_commit,summary:{figure:aggregate(runs.filter(x=>x.group==="figure")),condition:aggregate(runs.filter(x=>x.group==="condition")),all:aggregate(runs)},checks,pairs,leakage,runs,decision:{method:"simple question-filtered direct recompute; independent complete-condition baseline equivalent if checks pass",figure:"local recognition and bounded reputation only; no full-year academic interpretation",exam:"source-conditioned favorable tendency only, never success",firstGap:"fixed local visibility or bounded reputation cannot establish exam performance; general conditional rule relating Fig6 initial and later signals to academic performance/interference absent",groups:1}};
}
