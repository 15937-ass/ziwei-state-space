import {derive,strictRecordEqual} from './answer_audit.mjs';
const R=Array.from({length:12},(_,i)=>i),M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" ");
const mod=x=>(x%12+12)%12,opp=x=>mod(x+6),four=x=>[0,4,8,6].map(d=>mod(x+d));
const copy=x=>JSON.parse(JSON.stringify(x)),uniq=x=>[...new Set(x)],sort=x=>[...x].sort(),equal=(x,y)=>strictRecordEqual(x,y);
const id=r=>JSON.stringify([r.chart,r.layer,r.period,r.site,r.name]);
const scopeKeys=["layer","period","role"];
const validSite=s=>Number.isInteger(s)&&s>=0&&s<12;
const validChart=c=>typeof c==="string"&&c.trim().length>0;
function center(inp){
 const q=inp.question;
 if(!validChart(inp.chart))return null;
 if(validSite(q.center)&&!q.layer)return q.center;
 const a=inp.anchors?.[{N:"natal",D:"decade",Y:"annual"}[q.layer]];
 if(!a||a.chart!==inp.chart||a.layer!==q.layer||a.period!==q.period||!a.source||!validSite(a.root)||!["life","finance"].includes(q.role))return null;
 return mod(a.root-(q.role==="finance"?4:0));
}
function matchingLinks(inp,site){
 return (inp.links??[]).filter(l=>l.chart===inp.chart&&l.view===site&&scopeKeys.every(k=>l[k]===inp.question[k]));
}
function usableLinks(inp,site){return matchingLinks(inp,site).filter(l=>l.source&&l.sourceSite===opp(site))}
function own(inp,site){
 const c=inp.cells[site],records=new Map(),negatives=new Map();
 if(!c||c.chart!==inp.chart||c.site!==site)return {site,occupancy:"unknown",proof:null,payload:"unknown",rows:[]};
 for(const r of c.rows??[]){
  if(r.chart!==inp.chart||r.site!==site||r.layer!=="P"||r.period!=="fixed"||!r.source||!["T","F"].includes(r.value))continue;
  const k=id(r);
  if(r.value==="F"){negatives.set(k,sort(uniq((negatives.get(k)??[]).concat(r.source))));continue;}
  const a=records.get(k)??{id:k,chart:r.chart,layer:r.layer,period:r.period,site:r.site,name:r.name,sources:[],marks:[]};
  a.sources=sort(uniq(a.sources.concat(r.source)));a.marks=uniq(a.marks.concat((r.marks??[]).map(x=>JSON.stringify(x)))).sort();records.set(k,a);
 }
 const disputes=[...records.values()].filter(r=>negatives.has(r.id)).map(r=>({id:r.id,name:r.name,site:r.site,positive:r.sources,negative:negatives.get(r.id)}));
 const rows=[...records.values()].filter(r=>!negatives.has(r.id)).sort((a,b)=>a.id.localeCompare(b.id)).map(r=>({...r,marks:r.marks.map(JSON.parse)}));
 const positive=rows.some(r=>M.includes(r.name)),anyPositiveMajor=[...records.values()].some(r=>M.includes(r.name));
 let occupancy=c.occupancySource&&["occupied","empty"].includes(c.occupancy)?c.occupancy:"unknown";
 if(anyPositiveMajor&&occupancy==="empty")occupancy="conflict";
 else if(positive)occupancy="occupied";
 return {site,occupancy,proof:occupancy==="unknown"?null:{source:c.occupancySource??"visible fixed positive major",state:occupancy},payload:c.payload==="displayed"&&!disputes.length?"displayed":"partial",rows,disputes};
}
const rawRows=inp=>Object.entries(inp.cells).filter(([k,c])=>c.chart===inp.chart&&c.site===Number(k)).flatMap(([,c])=>(c.rows??[]).filter(r=>r.chart===inp.chart&&r.site===c.site&&r.layer==="P"&&r.period==="fixed"&&["T","F"].includes(r.value)&&r.source));
function projectRow(r,viewSite,borrowed){return {...r,viewSite,borrowed}}
/** Query receives only current visible cells and declared anchors/links. No future rows, expected, or case id. */
export function borrowAnswer(inp,mode="typed"){
 const q=inp.question,c=center(inp),observed=new Set(inp.observedSites??[]),requests=[];
 const request=s=>{if(validSite(s)&&!observed.has(s))requests.push(s)};
 const out=(sites,views,claims,status,gap,more={})=>({question:q,mode,requestedCenter:c,sites,views,claims,status,gap,actions:uniq(requests),globalConclusion:"U",...more});
 if(c===null)return out([],[],[],"U","missing_scope");
 let root=c,sourceProof=null;
 if(q.goal==="origin"){
  const links=matchingLinks(inp,c),good=usableLinks(inp,c);
  if(!good.length||good.length!==links.length)return out([],[],[],"U","missing_or_conflicting_source_link");
  const a=own(inp,c),b=own(inp,opp(c));request(c);request(opp(c));
  if(a.occupancy!=="empty"||b.occupancy!=="occupied")return out([],[],[],"U","source_occupancy_not_proven");
  root=opp(c);sourceProof={view:c,origin:root,links:good,empty:a.proof,donor:b.proof};
 }
 if(mode==="move"&&q.goal!=="origin"&&own(inp,c).occupancy==="empty"&&own(inp,opp(c)).occupancy==="occupied")root=opp(c);
 const sites=four(root),physical=q.goal==="origin"||mode==="none"||mode==="move";
 const views=sites.map(s=>{
  const a=own(inp,s);request(s);
  const native=a.rows.map(r=>projectRow(r,s,false)),b=own(inp,opp(s));
  let status="not_applicable",borrowed=[],proof=null;
  if(!physical){
   if(a.occupancy==="conflict")status="conflict_local";
   else if(a.occupancy==="unknown")status="unknown_local";
   else if(a.occupancy==="empty"){
    const ls=matchingLinks(inp,s),good=usableLinks(inp,s);
    if(ls.length!==good.length)status="conflicting_link";
    else{
     request(opp(s));
     if(b.occupancy!=="occupied")status="unknown_or_conflicting_donor";
     else{
      status=b.payload==="displayed"?"displayed_borrow":"partial_borrow";
      borrowed=b.rows.map(r=>projectRow(r,s,true));
      proof={view:s,origin:opp(s),empty:a.proof,donor:b.proof,links:good,payload:b.payload,disputes:b.disputes??[]};
     }
    }
   }else if(matchingLinks(inp,s).length)status="conflicting_link";
  }
  return {site:s,occupancy:a.occupancy,nativeProof:a.proof,payload:a.payload,status,native,borrowed,proof,disputes:a.disputes??[]};
 });
 const flat=views.flatMap(v=>v.native.concat(v.borrowed));
 const unique=sort(uniq(flat.map(r=>r.id))),borrow=views.filter(v=>v.proof).map(v=>[v.site,v.proof.origin]);
 const pos=rawRows(inp),physicalNames=new Map();
 for(const r of pos.filter(r=>r.value==="T")){if(!physicalNames.has(r.name))physicalNames.set(r.name,new Set());physicalNames.get(r.name).add(r.site)}
 const contradictory=pos.filter(r=>r.value==="F"&&pos.some(t=>t.value==="T"&&id(t)===id(r)));
 const conflicts=sort(uniq([...physicalNames].filter(([,s])=>s.size>1).map(([n])=>n).concat(contradictory.map(r=>r.name))));
 const visible=(n,vs=views)=>vs.flatMap(v=>v.native.concat(v.borrowed)).filter(r=>r.name===n&&!conflicts.includes(n));
 const mayOrig=vs=>uniq(vs.flatMap(v=>[v.site,...(!physical&&v.occupancy!=="occupied"?[opp(v.site)]:[])]));
 function condition(n,vs=views){
  if(conflicts.includes(n))return {name:n,v:"C",witnesses:[],counterproof:pos.filter(r=>r.name===n)};
  const w=visible(n,vs);if(w.length)return {name:n,v:"T",witnesses:w.map(r=>({id:r.id,site:r.site,viewSite:r.viewSite,borrowed:r.borrowed}))};
  const known=physicalNames.get(n);
  return {name:n,v:known?.size===1&&!mayOrig(vs).includes([...known][0])?"F":"U",witnesses:[]};
 }
 let conditions=[],status="U",claims=[],gap="observable_or_provenance_missing";
 if(q.goal==="exam"){
  const d=derive({chart:inp.chart,anchors:inp.anchors,question:{goal:"exam",layer:q.layer,period:q.period,role:q.role},rows:pos.concat(inp.overlays??[]),borrow:inp.links??[]});
  status=d.proofs.length?"T":d.gap==="blocked_in_subset"||d.gap==="scope_inapplicable"?"F":"U";
  claims=d.proofs.map(p=>({kind:"frozen_annual_life_reason",id:p.id,evidence:p.evidence,factPeriod:p.factPeriod,appliesPeriod:p.appliesPeriod}));
  gap=d.gap;
 }else if(q.topic==="domain"){
  status=views.every(v=>v.occupancy==="occupied"&&v.status==="not_applicable"||v.occupancy==="empty"&&v.status==="displayed_borrow")?"T":"U";
  if(status==="T")claims=[{kind:"displayed_domain_only",unique}];
 }else{
  if(q.topic==="four_malefics")conditions=["火星","铃星","擎羊","陀罗"].map(n=>condition(n));
  if(q.topic==="sunbeam_chang_lu")conditions=[condition("太阳",[views[0]]),condition("天梁",[views[0]]),condition("文昌"),condition("禄存")];
  if(conditions.length){
   status=conditions.every(x=>x.v==="T")?"T":conditions.some(x=>x.v==="C")?"U":q.topic==="sunbeam_chang_lu"&&conditions.some(x=>x.v==="F")?"F":"U";
   if(status==="T")claims=[{kind:q.goal==="origin"?"physical_source_combination_only":"target_view_combination_only",topic:q.topic,center:root,viewOf:c,evidence:conditions.flatMap(x=>x.witnesses),uniqueEvidence:sort(uniq(conditions.flatMap(x=>x.witnesses.map(w=>w.id))))}];
  }
  gap=status==="T"?"bounded_structure":status==="F"?"specific_structural_condition_blocked":conditions.some(x=>x.v==="C")?"conflict":"observable_or_provenance_missing";
 }
 const overlayMap=new Map();
 for(const r of inp.overlays??[]){
  if(r.chart!==inp.chart||!validSite(r.site)||!observed.has(r.site)||!["D","Y","N"].includes(r.layer)||!r.period||!r.source||!["T","F"].includes(r.value))continue;
  const k=JSON.stringify([r.chart,r.layer,r.period,r.site,r.name,r.source,r.value]);
  if(!overlayMap.has(k))overlayMap.set(k,{...r,authorization:"observed_physical_only; no borrowed placement or inference"});
 }
 const observedOverlays=[...overlayMap.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,r])=>r);
 return out(sites,views,claims,status,gap,{viewCenter:root,sourceProof,borrow,unique,occurrences:flat.length,conditions,conflicts,observedOverlays,limit:"no natal relocation; no whole-source-domain transfer; no event result"});
}
export function makeBorrowInput(f,c){
 const b=copy(f.bases[c.base]),e=c.edit;
 for(const s of e.removeCells??[])delete b.cells[s];
 for(const s of e.unknown??[])if(b.cells[s]){b.cells[s].occupancy="unknown";delete b.cells[s].occupancySource}
 for(const [s,n] of e.omitNames??[])if(b.cells[s])b.cells[s].rows=b.cells[s].rows.filter(r=>r.name!==n);
 for(const s of e.partial??[])if(b.cells[s])b.cells[s].payload="partial";
 if(e.duplicate)for(const v of Object.values(b.cells))v.rows=v.rows.concat(copy(v.rows));
 if(e.replace0){const v=b.cells[0];v.occupancy="occupied";v.occupancySource="synthetic local positive occupancy";v.rows.push({chart:b.chart,layer:"P",period:"fixed",site:0,name:"武曲",source:"synthetic local alternative",value:"T",marks:[]})}
 if(e.noLinks)b.links=[];
 if(e.wrongLink)b.links=b.links.map(l=>({...l,sourceSite:8}));
 if(e.wrongScope)b.links=b.links.map(l=>({...l,period:"Y2"}));
 if(e.badLink)b.links.push({...e.badLink,chart:b.chart,...Object.fromEntries(scopeKeys.filter(k=>c.question[k]!==undefined).map(k=>[k,c.question[k]]))});
 return {...b,question:c.question,observedSites:c.visible};
}
function visible(b,sites){
 // Scope metadata is public. Overlays follow the same site-reveal rule.
 return {chart:b.chart,anchors:b.anchors,links:b.links,question:b.question,observedSites:sites,cells:Object.fromEntries(Object.entries(b.cells).filter(([k])=>sites.includes(Number(k)))),overlays:(b.overlays??[]).filter(r=>sites.includes(r.site))};
}
function possibleOpening(inp){
 const c=center(inp);if(c===null)return [];
 const q=inp.question;
 if(q.goal==="origin"){
  if(!usableLinks(inp,c).length||usableLinks(inp,c).length!==matchingLinks(inp,c).length)return [];
  return uniq([c,opp(c),...four(opp(c))]).filter(s=>!inp.observedSites.includes(s));
 }
 const sites=four(c),donors=sites.filter(s=>own(inp,s).occupancy!=="occupied").map(opp);
 return uniq(sites.concat(donors)).filter(s=>!inp.observedSites.includes(s));
}
function sig(x){return {sites:x.sites,borrow:x.borrow??[],status:x.status,unique:x.unique??[],placements:x.views.flatMap(v=>v.native.concat(v.borrowed).map(r=>[v.site,r.site,r.name,r.borrowed])).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),globalConclusion:x.globalConclusion}}
function traceStep(s,x){return {query:s,status:x.status,gap:x.gap,actions:x.actions,sites:x.sites,borrow:x.borrow??[],uniqueCount:x.unique?.length??0,claims:x.claims.map(c=>c.kind),globalConclusion:x.globalConclusion}}
function simulate(b,mode,budget=12){
 let sites=uniq(b.observedSites),inp=visible(b,sites),x=borrowAnswer(inp),asked=[],trace=[traceStep(null,x)];
 const opening=possibleOpening(inp);
 const fixed=mode==="full"?R.filter(s=>!sites.includes(s)):opening;
 for(let i=0;i<budget;i++){
  if(mode==="staticStop"&&!x.actions.length)break;
  const s=(mode==="adaptive"?x.actions:fixed).find(s=>!sites.includes(s));
  if(s===undefined)break;
  sites.push(s);asked.push(s);inp=visible(b,sites);x=borrowAnswer(inp);trace.push(traceStep(s,x));
 }
 return {asked,opening,trace,final:sig(x),returnedCells:asked.filter(s=>b.cells[s]).length,returnedRows:asked.reduce((n,s)=>n+(b.cells[s]?.rows?.length??0),0),calls:trace.length};
}
/** Independent projection: no use of solver own(), center(), four(), borrowAnswer(), or output. */
function reference(b){
 const q=b.question,raw=b.cells,c=q.center??((b.anchors[{N:"natal",Y:"annual",D:"decade"}[q.layer]].root-(q.role==="finance"?4:0)+12)%12);
 const opposite=s=>s<6?s+6:s-6;
 const state=s=>{
  const cell=raw[s];if(!cell||cell.chart!==b.chart||cell.site!==s)return "unknown";
  const rs=(cell.rows??[]).filter(r=>r.chart===b.chart&&r.site===s&&r.layer==="P"&&r.period==="fixed"&&r.source);
  const majors=rs.filter(r=>r.value==="T"&&M.includes(r.name));
  if(majors.length&&cell.occupancySource&&cell.occupancy==="empty")return "conflict";
  return majors.some(r=>!rs.some(n=>n.value==="F"&&n.name===r.name))?"occupied":cell.occupancySource?cell.occupancy:"unknown";
 };
 const lk=s=>(b.links??[]).filter(l=>l.chart===b.chart&&l.view===s&&l.layer===q.layer&&l.period===q.period&&l.role===q.role);
 const wrong=s=>lk(s).some(l=>!l.source||l.sourceSite!==opposite(s));
 if(q.goal==="origin"&&(!lk(c).length||wrong(c)||state(c)!=="empty"||state(opposite(c))!=="occupied"))return {sites:[],borrow:[],unique:[],placements:[]};
 const root=q.goal==="origin"?opposite(c):c;
 const sites=[root,(root+4)%12,(root+8)%12,opposite(root)],borrow=[],unique=new Set(),placements=[];
 for(const s of sites){
  const include=(p,borrowed)=>{
   const names=new Set();
   for(const r of raw[p]?.rows??[]){
    if(r.chart!==b.chart||r.site!==p||r.layer!=="P"||r.period!=="fixed"||r.value!=="T"||!r.source||names.has(r.name)||(raw[p]?.rows??[]).some(n=>n.chart===b.chart&&n.site===p&&n.layer==="P"&&n.period==="fixed"&&n.source&&n.value==="F"&&n.name===r.name))continue;
    names.add(r.name);unique.add(JSON.stringify([b.chart,"P","fixed",p,r.name]));placements.push([s,p,r.name,borrowed]);
   }
  };
  include(s,false);
  const p=opposite(s);
  if(q.goal!=="origin"&&state(s)==="empty"&&state(p)==="occupied"&&!wrong(s)){borrow.push([s,p]);include(p,true)}
 }
 return {sites,borrow,unique:[...unique].sort(),placements:placements.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))};
}
export function scoreBorrow(f){
 const checks=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(detail===undefined?{}:{detail})}),runs=[];
 const totals={typed:{correct:0,slots:0,slotCorrect:0,extra:0,missing:0},move:{correct:0,slots:0,slotCorrect:0,extra:0,missing:0},none:{correct:0,slots:0,slotCorrect:0,extra:0,missing:0}};
 const policies=Object.fromEntries(["adaptive","static","staticStop","full"].map(k=>[k,{correct:0,cost:0,rows:0,calls:0,returnedCells:0}]));
 for(const c of f.cases){
  const b=makeBorrowInput(f,c),all=visible(b,R),e=c.expected,ref=reference(all),before=JSON.stringify(b);
  const modes=Object.fromEntries(["typed","move","none"].map(mode=>[mode,borrowAnswer(all,mode)]));
  const t=modes.typed;
  const expected={sites:e.sites,borrow:e.borrow,status:e.status},actual={sites:t.sites,borrow:t.borrow??[],status:t.status};
  check(c.id+":frozen manual",equal(actual,expected)&&(e.unique===null||e.unique===(t.unique?.length??0)),{actual,expected,unique:t.unique?.length??0,expectedUnique:e.unique});
  check(c.id+":independent direct",equal(({sites:t.sites,borrow:t.borrow??[],unique:t.unique??[],placements:sig(t).placements}),ref),{actual:sig(t),reference:ref});
  check(c.id+":no event and original unchanged",JSON.stringify(b)===before&&Object.values(modes).every(x=>x.globalConclusion==="U"));
  for(const [mode,v] of Object.entries(modes)){
   const p=sig(v),a=new Set(p.placements.map(x=>JSON.stringify(x))),g=new Set(ref.placements.map(x=>JSON.stringify(x))),z=totals[mode];
   z.correct+=+(equal({sites:p.sites,borrow:p.borrow,unique:p.unique,placements:p.placements},ref)&&p.status===e.status);z.extra+=[...a].filter(k=>!g.has(k)).length;z.missing+=[...g].filter(k=>!a.has(k)).length;
   for(const s of ref.sites){z.slots++;z.slotCorrect+=+equal(p.placements.filter(x=>x[0]===s),ref.placements.filter(x=>x[0]===s))}
  }
  const sims=Object.fromEntries(Object.keys(policies).map(k=>[k,simulate(b,k)]));
  for(const [k,v] of Object.entries(sims)){const s=policies[k];s.correct+=+equal(v.final,sig(t));s.cost+=v.asked.length;s.rows+=v.returnedRows;s.calls+=v.calls;s.returnedCells+=v.returnedCells}
  check(c.id+":adaptive equivalent full",equal(sims.adaptive.final,sig(t)),{adaptive:sims.adaptive.final,full:sig(t)});
  check(c.id+":static equivalent full",equal(sims.static.final,sig(t)));
  check(c.id+":staticStop equivalent full",equal(sims.staticStop.final,sig(t)));
  runs.push({id:c.id,expected:e,reference:ref,typed:t,move:sig(modes.move),none:sig(modes.none),sims});
 }
 const get=id=>runs.find(r=>r.id===id),a=get("A_year_conditional"),o=get("A_origin_conditional"),raw=get("A_year_raw");
 check("figure five 4 malefics and E049 source dedup",get("fig").typed.status==="T"&&get("fig").typed.unique.length===13&&get("fig").typed.occurrences===17);
 check("figure local auxiliary retained",get("fig").typed.views.find(v=>v.site===0).native.some(r=>r.name==="文曲"));
 check("figure uncertain transform layer preserved",get("fig").typed.views.find(v=>v.site===4).borrowed.some(r=>r.name==="天机"&&r.marks.some(m=>m[1]==="UNSPECIFIED_SOURCE_LAYER")));
 check("duplicate physical evidence identical",equal(sig(get("fig").typed),sig(get("fig_duplicate").typed)));
 check("unknown is not empty",get("fig_no_empty").typed.views.find(v=>v.site===0).borrowed.length===0&&get("fig_no_empty").typed.status==="U");
 check("unknown donor not borrowed",get("fig_no_donor").typed.views.find(v=>v.site===0).borrowed.length===0);
 check("wrong link blocked",get("fig_wrong_link").typed.views.find(v=>v.site===0).status==="conflicting_link");
 check("A target and source distinct",a.typed.status==="F"&&o.typed.status==="T"&&raw.typed.status==="U"&&a.typed.sites.join(",")==="3,7,11,9"&&o.typed.sites.join(",")==="9,1,5,3");
 check("A source remote rows cannot appear in target",!a.typed.views.some(v=>v.native.concat(v.borrowed).some(r=>r.site===5)));
 check("direct page Hai Tianji agrees with conditional layout",get("A_year_direct_page").typed.status==="F"&&equal(sig(get("A_year_direct_page").typed),sig(a.typed)));
 check("A remote withdrawal does not change displayed target",equal(sig(a.typed).placements,sig(get("A_year_far_removed").typed).placements)&&get("A_origin_far_removed").typed.status==="U");
 check("A origin link must be scoped",["A_origin_no_link","A_origin_wrong_link","A_wrong_scope_link"].every(id=>get(id).typed.sites.length===0));
 check("withdraw then restore observed borrow",get("A_year_withdraw_empty").typed.borrow.length===0&&equal(sig(raw.typed),sig(get("A_year_restore").typed)));
 const openA=get("fig_same_open_occupied").sims,openB=get("fig_same_open_empty").sims;
 const z3=get("layout_z3").sims,z11=get("layout_z11").sims;
 const openings={figure:{sameOpening:equal(openA.adaptive.trace[0],openB.adaptive.trace[0]),occupied:openA.adaptive.asked,empty:openB.adaptive.asked,staticOccupied:openA.static.asked,staticEmpty:openB.static.asked},layouts:{sameOpening:equal(z3.adaptive.trace[0],z11.adaptive.trace[0]),z3:z3.adaptive.asked,z11:z11.adaptive.asked,staticZ3:z3.static.asked,staticZ11:z11.static.asked,stopZ3:z3.staticStop.asked,stopZ11:z11.staticStop.asked}};
 const actualOpen=id=>{const b=makeBorrowInput(f,f.cases.find(c=>c.id===id));return visible(b,b.observedSites)};
 openings.figure.sameInputs=equal(actualOpen("fig_same_open_occupied"),actualOpen("fig_same_open_empty"));
 openings.layouts.sameInputs=equal(actualOpen("layout_z3"),actualOpen("layout_z11"));
 check("same opening divergent response actions",openings.figure.sameInputs&&openings.figure.sameOpening&&!equal(openings.figure.occupied,openings.figure.empty)&&openings.layouts.sameInputs&&openings.layouts.sameOpening&&!equal(openings.layouts.z3,openings.layouts.z11),openings);
 const union=uniq(z3.adaptive.asked.concat(z11.adaptive.asked)),required=[z3.adaptive.asked,z11.adaptive.asked];let minFixed=Infinity,count=0,best=[];
 function enumerate(prefix,left){if(left.length){for(const s of left)enumerate(prefix.concat(s),left.filter(x=>x!==s));return;}count++;const cost=required.reduce((n,rs)=>n+Math.max(...rs.map(s=>prefix.indexOf(s)+1)),0);if(cost<minFixed){minFixed=cost;best=prefix;}}
 enumerate([],union);openings.layouts.bestStaticLowerBound={orders:count,minCost:minFixed,oneOrder:best,adaptiveCost:required.reduce((n,x)=>n+x.length,0),scope:"hindsight optimal common fixed permutation with early stop; required physical read sets for two displayed-domain probes only"};
 check("fixed order lower bound in two same-opening domain probes",count===720&&minFixed===11&&openings.layouts.bestStaticLowerBound.adaptiveCost===10,openings.layouts.bestStaticLowerBound);
 // Additional real interface controls (not new independent source groups).
 const b=makeBorrowInput(f,f.cases.find(c=>c.id==="fig_all")),before=borrowAnswer(visible(b,R));
 const alien=copy(b);alien.cells[0].rows.push({...alien.cells[0].rows[0],chart:"B",name:"擎羊",source:"foreign"});
 const wrongSite=copy(b);wrongSite.cells[0].rows.push({...wrongSite.cells[0].rows[0],site:6,name:"铃星",source:"wrong physical site"});
 const conflict=copy(b);conflict.cells[0].rows.push({...conflict.cells[0].rows[0],name:"武曲",source:"contradicts known empty"});
 const aliases=copy(b);aliases.cells[6].rows.push({...aliases.cells[6].rows[0],source:"same physical corroboration"});
 const neg=copy(b),negRow={...neg.cells[6].rows.find(r=>r.name==="铃星"),value:"F",source:"synthetic explicit counterproof"};neg.cells[6].rows.push(negRow);
 const contrad=borrowAnswer(visible(neg,R)),restored=copy(neg);restored.cells[6].rows=restored.cells[6].rows.filter(r=>r.source!==negRow.source);const restoration=borrowAnswer(visible(restored,R));
 const ex={foreign:sig(borrowAnswer(visible(alien,R))),wrongSite:sig(borrowAnswer(visible(wrongSite,R))),conflict:borrowAnswer(visible(conflict,R)),alias:borrowAnswer(visible(aliases,R)),contrad,restoration};
 check("explicit negative withdraws affected star only, restore reverses",contrad.status==="U"&&contrad.gap==="conflict"&&!contrad.views.find(v=>v.site===0).borrowed.some(r=>r.name==="铃星")&&contrad.views.find(v=>v.site===0).borrowed.some(r=>r.name==="擎羊")&&equal(sig(restoration),sig(before)),{negative:negRow,after:sig(contrad),restored:sig(restoration)});
 const refNeg=reference(visible(neg,R));check("independent negative projection",equal({sites:contrad.sites,borrow:contrad.borrow,unique:contrad.unique,placements:sig(contrad).placements},refNeg));
 check("foreign and wrong physical rows ignored",equal(ex.foreign,sig(before))&&equal(ex.wrongSite,sig(before)));
 check("occupancy contradiction blocks borrowed group",ex.conflict.views.find(v=>v.site===0).status==="conflict_local"&&!ex.conflict.views.find(v=>v.site===0).borrowed.length&&ex.conflict.status==="U");
 check("same physical corroboration not extra star",equal(sig(ex.alias),sig(before))&&ex.alias.views.find(v=>v.site===0).borrowed.some(r=>r.sources.includes("same physical corroboration")));
 // Explicit old E140 bounded source reasoning retained; annual target is not fed as source-centred local_combo.
 const ab=makeBorrowInput(f,f.cases.find(c=>c.id==="A_origin_raw")),rr=rawRows(ab);
 const old=derive({chart:ab.chart,anchors:ab.anchors,rows:rr,borrow:ab.links,question:{goal:"local_combo",combo:"ylcl",role:"finance",layer:"Y",period:"Y1"}});
 check("E140 original source combo preserved",equal(old.ids,["Y_CL_STRUCTURE"])&&get("A_origin_raw").typed.status==="T"&&get("A_year_raw").typed.status==="U",old.ids);
 const ob=makeBorrowInput(f,f.cases.find(c=>c.id==="A_year_direct_page")),oo=borrowAnswer(visible(ob,R)),overlay=copy(ob);
 overlay.overlays.push({chart:ob.chart,layer:"Y",period:"Y1",site:9,name:"文曲",source:"conditional E119 same-name layer control",value:"T"});
 const ox=borrowAnswer(visible(overlay,R));
 check("fixed and year same-name sources not collapsed or projected",equal(sig(oo),sig(ox))&&ox.observedOverlays.some(r=>r.name==="文曲"&&r.layer==="Y"&&r.site===9)&&ox.views.some(v=>v.borrowed.some(r=>r.name==="文曲"&&r.layer==="P"&&r.site===9))&&ox.views.every(v=>v.native.concat(v.borrowed).every(r=>r.layer==="P"))&&oo.observedOverlays.some(r=>r.name==="文曲化忌"&&r.layer==="Y"&&r.period==="Y1"&&r.site===9)&&oo.observedOverlays.some(r=>r.name==="流昌"&&r.layer==="Y"&&r.site===9));
 const multi=copy(b);multi.cells[8].rows.push({...multi.cells[6].rows.find(r=>r.name==="铃星"),site:8,source:"synthetic conflicting physical position"});
 const mx=borrowAnswer(visible(multi,R));check("conflicting physical identity cannot support four-malefic condition",mx.status==="U"&&mx.conflicts.includes("铃星")&&mx.conditions.find(c=>c.name==="铃星").v==="C");
 return {experiment:"E141",input_commit:f.input_commit,summary:{cases:runs.length,totals,policies,checks:checks.length,passed:checks.filter(x=>x.pass).length},runs,openings,checks,extra:{foreign:ex.foreign,wrongSite:ex.wrongSite,conflict:sig(ex.conflict),alias:sig(ex.alias),oldSourceIds:old.ids,overlay:{raw:oo.observedOverlays,synthetic:ox.observedOverlays},multiSiteConflict:{status:mx.status,conflicts:mx.conflicts,conditions:mx.conditions},negative:{input:negRow,after:sig(ex.contrad),gap:ex.contrad.gap,conditions:ex.contrad.conditions,restored:sig(ex.restoration)}},decision:"scope-specific projection and simple conditional queries; no general semantic transfer or expert ordering; all source variants retained"};
}
