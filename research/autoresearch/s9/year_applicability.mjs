import {normalize,inspect,mod,same} from './core.mjs';
import {answerQuestion} from './question.mjs';
import {buildTemporal} from './temporal.mjs';
const stems="甲乙丙丁戊己庚辛壬癸",branches="子丑寅卯辰巳午未申酉戌亥";
const nonempty=x=>typeof x==="string"&&!!x.trim();
const validYear=(a,chart)=>nonempty(chart)&&a?.chart===chart&&a.layer==="Y"&&nonempty(a.period)&&nonempty(a.source)&&Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.stem===stems[a.cycle%10]&&a.branch===branches[a.cycle%12]&&a.root===a.cycle%12;
function epoch(annuals,period,chart){
 const rows=annuals.filter(x=>x.chart===chart&&x.period===period),shapes=[...new Set(rows.map(x=>JSON.stringify([x.layer,x.cycle,x.stem,x.branch,x.root])))];
 if(!rows.length||rows.some(x=>!validYear(x,chart)))return null;
 if(shapes.length!==1)return null;
 return [...rows].sort((a,b)=>a.source.localeCompare(b.source))[0];
}
/** Explicit source-linked relation. Cycle congruence validates, does not invent relative year order. */
export function yearRelation({from,to,annuals=[],links=[],chart}){
 const a=epoch(annuals,from,chart),b=epoch(annuals,to,chart);
 if(!a||!b)return {relation:"unknown",delta:null,evidence:[],reason:"missing or inconsistent annual anchors"};
 if(from===to)return {relation:"same",delta:0,evidence:[],reason:"same verified epoch identity"};
 const relevant=links.filter(l=>l.chart===chart&&nonempty(l.source)&&l.active===true&&((l.from===from&&l.to===to)||(l.from===to&&l.to===from)));
 if(relevant.some(l=>!Number.isSafeInteger(l.delta)||!["T","F"].includes(l.value??"T")))return {relation:"conflict",delta:null,evidence:relevant,reason:"malformed relative-year proof; no numeric coercion"};
 const active=relevant.map(l=>({from,to,delta:l.from===from?l.delta:-l.delta,source:l.source,value:l.value??"T"}));
 const evidence=[...new Map(active.map(l=>[JSON.stringify(l),l])).values()].sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y)));
 const ds=[...new Set(evidence.filter(x=>x.value==="T").map(x=>x.delta))];
 if(!ds.length)return {relation:"unknown",delta:null,evidence,reason:"no active positive relative-year proof"};
 if(ds.length!==1||!Number.isSafeInteger(ds[0])||ds[0]===0||mod60(a.cycle+ds[0])!==b.cycle||evidence.some(x=>x.value==="F"&&x.delta===ds[0]))return {relation:"conflict",delta:null,evidence,reason:"relative order contradicted or violates stem/branch cycle"};
 return {relation:ds[0]===1?"previous":"other",delta:ds[0],evidence,reason:"explicit verified relative-year link"};
}
function mod60(n){return (n%60+60)%60}
function localRows(rows,chart){return nonempty(chart)?rows.filter(r=>r.chart===chart):[]}
function proofJi(rows,a,chart,table){
 // Reuse E134 compiler; compare its derived carrier and site to an actually visible annual annotation.
 const selected=localRows(rows,chart),fixed=selected.filter(r=>r.layer==="P"&&r.period==="fixed").map(({chart,...r})=>r);
 const c=buildTemporal({natal:fixed,epochs:[{layer:"Y",stem:a.stem,source:a.source}],period:a.period,roots:{Y:a.root},table});
 const compiled=c.rows.find(r=>r.layer==="Y"&&r.kind==="ji");
 const annotation=inspect(selected.map(({chart,...r})=>r),{layer:"Y",period:a.period},{dnf:[[{names:["文昌化忌"],sites:[a.root]}]]},[]);
 const base=inspect(fixed,{layer:"P",period:"fixed"},{dnf:[[{names:["文昌"],sites:[a.root]}]]},[]);
 const pass=compiled?.name==="文昌忌"&&compiled.site===a.root&&base.v==="T"&&annotation.v==="T";
 return {pass,compiled:compiled??null,annotation,base,rows:pass?normalize([...base.evidence,...annotation.evidence].filter(x=>x.site===a.root&&x.value==="T")):[]};
}
const claimKey=c=>[c.id,c.factPeriod,c.appliesPeriod].join("|");
function uniqClaims(xs){return [...new Map(xs.map(x=>[claimKey(x),x])).values()].sort((a,b)=>claimKey(a).localeCompare(claimKey(b)))}
/** Applicable-year reasoning wraps E137 without modifying or moving observed rows. */
export function answerAcrossYears({question={},chart,annuals=[],links=[],rows=[],rulebook,timebook,table,mode="typed"}){
 const target=epoch(annuals,question.period,chart),baseGoal=question.goal==="preparation"?null:question.goal;
 // The same canonical table must authorize both E137 Ke and E134 Ji.
 const coherent=table?.stems===stems&&rulebook?.carrier?.stems===stems&&Array.isArray(table.mutagen)&&table.mutagen.length===10&&table.mutagen.every(r=>Array.isArray(r)&&r.length===4)&&same(rulebook.carrier.ke,table.mutagen.map(r=>r[2]));
 if(!coherent)return {claims:[],limits:[],paths:[],globalConclusion:"U",next:null,stop:"carrier tables inconsistent; refuse untrusted rule/table mix"};
 const all=localRows(rows,chart),claims=[],limits=[],paths=[];
 const baseCall=(a,goal)=>answerQuestion({question:{goal,layer:"Y",role:question.role,period:a.period},anchors:{annual:a},rows:all,chart,rulebook,budget:0});
 const annotate=(c,period,rel)=>({...c,factPeriod:period,appliesPeriod:question.period,relation:rel.relation,yearProof:rel.evidence,sourceAnchor:epoch(annuals,period,chart),targetAnchor:target});
 const prep=timebook.policies.find(r=>r.id==="C_K_PREP"),warn=timebook.policies.find(r=>r.id==="C_J_WARN");
 if(!question.goal||question.role!=="life"||question.layer!=="Y"||!target)return {claims:[],limits:[],paths:[],globalConclusion:"U",next:!question.goal?"clarify_target":!nonempty(chart)?"select_chart":!target?"annual_anchor":null,stop:"missing target or scope"};
 if(baseGoal){
  const local=baseCall(target,baseGoal),rel=yearRelation({from:target.period,to:target.period,annuals,links,chart});
  claims.push(...local.claims.map(c=>annotate(c,target.period,rel)));limits.push(...local.limits.map(c=>annotate(c,target.period,rel)));
  paths.push({period:target.period,relation:rel,local:local.evaluated});
 }
 const periods=[...new Set(annuals.filter(a=>a.chart===chart).map(a=>a.period))].sort();
 for(const period of periods){
  const a=epoch(annuals,period,chart);
  if(!a){paths.push({period,relation:{relation:"unknown",delta:null,evidence:[],reason:"missing or inconsistent source annual anchor"},stop:"cannot establish source fact period"});continue}
  const rel=yearRelation({from:period,to:target.period,annuals,links,chart}),sameYear=period===target.period;
  const mayUse=mode==="unbounded"||sameYear||mode!=="strict"&&rel.relation==="previous";
  if(!mayUse){paths.push({period,relation:rel,stop:"time relation not sufficient for this reason"});continue}
  if(!sameYear&&prep.goal.includes(question.goal)){
   const c=baseCall(a,"exam").claims.find(x=>x.id==="C_K");
   if(c&&question.important===true&&(rel.relation==="previous"||mode==="unbounded"))claims.push(annotate({...c,id:prep.id,claim:prep.claim,scope:prep.scope,strength:prep.strength,source:prep.source,limit:"preparation support only; not exam outcome"},period,rel));
   else if(c&&mode==="unbounded"&&question.goal==="exam")claims.push(annotate(c,period,rel));
   paths.push({period,relation:rel,priorKe:c??null,important:question.important,stop:c?"evaluate explicit time and important-exam scope":"no applicable prior Ke reason"});
  }
  if(!sameYear&&mode==="unbounded"&&baseGoal){
   const local=baseCall(a,baseGoal);limits.push(...local.limits.map(c=>annotate(c,period,rel)));
   // Only time is ablated, not scope or carrier. General current-year pathways can leak across years.
   claims.push(...local.claims.filter(c=>c.id!=="C_K").map(c=>annotate(c,period,rel)));
  }
  if(warn.goal.includes(question.goal)&&(sameYear||mode==="unbounded")){
   const proof=proofJi(all,a,chart,table);paths.push({period,relation:rel,ji:proof});
   if(proof.pass)claims.push(annotate({id:warn.id,claim:warn.claim,source:warn.source,scope:warn.scope,strength:warn.strength,limit:"document caution only",evidence:proof.rows,conditions:proof},period,rel));
  }
 }
 const pending=paths.filter(x=>x.relation?.relation==="unknown"||x.relation?.relation==="conflict").map(x=>({period:x.period,reason:x.relation.reason}));
 const cs=uniqClaims(claims),ls=uniqClaims(limits);
 return {claims:cs,limits:ls,paths,pending,globalConclusion:"U",next:null,stop:cs.length?"bounded applicable reasons only":ls.length?"reason limitation only":"no usable source condition; no contrary event conclusion"};
}
