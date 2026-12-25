import {financeAcross,verifyFinance} from './finance_across.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
import {isolateVisible} from './scoped_borrow.mjs';
import {openPositionCompatibility} from './position_compatibility_e153.mjs';
const cp=x=>JSON.parse(JSON.stringify(x));
const phases=["N","D","Y"],keys={N:"natal",D:"decade",Y:"annual"},B="子丑寅卯辰巳午未申酉戌亥",major="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ");
const valid=s=>typeof s==="string"&&!!s.trim(),seen=(a,b)=>phases.indexOf(a)<=phases.indexOf(b);
const uniq=a=>a.filter((r,i)=>!a.slice(0,i).some(q=>equal(r,q)));
// E150 source chronology. Site 3's explicit emptiness is first revealed by the year borrowing passage;
// site 11's Tianji is first revealed in the decade passage. Earlier physical data do not become future merely by being reused.
export const CASE_A_RELEASE=Object.freeze({1:"N",5:"N",7:"N",9:"N",11:"D",3:"Y"});
// Enumerate absolute main-star layouts using ONLY visible facts. No case or anchor identity is an input to the enumeration.
export function layoutCandidates(input,layouts){
 const cells=Object.values(input.cells).filter(c=>c.chart===input.chart&&input.observedSites.includes(c.site));
 const all=cells.flatMap(c=>(c.rows??[]).filter(r=>r.chart===input.chart&&r.site===c.site&&r.layer==="P"&&r.period==="fixed"&&major.includes(r.name)&&valid(r.source)&&["T","F"].includes(r.value)));
 const candidates=[];
 for(const z of [...new Set(layouts.slots.map(r=>r.z))]){
  const slots=layouts.slots.filter(r=>r.z===z),at=s=>(slots.find(r=>r.p===B[s])?.g??"").split("+").filter(Boolean);
  if(all.every(r=>at(r.site).includes(r.name)===(r.value==="T"))&&cells.every(c=>!valid(c.occupancySource)||c.occupancy==="empty"?(!valid(c.occupancySource)||at(c.site).length===0):c.occupancy==="occupied"?at(c.site).length>0:true))candidates.push({z,mao:at(3)});
 }
 return {candidates,mao:candidates.length&&candidates.every(c=>!c.mao.length)?"empty":candidates.length&&candidates.every(c=>c.mao.length)?"occupied":"unknown",visibleMajor:all.map(({name,site,value,source})=>({name,site,value,source}))};
}
// Deliver only explicitly released facts. Opaque tokens are generated AFTER projection; source text stays outside the solver.
export function projectAt(raw,phase,permission,layouts,{release=CASE_A_RELEASE,visible=raw.observedSites}={}){
 if(!phases.includes(phase)||!["observed","layout"].includes(permission))throw Error("invalid phase or permission");
 const allowed=l=>phases.includes(l)&&seen(l,phase),sites=[...new Set(visible)].filter(s=>allowed(release[s])),cells={},citations={};
 const source=(text,path)=>{if(!valid(text))return text;const k="e"+(Object.keys(citations).length+1);citations[k]={path,original:text};return k;};
 for(const s of sites){
  const c=raw.cells[s];if(!c||c.chart!==raw.chart||c.site!==s)continue;
  cells[s]={chart:c.chart,site:c.site,occupancy:c.occupancy,occupancySource:source(c.occupancySource,"cell:"+s+":occupancy"),payload:c.payload,rows:uniq((c.rows??[]).filter(r=>r.chart===raw.chart&&r.site===s&&r.layer==="P"&&r.period==="fixed"&&valid(r.source)&&valid(r.name)&&["T","F"].includes(r.value))).map((r,k)=>({chart:r.chart,site:r.site,layer:r.layer,period:r.period,name:r.name,value:r.value,marks:[],source:source(r.source,"cell:"+s+":row:"+k)}))};
 }
 const anchors={};for(const l of phases.filter(allowed)){const a=raw.anchors?.[keys[l]];if(a)anchors[keys[l]]={chart:a.chart,layer:a.layer,period:a.period,root:a.root,stem:a.stem,source:source(a.source,"anchor:"+l)};}
 const overlays=uniq((raw.overlays??[]).filter(r=>r.chart===raw.chart&&allowed(r.layer)&&sites.includes(r.site)&&valid(r.source)&&valid(r.name)&&["T","F"].includes(r.value))).map((r,k)=>({chart:r.chart,site:r.site,layer:r.layer,period:r.period,name:r.name,value:r.value,source:source(r.source,"overlay:"+k),marks:[]}));
 const links=uniq((raw.links??[]).filter(r=>r.chart===raw.chart&&allowed(r.layer)&&sites.includes(r.view))).map((r,k)=>({chart:r.chart,layer:r.layer,period:r.period,role:r.role,view:r.view,sourceSite:r.sourceSite,source:source(r.source,"borrow:"+k)}));
 const timeLinks=uniq((raw.timeLinks??[]).filter(r=>r.chart===raw.chart&&allowed(r.fromLayer)&&allowed(r.toLayer))).map((r,k)=>({chart:r.chart,fromLayer:r.fromLayer,from:r.from,toLayer:r.toLayer,to:r.to,kind:r.kind,value:r.value,source:source(r.source,"time:"+k)}));
 const input=cp({chart:raw.chart,anchors,links,cells,overlays,observedSites:sites,timeLinks});
 const layout=layoutCandidates(input,layouts),derived=[];
 // Do not silently replace an explicitly conflicting observation; derive only on unreleased/unknown occupancy.
 if(permission==="layout"&&layout.mao==="empty"&&(!input.cells[3]||input.cells[3].occupancy==="unknown")){
  if(!input.observedSites.includes(3))input.observedSites.push(3);
  input.cells[3]={chart:input.chart,site:3,occupancy:"empty",occupancySource:"derived:E047:visible-major-enumeration",payload:"partial",rows:input.cells[3]?.rows??[]};
  derived.push({site:3,occupancy:"empty",basis:"layout enumeration; not observed",candidates:layout.candidates,visibleMajor:layout.visibleMajor});
 }
 return {input,citations,derived,layout};
}
function placement(input,name){
 const r=Object.values(input.cells).flatMap(c=>c.rows??[]).filter(r=>r.chart===input.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===name&&valid(r.source)&&["T","F"].includes(r.value)),p=[...new Set(r.filter(x=>x.value==="T").map(x=>x.site))];
 return {state:p.length>1||p.some(s=>r.some(x=>x.site===s&&x.value==="F"))?"C":p.length===1?"T":"U",site:p.length===1?p[0]:null,rows:r};
}
function frozen(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(frozen);Object.freeze(x);}return x;}
// Solver does not receive raw source text, original book, receipt, hidden observations or expected answers.
export function solvePrefix(input,table,carrierTable){
 const authority=frozen(cp(input)),t=frozen(cp(table)),a=financeAcross(cp(authority),cp(t)),audit=verifyFinance(cp(authority),cp(a),cp(t));
 if(!audit.pass)return {audit,answer:null};
 const y=a.stages.Y,d=a.stages.D,positions=Object.fromEntries(["太阳","天梁","文曲"].map(n=>[n,placement(authority,n)])),claims=a.claims.filter(c=>!["N_CASE_QUALITY","Y_CASE_STRENGTH","DY_CONTEXT"].includes(c.id)).map(({source,...c})=>c);
 const view=y?.target.answer.views[0],sourceSite=view?(view.site+6)%12:null,borrowed=name=>view?.borrowed.some(r=>r.name===name&&r.site===positions[name].site),yes=name=>positions[name].state==="T"&&positions[name].site===sourceSite;
 // Physical borrowing is separate from authorization of an author's explanation or the co-location of two markers.
 if(y&&yes("太阳")&&yes("天梁")&&borrowed("太阳")&&borrowed("天梁"))claims.push({id:"Y_BORROW_SUNBEAM",meaning:"年财借入阳梁物理事实",limit:"不等同于作者本例强度",evidence:{sun:positions["太阳"],beam:positions["天梁"],proof:view.proof}});
 const requests=[];if(d)requests.push({layer:"D",kind:"忌",carrier:"文昌"});if(y)requests.push({layer:"Y",kind:"忌",carrier:"文曲"});
 const anchors=Object.values(a.stages).map(s=>s.anchor),requirements=requests.map(q=>({kind:q.kind,carrier:q.carrier,value:"T",source:"caller requested carrier",binding:{chart:authority.chart,layer:q.layer,period:a.stages[q.layer].period,source:a.stages[q.layer].anchor.source}}));
 const visible=isolateVisible({...authority,question:{goal:"target",center:0,topic:"domain"}});if(!visible.ok)throw Error("visibility");
 const physical=Object.values(visible.input.cells).flatMap(c=>c.rows);
 const rows=visible.input.overlays.filter(r=>r.chart===authority.chart&&authority.observedSites.includes(r.site)&&anchors.some(a=>a.chart===r.chart&&a.layer===r.layer&&a.period===r.period)&&r.name?.endsWith("化忌")).map(r=>({chart:r.chart,layer:r.layer,period:r.period,kind:"忌",carrier:r.name.slice(0,-2),site:r.site,value:r.value,source:r.source}));
 const links=authority.timeLinks.map(r=>({chart:r.chart,kind:r.kind,from:{layer:r.fromLayer,period:r.from},to:{layer:r.toLayer,period:r.to},value:r.value,source:r.source}));
 const relation=d&&y?{kind:"contains",from:{layer:"D",period:d.period},to:{layer:"Y",period:y.period}}:null;
 const session=openPositionCompatibility({chart:authority.chart,anchors,requirements,rows,physical,links,relation},carrierTable,"table"),checked=session.consume(session.answer);
 if(!checked.audit.pass)return {audit:checked.audit,answer:null};
 const ids=claims.map(c=>c.id);
 if(d&&y&&checked.answer.jointContext==="T"&&ids.includes("D_JI_OPPOSITE")&&ids.includes("Y_FLOW_COLOCATION"))claims.push({id:"DY_CONTEXT",meaning:"限年证据有包含凭据，可并列",limit:"不作作用强度",evidence:{relation:checked.answer.relation,decade:d.mark,annual:y.mark}});
 // Explicit next check when an annual physical witness is missing/contradicted. No query results are simulated.
 const actions=uniq(a.actions.map(x=>x.type==="palace"?{type:"palace",site:x.site}:x));
 if(y)for(const [name,p] of Object.entries(positions))if(p.state!=="T")actions.push({type:p.state==="C"?"resolve_physical_conflict":"observe_star",name,site:sourceSite});
 return {audit:{pass:true,errors:[]},answer:{stages:a.stages,claims,actions:uniq(actions),stop:actions.length?"query_or_resolve":"bounded_facts_only",time:checked.answer.relation,carrier:checked.answer,positions,globalConclusion:"U",transfer:"U"}};
}

