// E161: a geometry candidate is not authority to transport a source clause.
import {openLimitYear,palaceStem} from './limit_year_e156.mjs';
import {scopedBorrow,consumeScoped} from './scoped_borrow.mjs';
import {openPositionCompatibility} from './position_compatibility_e153.mjs';
const B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",K=["禄","权","科","忌"],M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),CQ=["文昌","文曲"],LU=[2,3,5,6,5,6,8,9,11,0],R=Array.from({length:12},(_,i)=>i),AK={N:"natal",D:"decade",Y:"annual"},L=["N","D","Y"];
const cp=x=>JSON.parse(JSON.stringify(x)),mod=x=>(x%12+12)%12,good=x=>typeof x==="string"&&!!x.trim(),area=c=>[c,mod(c+4),mod(c+6),mod(c+8)],rel=(a,b)=>a===b?"same":mod(a-b)===6?"opposite":[4,8].includes(mod(a-b))?"trine":null;
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
export const key=x=>JSON.stringify(canon(x));
const eq=(a,b)=>key(a)===key(b),uniq=a=>[...new Map(a.map(x=>[key(x),x])).values()],sort=a=>a.slice().sort((x,y)=>key(x).localeCompare(key(y)));
const physicalId=(chart,n,s)=>JSON.stringify([chart,"P","fixed",s,n]);
const markId=(a,n,k)=>JSON.stringify([a.chart,a.layer,a.period,n,k]);
const periodValid=a=>a&&L.includes(a.layer)&&good(a.period)&&good(a.source)&&R.includes(a.root)&&S.includes(a.stem)&&a.stem.length===1;
const cyc=a=>Number.isInteger(a.cycle)&&a.cycle>=0&&a.cycle<60&&a.stem===S[a.cycle%10]&&a.branch===B[a.cycle%12];
function isolate(raw){
 const q=raw.question,rank=L.indexOf(q.layer),anchors={};
 for(const l of L.slice(0,rank+1)){const a=raw.anchors?.[AK[l]];if(a)anchors[AK[l]]=cp(a);}
 const rows=sort(uniq((raw.rows??[]).filter(r=>r.chart===raw.chart&&good(r.source)&&good(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)&&(r.layer==="P"&&r.period==="fixed"||anchors[AK[r.layer]]?.period===r.period&&L.indexOf(r.layer)>=0)).map(r=>Object.fromEntries(["chart","layer","period","name","site","value","source"].map(k=>[k,r[k]])))));
 return {chart:raw.chart,question:cp(q),anchors,rows,empty:sort(uniq((raw.empty??[]).filter(r=>r.chart===raw.chart&&R.includes(r.site)&&good(r.source)&&["T","F"].includes(r.value)))),borrow:sort(uniq((raw.borrow??[]).filter(r=>r.chart===raw.chart&&r.layer===q.layer&&r.period===q.period&&r.role===q.role&&good(r.source))))};
}
function worlds(p,physical){
 const maps=R.map(z=>Object.fromEntries(p.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)]))));
 const fit=m=>physical.filter(r=>M.includes(r.name)).every(r=>(m[r.name]===r.site)===(r.value==="T"));
 return {maps,zs:R.filter(z=>fit(maps[z]))};
}
function borrowViews(i,physical,w,c){
 const cells={};for(const s of R){
  const rows=physical.filter(r=>r.site===s),major=rows.some(r=>M.includes(r.name)&&r.value==="T"),e=i.empty.filter(r=>r.site===s),empty=e.some(r=>r.value==="T")&&!e.some(r=>r.value==="F")&&w.zs.every(z=>!Object.values(w.maps[z]).includes(s));
  const occupancy=major?"occupied":empty?"empty":"unknown";
  cells[s]={chart:i.chart,site:s,occupancy,payload:"partial",...(occupancy==="unknown"?{}:{occupancySource:major?"positive major":e.find(r=>r.value==="T").source}),rows};
 }
 const b={chart:i.chart,anchors:{},links:[],question:{goal:"target",topic:"domain",center:c},observedSites:R,cells,overlays:[]};
 const z=scopedBorrow(b),audit=consumeScoped(b,z).audit;if(!audit.pass)throw Error("borrow audit "+key(audit));
 const a=z.answer,views=a.views.flatMap(v=>v.native.concat(v.borrowed)).map(r=>({id:r.id,site:r.site,view:r.viewSite,name:r.name,borrowed:r.borrowed,sources:r.sources}));
 // Independent per-cell reference, using observed occupancy, not global geometry to fabricate a donor.
 const direct=area(c).flatMap(v=>[v,...(cells[v].occupancy==="empty"&&cells[mod(v+6)].occupancy==="occupied"?[mod(v+6)]:[])].flatMap(s=>uniq(cells[s].rows.filter(r=>r.value==="T"&&!cells[s].rows.some(x=>x.name===r.name&&x.value==="F")).map(r=>[physicalId(i.chart,r.name,s),s,v,s!==v]))));
 if(!eq(sort(views.map(r=>[r.id,r.site,r.view,r.borrowed])),sort(direct)))throw Error("independent view mismatch");
 return {views,borrow:a.borrow,domain:a.sites,wholeGroup:"U"};
}
function marks(i,physical,t,permission){
 const result=[];
 for(const a of Object.values(i.anchors)){
  const req=t.rows[S.indexOf(a.stem)].map((n,j)=>({carrier:n,kind:K[j],binding:a,source:"table query"}));
  const rows=i.rows.filter(r=>r.layer===a.layer&&r.period===a.period&&/化[禄权科忌]$/.test(r.name)).map(r=>({...r,carrier:r.name.slice(0,-2),kind:r.name.slice(-1)}));
  const x=openPositionCompatibility({chart:i.chart,anchors:[a],physical,rows,requirements:req},{...t,version:"E051/初39"},permission),c=x.consume(x.answer);if(!c.audit.pass)throw Error("position audit");
  for(const f of c.answer.positionFacts){const n=f.carrier,s=f.physical.knownSite;result.push({id:markId(a,n,f.kind),layer:a.layer,period:a.period,carrier:n,kind:f.kind,state:f.state,site:s,physicalId:s===null?null:physicalId(i.chart,n,s),basis:f.basis,rows:f.localRows,tableState:f.tableState});}
 }
 return result;
}
export function evaluate(raw,p,t,hourPermission="observed",markPermission="observed"){
 const i=isolate(raw),q=i.question,n=i.anchors.natal,a=i.anchors[AK[q.layer]];
 const oldSession=openLimitYear(i,hourPermission,t,p),old=oldSession.answer;if(!oldSession.consume(old).audit.pass)throw Error("E156 audit");
 const aa=Object.entries(i.anchors),scopeErrors=aa.flatMap(([k,a])=>!periodValid(a)||a.chart!==i.chart||AK[a.layer]!==k||a.layer==="N"&&!cyc(a)||a.layer==="Y"&&(!cyc(a)||a.root!==a.cycle%12)||a.layer==="D"&&n&&periodValid(n)&&a.stem!==palaceStem(n.stem,a.root)?[k+":invalid chart/layer/epoch"]:[]);
 if(new Set(aa.map(([,a])=>a.period)).size!==aa.length)scopeErrors.push("period identifiers collide across released layers");
 const invalid=scopeErrors.length>0;
 const claimIds=old.claims.map(c=>c.id).sort(),legacy=old.paths.find(x=>x.id==="UPPER_INHERITANCE")??null;
 if(old.gate!=="OK"||invalid)return {gate:invalid?"C":old.gate,oldGate:old.gate,claimIds:[],oldClaimIds:claimIds,legacy,semanticPermission:"U",event:"U",participation:"B",paths:[],marks:[],next:[],scopeErrors,localClaimIds:claimIds};
 const phys=i.rows.filter(r=>r.layer==="P"),w=worlds(p,phys);if(!w.zs.length||!eq(w.zs,old.geometry.layouts))throw Error("layout disagreement");
 const m=marks(i,phys,t,markPermission),v=borrowViews(i,phys,w,a.root),source=m.find(x=>x.layer==="N"&&x.carrier==="太阳"&&x.kind==="科")??null;
 const sourcePattern=m.filter(x=>x.layer==="N"),sourceFull=source&&sourcePattern.length===4&&sourcePattern.every(x=>x.state==="T"),target=q.layer!=="N"&&(old.geometry.native==="T"||old.geometry.borrowed==="T"),paths=[];
 if(source?.state==="T"&&q.layer!=="N")for(const d of m.filter(x=>x.layer!=="N"&&x.state==="T")){
  const matches=[];for(const u of v.views.filter(r=>r.id===source.physicalId))for(const b of v.views.filter(r=>r.id===d.physicalId)){const r=rel(u.view,b.view);if(r)matches.push({nView:u.view,dView:b.view,nBorrow:u.borrowed,dBorrow:b.borrowed,relation:r});}
  if(matches.length)paths.push({n:source.id,d:d.id,factLayer:"N",factPeriod:n.period,triggerLayer:d.layer,triggerPeriod:d.period,appliesLayer:q.layer,appliesPeriod:q.period,role:q.role,nCarrier:source.carrier,dCarrier:d.carrier,nKind:source.kind,dKind:d.kind,nSite:source.site,dSite:d.site,physicalRelation:rel(source.site,d.site),sameStar:source.physicalId===d.physicalId,sameKind:source.kind===d.kind,paths:sort(uniq(matches)),semanticPermission:"U"});
 }
 const sortedPaths=sort(paths),currentPaths=sortedPaths.filter(x=>x.triggerLayer===q.layer);
 const participation=q.layer==="N"?"X":!target?"U":source?.state==="C"?"C":source?.state==="T"&&sortedPaths.length?"T":"U";
 const currentOnly=claimIds,automatic=sourceFull&&target?[...claimIds,"AUTO_UPPER_UNLICENSED"]:claimIds;
 const pending=[];if(q.layer!=="N"){
  if(!target)pending.push("target palace native/borrow proof");
  if(source?.state!=="T")pending.push("natal solar Ke observation or authorized derivation");
  if(source?.state==="T"&&!sourceFull)pending.push("natal companion marks");
  if(!sortedPaths.length)pending.push("scoped current/decade mark witness");
  pending.push("source-specific transfer permission for upper213–214");
 }
 if(old.hour?.chang==="U"||old.hour?.qu==="U")pending.push("shared hour / Chang Qu visible evidence");
 return {gate:"OK",oldGate:old.gate,claimIds,oldClaimIds:claimIds,legacy,source:source??null,sourceFull:!!sourceFull,marks:m,participation,currentParticipation:target&&source?.state==="T"&&currentPaths.length?"T":"U",paths:sortedPaths,views:v,geometry:old.geometry,hour:old.hour,policies:{currentOnly,automatic,conditional:claimIds},semanticPermission:"U",event:"U",next:pending,stop:pending.length?"bounded facts; unresolved text or evidence":"bounded"};
}
function baseInput(p,t,e,z,h,layer,root,cycle,ncycle=4){
 const chart="A",map=Object.fromEntries(p.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)]))),n={chart,layer:"N",period:"N1",root:map.太阳,stem:S[ncycle%10],cycle:ncycle,branch:B[ncycle%12],source:"epoch"},d={chart,layer:"D",period:"D1",root,stem:palaceStem(n.stem,root),source:"conditional palace epoch"},y={chart,layer:"Y",period:"Y1",root,stem:S[cycle%10],cycle,branch:B[cycle%12],source:"conditional annual epoch"};
 const anchors={natal:n,...(layer!=="N"?{decade:d}:{}),...(layer==="Y"?{annual:y}:{})},q={goal:"exam",role:"life",layer,period:layer+"1"},i={chart,anchors,question:q,rows:[],empty:[],borrow:[]},pos={...map,文昌:mod(10-h),文曲:mod(4+h),禄存:LU[ncycle%10],擎羊:mod(LU[ncycle%10]+1),陀罗:mod(LU[ncycle%10]-1)};
 const row=(name,site,layer,period)=>({chart,name,site,layer,period,value:"T",source:"scoped synthetic observation"});
 i.rows=Object.entries(pos).map(([name,s])=>row(name,s,"P","fixed"));
 for(const a of Object.values(anchors))for(const [j,n] of t.rows[S.indexOf(a.stem)].entries())i.rows.push(row(n+"化"+K[j],pos[n],a.layer,a.period));
 i.empty=p.slots.filter(r=>r.z===B[z]&&!r.g).map(r=>({chart,site:B.indexOf(r.p),value:"T",source:"authorized layout empty"}));
 if(layer!=="N"&&root!==map.太阳&&i.empty.some(r=>r.site===root))i.borrow.push({chart,layer,period:q.period,role:"life",view:root,sourceSite:map.太阳,source:"authorized opposite view"});
 // Linked auxiliaries are a scope-stamped derived table receipt; not promoted to observed physical rows or semantic evidence.
 const auxiliaries=Object.values(anchors).map(a=>{const j=S.indexOf(a.stem),s=LU[j];return {layer:a.layer,period:a.period,stem:a.stem,lu:s,sheep:mod(s+1),tuo:mod(s-1),flowChangQu:a.layer==="N"?null:e.flowRows[j].slice(-2),flowScope:a.layer==="N"?null:"table candidate only; no event claim"};});
 return {i,auxiliaries,z,h,layer,root,cycle,ncycle};
}
const summaryAnswer=a=>({gate:a.gate,claimIds:a.claimIds,legacy:a.legacy,participation:a.participation,currentParticipation:a.currentParticipation,source:a.source,sourceFull:a.sourceFull,marks:a.marks,paths:a.paths,geometry:a.geometry,hour:a.hour,policies:a.policies,next:a.next,semanticPermission:a.semanticPermission,event:a.event});
export function legalBatch(p,t,e,z){
 const runs=[],checks=[],controls=[],check=(name,pass,detail)=>checks.push({name,pass:!!pass,...(!pass?{detail}:{})});
 const sun=z===0?9:3;
 for(const h of R)for(const layer of L)for(const root of layer==="N"?[sun]:[sun,mod(sun+6)])for(const cycle of layer==="Y"?Array.from({length:60},(_,j)=>j).filter(j=>j%12===root):[null]){
  const f=baseInput(p,t,e,z,h,layer,root,cycle),a=evaluate(f.i,p,t,"observed","observed"),n=f.i.anchors.natal;
  const expectedCurrent=layer!=="N";check("legal "+[z,h,layer,root,cycle],a.gate==="OK"&&a.event==="U"&&a.semanticPermission==="U"&&a.sourceFull&&(!expectedCurrent||a.currentParticipation==="T"&&a.participation==="T"&&!a.claimIds.includes("UPPER_PERIOD_PATTERN")&&a.policies.automatic.includes("AUTO_UPPER_UNLICENSED"))&&(layer!=="N"||a.marks.every(m=>m.layer==="N")),a);
  const i=f.i,phys=i.rows.filter(r=>r.layer==="P"),map=Object.fromEntries(phys.map(r=>[r.name,r.site])),d=area(root),visible=s=>d.flatMap(v=>v===s?[v]:i.empty.some(r=>r.site===v)&&(v+6)%12===s?[v]:[]);
  const pairs=Object.values(i.anchors).filter(x=>x.layer!=="N").flatMap(a=>t.rows[S.indexOf(a.stem)].map((n,j)=>({id:markId(a,n,K[j]),count:visible(map.太阳).flatMap(u=>visible(map[n]).filter(v=>rel(u,v))).length}))).filter(x=>x.count).map(x=>x.id).sort();
  check("independent candidate ids "+[z,h,layer,root,cycle],eq(a.paths.map(x=>x.d).sort(),pairs),{pairs,actual:a.paths});
  runs.push({...f,answer:summaryAnswer(a)});
 }
 const choose=(l,r,h=1)=>runs.find(x=>x.layer===l&&x.root===r&&x.h===h);
 for(const layer of ["D","Y"]){
  const f=choose(layer,sun),i=f.i,a=f.answer,apply=(name,edit,hp="observed",mp="observed")=>{const j=cp(i);edit(j);const b=evaluate(j,p,t,hp,mp);controls.push({name,layer,input:j,answer:summaryAnswer(b)});return b;};
  const noKe=apply("hide natal Ke",j=>j.rows=j.rows.filter(r=>!(r.layer==="N"&&r.name==="太阳化科")));
  check("Ke hide "+layer,noKe.participation==="U"&&eq(noKe.claimIds,a.claimIds)&&noKe.source.state==="U",noKe);
  const derived=apply("hide natal Ke table authorized",j=>j.rows=j.rows.filter(r=>!(r.layer==="N"&&r.name==="太阳化科")),"derived","table");
  check("table not observed "+layer,derived.source.state==="T"&&derived.source.basis==="table_and_physical"&&derived.semanticPermission==="U",derived);
  const companion=apply("hide companion",j=>j.rows=j.rows.filter(r=>!(r.layer==="N"&&r.name==="太阴化权")));
  check("companion separate "+layer,!companion.sourceFull&&companion.participation==="T"&&eq(companion.claimIds,a.claimIds),companion);
  const noTrigger=apply("hide all released nonnatal marks",j=>j.rows=j.rows.filter(r=>!["D","Y"].includes(r.layer)));
  check("only trigger visibility "+layer,noTrigger.sourceFull&&noTrigger.participation==="U"&&eq(noTrigger.claimIds,a.claimIds),noTrigger);
  const noCurrent=apply("hide current marks",j=>j.rows=j.rows.filter(r=>r.layer!==layer));
  check("separate D/Y trigger "+layer,noCurrent.currentParticipation==="U"&&noCurrent.participation===(layer==="Y"?"T":"U")&&eq(noCurrent.claimIds,a.claimIds),noCurrent);
  const weak=apply("hide Chang Qu physical only",j=>j.rows=j.rows.filter(r=>!CQ.includes(r.name)),"derived");
  const strong=apply("hide Chang Qu physical and aliases, poison cache",j=>{j.rows=j.rows.filter(r=>!CQ.some(n=>r.name===n||r.name.startsWith(n+"化")));j.hourCandidates=[1];j.diagnostic={hour:1};j.positionCandidates={文昌:[9]};},"derived");
  check("strong hide no alias or cache "+layer,strong.hour.candidates.length===12&&strong.hour.chang==="U"&&strong.hour.qu==="U"&&!strong.claimIds.includes("INTRO_PERIOD_CHANG")&&strong.sourceFull&&strong.participation==="T"&&strong.marks.filter(m=>CQ.includes(m.carrier)).every(m=>m.state!=="T"&&!m.rows.length),strong);
  check("weak hide audited "+layer,weak.hour.candidates.length===12,weak);
  for(const mode of ["wrong period","foreign","other site","same site"]){
   const b=apply(mode,j=>{const r=j.rows.find(r=>r.layer==="N"&&r.name==="太阳化科");j.rows.push({...r,value:"F",source:"synthetic negative",...(mode==="wrong period"?{period:"N9"}:mode==="foreign"?{chart:"B"}:mode==="other site"?{site:mod(r.site+1)}:{})});});
   check("scope counterproof "+layer+mode,b.participation===(mode==="same site"?"C":"T")&&eq(b.claimIds,a.claimIds),b);
  }
  const illegal=apply("illegal current Wu",j=>{const x=j.anchors[AK[layer]];x.stem="戊";if(layer==="Y"){x.cycle=4;x.branch="辰";}});
  check("zero solution hard gate "+layer,illegal.gate==="C"&&!illegal.paths.length&&!illegal.claimIds.length,illegal);
  const wrong=apply("wrong role",j=>j.question.role="finance");
  check("wrong role no exam grant "+layer,wrong.gate==="X"&&!wrong.claimIds.length,wrong);
  const expired=apply("wrong question period",j=>j.question.period="other");
  check("wrong question period "+layer,expired.gate==="U"&&!expired.claimIds.length,expired);
  const outside=baseInput(p,t,e,z,1,layer,4,layer==="Y"?4:null);
  const out=evaluate(outside.i,p,t);controls.push({name:"Chen Xu scope",layer,input:outside.i,answer:summaryAnswer(out)});
  check("outside target "+layer,!out.claimIds.includes("UPPER_PERIOD_PATTERN")&&out.participation!=="T",out);
  const b=choose(layer,mod(sun+6));for(const type of ["remove empty proof","wrong borrow period"]){
   const j=cp(b.i);if(type==="remove empty proof")j.empty=j.empty.filter(x=>x.site!==b.root);else j.borrow=j.borrow.map(x=>({...x,period:"other"}));
   const c=evaluate(j,p,t);controls.push({name:type,layer,input:j,answer:summaryAnswer(c)});
   check("borrow scope "+layer+type,c.participation==="U"&&c.sourceFull&&!c.claimIds.includes("UPPER_PERIOD_PATTERN"),c);
  }
  check("restore "+layer,eq(summaryAnswer(evaluate(i,p,t)),a),a);
 }
 return {z,runs,checks,controls,summary:{runs:runs.length,checks:checks.length,passed:checks.filter(x=>x.pass).length,controls:controls.length,fullPeriod:runs.filter(r=>r.layer!=="N").length,noCurrentTrigger:runs.filter(r=>r.layer!=="N"&&r.answer.currentParticipation!=="T").length}};
}
export function replayPending(archive,p,t){
 const pools=archive.pools,records=[];
 for(const r of archive.records){
  const old=pools.answers[r.answer],legacy=old.paths.find(x=>x.id==="UPPER_INHERITANCE"&&x.state==="U");if(!legacy)continue;
  const i={chart:r.chart,question:pools.questions[r.question],anchors:pools.anchors[r.anchors],empty:pools.empty[r.empty],borrow:pools.borrow[r.borrow],rows:r.rows.map(j=>{const [chart,layer,period,name,site,value,source]=pools.rows[j];return {chart,layer,period,name,site,value,source};})};
  const a=evaluate(i,p,t,r.permission,"observed"),normalized=isolate(i),pass=a.oldGate===old.gate&&eq(a.oldClaimIds,old.ids)&&eq(a.legacy,legacy)&&a.semanticPermission==="U"&&a.event==="U"&&!a.claimIds.includes("UPPER_PERIOD_PATTERN");
  records.push({id:r.id,permission:r.permission,groupKey:key([r.permission,normalized]),prior:legacy,gate:a.gate,source:a.source?.state??"B",sourceFull:a.sourceFull??false,participation:a.participation,currentParticipation:a.currentParticipation??"B",pairs:a.paths.map(x=>[x.d,x.triggerLayer]),intro:a.claimIds.includes("INTRO_PERIOD_CHANG"),semanticPermission:a.semanticPermission,next:a.next,pass});
 }
 return {records,summary:{n:records.length,passed:records.filter(x=>x.pass).length,distinct:new Set(records.map(x=>x.groupKey)).size}};
}

