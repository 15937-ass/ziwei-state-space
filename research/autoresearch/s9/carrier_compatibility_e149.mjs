import {strictRecordEqual} from './answer_audit.mjs';
// E149 finite scoped checker; E148 frozen baseline stays separate.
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
// Link contract fields identify evidence; first raw record retained intact.
function uniqueLinks(rows){
 const sig=x=>[x.chart,x.kind,x.from.layer,x.from.period,x.to.layer,x.to.period,x.source,x.value];
 return rows.filter((r,k)=>!rows.slice(0,k).some(x=>strictRecordEqual(sig(x),sig(r))));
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
  return {state:match.some(x=>x.value==="T")?match.some(x=>x.value==="F")?"C":"T":match.some(x=>x.value==="F")?"F":"U",evidence:uniqueLinks(match)};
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
oracleRows.forEach(Object.freeze);Object.freeze(oracleRows);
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
 if(!strictRecordEqual({compatibility:a.compatibility,groups:a.groups.map(({scope,candidates})=>({scope,candidates})),unbound:a.unbound},d))errors.push("direct table");
 if(!strictRecordEqual(a,expected))errors.push("proof/scope/fields");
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