// The receipt is issued by a trusted document-ingestion/audit caller, not by a raw chart string.
// This is a finite source registry, not a cryptographic identity/authenticity guarantee.
export function sourceReceipt(verifiedRaw,document){
 if(document!=="1cd57c205297f78004c0d59db7cb77b05ecad53313757e55d8f1c78600609e9a")throw Error("unverified document version");
 return frozen(cp({document,raw:verifiedRaw}));
}
function authorCitations(projected,answer,receipt){
 if(!receipt||receipt.document!=="1cd57c205297f78004c0d59db7cb77b05ecad53313757e55d8f1c78600609e9a"||receipt.raw.chart!==projected.input.chart)return [];
 const i=projected.input,b=receipt.raw,original=k=>projected.citations[k]?.original,claims=new Set(answer.claims.map(c=>c.id)),out=[];
 function matches(a,r,fields){return !!a&&!!r&&fields.every(k=>equal(a[k],r[k]))&&original(a.source)===r.source;}
 function anchor(k){return matches(i.anchors[k],b.anchors[k],["chart","layer","period","root","stem"]);}
 function row(s,n){const want=b.cells[s]?.rows.find(r=>r.name===n&&r.value==="T");return !!want&&(i.cells[s]?.rows??[]).some(r=>matches(r,want,["chart","site","layer","period","name","value"]));}
 function overlay(n){const want=b.overlays.find(r=>r.name===n&&r.layer==="Y"&&r.value==="T");return !!want&&i.overlays.some(r=>matches(r,want,["chart","site","layer","period","name","value"]));}
 function borrow(){const want=b.links.find(r=>r.layer==="Y");return !!want&&i.links.some(r=>matches(r,want,["chart","layer","period","role","view","sourceSite"]));}
 if(claims.has("N_STRUCTURE")&&anchor("natal")&&row(5,"文昌")&&row(5,"禄存")&&row(9,"太阳")&&row(9,"天梁"))out.push({id:"N_CASE_QUALITY",source:{document:receipt.document,printedPage:49,paragraph:"原财结构"},meaning:"作者在本例将原财阳梁昌禄结构归于祥和",limit:"原例引文，非通用性质或现实结果"});
 if(["Y_FLOW_COLOCATION","Y_JI_BORROW_CARRIER","Y_BORROW_SUNBEAM"].every(x=>claims.has(x))&&anchor("annual")&&row(9,"太阳")&&row(9,"天梁")&&row(9,"文曲")&&overlay("文曲化忌")&&overlay("流昌")&&borrow())out.push({id:"Y_CASE_STRENGTH",source:{document:receipt.document,printedPage:49,paragraph:"己未年"},meaning:"作者在该例称流昌同度加强曲忌",limit:"只引用此例，不给通用强度函数、现实结果或概率"});
 return out;
}
export function openExampleA(raw,phase,permission,layouts,table,carrierTable,{receipt=null,visible=raw.observedSites,release=CASE_A_RELEASE}={}){
 const authority=frozen(cp({raw,phase,permission,layouts,table,carrierTable,receipt,visible,release}));
 function calculate(){
  const {raw,phase,permission,layouts,table,carrierTable,receipt,visible,release}=authority,p=projectAt(raw,phase,permission,layouts,{visible,release}),s=solvePrefix(p.input,table,carrierTable);
  if(!s.audit.pass)return {audit:s.audit,answer:null};
  const a=s.answer,quotes=authorCitations(p,a,receipt);
  return {audit:{pass:true,errors:[]},answer:{...a,quotes,observedSourceMap:Object.fromEntries(Object.entries(p.citations).map(([k,v])=>[k,{path:v.path}])),derived:p.derived,layout:p.layout,visibleInput:p.input}};
 }
 const initial=calculate(),answer=initial.answer===null?null:cp(initial.answer);
 const consume=candidate=>{try{const expected=calculate(),a=cp(candidate),pass=expected.audit.pass&&a!==null&&equal(a,expected.answer);return {audit:{pass,errors:pass?[]:["prefix facts/proof/citation mismatch"]},answer:pass?frozen(a):null};}catch(e){return {audit:{pass:false,errors:[String(e)]},answer:null};}};
 return {answer,consume,audit:initial.audit};
}