const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function openNatalKe(raw,p,t,hp="observed",mp="observed"){
 const i=freeze(cp(raw)),P=freeze(cp(p)),T=freeze(cp(t)),calc=()=>evaluate(i,P,T,hp,mp),answer=calc();
 return {answer,consume:x=>{try{const a=cp(x),pass=eq(a,calc())&&a.semanticPermission==="U"&&a.event==="U"&&a.paths.every(w=>w.semanticPermission==="U"&&w.factLayer==="N"&&w.factPeriod===i.anchors.natal.period&&w.appliesPeriod===i.question.period&&w.appliesLayer===i.question.layer&&w.role===i.question.role)&&!(a.claimIds??[]).includes("AUTO_UPPER_UNLICENSED");return {pass,answer:pass?freeze(a):null};}catch(e){return {pass:false,answer:null,error:String(e)};}}};
}
export function firstFaultReplay(first,p,t,seed){
 const results=first.results.map(r=>{
  const a=evaluate(r.input,p,t),pass=a.gate!=="OK"&&!a.paths.length&&!a.claimIds.length&&a.semanticPermission==="U"&&a.event==="U"&&(r.name==="missing natal anchor"?a.gate==="U"&&a.scopeErrors.length===0:a.gate==="C"&&a.scopeErrors.length>0&&eq(a.localClaimIds,a.oldClaimIds));
  return {name:r.name,before:{gate:r.gate??null,error:r.error??null,pass:r.pass},after:a,pass};
 });
 const x=openNatalKe(seed,p,t),attacks=[["transfer permission",a=>a.semanticPermission="T"],["event",a=>a.event="T"],["rewrite natal as current",a=>a.paths[0].factPeriod=a.paths[0].appliesPeriod],["wrong applies scope",a=>a.paths[0].appliesPeriod="other"],["promote auto upper",a=>a.claimIds.push("AUTO_UPPER_UNLICENSED")],["path permission",a=>a.paths[0].semanticPermission="T"],["rewrite identity",a=>a.paths[0].n="invented"],["remove intro reason",a=>a.claimIds=[]]];
 const controls=attacks.map(([name,mut])=>{const a=cp(x.answer);mut(a);return {name,pass:!eq(a,x.answer)&&!x.consume(a).pass};});
 return {results,controls,authentic:x.consume(x.answer).pass,pass:results.every(x=>x.pass)&&controls.every(x=>x.pass)&&x.consume(x.answer).pass};
}
