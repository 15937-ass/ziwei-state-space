// E149 WORKING, NOT accepted. Input 9746c246325682e51f66e4d393063bdafe9805fe. Old E148 remains unchanged.
// Frozen general carrier consistency checker. No source clause, case label, prediction or geometry.
const R=Array.from({length:10},(_,i)=>i),L=["N","D","Y"],K=["禄","权","科","忌"],src=x=>typeof x==="string"&&!!x.trim(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sort=a=>a.slice().sort(),uniq=a=>a.filter((r,k)=>!a.slice(0,k).some(x=>eq(x,r))),key=a=>JSON.stringify([a.layer,a.period]),scope=r=>({layer:r.layer,period:r.period});
const keyRow=r=>JSON.stringify([r.kind,r.carrier,r.value??"T"]);
const admissible=(r,i)=>r.chart===i.chart&&L.includes(r.layer)&&src(r.period)&&src(r.source);
const rowOf=r=>({chart:r.chart,layer:r.layer,period:r.period,kind:r.kind,carrier:r.carrier,value:r.value??"T",source:r.source});
const validMark=r=>K.includes(r.kind)&&src(r.carrier)&&["T","F"].includes(r.value??"T");
function testTable(t){
 if(!src(t.version)||typeof t.stems!=="string"||t.stems.length!==10||new Set(t.stems).size!==10||!eq(t.kinds,K)||t.rows.length!==10||!t.rows.every(r=>r.length===4&&new Set(r).size===4&&r.every(src)))throw Error("invalid carrier table");
}
function atom(t,r){
 if(r.type==="stem")return [...t.stems].filter(s=>s===r.stem);
 const j=K.indexOf(r.kind);return [...t.stems].filter((s,k)=>(t.rows[k][j]===r.carrier)===(r.value==="T"));
}
const inter=(a,b)=>a.filter(x=>b.includes(x)),meet=(t,rs)=>rs.reduce((a,r)=>inter(a,atom(t,r)),[...t.stems]);
function cores(t,rs){
 // All inclusion-minimal inconsistent subsets; at most 16 distinct predicates per scope; fail explicitly above cap.
 if(rs.length>16)throw Error("scope predicate cap");
 const out=[];
 for(let k=1;k<=rs.length;k++){
  const rec=(start,ix)=>{
   if(ix.length===k){
    if(out.some(c=>c.indices.every(i=>ix.includes(i))))return;
    const sub=ix.map(i=>rs[i]);if(meet(t,sub).length)return;
    out.push({indices:ix,atoms:sub,deletions:ix.map((i,j)=>({removed:i,stems:meet(t,sub.filter((_,p)=>p!==j))}))});return;
   }
   for(let i=start;i<=rs.length-(k-ix.length);i++)rec(i+1,[...ix,i]);
  };rec(0,[]);
 }return out;
}
function admitted(i,t){
 const anchors=uniq(i.anchors.filter(a=>admissible(a,i)&&(a.stem==null||typeof a.stem==="string"&&a.stem.length===1&&t.stems.includes(a.stem))).map(a=>({chart:a.chart,layer:a.layer,period:a.period,stem:a.stem??null,source:a.source})));
 const scopes=[...new Set(anchors.map(key))],rows=uniq(i.rows.filter(r=>admissible(r,i)&&validMark(r)&&scopes.includes(key(r))).map(rowOf));
 return {anchors,rows,scopes};
}
export function checkCompatibility(i,t){
 testTable(t);
 if(!src(i.chart)||!Array.isArray(i.anchors)||!Array.isArray(i.rows)||!Array.isArray(i.requirements))throw Error("invalid input");
 const {anchors,rows,scopes}=admitted(i,t),groups=[],unbound=[],terms=[];
 const req=i.requirements.map((r,k)=>({index:k,kind:r.kind,carrier:r.carrier,value:r.value??"T",binding:r.binding??null,source:r.source}));
 for(const r of req){
  const a=r.binding;
  if(!validMark(r)||!src(r.source)||!a||a.chart!==i.chart||!L.includes(a.layer)||!src(a.period)||!src(a.source)||!scopes.includes(key(a))){unbound.push(r.index);continue;}
  terms.push({...r,scope:key(a)});
 }
 for(const k of [...new Set(terms.map(r=>r.scope))]){
  const ts=terms.filter(r=>r.scope===k),as=anchors.filter(r=>key(r)===k),rs=rows.filter(r=>key(r)===k),pred=[];
  function add(a){const p=a.type==="stem"?"stem:"+a.stem:keyRow(a);let old=pred.find(r=>r.key===p);if(!old){old={key:p,...(a.type==="stem"?{type:"stem",stem:a.stem}:{type:"mark",kind:a.kind,carrier:a.carrier,value:a.value}),evidence:[]};pred.push(old);}old.evidence.push(a.evidence);}
  for(const a of as.filter(a=>a.stem!==null))add({type:"stem",stem:a.stem,evidence:{type:"anchor",row:a}});
  for(const r of rs)add({...r,evidence:{type:"observation",row:r}});
  for(const r of ts)add({...r,evidence:{type:"requirement",index:r.index,binding:r.binding,source:r.source}});
  const candidates=meet(t,pred),stemEvidence=as.filter(a=>a.stem!==null);
  const facts=ts.map(r=>{
   const atomStems=atom(t,r),scopeCandidates=meet(t,pred.filter(p=>!p.evidence.every(e=>e.type==="requirement")));
   const observed=rs.filter(x=>x.kind===r.kind&&x.carrier===r.carrier&&x.value===r.value);
   const counter=rs.filter(x=>x.kind===r.kind&&(x.carrier===r.carrier&&x.value!==r.value||r.value==="T"&&x.carrier!==r.carrier&&x.value==="T"));
   const state=!scopeCandidates.length?"C":counter.length?"C":scopeCandidates.every(s=>atomStems.includes(s))?"T":scopeCandidates.every(s=>!atomStems.includes(s))?"F":"U";
   return {index:r.index,kind:r.kind,carrier:r.carrier,value:r.value,compatibleStems:atomStems,contextStems:scopeCandidates,state,observed:observed.length>0,evidence:{anchors:stemEvidence,observations:rs,binding:r.binding}};
  });
  groups.push({scope:scope(as[0]),candidates,witnesses:candidates.map(stem=>({stem,tableRow:t.rows[t.stems.indexOf(stem)]})),conflicts:cores(t,pred),predicates:pred,facts});
 }
 const boundScopes=groups.map(g=>key(g.scope));
 const relationState=i.relation?(()=>{
  const r=i.relation,bs=i.links??[];
  // One edge licenses at most two used epochs.
  const endpoints=r.from&&r.to&&r.kind==="contains"&&r.from.layer==="D"&&r.to.layer==="Y"&&boundScopes.length===2&&boundScopes.includes(key(r.from))&&boundScopes.includes(key(r.to));
  if(!endpoints)return {state:"U",evidence:[]};
  const match=bs.filter(x=>x.chart===i.chart&&x.kind===r.kind&&x.from?.layer===r.from.layer&&x.from?.period===r.from.period&&x.to?.layer===r.to.layer&&x.to?.period===r.to.period&&src(x.source)&&["T","F"].includes(x.value));
  return {state:match.some(x=>x.value==="T")?match.some(x=>x.value==="F")?"C":"T":match.some(x=>x.value==="F")?"F":"U",evidence:uniq(match)};
 })():{state:boundScopes.length>1?"U":"not_requested",evidence:[]};
 const conflict=groups.some(g=>!g.candidates.length),compatibility=conflict?"C":unbound.length?"U":"T",jointContext=compatibility!=="T"?compatibility:relationState.state==="not_requested"||relationState.state==="T"?"T":relationState.state;
 return {version:t.version,compatibility,jointContext,groups,unbound,relation:relationState,retained:groups.flatMap(g=>g.facts.filter(f=>f.state==="T").map(f=>f.index)).sort((a,b)=>a-b),reachability:"U",textIntent:"U",event:"U",stop:conflict?"same_scope_inconsistent":unbound.length?"missing_scope_binding":relationState.state==="U"||relationState.state==="C"||relationState.state==="F"?"missing_or_conflicting_relation":"table_only; physical_and_semantic_scope_unverified"};
}
export function flatWords(i,t){
 // Deliberately loses scopes and polarity: all terms appear anywhere in the table or observation pool.
 return i.requirements.every(r=>t.rows.some(a=>a[K.indexOf(r.kind)]===r.carrier)||i.rows.some(x=>x.kind===r.kind&&x.carrier===r.carrier));
}
// Independently transcribed mnemonic, same textbook only; table version alternatives use explicit supplied table (not independent transcription).
const short={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"};
export const oracleRows=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"].map(r=>[...r].map(s=>short[s]));
export function directCompatibility(i,t){
 const tab=t.version==="E051/初39"?oracleRows:t.rows,ss=[...t.stems],scopes=new Map(),unbound=[];
 const ok=r=>r.chart===i.chart&&["N","D","Y"].includes(r.layer)&&typeof r.period==="string"&&r.period.trim()&&typeof r.source==="string"&&r.source.trim();
 for(let k=0;k<i.requirements.length;k++){
  const r=i.requirements[k],b=r.binding;
  if(!K.includes(r.kind)||!src(r.carrier)||!["T","F"].includes(r.value??"T")||!src(r.source)||!b||!ok(b)||!i.anchors.some(a=>ok(a)&&a.layer===b.layer&&a.period===b.period&&(a.stem==null||ss.includes(a.stem)))){unbound.push(k);continue;}
  const p=key(b);if(!scopes.has(p))scopes.set(p,{scope:scope(b),indices:[],candidates:[]});scopes.get(p).indices.push(k);
 }
 for(const [k,g] of scopes){
  const anchors=i.anchors.filter(a=>ok(a)&&key(a)===k&&(a.stem==null||ss.includes(a.stem))),rows=i.rows.filter(r=>ok(r)&&key(r)===k&&validMark(r));
  for(let j=0;j<10;j++){
   if(anchors.some(a=>a.stem!=null&&a.stem!==ss[j]))continue;
   let pass=true;for(const r of rows.concat(g.indices.map(k=>i.requirements[k]))){const present=tab[j][K.indexOf(r.kind)]===r.carrier;if(present!==((r.value??"T")==="T")){pass=false;break;}}
   if(pass)g.candidates.push(ss[j]);
  }
 }
 const groups=[...scopes.values()];return {compatibility:groups.some(g=>!g.candidates.length)?"C":unbound.length?"U":"T",groups:groups.map(({scope,candidates})=>({scope,candidates})),unbound};
}
export function verifyCompatibility(i,a,t){
 const d=directCompatibility(i,t),errors=[],expected=checkCompatibility(i,t);
 if(!eq({compatibility:a.compatibility,groups:a.groups.map(({scope,candidates})=>({scope,candidates})),unbound:a.unbound},d))errors.push("direct table");
 if(!eq(a,expected))errors.push("proof/scope/fields");
 // Independent edge audit uses direct table group scopes.
 const scopes=d.groups.map(g=>g.scope),r=i.relation,matchScope=(x,y)=>!!x&&!!y&&x.layer===y.layer&&x.period===y.period;
 let relation=scopes.length>1||r?"U":"not_requested";
 if(r&&scopes.length===2&&r.kind==="contains"&&r.from?.layer==="D"&&r.to?.layer==="Y"&&scopes.some(s=>matchScope(s,r.from))&&scopes.some(s=>matchScope(s,r.to))){
  const v=(i.links??[]).filter(x=>x.chart===i.chart&&x.kind==="contains"&&matchScope(x.from,r.from)&&matchScope(x.to,r.to)&&src(x.source)&&["T","F"].includes(x.value)).map(x=>x.value);
  relation=v.includes("T")?v.includes("F")?"C":"T":v.includes("F")?"F":"U";
 }
 const joint=d.compatibility!=="T"?d.compatibility:relation==="not_requested"||relation==="T"?"T":relation;
 if(a.relation.state!==relation||a.jointContext!==joint)errors.push("direct relation");
 for(const g of a.groups)for(const c of g.conflicts){
  const tab=t.version==="E051/初39"?oracleRows:t.rows;
  const witnesses=rs=>[...t.stems].filter((s,j)=>rs.every(r=>r.type==="stem"?r.stem===s:(tab[j][K.indexOf(r.kind)]===r.carrier)===(r.value==="T")));
  if(witnesses(c.atoms).length||c.atoms.some((r,j)=>!witnesses(c.atoms.filter((_,k)=>j!==k)).length)||c.deletions.some((x,j)=>!eq(x.stems,witnesses(c.atoms.filter((_,k)=>j!==k)))))errors.push("nonminimal conflict");
 }
 return {pass:!errors.length,errors};
}
export function consumeCompatibility(i,a,t){const audit=verifyCompatibility(i,a,t);return {answer:audit.pass?a:null,audit};}


const copy=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
// Independent, immutable authority captured BEFORE solving, no writable reference shared.
export function openCompatibility(input,table){
 const authority=freeze(copy(input)),versionTable=freeze(copy(table));
 const answer=copy(checkCompatibility(copy(authority),copy(versionTable)));
 const verify=candidate=>{try{return verifyCompatibility(copy(authority),copy(candidate),copy(versionTable));}catch(e){return {pass:false,errors:[String(e)]};}};
 const consume=candidate=>{try{const detached=copy(candidate),audit=verify(detached);return {answer:audit.pass?freeze(detached):null,audit};}catch(e){return {answer:null,audit:{pass:false,errors:[String(e)]}};}};
 return {answer,verify,consume};
}
export function scoreE149Core(old,archive,f,before,after){
 const cp=copy,t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},X=archive.cases.find(c=>c.id==="explicit different epochs").input;
 const reorder=(r,m)=>{for(const [j,k] of ["from","to"].entries())if(m&(1<<j))r[k]={period:r[k].period,layer:r[k].layer};};
 const matrix=[];for(const signs of ["T","F","TF"]){for(let mask=0;mask<4**(1+signs.length);mask++){
 const i=cp(X);i.links=[...signs].map((s,j)=>{const l=cp(X.links[0]);l.value=s;reorder(l,mask>>(2*(j+1)));return l});reorder(i.relation,mask);
 const expected=signs==="TF"?"C":signs,a=old.checkCompatibility(cp(i),cp(t)),v=old.verifyCompatibility(i,a,t),session=openCompatibility(i,t),c=session.consume(session.answer);
 matrix.push({signs,mask,expected,old:a.jointContext,oldRelation:a.relation.state,oldAccepted:v.pass,new:session.answer.jointContext,newRelation:session.answer.relation.state,newAccepted:c.audit.pass,pass:session.answer.jointContext===expected&&session.answer.relation.state===expected&&c.answer!==null});
 }}
 const attacks=[];const changes={link:a=>a.relation.evidence[0].source="wrong",binding:a=>a.groups[0].facts[0].evidence.binding.source="wrong",row:a=>a.groups[0].witnesses[0].tableRow[3]="无",usedRow:a=>a.groups[0].witnesses[0].tableRow[0]="无"};
 for(const [kind,mut] of Object.entries(changes)){
 const i=cp(X),tab=cp(t),fi=cp(i),ft=cp(tab),a=old.checkCompatibility(i,tab);mut(a);const oldAudit=old.consumeCompatibility(i,a,tab).audit,oldFrozen=old.consumeCompatibility(fi,a,ft).audit;
 for(const mode of ["direct","copy","postconsume"]){
 const j=cp(X),u=cp(t),s=openCompatibility(j,u),good=s.consume(s.answer),bad=mode==="direct"?s.answer:mode==="copy"?cp(s.answer):good.answer;
 let blocked=false;try{mut(bad)}catch(e){blocked=true;}
 const audit=s.consume(bad).audit,unchanged=eq(j,X)&&eq(u,t),frozenGood=eq(good.answer,openCompatibility(X,t).answer);
 attacks.push({kind,mode,oldAccepted:oldAudit.pass,oldInputPolluted:!eq(i,fi),oldTablePolluted:!eq(tab,ft),oldSnapshotAccepted:oldFrozen.pass,newAccepted:audit.pass,blocked,unchanged,frozenGood,pass:unchanged&&frozenGood&&(mode==="postconsume"?blocked&&audit.pass:!audit.pass)});
 }}
 const summary={oldMatrixCorrect:matrix.filter(r=>r.old===r.expected&&r.oldRelation===r.expected).length,oldMatrixRejected:matrix.filter(r=>!r.oldAccepted).length,newMatrixPassed:matrix.filter(r=>r.pass).length,matrixN:matrix.length,attackPassed:attacks.filter(r=>r.pass).length,attackN:attacks.length,oldRegression:before.summary,newRegression:after.summary,regressionIdentical:eq(before,after),archiveSummaryIdentical:eq(archive.summary,before.summary)};
 return {summary,matrix,attacks,first:matrix.find(r=>r.old!==r.expected)};
}

// Native reproduction (not executed here): import this module, the old checker, old scoreCompatibility;
// use E051_fixture, E047, E147, E148; run the same score_compatibility with its carrier import
// pointed to this module (temporary copy, do not modify old archive). Pass before/after to scoreE149Core.
// This turn actually ran named-import adaptation in strict V8 Function, no native Node CLI.
// Predeclared by LEAD §核验包, public development, not blind. Old endpoint failure reproduced.
// TODO: semantic duplicate/unknown/deletion/edge ordering probes, malformed input boundary,
// independently checked relation truth table, live E147 raw input -> financeAcross -> D/Y proof,
// wrong binding, withdrawal, restoration and unrelated period; common run entry and complete archival.
// Do not mark E149 complete until those pass. No changes to historic score, source or Human Gates.
export const E149CoreObserved = {
  "summary": {
    "oldMatrixCorrect": 12,
    "oldMatrixRejected": 84,
    "newMatrixPassed": 96,
    "matrixN": 96,
    "attackPassed": 12,
    "attackN": 12,
    "oldRegression": {
      "generic": 2156,
      "cases": 37,
      "checks": 2211,
      "passed": 2211,
      "attacks": 15,
      "detected": 15,
      "literalCores": 2,
      "flatLiteral": true,
      "sourceGroups": 1
    },
    "newRegression": {
      "generic": 2156,
      "cases": 37,
      "checks": 2211,
      "passed": 2211,
      "attacks": 15,
      "detected": 15,
      "literalCores": 2,
      "flatLiteral": true,
      "sourceGroups": 1
    },
    "regressionIdentical": true,
    "archiveSummaryIdentical": true
  },
  "matrix": [
    {
      "signs": "T",
      "mask": 0,
      "expected": "T",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": true,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 1,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 2,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 3,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 4,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 5,
      "expected": "T",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": true,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 6,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 7,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 8,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 9,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 10,
      "expected": "T",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": true,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 11,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 12,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 13,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 14,
      "expected": "T",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "T",
      "mask": 15,
      "expected": "T",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": true,
      "new": "T",
      "newRelation": "T",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 0,
      "expected": "F",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": true,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 1,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 2,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 3,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 4,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 5,
      "expected": "F",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": true,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 6,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 7,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 8,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 9,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 10,
      "expected": "F",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": true,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 11,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 12,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 13,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 14,
      "expected": "F",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "F",
      "mask": 15,
      "expected": "F",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": true,
      "new": "F",
      "newRelation": "F",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 0,
      "expected": "C",
      "old": "C",
      "oldRelation": "C",
      "oldAccepted": true,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 1,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 2,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 3,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 4,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 5,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 6,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 7,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 8,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 9,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 10,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 11,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 12,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 13,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 14,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 15,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 16,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 17,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 18,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 19,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 20,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 21,
      "expected": "C",
      "old": "C",
      "oldRelation": "C",
      "oldAccepted": true,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 22,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 23,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 24,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 25,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 26,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 27,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 28,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 29,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 30,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 31,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 32,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 33,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 34,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 35,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 36,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 37,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 38,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 39,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 40,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 41,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 42,
      "expected": "C",
      "old": "C",
      "oldRelation": "C",
      "oldAccepted": true,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 43,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 44,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 45,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 46,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 47,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 48,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 49,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 50,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 51,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 52,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 53,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 54,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 55,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 56,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 57,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 58,
      "expected": "C",
      "old": "T",
      "oldRelation": "T",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 59,
      "expected": "C",
      "old": "F",
      "oldRelation": "F",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 60,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 61,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 62,
      "expected": "C",
      "old": "U",
      "oldRelation": "U",
      "oldAccepted": false,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    },
    {
      "signs": "TF",
      "mask": 63,
      "expected": "C",
      "old": "C",
      "oldRelation": "C",
      "oldAccepted": true,
      "new": "C",
      "newRelation": "C",
      "newAccepted": true,
      "pass": true
    }
  ],
  "attacks": [
    {
      "kind": "link",
      "mode": "direct",
      "oldAccepted": true,
      "oldInputPolluted": true,
      "oldTablePolluted": false,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "link",
      "mode": "copy",
      "oldAccepted": true,
      "oldInputPolluted": true,
      "oldTablePolluted": false,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "link",
      "mode": "postconsume",
      "oldAccepted": true,
      "oldInputPolluted": true,
      "oldTablePolluted": false,
      "oldSnapshotAccepted": false,
      "newAccepted": true,
      "blocked": true,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "binding",
      "mode": "direct",
      "oldAccepted": true,
      "oldInputPolluted": true,
      "oldTablePolluted": false,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "binding",
      "mode": "copy",
      "oldAccepted": true,
      "oldInputPolluted": true,
      "oldTablePolluted": false,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "binding",
      "mode": "postconsume",
      "oldAccepted": true,
      "oldInputPolluted": true,
      "oldTablePolluted": false,
      "oldSnapshotAccepted": false,
      "newAccepted": true,
      "blocked": true,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "row",
      "mode": "direct",
      "oldAccepted": true,
      "oldInputPolluted": false,
      "oldTablePolluted": true,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "row",
      "mode": "copy",
      "oldAccepted": true,
      "oldInputPolluted": false,
      "oldTablePolluted": true,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "row",
      "mode": "postconsume",
      "oldAccepted": true,
      "oldInputPolluted": false,
      "oldTablePolluted": true,
      "oldSnapshotAccepted": false,
      "newAccepted": true,
      "blocked": true,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "usedRow",
      "mode": "direct",
      "oldAccepted": false,
      "oldInputPolluted": false,
      "oldTablePolluted": true,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "usedRow",
      "mode": "copy",
      "oldAccepted": false,
      "oldInputPolluted": false,
      "oldTablePolluted": true,
      "oldSnapshotAccepted": false,
      "newAccepted": false,
      "blocked": false,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    },
    {
      "kind": "usedRow",
      "mode": "postconsume",
      "oldAccepted": false,
      "oldInputPolluted": false,
      "oldTablePolluted": true,
      "oldSnapshotAccepted": false,
      "newAccepted": true,
      "blocked": true,
      "unchanged": true,
      "frozenGood": true,
      "pass": true
    }
  ],
  "first": {
    "signs": "T",
    "mask": 1,
    "expected": "T",
    "old": "U",
    "oldRelation": "U",
    "oldAccepted": false,
    "new": "T",
    "newRelation": "T",
    "newAccepted": true,
    "pass": true
  }
};
