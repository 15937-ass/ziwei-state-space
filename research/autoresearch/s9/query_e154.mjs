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
// Lightweight direct dependency test, no hypothetical solver calls. Restricted to this local contract.
function directNext(i,permission,available,spent,a){
 const root=i.anchors.natal.root,op=(root+6)%12,tri=[(root+4)%12,(root+8)%12],domain=[root,...tri,op];
 const hrs=a.physical?.hours??[];
 const possibilities=n=>{const rs=own(i,n);return R.filter(s=>rs.every(r=>r.value==="T"?r.site===s:r.site!==s));};
 const has=(n,allowed,exact=true)=>{
  if(n==="天梁化科")return own(i,n).some(r=>r.value==="T"&&r.site===root)&&!own(i,n).some(r=>r.value==="F"&&r.site===root)||available.includes(n);
  const ps=possibilities(n);
  if(permission==="derived"&&["文昌","文曲"].includes(n))return hrs.some(h=>allowed.includes(n==="文昌"?(22-h)%12:(4+h)%12));
  if(available.includes(n))return ps.some(s=>allowed.includes(s));
  return ps.length>0&&ps.every(s=>allowed.includes(s))&&(!exact||ps.length===1);
 };
 const g=has("天梁",[root])&&has("天梁化科",[root]),base=has("天梁",[root])&&has("太阳",[op])&&has("禄存",[6]);
 const special=base&&has("天同",tri)&&has("天机",tri)&&has("太阴",tri);
 const inD=n=>has(n,domain,false),outD=n=>has(n,R.filter(s=>!domain.includes(s)),false);
 const possible={TL_GENERAL:g,FORM_WITNESS:base&&hrs.length>0&&inD("文昌"),TL_FORM:g&&special&&hrs.length>0&&inD("文昌")&&inD("文曲"),TL_WEAK:g&&special&&hrs.length>0&&outD("文昌")&&outD("文曲")};
 const before=ids(a),supports=available.map(n=>({n,reasons:claims.filter(id=>possible[id]&&!before.includes(id)&&dep[id].includes(n))}));
 const best=supports.filter(x=>x.reasons.length).sort((x,y)=>y.reasons.length-x.reasons.length||names.indexOf(x.n)-names.indexOf(y.n))[0];
 return {actions:best?[scoped(i,best.n)]:[],search:0,reason:best?"direct unresolved reason":"no remaining positive dependency",supports};
}

