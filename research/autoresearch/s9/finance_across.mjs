import {auditedScoped,isolateVisible,verifyScoped,scopedBorrow} from './scoped_borrow.mjs';
import {buildTemporal,pairQuery} from './temporal.mjs';
import {strictRecordEqual} from './answer_audit.mjs';
const R=Array.from({length:12},(_,i)=>i),L=["N","D","Y"],AK={N:"natal",D:"decade",Y:"annual"},M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),mod=s=>(s+12)%12,cp=x=>JSON.parse(JSON.stringify(x)),eq=strictRecordEqual,src=s=>typeof s==="string"&&!!s.trim(),uniq=a=>a.filter((r,k)=>!a.slice(0,k).some(x=>eq(x,r))),sort=a=>a.slice().sort(),four=s=>[s,mod(s+4),mod(s+8),mod(s+6)];
const ident=r=>JSON.stringify([r.chart,"P","fixed",r.site,r.name]);
const relation=(a,b)=>a==null||b==null?"U":mod(a-b)===0?"same":mod(a-b)===6?"opposite":[4,8].includes(mod(a-b))?"trine":"outside";
const tableFor=(f,e)=>({stems:f.stems,mutagen:f.mutagen,flow:e.flowRows,mutagenSource:"E051/初39",flowSource:"E100 CORR-001"});
const shape=(b,a,goal="target")=>({...b,overlays:b.overlays.filter(r=>r.layer===a.layer&&r.period===a.period),question:{goal,layer:a.layer,period:a.period,role:"finance",topic:"sunbeam_chang_lu"}});
// Deduplicate exact admitted rows, without conflating distinct sources, negative evidence or periods.
function canonicalInput(b){return {...b,cells:Object.fromEntries(Object.entries(b.cells).map(([s,c])=>[s,{...c,rows:uniq(c.rows)}])),overlays:uniq(b.overlays),links:uniq(b.links)};}
function anchor(b,l){const a=b.anchors?.[AK[l]];return a&&a.chart===b.chart&&a.layer===l&&src(a.period)&&R.includes(a.root)&&src(a.source)?a:null;}
function rows(b){return Object.values(b.cells).flatMap(c=>c.rows);}
function placed(rs,n){
 const p=rs.filter(r=>r.name===n),s=[...new Set(p.filter(r=>r.value==="T").map(r=>r.site))];
 return {site:s.length===1&&!p.some(r=>r.value==="F"&&r.site===s[0])?s[0]:null,state:s.length>1||s.some(k=>p.some(r=>r.value==="F"&&r.site===k))?"C":s.length===1?"T":"U",rows:p};
}
function contain(raw,a,b){
 if(!a||!b)return {state:"U",rows:[]};
 const rs=uniq((Array.isArray(raw.timeLinks)?raw.timeLinks:[]).filter(r=>r.chart===raw.chart&&r.from===a.period&&r.to===b.period&&r.fromLayer===a.layer&&r.toLayer===b.layer&&r.kind==="contains"&&src(r.source)&&["T","F"].includes(r.value)).map(r=>({chart:r.chart,from:r.from,to:r.to,fromLayer:r.fromLayer,toLayer:r.toLayer,kind:r.kind,source:r.source,value:r.value})));
 return {state:rs.some(r=>r.value==="T")?rs.some(r=>r.value==="F")?"C":"T":rs.some(r=>r.value==="F")?"F":"U",rows:rs};
}
function mark(b,a,t){
 const j=t.stems.indexOf(a.stem);
 if(typeof a.stem!=="string"||a.stem.length!==1||j<0)return {state:"U",carrier:null,site:null,scope:{layer:a.layer,period:a.period},proof:[],flow:[]};
 const all=rows(b),p=placed(all,t.mutagen[j][3]),ov=b.overlays.filter(r=>r.layer===a.layer&&r.period===a.period),name=t.mutagen[j][3],obs=ov.filter(r=>r.name.endsWith("化忌")),filt=obs.filter(r=>r.name===name+"化忌");
 // Compile using the actual E134 temporal function, with this layer's own period only.
 const temp=buildTemporal({natal:all.map(({name,site,source,value})=>({name,site,source,value})),epochs:[{layer:a.layer,stem:a.stem,source:a.source}],period:a.period,roots:{[a.layer]:a.root},table:t});
 const ji=temp.rows.find(r=>r.kind==="ji"),wrong=obs.some(r=>r.value==="T"&&(r.name!==name+"化忌"||p.site!==null&&r.site!==p.site))||p.site!==null&&filt.some(r=>r.value==="F"&&r.site===p.site);
 const state=wrong||p.state==="C"?"C":p.state==="T"&&ji.site===p.site?"T":"U";
 const flow=temp.rows.filter(r=>r.kind==="flowchang"||r.kind==="flowqu").map(r=>{
  const raw=ov.filter(x=>x.name===r.name),conflict=raw.some(x=>x.value==="T"&&x.site!==r.site||x.value==="F"&&x.site===r.site);
  return {name:r.name,site:r.site,state:conflict?"C":"T",basis:"derived_from_corrected_table",observations:raw,source:t.flowSource,scope:{layer:a.layer,period:a.period}};
 });
 return {state,carrier:name,site:state==="T"?p.site:null,scope:{layer:a.layer,period:a.period},proof:[a,...p.rows,...obs],flow,compiled:{carrier:ji.name,site:ji.site,source:t.mutagenSource}};
}
function query(b,a,goal){const input=shape(b,a,goal),r=auditedScoped(input);if(!r.audit.pass)throw Error("E145 failed:"+JSON.stringify(r.audit));return r.output;}
const meta={
 N_STRUCTURE:["原财阳梁昌禄限定结构","上49；上169","原局结构，不是事件"],
 N_CASE_QUALITY:["上49例A的祥和性质解释有该原财结构依据","上49–50","仅原书本例解释，不作全盘通则或结果"],
 D_JI_OPPOSITE:["限财与限文昌化忌原位对拱","上49；初39","限期空间依据，不改成年忌"],
 Y_SOURCE_STRUCTURE:["年财借入来源四正有阳梁昌禄限定结构","上49；E141","原位来源域，非目标年财四正"],
 Y_TARGET_BLOCK:["年财目标四正不支持这项阳梁昌禄组合","上49；E141","特定组合的否定，不是财运坏"],
 Y_JI_BORROW_CARRIER:["年忌载星文曲在借入原位","上49；初39","年文曲忌仍在酉，未迁移至卯"],
 Y_FLOW_COLOCATION:["年文曲忌与年流昌同在原位","上49；E100；E125","同度不等于流昌化忌"],
 Y_CASE_STRENGTH:["本例作者所述加强的同度及借入前件成立","上49","仅该例作者解释；无通用强度函数，不作事件"],
 DY_CONTEXT:["有明确限年包含凭据时，两项期内依据可分别并列","上49–50","并列非叠加、非转忌、非事件"]
};
const makeClaim=(id,evidence)=>({id,meaning:meta[id][0],source:meta[id][1],limit:meta[id][2],evidence});
const byId=a=>a.claims.map(c=>c.id);
function proofView(x){return {layer:x.layer,period:x.period,target:x.target.answer,origin:x.origin?.answer??null};}
// Source-specific explanation is authorized only by actual admitted provenance of the example, never by a chart/case label.
function exampleSource(b,a,kind){
 const expected=kind==="N"?{anchor:"upper49 natal root",rows:[["太阳",9,"p49 raw 太阳"],["天梁",9,"p49 raw 天梁"],["文昌",5,"p49 raw 文昌"],["禄存",5,"upper49 原局事业宫+N1 anchor"]]}:{anchor:"upper49 己未",rows:[["太阳",9,"p49 raw 太阳"],["天梁",9,"p49 raw 天梁"],["文曲",9,"p49 raw 文曲"]]};
 return a.source===expected.anchor&&expected.rows.every(([name,site,source])=>rows(b).some(r=>r.name===name&&r.site===site&&r.source===source&&r.value==="T"));
}
function addClaims(b,st,link){
 const c=[],add=(id,e)=>c.push(makeClaim(id,e)),n=st.N,d=st.D,y=st.Y;
 if(n?.target.answer.status==="T"){add("N_STRUCTURE",proofView(n));if(n.target.answer.requestedCenter===9&&exampleSource(b,n.anchor,"N"))add("N_CASE_QUALITY",proofView(n));}
 if(d?.mark.state==="T"&&d.mark.carrier==="文昌"&&relation(d.mark.site,d.target.answer.requestedCenter)==="opposite"&&d.target.answer.views[0]?.native.some(r=>r.name==="天机")){
  add("D_JI_OPPOSITE",{anchor:d.anchor,mark:d.mark,target:d.target.answer.views[0]});
 }
 if(y?.origin?.answer.status==="T")add("Y_SOURCE_STRUCTURE",proofView(y));
 if(y?.target.answer.status==="F")add("Y_TARGET_BLOCK",proofView(y));
 if(y?.mark.state==="T"&&y.mark.carrier==="文曲"){
  const yv=y.target.answer.views[0],qu=yv?.borrowed.find(r=>r.name==="文曲"&&r.site===y.mark.site);
  if(qu)add("Y_JI_BORROW_CARRIER",{mark:y.mark,projection:qu,borrowProof:yv.proof});
  const flow=y.mark.flow.find(r=>r.name==="流昌");
  if(flow?.state==="T"&&flow.site===y.mark.site){
   add("Y_FLOW_COLOCATION",{mark:y.mark,flow});
   if(qu&&y.origin?.answer.sourceProof&&y.anchor.root===7&&y.anchor.stem==="己"&&y.mark.site===9&&exampleSource(b,y.anchor,"Y"))add("Y_CASE_STRENGTH",{mark:y.mark,flow,projection:qu,sourceProof:y.origin.answer.sourceProof});
  }
 }
 if(link.state==="T"&&c.some(x=>x.id==="D_JI_OPPOSITE")&&c.some(x=>x.id==="Y_FLOW_COLOCATION"))add("DY_CONTEXT",{link,decade:d.mark,annual:y.mark});
 return c;
}
function nextActions(st,link){
 const a=[];
 for(const l of L){const s=st[l];if(!s)continue;for(const site of s.target.answer.actions)a.push({type:"palace",site,for:l});
  if(!src(s.anchor.stem))a.push({type:"stem",layer:l,period:s.period});
  else if(s.mark.state==="C")a.push({type:"resolve_carrier_conflict",layer:l,period:s.period});
  if(s.mark.flow.some(f=>f.state==="C"))a.push({type:"resolve_flow_conflict",layer:l,period:s.period});
 }
 if(st.Y&&st.D&&link.state==="U")a.push({type:"time_link",from:st.D.period,to:st.Y.period});
 if(st.Y&&st.D&&link.state==="C")a.push({type:"resolve_time_conflict",from:st.D.period,to:st.Y.period});
 // Origin link is an explicit provenance question; ordinary target borrow may still be structurally allowed.
 if(st.Y&&st.Y.origin?.answer.gap==="missing_or_conflicting_source_link")a.push({type:"borrow_provenance",layer:"Y",period:st.Y.period});
 return a;
}
export function financeAcross(raw,t){
 const base=isolateVisible({...raw,question:{goal:"target",center:0,topic:"domain"}});
 if(!base.ok)return {gate:"rejected",reason:base.reason,globalConclusion:"U"};
 const b=canonicalInput(base.input),st={};
 for(const l of L){const a=anchor(b,l);if(!a)continue;
  const target=query(b,a,"target"),origin=l==="Y"?query(b,a,"origin"):null,compiled=mark(b,a,t);
  st[l]={layer:l,period:a.period,anchor:a,target,origin,mark:compiled};
 }
 const link=contain(raw,st.D?.anchor,st.Y?.anchor),claims=addClaims(b,st,link),actions=nextActions(st,link);
 const identities=sort([...new Set(Object.values(st).flatMap(s=>[s.target,s.origin].filter(Boolean).flatMap(p=>p.answer.views.flatMap(v=>v.native.concat(v.borrowed).map(ident)))))]);
 return {gate:"ok",stages:st,time:link,claims,identities,actions,stop:actions.length?"obtain_scoped_evidence":"bounded_case_reading; general strengthening/transfer semantics unresolved",globalConclusion:"U",transfer:"U"};
}
// Independent direct reference: admits only observed rows; uses direct table/absolute palace arithmetic, not compiler or E145.
function direct(raw,t){
 const sites=new Set(raw.observedSites??[]),fixed=[];
 for(const [k,c] of Object.entries(raw.cells??{})){const s=Number(k);if(!sites.has(s)||c.chart!==raw.chart||c.site!==s)continue;
  for(const r of c.rows??[])if(r.chart===raw.chart&&r.site===s&&r.layer==="P"&&r.period==="fixed"&&src(r.name)&&src(r.source)&&["T","F"].includes(r.value))fixed.push(r);}
 const ov=(raw.overlays??[]).filter(r=>r.chart===raw.chart&&sites.has(r.site)&&R.includes(r.site)&&["N","D","Y"].includes(r.layer)&&src(r.period)&&src(r.source)&&src(r.name)&&["T","F"].includes(r.value));
 function at(n){const a=fixed.filter(r=>r.name===n),p=R.filter(s=>a.some(r=>r.site===s&&r.value==="T")),bad=p.length>1||p.some(s=>a.some(r=>r.site===s&&r.value==="F"));return {v:bad?"C":p.length===1?"T":"U",site:!bad&&p.length===1?p[0]:null};}
 function occ(s){const c=raw.cells[s];if(!sites.has(s)||!c||c.chart!==raw.chart||c.site!==s)return "unknown";const majors=fixed.filter(r=>r.site===s&&M.includes(r.name)&&r.value==="T");if(majors.length&&c.occupancySource&&c.occupancy==="empty")return "conflict";if(majors.some(r=>!fixed.some(f=>f.site===s&&f.name===r.name&&f.value==="F")))return "occupied";return c.occupancySource&&["empty","occupied"].includes(c.occupancy)?c.occupancy:"unknown";}
 const st={};
 for(const l of L){const a=raw.anchors?.[AK[l]];if(!a||a.chart!==raw.chart||a.layer!==l||!src(a.period)||!src(a.source)||!R.includes(a.root))continue;
  const c=(a.root+8)%12,links=s=>(raw.links??[]).filter(x=>x.chart===raw.chart&&x.layer===l&&x.period===a.period&&x.role==="finance"&&x.view===s),wrong=s=>links(s).some(x=>!x.source||x.sourceSite!==(s+6)%12),eligible=s=>occ(s)==="empty"&&occ((s+6)%12)==="occupied"&&!wrong(s);
  function status(root,physical){
   const ds=[root,(root+4)%12,(root+8)%12,(root+6)%12],where=(s)=>[s,...(!physical&&eligible(s)?[(s+6)%12]:[])],potential=s=>[s,...(!physical&&occ(s)!=="occupied"?[(s+6)%12]:[])];
   const state=(n,range)=>{const p=at(n);if(p.v==="C")return "C";if(p.v==="U")return "U";return range.some(s=>where(s).includes(p.site))?"T":range.some(s=>potential(s).includes(p.site))?"U":"F";};
   const v=[state("太阳",[root]),state("天梁",[root]),state("文昌",ds),state("禄存",ds)];return v.every(x=>x==="T")?"T":v.includes("C")?"U":v.includes("F")?"F":"U";
  }
  const target=status(c,false),origin=l==="Y"&&links(c).length&&!wrong(c)&&eligible(c)?status((c+6)%12,true):"U";
  const j=typeof a.stem==="string"&&a.stem.length===1?t.stems.indexOf(a.stem):-1;
  let mark={state:"U",carrier:null,site:null,flow:[]};
  if(j>=0){const n=t.mutagen[j][3],p=at(n),rs=ov.filter(r=>r.layer===l&&r.period===a.period),ji=rs.filter(r=>r.name.endsWith("化忌")),wrong=ji.some(r=>r.value==="T"&&(r.name!==n+"化忌"||p.site!==null&&r.site!==p.site)||p.site!==null&&r.name===n+"化忌"&&r.value==="F"&&r.site===p.site),state=wrong||p.v==="C"?"C":p.v;
   mark={state,carrier:n,site:state==="T"?p.site:null,flow:l==="N"?[]:["流昌","流曲"].map((n,k)=>{const s=t.flow[j][5+k];return {name:n,site:s,state:rs.some(r=>r.name===n&&(r.value==="T"&&r.site!==s||r.value==="F"&&r.site===s))?"C":"T"};})};
  }
  st[l]={anchor:a,center:c,target,origin,mark,borrow:eligible(c),borrowSite:(c+6)%12,originAuthorized:links(c).length>0&&!wrong(c)&&eligible(c),tianji:at("天机").site===c};
 }
 const d=st.D,y=st.Y,n=st.N,out=[];
 if(n?.target==="T"){out.push("N_STRUCTURE");if(n.center===9&&n.anchor.source==="upper49 natal root"&&[["太阳",9,"p49 raw 太阳"],["天梁",9,"p49 raw 天梁"],["文昌",5,"p49 raw 文昌"],["禄存",5,"upper49 原局事业宫+N1 anchor"]].every(([name,site,source])=>fixed.some(r=>r.name===name&&r.site===site&&r.source===source&&r.value==="T")))out.push("N_CASE_QUALITY");}
 if(d?.mark.state==="T"&&d.mark.carrier==="文昌"&&d.mark.site===(d.center+6)%12&&d.tianji)out.push("D_JI_OPPOSITE");
 if(y?.origin==="T")out.push("Y_SOURCE_STRUCTURE");
 if(y?.target==="F")out.push("Y_TARGET_BLOCK");
 if(y?.mark.state==="T"&&y.mark.carrier==="文曲"){
  const br=y.borrow&&y.mark.site===y.borrowSite;
  if(br)out.push("Y_JI_BORROW_CARRIER");
  const f=y.mark.flow.find(x=>x.name==="流昌");
  if(f?.state==="T"&&f.site===y.mark.site){out.push("Y_FLOW_COLOCATION");if(br&&y.originAuthorized&&y.anchor.root===7&&y.anchor.stem==="己"&&y.mark.site===9&&y.anchor.source==="upper49 己未"&&["太阳","天梁","文曲"].every(name=>fixed.some(r=>r.name===name&&r.site===9&&r.source==="p49 raw "+name&&r.value==="T")))out.push("Y_CASE_STRENGTH");}
 }
 const tr=(raw.timeLinks??[]).filter(r=>d&&y&&r.chart===raw.chart&&r.from===d.anchor.period&&r.to===y.anchor.period&&r.fromLayer==="D"&&r.toLayer==="Y"&&r.kind==="contains"&&src(r.source)&&["T","F"].includes(r.value)),time=tr.some(r=>r.value==="T")?tr.some(r=>r.value==="F")?"C":"T":tr.some(r=>r.value==="F")?"F":"U";
 if(time==="T"&&out.includes("D_JI_OPPOSITE")&&out.includes("Y_FLOW_COLOCATION"))out.push("DY_CONTEXT");
 return {ids:out,time,stages:Object.fromEntries(Object.entries(st).map(([l,s])=>[l,{center:s.center,target:s.target,origin:l==="Y"?s.origin:null,mark:s.mark}]))};
}
const markSig=m=>({state:m.state,carrier:m.carrier,site:m.site,flow:m.flow.map(({name,site,state})=>({name,site,state}))});
export function verifyFinance(raw,out,t){
 const p=isolateVisible({...raw,question:{goal:"target",center:0,topic:"domain"}});
 if(!p.ok)return {pass:eq(out,{gate:"rejected",reason:p.reason,globalConclusion:"U"}),errors:[]};
 const b=canonicalInput(p.input),e=direct(raw,t),errors=[],bad=(k,x,y)=>{if(!eq(x,y))errors.push(k)};
 if(out.gate!=="ok"||!out.stages)return {pass:false,errors:["invalid answer"]};
 bad("keys",sort(Object.keys(out)),sort(["gate","stages","time","claims","identities","actions","stop","globalConclusion","transfer"]));
 bad("event",out.globalConclusion,"U");bad("transfer",out.transfer,"U");
 bad("ids",byId(out),e.ids);bad("stages",Object.keys(out.stages),Object.keys(e.stages));bad("time",out.time.state,e.time);
 bad("time evidence",out.time,contain(raw,anchor(b,"D"),anchor(b,"Y")));
 for(const [l,s] of Object.entries(out.stages)){
  const a=anchor(b,l),r=e.stages[l];if(!a||!r){errors.push("unexpected stage");continue;}
  bad(l+":anchor",s.anchor,a);bad(l+":period",s.period,a.period);bad(l+":layer",s.layer,l);
  bad(l+":keys",sort(Object.keys(s)),sort(["layer","period","anchor","target","origin","mark"]));
  for(const [g,v] of [["target",s.target],["origin",s.origin]])if(v){const ck=verifyScoped(shape(b,a,g),v);if(!ck.pass)errors.push(l+":"+g+":"+ck.errors.join(","));}
  bad(l+":target center",s.target.answer.requestedCenter,r.center);bad(l+":target",s.target.answer.status,r.target);bad(l+":origin",s.origin?.answer.status??null,r.origin);
  bad(l+":mark",markSig(s.mark),r.mark);
  // Exact scope proof and admitted data; direct table verifies numeric identities independently.
  bad(l+":mark proof",s.mark,mark(b,a,t));
 }
 bad("claims and proofs",out.claims,addClaims(b,out.stages,out.time));
 const a=nextActions(out.stages,out.time);bad("actions",out.actions,a);bad("stop",out.stop,a.length?"obtain_scoped_evidence":"bounded_case_reading; general strengthening/transfer semantics unresolved");
 const expected=sort([...new Set(Object.values(out.stages).flatMap(s=>[s.target,s.origin].filter(Boolean).flatMap(v=>v.answer.views.flatMap(c=>c.native.concat(c.borrowed).map(ident)))))]);
 bad("physical dedup",out.identities,expected);
 return {pass:!errors.length,errors};
}
export function auditedFinance(raw,t){const a=financeAcross(raw,t),audit=verifyFinance(raw,a,t);return {answer:audit.pass?a:null,audit};}
function fixture(f){
 const b=cp(f.bases.direct);
 b.observedSites=[1,3,5,7,9,11];
 b.timeLinks=[{chart:b.chart,from:"D1",to:"Y1",fromLayer:"D",toLayer:"Y",kind:"contains",value:"T",source:"upper49–50 same example annual within described decade; no dates inferred"}];
 return b;
}
function stage(b,ls,sites){const x=cp(b);x.observedSites=sites??x.observedSites;for(const l of L)if(!ls.includes(l))delete x.anchors[AK[l]];x.overlays=x.overlays.filter(r=>ls.includes(r.layer));x.links=x.links.filter(r=>ls.includes(r.layer));x.timeLinks=x.timeLinks.filter(r=>ls.includes(r.fromLayer)&&ls.includes(r.toLayer));return x;}
const dropStem=(b,l)=>{const x=cp(b);delete x.anchors[AK[l]].stem;return x;};
const rmHai=b=>{const x=cp(b);delete x.cells[11];return x;};
const rmMao=b=>{const x=cp(b);delete x.cells[3].occupancySource;x.cells[3].occupancy="unknown";x.links=[];return x;};
function editOverlay(b,n,fn){const x=cp(b);x.overlays=x.overlays.flatMap(r=>r.name===n?fn(r):[r]);return x;}
const record=(b,n,s,layer="P",period="fixed",value="T")=>({chart:b.chart,name:n,site:s,layer,period,value,source:"E147 synthetic counterproof",marks:[]});
export function scoreFinance(f,f125,e100){
 const t=tableFor(f125,e100),base=fixture(f),checks=[],runs=[],mutations=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 check("corrected table equals prior input",eq(f125.flow,e100.flowRows));
 const test=(id,b,p)=>{const r=auditedFinance(b,t);check(id,r.audit.pass&&r.answer!==null&&p(r.answer),{r});runs.push({id,input:b,answer:r.answer,audit:r.audit});return r.answer;};
 const full=financeAcross(base,t),has=(a,...ids)=>ids.every(id=>byId(a).includes(id)),lacks=(a,...ids)=>ids.every(id=>!byId(a).includes(id));
 const n=stage(base,["N"],[5,9]),d=stage(base,["N","D"],[1,3,5,7,9,11]);
 test("stage natal only",n,a=>eq(byId(a),["N_STRUCTURE","N_CASE_QUALITY"]));
 test("stage decade added",d,a=>has(a,"N_STRUCTURE","N_CASE_QUALITY","D_JI_OPPOSITE")&&lacks(a,"Y_FLOW_COLOCATION","DY_CONTEXT"));
 test("stage year added",base,a=>byId(a).length===9&&a.stages.N.target.answer.status==="T"&&a.stages.D.target.answer.requestedCenter===11&&a.stages.Y.target.answer.status==="F"&&a.stages.Y.origin.answer.status==="T");
 const yless=dropStem(base,"Y");
 test("withdraw year stem",yless,a=>has(a,"N_STRUCTURE","D_JI_OPPOSITE","Y_SOURCE_STRUCTURE","Y_TARGET_BLOCK")&&lacks(a,"Y_JI_BORROW_CARRIER","Y_FLOW_COLOCATION","Y_CASE_STRENGTH","DY_CONTEXT")&&a.actions.some(x=>x.type==="stem"&&x.layer==="Y"));
 test("restore year stem",base,a=>eq(a,full));
 test("withdraw decade stem",dropStem(base,"D"),a=>has(a,"N_STRUCTURE","Y_CASE_STRENGTH")&&lacks(a,"D_JI_OPPOSITE","DY_CONTEXT"));
 test("withdraw Hai entire cell",rmHai(base),a=>has(a,"N_STRUCTURE","Y_SOURCE_STRUCTURE","Y_CASE_STRENGTH")&&lacks(a,"D_JI_OPPOSITE","Y_TARGET_BLOCK","DY_CONTEXT")&&a.stages.Y.target.answer.status==="U");
 const hiddenHai={...base,observedSites:base.observedSites.filter(s=>s!==11)};
 const hh=test("hide Hai behind visibility",hiddenHai,a=>has(a,"N_STRUCTURE","Y_CASE_STRENGTH")&&lacks(a,"D_JI_OPPOSITE","Y_TARGET_BLOCK")&&a.actions.some(x=>x.type==="palace"&&x.site===11));
 test("hidden Hai replace", {...hiddenHai,cells:{...hiddenHai.cells,11:{...hiddenHai.cells[11],rows:[record(base,"武曲",11)]}}},a=>eq(a,hh));
 test("hidden Hai negative and overlay", {...hiddenHai,cells:{...hiddenHai.cells,11:{...hiddenHai.cells[11],rows:hiddenHai.cells[11].rows.concat(record(base,"天机",11,"P","fixed","F"))}},overlays:hiddenHai.overlays.concat(record(base,"文曲化忌",11,"Y","Y1"))},a=>eq(a,hh));
 test("restore Hai",base,a=>eq(a,full));
 test("withdraw only scoped link",{...base,links:[]},a=>has(a,"N_STRUCTURE","Y_JI_BORROW_CARRIER","Y_FLOW_COLOCATION","Y_TARGET_BLOCK")&&lacks(a,"Y_SOURCE_STRUCTURE","Y_CASE_STRENGTH")&&a.actions.some(x=>x.type==="borrow_provenance"));
 test("withdraw Mao occupancy and link",rmMao(base),a=>has(a,"N_STRUCTURE","D_JI_OPPOSITE","Y_FLOW_COLOCATION")&&lacks(a,"Y_SOURCE_STRUCTURE","Y_JI_BORROW_CARRIER","Y_CASE_STRENGTH"));
 test("restore Mao",base,a=>eq(a,full));
 test("withdraw D-Y containment",{...base,timeLinks:[]},a=>has(a,"N_STRUCTURE","D_JI_OPPOSITE","Y_CASE_STRENGTH")&&lacks(a,"DY_CONTEXT")&&a.actions.some(x=>x.type==="time_link"));
 test("wrong period containment",{...base,timeLinks:base.timeLinks.map(r=>({...r,to:"Y2"}))},a=>a.time.state==="U"&&lacks(a,"DY_CONTEXT"));
 test("contradict containment",{...base,timeLinks:base.timeLinks.concat({...base.timeLinks[0],value:"F",source:"synthetic conflict"})},a=>a.time.state==="C"&&lacks(a,"DY_CONTEXT")&&has(a,"Y_CASE_STRENGTH","D_JI_OPPOSITE"));
 test("restore containment",base,a=>eq(a,full));
 test("wrong annual carrier",editOverlay(base,"文曲化忌",r=>[{...r,name:"流昌化忌"}]),a=>a.stages.Y.mark.state==="C"&&has(a,"N_STRUCTURE","D_JI_OPPOSITE")&&lacks(a,"Y_FLOW_COLOCATION","Y_CASE_STRENGTH"));
 test("annual ji wrong position",editOverlay(base,"文曲化忌",r=>[{...r,site:5}]),a=>a.stages.Y.mark.state==="C"&&lacks(a,"Y_FLOW_COLOCATION","Y_CASE_STRENGTH"));
 test("annual ji explicit counterproof",editOverlay(base,"文曲化忌",r=>[r,{...r,value:"F",source:"negative"}]),a=>a.stages.Y.mark.state==="C"&&lacks(a,"Y_CASE_STRENGTH")&&has(a,"D_JI_OPPOSITE","N_STRUCTURE"));
 test("wrong period annual observed mark ignored, derive own",editOverlay(base,"文曲化忌",r=>[{...r,period:"Y2"}]),a=>a.stages.Y.mark.state==="T"&&a.stages.Y.mark.proof.every(r=>r.period!=="Y2")&&has(a,"Y_FLOW_COLOCATION"));
 test("wrong layer annual mark conflicts with D table",editOverlay(base,"文曲化忌",r=>[{...r,layer:"D",period:"D1"}]),a=>a.stages.D.mark.state==="C"&&a.stages.Y.mark.state==="T"&&has(a,"Y_CASE_STRENGTH","N_STRUCTURE")&&lacks(a,"D_JI_OPPOSITE","DY_CONTEXT"));
 test("annual flow explicit contrary",editOverlay(base,"流昌",r=>[r,{...r,value:"F",source:"negative"}]),a=>has(a,"Y_JI_BORROW_CARRIER","D_JI_OPPOSITE","N_STRUCTURE")&&lacks(a,"Y_FLOW_COLOCATION","Y_CASE_STRENGTH","DY_CONTEXT"));
 test("foreign overlay ignored", {...base,overlays:base.overlays.concat({...record(base,"流昌化忌",9,"Y","Y1"),chart:"B"})},a=>eq(a,full));
 const dup=cp(base);for(const c of Object.values(dup.cells))c.rows=c.rows.concat(cp(c.rows));dup.overlays=dup.overlays.concat(cp(dup.overlays));dup.timeLinks=dup.timeLinks.concat(cp(dup.timeLinks));
 test("duplicate physical rows",dup,a=>eq(a,full));
 test("restore all",base,a=>eq(a,full));
 // Direct old temporal pair call: E134 physical pair relation remains true but says nothing about target projection.
 const i=isolateVisible({...base,question:{goal:"target",center:0,topic:"domain"}}).input,old=buildTemporal({natal:rows(i).map(({name,site,source,value})=>({name,site,source,value})),epochs:[{layer:"D",stem:"辛",source:"upper49 辛卯"},{layer:"Y",stem:"己",source:"upper49 己未"}],period:"isolated-E125-pair",roots:{Y:7},table:t});
 const pairs=f125.cases.find(c=>c.id==="E125_A").pairs.map(q=>pairQuery(old,q).typed);
 check("E125 four original structural relations via E134 actual code",eq(pairs.map(p=>p.relation),["trine","same","trine","same"]),pairs);
 const year=financeAcross(stage(base,["Y"]),t);
 // Actual flattened comparison: move-centre projection and pooled transformed carrier records (drop layer/period).
 const moved=scopedBorrow(shape(i,base.anchors.annual),"move").answer;
 const pooled=old.rows.filter(r=>r.kind==="ji"&&r.value==="T").map(({name,site})=>({name,site}));
 const flat={targetStatus:moved.status,center:moved.viewCenter,sites:moved.sites,annualCarriers:pooled.map(r=>r.name.replace(/忌$/,"")),pooled,projection:moved};
 check("actual cross-component error in flattened baseline",flat.targetStatus==="T"&&full.stages.Y.target.answer.status==="F"&&flat.annualCarriers.length===2&&full.stages.Y.mark.carrier==="文曲");
 check("only-year drops prior independent reasons",!byId(year).includes("N_STRUCTURE")&&!byId(year).includes("D_JI_OPPOSITE")&&has(full,"N_STRUCTURE","D_JI_OPPOSITE"));
 check("N stage has no future overlay proof",full.stages.N.target.answer.observedOverlays.length===0);
 check("D stage keeps only D1 overlay proof",full.stages.D.target.answer.observedOverlays.every(r=>r.layer==="D"&&r.period==="D1")&&full.stages.D.target.answer.observedOverlays.length===1);
 check("Y stage keeps only Y1 overlay proof",full.stages.Y.target.answer.observedOverlays.every(r=>r.layer==="Y"&&r.period==="Y1")&&full.stages.Y.target.answer.observedOverlays.length===2);
 check("original structural claim stable through time",eq(runs[0].answer.claims.map(c=>[c.id,c.meaning,c.limit]),full.claims.filter(c=>c.id.startsWith("N_")).map(c=>[c.id,c.meaning,c.limit])));
 const wm=cp(base);wm.links[0].sourceSite=5;test("wrong annual borrow link",wm,a=>has(a,"N_STRUCTURE","D_JI_OPPOSITE","Y_FLOW_COLOCATION")&&lacks(a,"Y_JI_BORROW_CARRIER","Y_SOURCE_STRUCTURE","Y_CASE_STRENGTH"));
 test("flow wrong period ignored; derivation separate",editOverlay(base,"流昌",r=>[{...r,period:"Y2"}]),a=>has(a,"Y_FLOW_COLOCATION")&&a.stages.Y.mark.flow.find(f=>f.name==="流昌").observations.length===0);
 test("foreign time link ignored",{...base,timeLinks:base.timeLinks.map(r=>({...r,chart:"B"}))},a=>a.time.state==="U"&&lacks(a,"DY_CONTEXT"));
 test("actual annual carrier withheld with physical Qu", {...base,cells:{...base.cells,9:{...base.cells[9],rows:base.cells[9].rows.filter(r=>r.name!=="文曲")}}},a=>a.stages.Y.mark.state==="U"&&has(a,"N_STRUCTURE","D_JI_OPPOSITE")&&lacks(a,"Y_JI_BORROW_CARRIER","Y_FLOW_COLOCATION","Y_CASE_STRENGTH"));
 const generic=cp(base);for(const a of Object.values(generic.anchors))a.source="synthetic independent anchor";for(const c of Object.values(generic.cells))for(const r of c.rows)r.source="synthetic independent physical row "+r.name;
 test("same geometry without example provenance retains structure but not case interpretations",generic,a=>has(a,"N_STRUCTURE","D_JI_OPPOSITE","Y_SOURCE_STRUCTURE","Y_TARGET_BLOCK","Y_FLOW_COLOCATION")&&lacks(a,"N_CASE_QUALITY","Y_CASE_STRENGTH"));
 const attacks=[
 ["event",a=>a.globalConclusion="T"],["transfer",a=>a.transfer="T"],["year carrier",a=>a.stages.Y.mark.carrier="流昌"],["year source domain as target",a=>a.stages.Y.target=a.stages.Y.origin],["wrong time",a=>a.time.state="F"],["D relabel",a=>a.stages.D.mark.scope.layer="Y"],["meaning",a=>a.claims.find(c=>c.id==="Y_CASE_STRENGTH").meaning="所有命盘必然加强"],["fake evidence",a=>a.claims.find(c=>c.id==="N_STRUCTURE").evidence.target.status="F"],["delete original",a=>a.claims=a.claims.filter(c=>c.id!=="N_STRUCTURE")],["fake action",a=>a.actions.push({type:"palace",site:9,for:"Y"})],["duplicate identity",a=>a.identities.push(a.identities[0])],["extra field",a=>a.outcome="guarantee"],["future overlay in natal proof",a=>a.stages.N.target.answer.observedOverlays.push(...a.stages.Y.target.answer.observedOverlays)],["wrong scoped flow source",a=>a.stages.Y.mark.flow[0].source="E058 old table"],["wrong source limit",a=>a.claims.find(c=>c.id==="Y_CASE_STRENGTH").limit="普遍定量转忌"],["wrong time provenance",a=>a.time.rows[0].source="made up"]
 ];
 for(const [id,mut] of attacks){const a=cp(full);mut(a);const ck=verifyFinance(base,a,t),changed=!eq(a,full);check("output:"+id,changed&&!ck.pass,ck);mutations.push({id,changed,detected:!ck.pass,errors:ck.errors});}
 return {experiment:"E147",input_commit:"67a03d37077313c331f8def212304b1c09e5db79",summary:{sourceGroups:1,scenarios:runs.length,verified:runs.filter(r=>r.audit.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,mutations:mutations.length,detected:mutations.filter(x=>x.detected).length,completeIds:byId(full),originalIds:byId(runs[0].answer??{claims:[]}),yearOnlyIds:byId(year),physicalIds:full.identities.length},runs,checks,mutations,oldPairs:pairs,baselines:{annualOnly:year,flat,typed:full}};
}
export function compactFinance(z){return z;}
