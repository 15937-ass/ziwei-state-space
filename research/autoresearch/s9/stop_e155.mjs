import {buildInput,openCross} from './cross_period_e153.mjs';
import {directPosition} from './position_reference_e153.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mod=x=>(x+12)%12,LS=["N","D","Y"],S="甲乙丙丁戊己庚辛壬癸",LU=[2,3,5,6,5,6,8,9,11,0];
export const facts=["N_CHANG_KE","D_CHANG_JI","D_QU_KE","SAME_CHANG_CROSS_PERIOD","D_OPPOSITE","N_CLIP_D_JI","Y_QU_JI","Y_FLOW_COLOCATION"];
export const actions=[
 ["Nstem","N",null,null],["Nke","N","文昌化科",5],["Nsheep","N","擎羊",6],["Ntuo","N","陀罗",4],
 ["Dstem","D",null,null],["Dji","D","文昌化忌",5],["Dke","D","文曲化科",9],
 ["Ystem","Y",null,null],["Yji","Y","文曲化忌",9],["Yflow","Y","流昌",9]
].map(([id,layer,name,site])=>({id,layer,name,site}));
const by=Object.fromEntries(actions.map(a=>[a.id,a])), fixed=actions.map(a=>a.id),order={table:["Nstem","Dstem","Ystem","Dji","Yji","Yflow","Nsheep","Ntuo","Nke","Dke"],observed:["Dji","Yji","Yflow","Nke","Nsheep","Ntuo","Dke","Nstem","Dstem","Ystem"]};
const dep={N_CHANG_KE:["Nstem","Nke"],D_CHANG_JI:["Dstem","Dji","Dke"],D_QU_KE:["Dstem","Dji","Dke"],SAME_CHANG_CROSS_PERIOD:["Nstem","Nke","Dstem","Dji","Dke"],D_OPPOSITE:["Dstem","Dji","Dke"],N_CLIP_D_JI:["Nstem","Nsheep","Ntuo","Dstem","Dji","Dke"],Y_QU_JI:["Ystem","Yji"],Y_FLOW_COLOCATION:["Ystem","Yji","Yflow"]};
const conj=(...x)=>x.includes("C")?"C":x.includes("F")?"F":x.includes("U")?"U":"T";
const state=a=>Object.fromEntries(facts.map(k=>[k,a.facts[k].state]));
const avail=i=>actions.filter(a=>i.anchors[a.layer]&&!(i.phase==="N"&&["Nsheep","Ntuo"].includes(a.id)));
const match=(r,a,i)=>r.chart===i.chart&&r.layer===a.layer&&r.period===i.anchors[a.layer]?.period&&r.name===a.name;
function row(i,a,site,value){return {chart:i.chart,layer:a.layer,period:i.anchors[a.layer].period,name:a.name,site,value,source:"scoped synthetic control"};}
export function domains(i,a){
 if(!a.name)return ({Nstem:["丙","戊",null],Dstem:["辛","甲",null],Ystem:["己","甲",null]})[a.id];
 const pos=row(i,a,a.site,"T"),neg=row(i,a,a.site,"F"),out=row(i,a,mod(a.site+2),"F");
 return [[],[pos],[neg],[pos,neg],[out],[pos,out]];
}
export function apply(i,a,v){let x=cp(i);if(!a.name){if(v===null)delete x.anchors[a.layer].stem;else x.anchors[a.layer].stem=v;}else{x.rows=x.rows.filter(r=>!match(r,a,x));x.rows.push(...cp(v));}return x;}
const response=(i,a)=>a.name?i.rows.filter(r=>match(r,a,i)):i.anchors[a.layer].stem??null;
const observer=(hidden)=>a=>cp(response(hidden,a));
function placement(i,a,expected,derive){
 if(!i.anchors[a.layer])return {state:"U",site:null};
 const rows=i.rows.filter(r=>match(r,a,i)),pos=[...new Set(rows.filter(r=>r.value==="T").map(r=>r.site))];
 const c=pos.length>1||pos.some(s=>rows.some(r=>r.value==="F"&&r.site===s))||expected!==null&&(pos.some(s=>s!==expected)||rows.some(r=>r.value==="F"&&r.site===expected));
 return c?{state:"C",site:null}:pos.length===1?{state:"T",site:pos[0]}:derive&&expected!==null?{state:"T",site:expected}:{state:"U",site:null};
}
const idx=(i,l)=>i.anchors[l]?.stem?S.indexOf(i.anchors[l].stem):-1;
function mark(i,l,n,k){
 const a=i.anchors[l];if(!a)return "U";
 const rows=i.rows.filter(r=>r.layer===l&&r.period===a.period&&/化[禄权科忌]$/.test(r.name)).map(r=>({...r,carrier:r.name.slice(0,-2),kind:r.name.slice(-1)}));
 const own=rows.filter(r=>r.carrier===n&&r.kind===k),site=i.physical.find(r=>r.name===n&&r.value==="T")?.site;
 const j=idx(i,l),map=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"],wanted=j<0?null:map[j]["禄权科忌".indexOf(k)],letter=n==="文昌"?"昌":"曲";
 if(wanted!==letter&&!own.length)return wanted===null?"U":"F";
 const r=directPosition({chart:i.chart,anchors:[a],physical:i.physical,rows,requirements:[{kind:k,carrier:n,binding:a,source:"independent local reference"}]},i.permission).facts[0];
 const p=placement({...i,rows:i.rows.filter(x=>x.name===n+"化"+k)}, {layer:l,name:n+"化"+k},site??null,false);
 if(r.state==="C"||p.state==="C"||wanted!==null&&wanted!==letter&&own.some(x=>x.value==="T"))return "C";
 if(wanted!==null&&wanted!==letter)return "F";
 if(site===undefined)return "U";
 if(r.state==="F")return "F";
 if(r.state==="T"&&(own.some(x=>x.value==="T"&&x.site===site)||i.permission==="table"&&wanted===letter))return "T";
 return "U";
}
function luSite(i){
 const r=i.physical.filter(x=>x.chart===i.chart&&x.layer==="P"&&x.period==="fixed"&&x.name==="禄存"),pos=[...new Set(r.filter(x=>x.value==="T").map(x=>x.site))];
 return pos.length===1&&!r.some(x=>x.value==="F"&&x.site===pos[0])?pos[0]:null;
}
function local(i,l,flow,luPermission=false){
 const derive=i.permission==="table",j=idx(i,l);
 if(l==="N"){
  const ls=j<0?null:LU[j],fromLu=luPermission?luSite(i):null,base=fromLu??ls;
  return {nc:mark(i,"N","文昌","科"),sheep:placement(i,by.Nsheep,base===null?null:mod(base+1),derive||luPermission),tuo:placement(i,by.Ntuo,base===null?null:mod(base-1),derive||luPermission)};
 }
 if(l==="D")return {dc:mark(i,"D","文昌","忌"),dq:mark(i,"D","文曲","科")};
 return {yq:mark(i,"Y","文曲","忌"),yf:placement(i,by.Yflow,j<0?null:flow[j][5],derive)};
}
function compose(i,n,d,y){
 const hasJi=i.physical.some(r=>r.name==="天机"&&r.site===11&&r.value==="T"),dc=d.dc,nc=n.nc,clip=conj(dc,n.sheep.state,n.tuo.state),co=conj(y.yq,y.yf.state);
 return {N_CHANG_KE:nc,D_CHANG_JI:dc,D_QU_KE:d.dq,SAME_CHANG_CROSS_PERIOD:conj(nc,dc),D_OPPOSITE:conj(dc,hasJi?"T":"U"),N_CLIP_D_JI:clip==="T"?([n.sheep.site,n.tuo.site].sort((a,b)=>a-b).join(",")==="4,6"?"T":"F"):clip,Y_QU_JI:y.yq,Y_FLOW_COLOCATION:co==="T"?(y.yf.site===9?"T":"F"):co};
}
export function independent(i,flow,luPermission=false){return compose(i,...LS.map(l=>local(i,l,flow,luPermission)));}
function* combinations(as,i,k=0,prefix=[]){if(k===as.length){yield prefix;return;}const a=as[k];for(const v of domains(i,a))yield* combinations(as,i,k+1,[...prefix,[a.id,v]]);}
function applied(i,choices){return choices.reduce((x,[id,v])=>apply(x,by[id],v),i);}
function signatures(i,remaining,flow,luPermission=false){
 const layers={},cost={evaluations:0,worlds:1};
 for(const l of LS){
  const as=remaining.filter(a=>a.layer===l),v=new Map();
  for(const choices of combinations(as,i)){const z=local(applied(i,choices),l,flow,luPermission);cost.evaluations++;const key=JSON.stringify(z);if(!v.has(key))v.set(key,{z,choices});}
  layers[l]=[...v.values()];cost.worlds*=as.reduce((s,a)=>s*domains(i,a).length,1);
 }
 const sets=Object.fromEntries(facts.map(k=>[k,{}]));
 for(const n of layers.N)for(const d of layers.D)for(const y of layers.Y){const z=compose(i,n.z,d.z,y.z);for(const k of facts)if(!sets[k][z[k]])sets[k][z[k]]=[...n.choices,...d.choices,...y.choices];}
 return {sets,cost,classes:LS.map(l=>layers[l].length)};
}
function classify(i,remaining,flow,actual,luPermission=false){
 const s=signatures(i,remaining,flow,luPermission),current=actual??independent(i,flow,luPermission),v={};
 for(const k of facts){
  const possible=Object.keys(s.sets[k]).sort(),relevant=remaining.filter(a=>dep[k].includes(a.id)).map(a=>a.id);
  const due=dep[k].every(id=>i.anchors[by[id].layer]&&!(i.phase==="N"&&["Nsheep","Ntuo"].includes(id)));
  const stable=due&&possible.length===1&&possible[0]===current[k]&&current[k]!=="U";
  const reason=!due?"not_due":stable?"stable_under_finite_returns":possible.length>1?"counterproof_or_support_pending":current[k]==="U"&&!relevant.length?"query_exhausted_unknown":current[k]==="U"?"invariant_unknown_in_contract":"requires_observation";
  v[k]={current:current[k],possible,stable,reason,relevant,witnesses:possible.length>1?possible.slice(0,2).map(x=>({state:x,choices:s.sets[k][x]})):[]};
 }
 return {facts:v,cost:s.cost,classes:s.classes};
}
function actual(i,t,flow){const s=openCross(i,t,flow),c=s.consume(s.answer);if(!c.audit.pass)throw Error("cross audit");return {states:state(c.answer),limits:c.answer.limits};}
function pick(i,remaining,cert,policy){
 const ranked=policy==="fixed"?fixed:order[i.permission],unstable=facts.filter(k=>!cert.facts[k].stable&&cert.facts[k].reason!=="not_due"&&cert.facts[k].reason!=="query_exhausted_unknown"&&cert.facts[k].reason!=="invariant_unknown_in_contract");
 const scored=remaining.map(a=>({id:a.id,score:unstable.filter(k=>dep[k].includes(a.id)).length}));
 const seq=scored.slice().sort((a,b)=>(policy==="relevant"?b.score-a.score:0)||ranked.indexOf(a.id)-ranked.indexOf(b.id));
 return {selected:seq.find(x=>policy!=="relevant"||x.score>0)?.id??null,scored};
}
export function trace(start,ask,policy,budget,t,flow){
 let i=cp(start),remaining=avail(i),steps=[],search=0,checks=[],stop;
 let a=actual(i,t,flow),cert=classify(i,remaining,flow,a.states);search+=cert.cost.evaluations;
 const initial={current:a.states,certificate:cert};
 for(;;){
  const v=Object.values(cert.facts),pending=v.some(x=>["counterproof_or_support_pending","requires_observation"].includes(x.reason));
  if(!pending){stop=v.some(x=>x.reason==="not_due")?"not_due_or_settled":v.some(x=>x.reason.includes("unknown"))?"query_exhausted_or_invariant_unknown":"finite_facts_stable";break;}
  if(!remaining.length){stop="query_exhausted";break;}
  if(steps.length>=budget){stop="budget_exhausted";break;}
  const choice=pick(i,remaining,cert,policy),act=by[choice.selected];if(!act){stop="no_relevant_action";break;}
  const returned=ask(act),before=a.states;i=apply(i,act,returned);remaining=remaining.filter(x=>x.id!==act.id);
  a=actual(i,t,flow);cert=classify(i,remaining,flow,a.states);search+=cert.cost.evaluations;
  const reference=independent(i,flow);checks.push(eq(a.states,reference)&&a.limits.strength==="U"&&a.limits.event==="U");
  steps.push({action:act.id,returned,before,after:a.states,certificate:cert,choice:choice.scored});
 }
 return {initial,steps,paid:steps.length,search,stop,final:a.states,certificate:cert,remaining:remaining.map(x=>x.id),checks,limits:a.limits};
}
export function experiment(raw,layouts,f,e,archive){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},flow=e.flowRows,records=[],failures=[],certChecks=[],legacy=[];
 const extras=[["Nke","T"],["Dke","T"],["Nsheep","T"],["Ntuo","T"]];
 const mk=(i,id,v)=>row(i,by[id],by[id].site,v);
 const scenarios=[
  ["actual",[],{}],["complete",extras,{}],["historical two conflicts",[...extras,["Nsheep","F"],["Yflow","F"]],{}],
  ["D alternative",extras.filter(x=>x[0]!=="Dke"),{Dstem:"甲",Dji:[],Dke:[]}],
  ["same-site D negative",extras,{Dji:[1,2]}],["other-site D negative",extras,{Dji:[1,4]}],
  ["same-site Y negative",extras,{Yji:[1,2]}],["other-site Y negative",extras,{Yji:[1,4]}],
  ["empty marks",extras,{Nke:[],Dji:[],Dke:[],Yji:[],Yflow:[]}],
  ["empty stems",extras,{Nstem:null,Dstem:null,Ystem:null}],
  ["same site F only",extras,{Dji:[2],Yji:[2]}],
  ["not due",extras,{}, "D"]
 ];
 for(const [label,extra,patch,phase="Y"] of scenarios)for(const permission of ["table","observed"]){
  let hidden=buildInput(raw,phase,permission,layouts,[]);
  for(const [id,v] of extra){const a=by[id];if(hidden.anchors[a.layer])hidden.rows.push(mk(hidden,id,v));}
  for(const [id,v] of Object.entries(patch)){const a=by[id];if(!hidden.anchors[a.layer])continue;let q=v;if(a.name&&Array.isArray(v))q=v.flatMap(k=>domains(hidden,a)[k]);hidden=apply(hidden,a,q);}
  const start=cp(hidden);start.rows=[];for(const a of Object.values(start.anchors))delete a.stem;
  const truth=actual(hidden,t,flow).states,ref=independent(hidden,flow);if(!eq(truth,ref))failures.push({stage:"full reference",label,permission,truth,ref});
  const ask=observer(hidden);
  for(const policy of ["fixed","direct","relevant"])for(const budget of [3,6,10]){
   const z=trace(start,ask,policy,budget,t,flow),stable=Object.entries(z.certificate.facts).filter(([,v])=>v.stable),wrong=stable.filter(([k,v])=>v.current!==truth[k]),truthIn=Object.entries(z.certificate.facts).every(([k,v])=>v.possible.includes(truth[k]));
   const actualConflict=facts.filter(k=>truth[k]==="C"),missed=actualConflict.filter(k=>z.final[k]!=="C"),premature=facts.filter(k=>z.final[k]==="T"&&truth[k]!=="T");
   if(wrong.length||!truthIn||z.checks.some(x=>!x))failures.push({stage:"trace",label,permission,policy,budget,wrong,truthIn,checks:z.checks});
   records.push({label,permission,phase,policy,budget,truth,...z,metrics:{stable:stable.length,stableT:stable.filter(([,v])=>v.current==="T").length,falseStable:wrong.length,missedConflict:missed.length,actualConflict:actualConflict.length,prematureIfUnqualified:premature.length,exact:facts.filter(k=>z.final[k]===truth[k]).length}});
  }
  if(["complete","historical two conflicts"].includes(label)&&permission==="table"){
   let i=start;for(const id of ["Nstem","Dstem","Ystem"])i=apply(i,by[id],ask(by[id]));
   const a=actual(i,t,flow),c=classify(i,avail(i).filter(x=>!["Nstem","Dstem","Ystem"].includes(x.id)),flow,a.states);
   legacy.push({label,prefix:a.states,certificate:c,truth,laterWithdrawn:facts.filter(k=>a.states[k]==="T"&&truth[k]!=="T")});
  }
 }
 const aggregate=[];for(const permission of ["table","observed"])for(const budget of [3,6,10])for(const policy of ["fixed","direct","relevant"]){
  const rs=records.filter(r=>r.permission===permission&&r.budget===budget&&r.policy===policy);
  aggregate.push({permission,budget,policy,n:rs.length,paid:rs.reduce((s,r)=>s+r.paid,0),worst:Math.max(...rs.map(r=>r.paid)),search:rs.reduce((s,r)=>s+r.search,0),...Object.fromEntries(Object.keys(rs[0].metrics).map(k=>[k,rs.reduce((s,r)=>s+r.metrics[k],0)]))});
 }
 const lu=buildInput(raw,"Y","observed",layouts,[]);for(const a of Object.values(lu.anchors))delete a.stem;
 const ls=luSite(lu),candidates=S.split("").filter((_,j)=>LU[j]===ls),n0=local(lu,"N",flow,false),n1=local(lu,"N",flow,true);
 return {summary:{sourceGroups:1,scenarios:scenarios.length,traces:records.length,failures:failures.length,archiveTraces:archive.traces.length},aggregate,failures,legacy,lu:{site:ls,candidates,n0,n1,permission:"diagnostic; no observation fabricated, explicit separate permission"},records};
}