export function select(i,permission,spent,t,method="reason"){
 const a=natalExam(i,permission,t),available=candidates(i,permission,spent);
 if(!validContext(i)||a.gate!=="OK")return {actions:[],search:0,reason:"scope_or_conflict"};
 if(method==="legacy"){
   const old=a.actions[0],n=old?.type==="observe_scoped_ke"?"天梁化科":old?.type==="fixed_star_placement"?old.name:null;
   return {actions:n&&!spent.includes(n)?[scoped(i,n)]:[],search:0,reason:"E152 legacy action"};
 }
 if(method==="direct")return directNext(i,permission,available,spent,a);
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
 const inferred=permission==="derived"?(a.physical?.stars??[]).filter(x=>x.basis==="derived"&&!own(i,x.name).some(r=>r.value==="T")).map(x=>scoped(i,x.name)):[];
 return {initial,final:ids(a),paid:steps.length,steps,search,stop,carrier:a.carrier?.state??null,globalConclusion:a.globalConclusion,derivedPendingCounterproof:inferred,positiveRecoveryOnly:true};
}
export function experiment(f,t,p,b,c,arch){
 const records=[],pairs=[];const ref=(i,m)=>referenceNatal(i,m,p).ids;
 const methods=["legacy","fixed","reason","direct"];
 for(const q of arch.pairs){
  const s=openCheckedExam(q.changed,q.permission,t,p,b,c),v=s.consume(s.answer);
  pairs.push({base:q.base,permission:q.permission,id:q.id,pass:v.audit.pass&&same(ids(v.answer.answer),q.expected.changed)});
 }
 function one(base,permission,missing,variant="positive"){
  const full=f.bases[base],i={...clone(full),rows:full.rows.filter(r=>!missing.includes(r.name))};
  let replies=full.rows.filter(r=>missing.includes(r.name)).map(clone);
  if(variant!=="positive"){
   const cq=variant.startsWith("cq_"),kind=cq?variant.slice(3):variant;
   const r=replies.find(r=>cq?["文昌","文曲"].includes(r.name):r.name==="天梁化科");if(!r)throw Error("variant requires scoped row");
   replies=replies.filter(x=>x.name!==r.name);
   if(["negative","both","both_reverse","outside_negative","positive_plus_outside_negative"].includes(kind))replies.push({...r,site:kind.includes("outside")?(r.site+1)%12:r.site,value:"F",source:"synthetic scoped negative"});
   if(["both","both_reverse","positive_plus_outside_negative"].includes(kind))replies.push(r);
   if(kind==="both_reverse")replies.reverse();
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
  for(const variant of ["negative","empty","both","both_reverse","outside_negative","positive_plus_outside_negative"])for(const missing of [["天梁化科"],["天梁化科","天梁"],["天梁化科","文曲"]])records.push(one(base,permission,missing,variant));
  if(permission==="observed")for(const variant of ["cq_negative","cq_empty","cq_both","cq_both_reverse"])for(const missing of [["文昌"],["文曲"]])records.push(one(base,permission,missing,variant));
 }
 const summary={pairs:pairs.length,pairsPassed:pairs.filter(x=>x.pass).length};
 for(const [kind,rs] of [["single",records.filter(x=>x.missing.length===1&&x.variant==="positive")],["double",records.filter(x=>x.missing.length===2&&x.variant==="positive")],["returns",records.filter(x=>x.variant!=="positive")]]){
  summary[kind]={n:rs.length,changed:rs.filter(x=>!same(x.initial,x.expected)).length,minPaid:rs.reduce((s,x)=>s+x.min,0),methods:Object.fromEntries(methods.map(m=>[m,{passed:rs.filter(x=>same(x.traces[m].final,x.expected)).length,paid:rs.reduce((s,x)=>s+x.traces[m].paid,0),duplicate:rs.reduce((s,x)=>s+x.traces[m].steps.filter(y=>y.duplicate).length,0),optimal:rs.filter(x=>same(x.traces[m].final,x.expected)&&x.traces[m].paid===x.min).length,search:rs.reduce((s,x)=>s+x.traces[m].search,0)}]))};
 }
 return {summary,pairs,records};
}

// Same visible prefix, different unobserved CQ replies: separate confirmation from positive restoration.
export function counterproofBoundary(f,t,p,b,c){
 const records=[];
 for(const base of ["ziForm","wuForm"])for(const n of ["文昌","文曲"]){
  const full=f.bases[base],r=full.rows.find(x=>x.name===n),raw={...clone(full),rows:full.rows.filter(x=>x.name!==n)};
  const pos=observer([r]),conf=observer([r,{...r,value:"F",source:"synthetic same-site counterproof"}]);
  const zeroA=runTrace(raw,"derived",pos,"direct",t,p,b,c),zeroB=runTrace(raw,"derived",conf,"direct",t,p,b,c);
  const confirm=ask=>{const q=scoped(raw,n),returned=ask(q),i={...raw,rows:[...raw.rows,...returned]},s=openCheckedExam(i,"derived",t,p,b,c),v=s.consume(s.answer);return {action:q,returned,paid:1,pass:v.audit.pass,ids:ids(v.answer.answer),globalConclusion:v.answer.answer.globalConclusion};};
  const a=confirm(pos),z=confirm(conf),pass=same(zeroA.final,zeroB.final)&&zeroA.paid===0&&zeroB.paid===0&&zeroA.derivedPendingCounterproof.some(q=>q.name===n)&&a.pass&&z.pass&&same(a.ids,zeroA.final)&&same(z.ids,["TL_GENERAL"]);
  records.push({base,name:n,zeroA,zeroB,confirmationPositive:a,confirmationConflict:z,pass});
 }
 return {records,passed:records.filter(x=>x.pass).length,total:records.length};
}

export function layoutDiagnostic(f,t,p){
 const B="子丑寅卯辰巳午未申酉戌亥",maj="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ");
 const maps=R.map(z=>Object.fromEntries(p.slots.filter(s=>s.z===B[z]&&s.g).flatMap(s=>s.g.split("+").map(n=>[n,B.indexOf(s.p)]))));
 const records=[];
 for(const base of ["ziForm","wuForm"])for(const permission of ["observed","derived"])for(const n of ["天梁","太阳","天机","太阴","天同"]){
  const full=f.bases[base],raw={...clone(full),rows:full.rows.filter(x=>x.name!==n)};
  const visible=raw.rows.filter(r=>maj.includes(r.name)&&r.layer==="P"&&r.period==="fixed"&&r.chart===raw.chart);
  const zs=R.filter(z=>visible.every(r=>(maps[z][r.name]===r.site)===(r.value==="T")));
  const inferred=[...new Set(zs.map(z=>maps[z][n]))],current=select(raw,permission,[],t,"direct").actions[0];
  const pass=inferred.length===1&&inferred[0]===full.rows.find(r=>r.name===n).site&&current?.name===n;
  records.push({base,permission,name:n,visibleCandidates:zs,possibleSites:inferred,currentAction:current,ifExplicitlyAuthorized:"derive placement, still not observed",pass});
 }
 return {total:records.length,passed:records.filter(r=>r.pass).length,records,permission:"diagnostic only; not supplied to query policy or consumer"};
}
