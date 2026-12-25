import {natalExam} from './exam_e152.mjs';
import {openCheckedExam} from './exam_e152_checked.mjs';
import {referenceNatal} from './score_e152.mjs';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ids=a=>a.claims.map(c=>c.id).sort();
const names=["天梁","天梁化科","太阳","天机","太阴","天同","禄存","文昌","文曲"],R=Array.from({length:12},(_,i)=>i);
const claims=["TL_GENERAL","FORM_WITNESS","TL_FORM","TL_WEAK"];
const dep={
 TL_GENERAL:["天梁","天梁化科"],
 FORM_WITNESS:["天梁","太阳","禄存","文昌"],
 TL_FORM:names,
 TL_WEAK:names
};
const scoped=(i,n)=>({chart:i.chart,name:n,layer:n==="天梁化科"?"N":"P",period:n==="天梁化科"?i.anchors.natal.period:"fixed"});
const fits=(r,q)=>Object.entries(q).every(([k,v])=>r[k]===v);
const own=(i,n)=>i.rows.filter(r=>fits(r,scoped(i,n))&&typeof r.source==="string"&&r.source.trim()&&R.includes(r.site)&&["T","F"].includes(r.value));
const row=(i,n,site,value)=>({...scoped(i,n),site,value,source:"hypothetical completion (not evidence)"});
const validContext=i=>i.question?.goal==="exam"&&i.question?.layer==="N"&&i.question?.role==="life"&&i.anchors?.natal?.stem==="己"&&[0,6].includes(i.anchors?.natal?.root);
export function candidates(i,permission,spent=[]){
 if(!validContext(i))return [];
 // A paid query retrieves one scoped named row bundle. Never re-query a positive observation,
 // a root-specific mark denial, a returned empty/conflict bundle, or a legally derived CQ location.
 const root=i.anchors.natal.root;
 const hourRows=[...own(i,"文昌"),...own(i,"文曲")],hours=R.filter(h=>hourRows.every(r=>((r.name==="文昌"?(22-h)%12:(4+h)%12)===r.site)===(r.value==="T")));
 return names.filter(n=>!spent.includes(n)&&!own(i,n).some(r=>r.value==="T")&&
   !(n==="天梁化科"&&own(i,n).some(r=>r.value==="F"&&r.site===root))&&
   !(permission==="derived"&&["文昌","文曲"].includes(n)&&hours.length===1));
}
function sites(i,n){
 const r=i.anchors.natal.root,opp=(r+6)%12,tri=[(r+4)%12,(r+8)%12];
 const s=n==="天梁"||n==="天梁化科"?[r]:n==="太阳"?[opp]:n==="禄存"?[6]:["天机","太阴","天同"].includes(n)?tri:R;
 return s.filter(x=>!own(i,n).some(v=>v.value==="F"&&v.site===x));
}
export function select(i,permission,spent,t,method="reason"){
 const a=natalExam(i,permission,t),available=candidates(i,permission,spent);
 if(!validContext(i)||a.gate!=="OK")return {actions:[],search:0,reason:"scope_or_conflict"};
 if(method==="legacy"){
   const old=a.actions[0],n=old?.type==="observe_scoped_ke"?"天梁化科":old?.type==="fixed_star_placement"?old.name:null;
   return {actions:n&&!spent.includes(n)?[scoped(i,n)]:[],search:0,reason:"E152 legacy action"};
 }
 if(method==="fixed")return {actions:available.slice(0,1).map(n=>scoped(i,n)),search:0,reason:"fixed missing-field order"};
 // Positive recovery only, not proof of stability under every possible later counterproof.
 // Enumerate source-compatible positive completion sites plus no return for at most two missing fields.
 if(available.length>2)return {actions:[],search:0,reason:"outside finite two-gap contract"};
 const before=ids(a),paths=[],test=(add)=>{
   const q={...i,rows:[...i.rows,...add]},z=natalExam(q,permission,t);search++;
   const gains=ids(z).filter(x=>claims.includes(x)&&!before.includes(x));
   if(gains.length)paths.push({names:add.map(r=>r.name),gains,sites:add.map(r=>r.site)});
 };
 let search=0;
 for(const n of available)for(const s of sites(i,n))test([row(i,n,s,"T")]);
 if(available.length===2)for(const x of sites(i,available[0]))for(const y of sites(i,available[1]))test([row(i,available[0],x,"T"),row(i,available[1],y,"T")]);
 const supports=available.map(n=>({n,reasons:claims.filter(id=>paths.some(z=>z.gains.includes(id)&&z.names.includes(n)&&dep[id].includes(n)&&!paths.some(w=>w.gains.includes(id)&&w.names.length<z.names.length&&w.names.every(k=>z.names.includes(k)))))}));
 const best=supports.filter(x=>x.reasons.length).sort((x,y)=>y.reasons.length-x.reasons.length||names.indexOf(x.n)-names.indexOf(y.n))[0];
 return {actions:best?[scoped(i,best.n)]:[],search,reason:best?"positive recovery witness":"no positive recovery in bounded completion",supports,paths};
}
// Observer has the hidden response rows; selector never receives these or the missing-field list.
export function observer(replyRows){const frozen=clone(replyRows);return q=>clone(frozen.filter(r=>fits(r,q)));}
export function runTrace(raw,permission,ask,method,t,p,b,c,budget=2){
 let i=clone(raw),spent=[],steps=[],search=0;const evaluate=()=>{
  const s=openCheckedExam(i,permission,t,p,b,c),v=s.consume(s.answer);if(!v.audit.pass)throw Error("consume "+JSON.stringify(v.audit));return v.answer.answer;
 };
 let a=evaluate(),initial=ids(a),stop;
 while(steps.length<budget){
  const plan=select(i,permission,spent,t,method);search+=plan.search;const q=plan.actions[0];if(!q){stop=plan.reason;break;}
  const returned=ask(q),before=ids(a),duplicate=own(i,q.name).some(r=>r.value==="T");
  if(!returned.every(r=>fits(r,q)))throw Error("observer scope");
  spent.push(q.name);i.rows.push(...returned.filter(r=>!i.rows.some(v=>same(v,r))));a=evaluate();
  steps.push({action:q,returned,before,after:ids(a),duplicate,carrier:a.carrier?.state??null,stop:a.stop,search:plan.search});
 }
 if(!stop)stop="budget";
 return {initial,final:ids(a),paid:steps.length,steps,search,stop,carrier:a.carrier?.state??null,globalConclusion:a.globalConclusion};
}
export function experiment(f,t,p,b,c,arch){
 const records=[],pairs=[];const ref=(i,m)=>referenceNatal(i,m,p).ids;
 const methods=["legacy","fixed","reason"];
 for(const q of arch.pairs){
  const s=openCheckedExam(q.changed,q.permission,t,p,b,c),v=s.consume(s.answer);
  pairs.push({base:q.base,permission:q.permission,id:q.id,pass:v.audit.pass&&same(ids(v.answer.answer),q.expected.changed)});
 }
 function one(base,permission,missing,variant="positive"){
  const full=f.bases[base],i={...clone(full),rows:full.rows.filter(r=>!missing.includes(r.name))};
  let replies=full.rows.filter(r=>missing.includes(r.name)).map(clone);
  if(variant!=="positive"){
   const r=replies.find(r=>r.name==="天梁化科");if(!r)throw Error("variant requires mark");
   replies=replies.filter(x=>x.name!==r.name);
   if(variant==="negative"||variant==="both"||variant==="both_reverse")replies.push({...r,value:"F",source:"synthetic scoped negative"});
   if(variant==="both"||variant==="both_reverse")replies.push(r);
   if(variant==="both_reverse")replies.reverse();
  }
  const expected=ref({...i,rows:[...i.rows,...replies]},permission),initial=ref(i,permission);
  // Scoring only: enumerate all subsets of actual scoped returns to find equivalent minimal paths.
  const subsets=[];for(let mask=0;mask<1<<missing.length;mask++){
   const chosen=missing.filter((_,j)=>mask&(1<<j)),out=ref({...i,rows:[...i.rows,...replies.filter(r=>chosen.includes(r.name))]},permission);
   if(same(out,expected))subsets.push(chosen);
  }
  const min=Math.min(...subsets.map(x=>x.length)),minimal=subsets.filter(x=>x.length===min);
  const traces=Object.fromEntries(methods.map(m=>[m,runTrace(i,permission,observer(full.rows.filter(r=>!missing.includes(r.name)).concat(replies)),m,t,p,b,c,2)]));
  return {base,permission,missing,variant,initial,expected,min,minimal,traces,pass:same(traces.reason.final,expected)&&traces.reason.globalConclusion==="U"&&!traces.reason.steps.some(x=>x.duplicate)};
 }
 for(const base of ["ziForm","wuForm"])for(const permission of ["observed","derived"]){
  for(const n of names)records.push(one(base,permission,[n]));
  for(let j=0;j<names.length;j++)for(let k=j+1;k<names.length;k++)records.push(one(base,permission,[names[j],names[k]]));
  for(const variant of ["negative","empty","both","both_reverse"])for(const missing of [["天梁化科"],["天梁化科","天梁"],["天梁化科","文曲"]])records.push(one(base,permission,missing,variant));
 }
 const summary={pairs:pairs.length,pairsPassed:pairs.filter(x=>x.pass).length};
 for(const [kind,rs] of [["single",records.filter(x=>x.missing.length===1&&x.variant==="positive")],["double",records.filter(x=>x.missing.length===2&&x.variant==="positive")],["returns",records.filter(x=>x.variant!=="positive")]]){
  summary[kind]={n:rs.length,changed:rs.filter(x=>!same(x.initial,x.expected)).length,minPaid:rs.reduce((s,x)=>s+x.min,0),methods:Object.fromEntries(methods.map(m=>[m,{passed:rs.filter(x=>same(x.traces[m].final,x.expected)).length,paid:rs.reduce((s,x)=>s+x.traces[m].paid,0),duplicate:rs.reduce((s,x)=>s+x.traces[m].steps.filter(y=>y.duplicate).length,0),optimal:rs.filter(x=>same(x.traces[m].final,x.expected)&&x.traces[m].paid===x.min).length,search:rs.reduce((s,x)=>s+x.traces[m].search,0)}]))};
 }
 return {summary,pairs,records};
}
