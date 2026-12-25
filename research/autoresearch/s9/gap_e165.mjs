// E165: goal-relative evidence gaps, bounded to E161 observed local D/Y fragments.
import {evaluate as oldEvaluate} from './natal_ke_e161.mjs';
const B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",K=["禄","权","科","忌"],M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),AK={N:"natal",D:"decade",Y:"annual"},L=["N","D","Y"],R=Array.from({length:12},(_,i)=>i);
const cp=x=>JSON.parse(JSON.stringify(x)),mod=x=>(x+12)%12,area=x=>[x,mod(x+4),mod(x+6),mod(x+8)],rel=(x,y)=>[0,4,6,8].includes(mod(x-y)),good=x=>typeof x==="string"&&x.trim().length>0,canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b)),check=(b,s)=>{if(!b)throw Error(s);},pick=(o,ks)=>Object.fromEntries(ks.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
const goals=["participation","natalPattern","transfer"],actions=["natalKe","companions","trigger","borrow"],fold=xs=>xs.includes("C")?"C":xs.length&&xs.every(x=>x==="T")?"T":"U",exist=xs=>xs.includes("T")?"T":xs.includes("C")?"C":"U";
export function visible(i){
 const q=i.question,anchors={};
 for(const l of L.slice(0,L.indexOf(q.layer)+1))if(i.anchors?.[AK[l]])anchors[AK[l]]=pick(i.anchors[AK[l]],["chart","layer","period","root","stem","cycle","branch","source"]);
 const rows=(i.rows??[]).filter(r=>r.chart===i.chart&&good(r.source)&&R.includes(r.site)&&["T","F"].includes(r.value)&&(r.layer==="P"&&r.period==="fixed"||anchors[AK[r.layer]]?.period===r.period&&L.includes(r.layer))).map(r=>pick(r,["chart","layer","period","name","site","value","source"]));
 return {chart:i.chart,anchors,question:pick(q,["goal","role","layer","period"]),rows:[...new Map(rows.map(r=>[JSON.stringify(canon(r)),r])).values()],empty:(i.empty??[]).filter(r=>r.chart===i.chart&&good(r.source)&&R.includes(r.site)&&["T","F"].includes(r.value)).map(r=>pick(r,["chart","site","value","source"])),borrow:(i.borrow??[]).filter(r=>r.chart===i.chart&&r.layer===q.layer&&r.period===q.period&&r.role===q.role&&good(r.source)).map(r=>pick(r,["chart","layer","period","role","view","sourceSite","source"]))};
}
const marker=r=>/化[禄权科忌]$/.test(r.name),isAction=(r,k)=>k==="natalKe"?r.layer==="N"&&r.name==="太阳化科":k==="companions"?r.layer==="N"&&marker(r)&&r.name!=="太阳化科":k==="trigger"?["D","Y"].includes(r.layer)&&marker(r):false;
const rootOf=i=>i.anchors[AK[i.question.layer]].root;
export function maskInput(full,mask){
 const i=cp(full),root=rootOf(i);
 i.rows=i.rows.filter(r=>!actions.slice(0,3).some((k,j)=>!(mask&(1<<j))&&isAction(r,k)));
 if(!(mask&8)){i.empty=i.empty.filter(r=>r.site!==root);i.borrow=i.borrow.filter(r=>r.view!==root);}
 return i;
}
const blocked=gate=>({gate,ke:"B",companions:"B",pattern:"B",trigger:"B",target:"B",participation:"B",permission:"U",intro:[]});
const targetConflict=(i,r)=>{const es=i.empty.filter(e=>e.site===r),ls=i.borrow.filter(e=>e.view===r);return es.some(e=>e.value==="T")&&es.some(e=>e.value==="F")||ls.some(e=>e.sourceSite!==mod(r+6));};
const sourceRow=m=>m.layer==="N"&&m.carrier==="太阳"&&m.kind==="科";
export function factsFromLegacy(a,i){
 if(a.gate!=="OK")return blocked(a.gate);
 const n=a.marks.filter(m=>m.layer==="N"),ke=n.find(sourceRow)?.state??"U",companions=fold(n.filter(m=>!sourceRow(m)).map(m=>m.state)),pattern=fold([ke,companions]),root=rootOf(i);
 const target=a.geometry.native==="T"||a.geometry.borrowed==="T"?"T":targetConflict(i,root)?"C":"U";
 // Determine trigger eligibility even before source Ke is visible.
 const solar=a.views.views.filter(r=>r.name==="太阳"),eligible=a.marks.filter(m=>m.layer!=="N"&&solar.some(u=>a.views.views.some(v=>v.id===m.physicalId&&rel(u.view,v.view))));
 const trigger=exist(eligible.map(m=>m.state)),participation=fold([ke,target,trigger]);
 return {gate:"OK",ke,companions,pattern,trigger,target,participation,permission:a.semanticPermission,intro:a.claimIds.filter(k=>k==="INTRO_PERIOD_CHANG")};
}
// Independent table reference: no E161 paths, view or marker outputs.
export function reference(raw,p,t){
 const i=visible(raw),q=i.question,a=i.anchors[AK[q.layer]],n=i.anchors.natal;
 if(!a||!n||a.period!==q.period)return blocked("U");
 const physical=i.rows.filter(r=>r.layer==="P"),maps=R.map(z=>Object.fromEntries(p.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(s=>[s,B.indexOf(r.p)]))));
 const zs=R.filter(z=>physical.filter(r=>M.includes(r.name)).every(r=>(maps[z][r.name]===r.site)===(r.value==="T")));
 if(!zs.length)return blocked("C");
 const pos=name=>{const x=[...new Set(physical.filter(r=>r.name===name&&r.value==="T").map(r=>r.site))];return x.length===1&&!physical.some(r=>r.name===name&&r.site===x[0]&&r.value==="F")?x[0]:null;};
 const root=a.root,domain=area(root),native=pos("太阳")===root&&pos("天梁")===root,empty=s=>i.empty.some(r=>r.site===s&&r.value==="T")&&!i.empty.some(r=>r.site===s&&r.value==="F")&&zs.every(z=>!Object.values(maps[z]).includes(s)),opp=mod(root+6),links=i.borrow.filter(r=>r.view===root);
 const borrowed=empty(root)&&links.length>0&&links.every(r=>r.sourceSite===opp)&&pos("太阳")===opp&&pos("天梁")===opp;
 const views=s=>domain.filter(v=>s===v||empty(v)&&s===mod(v+6)&&physical.some(r=>M.includes(r.name)&&r.site===s&&r.value==="T"));
 const mark=(ep,name,k)=>{const s=pos(name),rs=i.rows.filter(r=>r.layer===ep.layer&&r.period===ep.period&&r.name.endsWith("化"+k)),own=rs.filter(r=>r.name===name+"化"+k);
  if(s===null)return "U";
  if(rs.some(r=>r.value==="T"&&(r.name!==name+"化"+k||r.site!==s))||own.some(r=>r.value==="F"&&r.site===s))return "C";
  return own.some(r=>r.value==="T"&&r.site===s)?"T":"U";};
 const nm=t.rows[S.indexOf(n.stem)].map((name,j)=>mark(n,name,K[j])),ke=nm[2],companions=fold(nm.filter((_,j)=>j!==2)),pattern=fold([ke,companions]),target=native||borrowed?"T":targetConflict(i,root)?"C":"U";
 const solar=views(pos("太阳")),ms=Object.values(i.anchors).filter(ep=>ep.layer!=="N").flatMap(ep=>t.rows[S.indexOf(ep.stem)].flatMap((name,j)=>views(pos(name)).some(v=>solar.some(u=>rel(u,v)))?[mark(ep,name,K[j])]:[]));
 const trigger=exist(ms),participation=fold([ke,target,trigger]),intro=native&&domain.includes(pos("文昌"))?["INTRO_PERIOD_CHANG"]:[];
 return {gate:"OK",ke,companions,pattern,trigger,target,participation,permission:"U",intro};
}
const need=(f,g)=>g==="natalPattern"?[...(f.ke==="U"?["natalKe"]:[]),...(f.companions==="U"?["companions"]:[])]:[...(f.ke==="U"?["natalKe"]:[]),...(f.trigger==="U"?["trigger"]:[]),...(f.target==="U"?["borrow"]:[])];
const stateOf=(f,g)=>g==="transfer"?"U":g==="natalPattern"?f.pattern:f.participation;
export function direct(f,g){
 if(f.gate==="C")return {type:"SOURCE_REVIEW",actions:["review scoped source"]};
 if(f.gate==="U")return {type:"SCOPE_REVIEW",actions:["verify required epoch anchor"]};
 if(f.gate!=="OK")return {type:"OUT_OF_SCOPE",actions:[]};
 if(g==="transfer")return [f.pattern,f.target,f.trigger].includes("C")?{type:"SOURCE_REVIEW",actions:["review scoped source"]}:{type:"TEXT_REVIEW",actions:["review clause scope"]};
 const state=stateOf(f,g);
 if(state==="C")return {type:"SOURCE_REVIEW",actions:["review scoped source"]};
 if(state==="T")return {type:"STOP",actions:[]};
 return {type:"OBSERVE",actions:need(f,g)};
}
export function route(raw,g,p,t,oldFn=oldEvaluate){
 if(!goals.includes(g))throw Error("goal");
 const i=visible(raw),a=oldFn(i,p,t,"observed","observed"),f=factsFromLegacy(a,i),state=stateOf(f,g),d=direct(f,g);
 return {goal:g,state,...d,preparatory:d.type==="TEXT_REVIEW"?{participation:need(f,"participation"),pattern:need(f,"natalPattern")}:null,usableClaims:f.intro,permission:"U",event:"U",facts:f};
}
export function openGap(raw,g,p,t,oldFn=oldEvaluate){
 const i=cp(raw),pp=cp(p),tt=cp(t),compute=()=>route(i,g,pp,tt,oldFn),answer=compute();
 return {answer,consume:x=>{try{const pass=eq(x,compute())&&x.permission==="U"&&x.event==="U";return {audit:{pass},answer:pass?cp(x):null};}catch(e){return {audit:{pass:false},answer:null};}}};
}
function simple(a){
 if(a.gate!=="OK")return a.gate==="C"?{type:"SOURCE_REVIEW",actions:["review scoped source"]}:{type:"SCOPE_REVIEW",actions:["verify required epoch anchor"]};
 const list=(a.next??[]).map(s=>s.startsWith("natal solar")?"natalKe":s.startsWith("natal companion")?"companions":s.startsWith("scoped current")?"trigger":s.startsWith("target palace")?"borrow":s.startsWith("source-specific")?"review clause scope":"hour evidence");
 return {type:list.some(s=>s!=="review clause scope")?"OBSERVE":list.length?"TEXT_REVIEW":"STOP",actions:[...new Set(list)]};
}
const subset=(a,b)=>(a&b)===a,projected=a=>({type:a.type,actions:a.actions.slice().sort()});
export function certificate(full,mask,g,p,t,allowed){
 const initial=stateOf(reference(maskInput(full,mask),p,t),g),options=[];
 for(let m=0;m<16;m++)if(subset(m,allowed)&&!(m&mask))options.push({add:m,state:stateOf(reference(maskInput(full,mask|m),p,t),g)});
 const positive=options.filter(x=>x.state==="T"),minimal=positive.filter(x=>!positive.some(y=>y.add!==x.add&&subset(y.add,x.add))).map(x=>({add:x.add,actions:actions.filter((_,j)=>x.add&(1<<j)),less:options.filter(y=>y.add!==x.add&&subset(y.add,x.add))}));
 return {initial,options,minimal};
}
function expectation(f,g,cert){
 if(g==="transfer"){check(cert.options.every(x=>x.state==="U"),"unauthorized physical completion");return {type:"TEXT_REVIEW",actions:["review clause scope"]};}
 if(cert.initial==="T")return {type:"STOP",actions:[]};
 check(cert.minimal.length===1&&cert.minimal[0].actions.length&&cert.minimal[0].less.every(x=>x.state!=="T"),"minimal set");
 return {type:"OBSERVE",actions:cert.minimal[0].actions};
}
const score=(a,w)=>({wrongRoute:Number(a.type!==w.type),unnecessary:a.actions.filter(x=>!w.actions.includes(x)).length,missing:w.actions.filter(x=>!a.actions.includes(x)).length,exact:eq(projected(a),projected(w))});
export function experiment(archives,p,t,e164,oldFn=oldEvaluate){
 const runs=[],groups=[],controls=[],fullStats={n:0,permissionU:0,participationT:0,intro:0,borrow:0},stats={simple:{},direct:{}},first=[],counts={minimalWitnesses:0,transferCompletionChecks:0,zeroLayoutCompletionChecks:0,irrelevantPalaceChecks:0};
 const cc=(name,pass,detail)=>{controls.push({name,pass:!!pass,detail});check(pass,"control "+name+" "+JSON.stringify(detail).slice(0,900));};
 const v=a=>({state:a.state,type:a.type,actions:a.actions,usableClaims:a.usableClaims,permission:a.permission,event:a.event,facts:a.facts});
 const verified=(i,g)=>{const a=route(i,g,p,t,oldFn);check(eq(a.facts,reference(i,p,t)),"control reference disagreement "+JSON.stringify({a:a.facts,r:reference(i,p,t)}));return a;};
 for(const arc of archives){
  const solar=arc.z===0?9:3;
  for(const x of arc.runs.filter(x=>x.layer!=="N")){
   const f=reference(x.i,p,t);
   check(f.gate==="OK"&&f.ke==="T"&&f.pattern==="T"&&f.participation==="T"&&f.permission==="U"&&x.answer.semanticPermission==="U"&&x.answer.participation==="T"&&eq(f.intro,x.answer.claimIds.filter(k=>k==="INTRO_PERIOD_CHANG")),"archive/reference");
   fullStats.n++;fullStats.permissionU++;fullStats.participationT++;fullStats.intro+=f.intro.length;fullStats.borrow+=Number(x.root!==solar);
  }
  for(const layer of ["D","Y"])for(const borrowed of [false,true]){
   const root=borrowed?mod(solar+6):solar,x=arc.runs.find(x=>x.layer===layer&&x.root===root&&x.h===1),full=visible(x.i),gid=[arc.z,layer,root,x.cycle].join(":"),allowed=borrowed?15:7;
   const group={id:gid,root,layer,borrowed,allowed,full,scenes:0};
   for(let mask=0;mask<16;mask++)if(subset(mask,allowed)){
    const i=maskInput(full,mask),f=reference(i,p,t),a=oldFn(visible(i),p,t,"observed","observed"),actual=factsFromLegacy(a,i);
    check(eq(f,actual),"legacy/ref "+gid+" "+mask+" "+JSON.stringify({f,actual}));
    check(a.participation===actual.participation&&a.semanticPermission==="U","legacy state");
    for(const g of goals){
     const cert=certificate(full,mask,g,p,t,allowed),want=expectation(f,g,cert),d=route(i,g,p,t,()=>a),s=simple(a);
     if(g==="transfer")counts.transferCompletionChecks+=cert.options.length;
     if(want.type==="OBSERVE")counts.minimalWitnesses++;
     check(eq(projected(d),projected(want))&&d.event==="U"&&d.permission==="U","direct/certificate "+gid+" "+mask+" "+g);
     runs.push({group:gid,mask,goal:g,facts:f,expected:want,direct:v(d),simple:s,certificate:cert,scores:{simple:score(s,want),direct:score(d,want)}});group.scenes++;
    }
   }
   groups.push(group);
   const baseline=verified(full,"participation"),pos=full.rows.find(r=>r.layer==="P"&&r.name==="紫微"),ke=full.rows.find(r=>r.layer==="N"&&r.name==="太阳化科"),neg=r=>({...r,value:"F",source:"synthetic independent contradiction"}),add=(i,r)=>({...cp(i),rows:[...i.rows,r]});
   const global=add(full,neg(pos));
   for(const g of goals){
    const bad=verified(global,g),recover=verified(full,g);
    cc("global contradiction/recovery",bad.type==="SOURCE_REVIEW"&&bad.facts.gate==="C"&&!bad.usableClaims.length&&recover.facts.gate==="OK",{gid,g,bad:v(bad),recover:v(recover)});
   }
   for(let m=0;m<16;m++)if(subset(m,allowed)){
    counts.zeroLayoutCompletionChecks++;cc("zero layout persists under permitted additions",reference(add(maskInput(full,m),neg(pos)),p,t).gate==="C",{gid,m});
   }
   const bad=verified(add(full,neg(ke)),"participation");
   cc("local Ke conflict distinct from global zero",bad.type==="SOURCE_REVIEW"&&bad.facts.gate==="OK"&&bad.facts.ke==="C"&&eq(bad.usableClaims,baseline.usableClaims),{gid,bad:v(bad)});
   const hidden=maskInput(full,allowed&~1),hiddenBase=verified(hidden,"participation");
   for(const [label,edit] of [["wrong period",{...ke,period:"N9"}],["wrong chart",{...ke,chart:"B"}],["wrong layer",{...ke,layer:"D",period:"D9"}],["duplicate",pos]])cc(label,eq(v(verified(add(hidden,edit),"participation")),v(hiddenBase)),{gid});
   const used=new Set([solar,root,...area(root),...area(root).map(s=>mod(s+6))]),carriers=new Set(Object.values(full.anchors).flatMap(a=>t.rows[S.indexOf(a.stem)]));
   const unrelated=full.rows.find(r=>r.layer==="P"&&!used.has(r.site)&&M.includes(r.name)&&!carriers.has(r.name)&&!["太阳","天梁"].includes(r.name));
   if(unrelated){
    const reduced=cp(hidden);reduced.rows=reduced.rows.filter(r=>!eq(r,unrelated));
    const b=verified(reduced,"participation"),z=verified(add(reduced,unrelated),"participation");
    counts.irrelevantPalaceChecks++;cc("unrelated noncarrier palace",eq(v(b),v(z)),{gid,row:unrelated,before:v(b),after:v(z)});
   }
   // Preserve the rejected earlier control: it removed a real carrier (original 贪狼禄).
   if(gid==="6:D:3:"){
    const wrong=full.rows.find(r=>r.layer==="P"&&r.name==="贪狼"),r=cp(hidden);r.rows=r.rows.filter(x=>!eq(x,wrong));const b=verified(r,"participation"),z=verified(add(r,wrong),"participation");
    cc("replay rejected irrelevant-control choice",!eq(v(b),v(z))&&b.facts.companions!==z.facts.companions&&eq(projected(b),projected(z)),{gid,row:wrong});
    first.push({kind:"irrelevant control accidentally removed original Lu carrier",gid,row:wrong,before:v(b),after:v(z)});
   }
   const recovered=verified(add(hidden,ke),"participation");
   cc("restore needed original Ke, permission stays U",hiddenBase.state==="U"&&recovered.state==="T"&&recovered.permission==="U",{gid,before:v(hiddenBase),after:v(recovered)});
   const noTrigger=maskInput(full,allowed&~4),noTriggerA=verified(noTrigger,"participation");
   cc("missing trigger vs text review",noTriggerA.type==="OBSERVE"&&noTriggerA.actions.includes("trigger")&&verified(noTrigger,"transfer").type==="TEXT_REVIEW",{gid});
   const a0=oldFn(visible(hidden),p,t,"observed","observed"),flawed=[...(a0.source?.state==="T"?[]:["natalKe"]),...(a0.paths.length?[]:["trigger"])];
   cc("first false trigger replay",flawed.includes("trigger")&&hiddenBase.facts.trigger==="T"&&!hiddenBase.actions.includes("trigger"),{gid});
   first.push({kind:"path depends on source Ke",gid,input:hidden,oldPaths:a0.paths.length,before:flawed,after:hiddenBase.actions});
   const one=full.rows.find(r=>isAction(r,"companions")),noComp=maskInput(full,allowed&~2),repeated=[0,1,2].map(j=>({...one,source:"repeated statement "+j})),dup={...noComp,rows:[...noComp.rows,...repeated]},beforeCount=visible(dup).rows.filter(r=>r.layer==="N"&&marker(r)&&r.name!=="太阳化科"&&r.value==="T").length,after=verified(dup,"natalPattern");
   cc("same companion in 3 citations is not 3 marks",beforeCount===3&&after.state==="U"&&after.actions.includes("companions"),{gid,beforeCount,after:v(after)});
   first.push({kind:"prototype row count",gid,mask:allowed&~2,extra:repeated,beforeCount,after:v(after)});
   const comp=verified(add(full,neg(one)),"natalPattern");
   cc("companion conflict",comp.type==="SOURCE_REVIEW"&&comp.facts.pattern==="C",{gid,after:v(comp)});
   const a1=oldFn(full,p,t,"observed","observed"),w=a1.paths[0],m=a1.marks.find(m=>m.id===w.d),tr=full.rows.find(r=>r.layer===m.layer&&r.period===m.period&&r.name===m.carrier+"化"+m.kind),bt=verified(add(add(noTrigger,tr),neg(tr)),"participation");
   cc("sole eligible trigger conflict",bt.facts.trigger==="C"&&bt.type==="SOURCE_REVIEW",{gid,after:v(bt)});
   if(borrowed){const em=full.empty.find(r=>r.site===root),bb={...cp(full),empty:[...full.empty,{...em,value:"F",source:"synthetic contradictory empty receipt"}]},z=verified(bb,"participation");cc("borrow occupancy contradiction",z.facts.target==="C"&&z.type==="SOURCE_REVIEW",{gid,after:v(z)});}
   if(layer==="Y"){const missing=cp(full);delete missing.anchors.annual;const z=verified(missing,"participation");cc("missing epoch",z.type==="SCOPE_REVIEW"&&z.facts.gate==="U",{gid});}
   const poisoned={...cp(hidden),h:1,answer:{permission:"T"},diagnostic:{hour:1},question:{...hidden.question,answer:"T"},anchors:Object.fromEntries(Object.entries(hidden.anchors).map(([k,a])=>[k,{...a,permission:"T",hour:1}]))};
   cc("cache and hidden labels",eq(v(verified(poisoned,"participation")),v(hiddenBase)),{gid});
   const sess=openGap(full,"transfer",p,t,oldFn),out=sess.answer,attacks=[{...out,permission:"T"},{...out,event:"T"},{...out,type:"STOP",actions:[]},{...out,usableClaims:[...out.usableClaims,"UPPER_PERIOD_PATTERN"]}];
   cc("consumer real output",sess.consume(out).audit.pass,{gid});
   for(const [j,x] of attacks.entries())cc("consumer forgery",!sess.consume(x).audit.pass,{gid,j});
  }
 }
 for(const k of Object.keys(stats))for(const g of [...goals,"all"]){const rr=runs.filter(r=>g==="all"||r.goal===g);stats[k][g]={n:rr.length,exact:rr.filter(r=>r.scores[k].exact).length,wrongRoute:rr.reduce((v,r)=>v+r.scores[k].wrongRoute,0),unnecessary:rr.reduce((v,r)=>v+r.scores[k].unnecessary,0),missing:rr.reduce((v,r)=>v+r.scores[k].missing,0)};}
 const inherited=e164.map(c=>({root:c.root,mode:c.mode,mixed:c.witnesses.length,permissionOnly:c.authorityOnly.length,example:c.witnesses[0]}));
 return {groups,runs,controls,first,stats,fullStats,inherited,counts:{groups:groups.length,visibleInputs:groups.reduce((a,g)=>a+g.scenes/3,0),queries:runs.length,controls:controls.length,passed:controls.filter(x=>x.pass).length,...counts}};
}
