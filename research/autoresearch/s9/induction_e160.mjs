// E160: scoped induction candidates, not a general semantic induction law.
import {scopedBorrow,consumeScoped} from './scoped_borrow.mjs';
import {borrowAnswer} from './borrow_scope.mjs';
import {openPositionCompatibility} from './position_compatibility_e153.mjs';
import {strictRecordEqual as eq} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),R=Array.from({length:12},(_,j)=>j),B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",K=["禄","权","科","忌"],M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),mod=x=>(x%12+12)%12,area=x=>[x,mod(x+4),mod(x+8),mod(x+6)],offset={life:0,career:4,finance:8},valid=x=>typeof x==="string"&&x.trim().length>0,site=x=>R.includes(x);
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,key=x=>JSON.stringify(canon(x)),same=(a,b)=>key(a)===key(b);
const uniq=a=>[...new Map(a.map(x=>[key(x),x])).values()];
const id=r=>JSON.stringify([r.chart,"P","fixed",r.site,r.name]);
const relation=(a,b)=>a===b?"same":mod(a-b)===6?"opposite":[4,8].includes(mod(a-b))?"trine":null;
const stemAt=(n,s)=>S[(2*(S.indexOf(n)%5)+2+mod(s-2))%10];
const tableMaps=p=>R.map(z=>Object.fromEntries(p.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)]))));
const formulaMaps=()=>R.map(z=>Object.fromEntries(M.map((n,j)=>[n,j<6?mod(z+[0,-1,-3,-4,-5,-8][j]):mod(4-z+[0,1,2,3,4,5,6,10][j-6])])));
const rows=(i)=>uniq((i.physical??[]).filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&M.includes(r.name)&&site(r.site)&&valid(r.source)&&["T","F"].includes(r.value)));
const groups=(m,s)=>M.filter(n=>m[n]===s).sort();
function scope(i,q){
 const a=i.anchors?.[q.layer],n=i.anchors?.N;
 const ok=(a,l)=>a&&a.chart===i.chart&&a.layer===l&&valid(a.period)&&valid(a.source)&&site(a.root)&&(a.stem==null||S.includes(a.stem)&&a.stem.length===1);
 if(!["N","D"].includes(q.layer)||!Object.hasOwn(offset,q.role)||!ok(n,"N")||!ok(a,q.layer)||a.period!==q.period)return null;
 if(q.layer==="D"&&(!n.stem||!a.stem||a.stem!==stemAt(n.stem,a.root)||a.period===n.period))return null;
 return {center:mod(a.root+offset[q.role]),anchors:q.layer==="N"?[n]:[n,a]};
}
function geometry(i,p){
 const raw=rows(i),tm=tableMaps(p),fm=formulaMaps(),fits=m=>raw.every(r=>(m[r.name]===r.site)===(r.value==="T")),zs=R.filter(z=>fits(tm[z])),rs=R.filter(z=>fits(fm[z]));
 if(!same(zs,rs)||!tm.every((m,j)=>same(m,fm[j])))throw Error("independent layout mismatch");
 return {raw,zs,maps:tm};
}
function materialize(i,g,opts){
 const cells={},physical=[],origins={};
 for(const s of R){
  const raw=g.raw.filter(r=>r.site===s),derived=opts.layout&&g.zs.length&&g.zs.every(z=>same(groups(g.maps[z],s),groups(g.maps[g.zs[0]],s)))?groups(g.maps[g.zs[0]],s):null;
  const pos=raw.filter(r=>r.value==="T"),permitEmpty=!(opts.hideEmpty??[]).includes(s);
  const occupancy=pos.length?"occupied":derived?.length?"occupied":derived!==null&&permitEmpty?"empty":"unknown";
  const extra=(derived??[]).filter(n=>!pos.some(r=>r.name===n)).map(n=>({chart:i.chart,layer:"P",period:"fixed",site:s,name:n,value:"T",source:"authorized E047 geometry"}));
  for(const r of pos.concat(extra)){physical.push(r);origins[id(r)]=pos.some(x=>id(x)===id(r))?"text_position":"authorized_layout";}
  cells[s]={chart:i.chart,site:s,occupancy,payload:"partial",...(occupancy!=="unknown"?{occupancySource:pos.length?"scoped positive major":"authorized E047 geometry"}:{}),rows:raw.concat(extra)};
 }
 return {cells,physical:uniq(physical.concat(g.raw.filter(r=>r.value==="F"))),origins};
}
function view(i,center,cells,mode){
 // E141/E145 center-only domain API. Scope and palace role are validated before this call.
 const b={chart:i.chart,question:{goal:"target",topic:"domain",center},observedSites:R,cells,anchors:{},links:[],overlays:[]};
 if(mode==="typed"){const r=scopedBorrow(b),c=consumeScoped(b,r);if(!c.audit.pass)throw Error("E145 "+JSON.stringify(c.audit));return r.answer;}
 return borrowAnswer(b,mode);
}
function directViews(i,center,cells,mode){
 let c=center;if(mode==="move"&&cells[c].occupancy==="empty"&&cells[mod(c+6)].occupancy==="occupied")c=mod(c+6);
 return area(c).flatMap(s=>{
  const local=cells[s],sites=[s];if(mode==="typed"&&local.occupancy==="empty"&&cells[mod(s+6)].occupancy==="occupied")sites.push(mod(s+6));
  return sites.flatMap(p=>uniq(cells[p].rows.filter(r=>r.value==="T"&&!cells[p].rows.some(t=>t.name===r.name&&t.value==="F")).map(r=>[id(r),s,p,p!==s])));
 });
}
const sorted=a=>a.slice().sort((x,y)=>key(x).localeCompare(key(y)));
function marks(i,anchors,m,t,opts){
 const out=[];
 for(const a of anchors){
  if(!a.stem)continue;
  const req=t.rows[S.indexOf(a.stem)].map((carrier,j)=>({carrier,kind:K[j],binding:a,source:"caller table predicate"}));
  const permission=(opts.hideMarks??[]).includes(a.layer)?"observed":"table";
  const actualRows=(i.overlays??[]).filter(r=>r.chart===i.chart&&r.layer===a.layer&&r.period===a.period&&valid(r.source));
  const input={chart:i.chart,anchors:[a],physical:m.physical,rows:actualRows,requirements:req};
  const z=openPositionCompatibility(input,{...t,version:'E051/初39'},permission),c=z.consume(z.answer);if(!c.audit.pass)throw Error("E153 "+JSON.stringify(c.audit));
  for(const f of c.answer.positionFacts){
   const s=f.physical.knownSite,physicalId=s===null?null:JSON.stringify([i.chart,"P","fixed",s,f.carrier]);
   out.push({id:JSON.stringify([i.chart,a.layer,a.period,f.carrier,f.kind]),layer:a.layer,period:a.period,carrier:f.carrier,kind:f.kind,state:f.state,site:s,physicalId,basis:f.basis,physicalBasis:m.origins[physicalId]??null,anchor:a,rows:f.localRows,tableState:f.tableState,permission});
  }
 }
 return out;
}
function pair(ms,display,mode){
 const by=new Map();for(const r of display){const l=by.get(r.id)??[];l.push(r);by.set(r.id,l);}
 const pairs=[];
 for(const n of ms.filter(x=>x.layer==="N"&&x.state==="T"))for(const d of ms.filter(x=>x.layer==="D"&&x.state==="T")){
  if(mode==="current")continue;
  if(mode==="same"&&(n.physicalId!==d.physicalId||n.kind!==d.kind))continue;
  const paths=[];
  if(mode==="inherit")paths.push({relation:"unconditional",nView:null,dView:null,nBorrow:null,dBorrow:null});
  else for(const a of by.get(n.physicalId)??[])for(const b of by.get(d.physicalId)??[]){const rel=relation(a.viewSite,b.viewSite);if(rel)paths.push({relation:rel,nView:a.viewSite,dView:b.viewSite,nBorrow:a.borrowed,dBorrow:b.borrowed});}
  if(paths.length)pairs.push({n:n.id,d:d.id,nPhysical:n.physicalId,dPhysical:d.physicalId,nCarrier:n.carrier,dCarrier:d.carrier,nKind:n.kind,dKind:d.kind,nSite:n.site,dSite:d.site,physicalRelation:relation(n.site,d.site),paths:sorted(uniq(paths)),semanticPermission:"U"});
 }
 return sorted(pairs);
}
export function solveInduction(i,q,p,t,options={}){
 const opts={layout:true,hideEmpty:[],hideMarks:[],...options},ctx=scope(i,q);
 if(!ctx)return {gate:"U",reason:"scope",question:q,semanticPermission:"U",event:"U",policies:{}};
 const g=geometry(i,p);if(!g.zs.length)return {gate:"C",reason:"zero_layout",question:q,candidates:[],semanticPermission:"U",event:"U",policies:{}};
 const m=materialize(i,g,opts),ms=marks(i,ctx.anchors,m,t,opts);
 const policies={};
 for(const [name,mode] of [["current","none"],["physical","none"],["same","typed"],["typed","typed"],["inherit","typed"],["move","move"]]){
  const a=view(i,ctx.center,m.cells,mode),rs=a.views.flatMap(v=>v.native.concat(v.borrowed)),got=sorted(rs.map(r=>[r.id,r.viewSite,r.site,r.borrowed])),expected=sorted(directViews(i,ctx.center,m.cells,mode));
  if(!same(got,expected))throw Error("independent per-palace view mismatch "+name);
  const visible=new Set(rs.map(r=>r.id)),facts=ms.filter(x=>x.state==="T"&&visible.has(x.physicalId)&&(name!=="current"||x.layer===q.layer));
  policies[name]={center:a.viewCenter,sites:a.sites,borrow:a.borrow,views:a.views.map(v=>({site:v.site,occupancy:v.occupancy,status:v.status,source:v.proof??null,physical:v.native.concat(v.borrowed).map(r=>({id:r.id,name:r.name,site:r.site,viewSite:r.viewSite,borrowed:r.borrowed,basis:m.origins[r.id]}))})),facts:facts.map(x=>x.id),factEvidence:facts.map(x=>({id:x.id,factLayer:x.layer,factPeriod:x.period,appliesLayer:q.layer,appliesPeriod:q.period,role:q.role,physicalId:x.physicalId,paths:rs.filter(r=>r.id===x.physicalId).map(r=>({viewSite:r.viewSite,physicalSite:r.site,borrowed:r.borrowed})),basis:x.basis,physicalBasis:x.physicalBasis})),pairs:q.layer==="N"?[]:pair(ms,rs,name).map(r=>({...r,appliesLayer:q.layer,appliesPeriod:q.period,role:q.role,center:ctx.center})),wholeGroup:"U"};
 }
 const missing=ms.filter(x=>x.state!=="T").map(x=>({id:x.id,state:x.state}));
 return {gate:"OK",question:q,center:ctx.center,candidates:g.zs,marks:ms,policies,missing,semanticPermission:"U",event:"U",next:"verify complete donor groups and author-specific semantic permission; no numerical strength"};
}
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function openInduction(i,q,p,t,opts={}){
 const x=freeze(cp({i,q,p,t,opts})),calc=()=>solveInduction(x.i,x.q,x.p,x.t,x.opts),answer=calc();
 return {answer,consume:a=>{try{const v=cp(a),pass=eq(v,calc())&&v.event==="U"&&v.semanticPermission==="U"&&Object.values(v.policies).every(p=>p.wholeGroup==="U"&&p.pairs.every(r=>r.semanticPermission==="U"));return {pass,answer:pass?freeze(v):null};}catch(e){return {pass:false,answer:null,error:String(e)};}}};
}
// Inputs omit the author's evaluation and the identity of the target induction pair.
// Source receipts in the report, separate from this solver input.
export function fixtures(){
 const make=(chart,n,d,ns,ds,observed)=>({chart,anchors:{N:{chart,layer:"N",period:"N1",root:n,stem:ns,source:"anchor1"},D:{chart,layer:"D",period:"D1",root:d,stem:ds,source:"anchor2"}},physical:observed.flatMap(([s,names],j)=>names.map(name=>({chart,layer:"P",period:"fixed",site:s,name,value:"T",source:"position"+(j+1)}))),overlays:[]});
 return [make("A",6,8,"丙","丙",[[6,["天同","太阴"]],[8,["太阳","巨门"]],[10,["天机","天梁"]]]),make("B",7,9,"庚","乙",[[7,["太阳","太阴"]],[9,["天机","巨门"]]])];
}
const select=(a,policy,n,d,nk,dk)=>a.policies[policy]?.pairs.find(x=>x.nCarrier===n&&x.dCarrier===d&&x.nKind===nk&&x.dKind===dk);
export function experiment(p,t){
 const inputs=fixtures(),runs=[],checks=[],control=[],faults=[];
 const check=(name,pass,detail)=>checks.push({name,pass:!!pass,...(!pass?{detail}: {})});
 const call=(i,q,opts={},label="")=>{const z=openInduction(i,q,p,t,opts),a=z.answer,c=z.consume(a);check("consume "+label,c.pass,c);return a;};
 for(const i of inputs){
  for(const layer of ["N","D"])for(const role of ["life","career","finance"]){const q={layer,period:i.anchors[layer].period,role};const a=call(i,q,{},i.chart+":"+layer+":"+role);runs.push({chart:i.chart,q,answer:a});
   check("scope "+i.chart+layer+role,a.center===mod(i.anchors[layer].root+offset[role])&&a.event==="U"&&a.semanticPermission==="U"&&(layer!=="N"||a.marks.every(x=>x.layer==="N")&&Object.values(a.policies).every(x=>!x.pairs.length)),a);
   check("pair identity uniqueness "+i.chart+layer+role,Object.values(a.policies).every(x=>new Set(x.pairs.map(r=>r.n+"|"+r.d)).size===x.pairs.length),a);
  }
 }
 // These source-side targets are evaluated only after solving, never sent into solveInduction.
 const a=runs.find(x=>x.chart==="A"&&x.q.layer==="D"&&x.q.role==="life").answer,b=runs.find(x=>x.chart==="B"&&x.q.layer==="D"&&x.q.role==="life").answer;
 const al=select(a,"typed","天同","天同","禄","禄"),aq=select(a,"typed","天机","天机","权","权"),bl=select(b,"typed","太阳","天机","禄","禄");
 check("A dual lu at borrowed career",!!al&&al.nPhysical===al.dPhysical&&al.paths.some(x=>x.nView===0&&x.dView===0&&x.nBorrow&&x.dBorrow),al);
 check("A dual quan at borrowed finance",!!aq&&aq.paths.some(x=>x.nView===4&&x.dView===4),aq);
 check("B inter-star lu via borrowed career",!!bl&&bl.physicalRelation===null&&bl.paths.some(x=>x.nView===1&&x.dView===9&&x.nBorrow&&x.relation==="trine"),bl);
 check("B physical and same-star fail",!select(b,"physical","太阳","天机","禄","禄")&&!select(b,"same","太阳","天机","禄","禄"),b);
 check("B D yin ji independently present",b.marks.some(x=>x.layer==="D"&&x.carrier==="太阴"&&x.kind==="忌"&&x.state==="T"&&x.site===7&&b.policies.typed.factEvidence.some(f=>f.id===x.id&&f.paths.some(p=>p.viewSite===1&&p.physicalSite===7&&p.borrowed))),b.marks);
 check("A two temporal marks one physical carrier",["天同","天机"].every(n=>{const m=a.marks.filter(x=>x.carrier===n&&x.state==="T");return m.length===2&&new Set(m.map(x=>x.id)).size===2&&new Set(m.map(x=>x.physicalId)).size===1;}),a.marks);
 for(const r of runs){const q=r.q,v=r.answer;check("fact and pair scope "+r.chart+q.layer+q.role,Object.values(v.policies).every(x=>[...x.factEvidence,...x.pairs].every(f=>f.appliesLayer===q.layer&&f.appliesPeriod===q.period&&f.role===q.role)),v);}
 for(const i of inputs){const r=runs.find(x=>x.chart===i.chart&&x.q.layer==="D"&&x.q.role==="career").answer;
   const f=runs.find(x=>x.chart===i.chart&&x.q.layer==="D"&&x.q.role==="finance").answer;
   check("valid role replacement is not identity "+i.chart,r.center!==f.center&&r.policies.typed.sites[0]===r.center&&f.policies.typed.sites[0]===f.center&&r.policies.typed.factEvidence.every(x=>x.role==="career")&&f.policies.typed.factEvidence.every(x=>x.role==="finance"),{career:r.center,finance:f.center});
 }
 faults.push({type:"structural baseline counterexample",case:"B",physical:select(b,"physical","太阳","天机","禄","禄")??null,borrowed:bl,semanticPermission:"U"});
 for(const i of inputs){
  const q={layer:"D",period:"D1",role:"life"},full=i.chart==="A"?a:b,targets=i.chart==="A"?[["天同","天同","禄","禄"],["天机","天机","权","权"]]:[["太阳","天机","禄","禄"]],empties=i.chart==="A"?[0,4]:[1];
  const before=targets.map(v=>select(full,"typed",...v));
  for(const [j,s] of empties.entries()){
   const z=call(i,q,{hideEmpty:[s]},i.chart+" hide empty "+s),after=targets.map(v=>!!select(z,"typed",...v));
   check("withheld empty proof "+i.chart+s,after.every((v,k)=>v===(k!==j))&&z.marks.every(m=>full.marks.some(n=>same(m,n))),after);
   control.push({chart:i.chart,type:"hideEmpty",site:s,after,marks:z.marks.map(m=>[m.id,m.state]),borrow:z.policies.typed.borrow});
  }
  for(const l of ["N","D"]){const z=call(i,q,{hideMarks:[l]},i.chart+" hide marks "+l),keep=z.marks.filter(m=>m.layer!==l);
   check("one-layer mark withdrawal "+i.chart+l,!z.policies.typed.pairs.length&&keep.every(m=>full.marks.some(n=>same(m,n)))&&z.marks.filter(m=>m.layer===l).every(m=>m.state!=="T"),z);
   control.push({chart:i.chart,type:"hideMarks",layer:l,marks:z.marks.map(m=>[m.id,m.state]),pairs:z.policies.typed.pairs.length});
  }
  const no=call(i,q,{layout:false},i.chart+" text only");
  check("no inferred empty "+i.chart,targets.every(v=>!select(no,"typed",...v)),no);
  control.push({chart:i.chart,type:"noLayoutPermission",borrow:no.policies.typed.borrow,pairs:no.policies.typed.pairs});
  const wrong=call(i,{...q,period:"D2"},{},i.chart+" wrong period"),wrongRole=call(i,{...q,role:"unknown"},{},i.chart+" wrong role"),single=call({...i,anchors:{N:i.anchors.N}},q,{},i.chart+" unreleased D");
  check("reject wrong scope "+i.chart,[wrong,wrongRole,single].every(z=>z.gate==="U"&&!Object.keys(z.policies).length),[wrong,wrongRole,single]);
  const m=full.marks.find(x=>x.layer==="D"&&x.kind==="禄"),row={chart:i.chart,layer:"D",period:"D1",carrier:m.carrier,kind:m.kind,site:m.site,value:"F",source:"synthetic local counterproof"};
  for(const [label,r,expect] of [["wrong period",{...row,period:"D2"},true],["foreign chart",{...row,chart:"foreign"},true],["other site",{...row,site:mod(row.site+2)},true],["same site",row,false]]){
   const z=call({...i,overlays:[r]},q,{},i.chart+" "+label),is=targets.map(v=>!!select(z,"typed",...v));
   check("scoped negative "+i.chart+label,is[0]===expect&&(expect||z.marks.find(x=>x.id===m.id).state==="C")&&(i.chart!=="A"||is[1]),{is,marks:z.marks});
   control.push({chart:i.chart,type:label,after:is,mark:z.marks.find(x=>x.id===m.id)});
  }
  const dup=call({...i,physical:i.physical.concat(cp(i.physical)).reverse()},q,{},i.chart+" duplicate");
  check("duplicate reorder "+i.chart,same(dup.policies.typed.pairs,full.policies.typed.pairs),dup);
  const conflict=call({...i,physical:[...i.physical,{...i.physical[0],value:"F",source:"same-site conflict"}]},q,{},i.chart+" global layout conflict");
  check("global gate "+i.chart,conflict.gate==="C"&&!Object.keys(conflict.policies).length,conflict);
  const permit=call({...i,overlays:[{...row,value:"T",source:"synthetic explicit mark observation"}]},q,{hideMarks:["D"]},i.chart+" explicit mark");
  const chosen=permit.marks.find(x=>x.id===m.id);
  check("observed mark restores only specified authority "+i.chart,chosen.state==="T"&&chosen.basis==="observed"&&permit.marks.filter(x=>x.layer==="D"&&x.id!==m.id).every(x=>x.state!=="T")&&!!select(permit,"typed",...targets[0]),permit.marks);
  control.push({chart:i.chart,type:"observedMarkRestore",mark:chosen,otherD:permit.marks.filter(x=>x.layer==="D"&&x.id!==m.id).map(x=>[x.id,x.state])});
  const restore=call(i,q,{},i.chart+" restored");
  check("restore "+i.chart,same(restore,full),restore);
  const s=openInduction(i,q,p,t),attacks=[x=>x.semanticPermission="T",x=>x.event="T",x=>x.policies.typed.wholeGroup="T",x=>x.policies.typed.pairs[0].nPhysical="fake",x=>x.policies.typed.pairs[0].semanticPermission="T",x=>x.policies.typed.center=mod(x.center+6)];
  for(const [k,mut] of attacks.entries()){const z=cp(s.answer);mut(z);check("consumer attack "+i.chart+k,!s.consume(z).pass,z);}
 }
 const move=runs.filter(x=>x.q.layer==="D"&&x.q.role!=="life").map(x=>({chart:x.chart,role:x.q.role,typed:x.answer.policies.typed.center,move:x.answer.policies.move.center}));
 check("move changes role center",move.some(x=>x.typed!==x.move),move);
 return {summary:{sourceGroups:1,examples:2,queries:runs.length,checks:checks.length,passed:checks.filter(x=>x.pass).length,controlCount:control.length},inputs,runs,checks,control,faults,move};
}
