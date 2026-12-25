import {buildInput,solveCross,openCross} from './cross_period_e151.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),stems="甲乙丙丁戊己庚辛壬癸",F=["N_CHANG_KE","D_CHANG_JI","D_QU_KE","SAME_CHANG_CROSS_PERIOD","D_OPPOSITE","N_CLIP_D_JI","Y_QU_JI","Y_FLOW_COLOCATION"];
const mk=(layer,name,site,value="T",release=layer)=>({chart:"A",layer,period:layer+"1",name,site,value,release,source:"synthetic explicit control"});
const positive=[mk("N","文昌化科",5),mk("D","文曲化科",9),mk("N","擎羊",6,"T","D"),mk("N","陀罗",4,"T","D")];
const actionDefs=[
 {id:"Nstem",layer:"N",kind:"stem"},{id:"Nke",layer:"N",name:"文昌化科",site:5},
 {id:"Nsheep",layer:"N",name:"擎羊",site:6},{id:"Ntuo",layer:"N",name:"陀罗",site:4},
 {id:"Dstem",layer:"D",kind:"stem"},{id:"Dji",layer:"D",name:"文昌化忌",site:5},
 {id:"Dke",layer:"D",name:"文曲化科",site:9},{id:"Ystem",layer:"Y",kind:"stem"},
 {id:"Yji",layer:"Y",name:"文曲化忌",site:9},{id:"Yflow",layer:"Y",name:"流昌",site:9}];
const states=a=>Object.fromEntries(F.map(k=>[k,a.facts[k].state]));
const distance=(a,b)=>F.filter(k=>a[k]!==b[k]).length;
const factsT=a=>F.filter(k=>a[k]==="T");
const apply=(i,a,value)=>{const x=cp(i);if(a.kind==="stem"){if(value!==undefined&&value!==null)x.anchors[a.layer].stem=value;else delete x.anchors[a.layer].stem;}else{x.rows=x.rows.filter(r=>!(r.layer===a.layer&&r.period===x.anchors[a.layer].period&&r.name===a.name));x.rows.push(...cp(value));}return x;};
const observe=(hidden,a)=>a.kind==="stem"?hidden.anchors[a.layer].stem??null:hidden.rows.filter(r=>r.chart===hidden.chart&&r.layer===a.layer&&r.period===hidden.anchors[a.layer].period&&r.name===a.name);
function hypothetical(i,a){
 if(a.kind==="stem")return [...stems].map(s=>({label:s,value:s}));
 const r={chart:i.chart,layer:a.layer,period:i.anchors[a.layer].period,name:a.name,site:a.site,source:"hypothetical not observed"};
 return [{label:"positive at candidate site",value:[{...r,value:"T"}]},{label:"negative at candidate site",value:[{...r,value:"F"}]},{label:"no returned observation",value:[]}];
}
function compareOptions(i,a,t,flow){
 const evaluated=hypothetical(i,a).map(x=>({label:x.label,states:states(solveCross(apply(i,a,x.value),t,flow))}));
 let best=[evaluated[0],evaluated[1]],max=-1;
 for(let j=0;j<evaluated.length;j++)for(let k=j+1;k<evaluated.length;k++){const d=distance(evaluated[j].states,evaluated[k].states);if(d>max){max=d;best=[evaluated[j],evaluated[k]];}}
 return {score:max,alternatives:best,changes:F.filter(k=>best[0].states[k]!==best[1].states[k])};
}
const fixed=actionDefs.map(x=>x.id),orderTable=["Nstem","Dstem","Ystem","Dji","Yji","Yflow","Nsheep","Ntuo","Nke","Dke"],orderObserved=["Dji","Yji","Yflow","Nke","Nsheep","Ntuo","Dke","Nstem","Dstem","Ystem"];
function directOrder(permission){return permission==="table"?orderTable:orderObserved;}
function compactProof(a){return Object.fromEntries(F.map(k=>[k,{state:a.facts[k].state,witnesses:a.facts[k].deps.map(d=>({layer:d.layer??null,period:d.period??null,name:d.name??null,kind:d.kind??null,site:d.site??null,basis:d.basis??null,physicalId:d.physicalId??null,financeCenter:d.financeCenter??null,tianji:d.tianji?{site:d.tianji.site,state:d.tianji.state}:null,rows:(d.rows??[]).map(r=>({layer:r.layer,period:r.period,name:r.name,site:r.site,value:r.value,source:r.source})),anchor:d.anchor??null}))}]));}
function metrics(visible,full){return {exact:F.filter(k=>visible[k]===full[k]).length,validPositive:F.filter(k=>visible[k]==="T"&&full[k]==="T").length,provisionalLaterWithdrawn:F.filter(k=>visible[k]==="T"&&full[k]!=="T"),missedPositive:F.filter(k=>visible[k]!=="T"&&full[k]==="T"),conflictsFound:F.filter(k=>visible[k]==="C"&&full[k]==="C").length};}
// Policy never receives hidden input. Only the environment reveal operation reads it.
export function choose(i,remaining,policy,t,flow){
 const options=remaining.map(a=>({id:a.id,...compareOptions(i,a,t,flow)}));
 const order=policy==="direct"?directOrder(i.permission):fixed;
 const sorted=options.slice().sort((a,b)=>(policy==="adaptive"?b.score-a.score:0)||order.indexOf(a.id)-order.indexOf(b.id));
 // Fixed/direct skip currently non-distinguishing actions if another can change a claim.
 const selected=policy==="adaptive"?sorted[0]:sorted.find(x=>x.score>0)??sorted[0];
 return {selected,options};
}
export function scoreQuery(raw,layouts,f,e100){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},flow=e100.flowRows,traces=[],checks=[];
 const cases=[
  {id:"original actual evidence",extra:[],edit:()=>{},expected:{observed:["D_CHANG_JI","D_OPPOSITE","Y_QU_JI","Y_FLOW_COLOCATION"],table:F}},
  {id:"synthetic complete explicit facts",extra:positive,edit:()=>{},expected:{observed:F,table:F}},
  {id:"synthetic original sheep and annual flow counterproof",extra:[...positive,mk("N","擎羊",6,"F","D"),mk("Y","流昌",9,"F")],edit:()=>{},expected:{observed:F.filter(k=>!["N_CLIP_D_JI","Y_FLOW_COLOCATION"].includes(k)),table:F.filter(k=>!["N_CLIP_D_JI","Y_FLOW_COLOCATION"].includes(k))}},
  {id:"synthetic change D stem and remove D Ji observation",extra:positive.filter(r=>r.layer!=="D"),edit:r=>{r.anchors.decade.stem="甲";r.overlays=r.overlays.filter(x=>x.layer!=="D");},expected:{observed:["N_CHANG_KE","Y_QU_JI","Y_FLOW_COLOCATION"],table:["N_CHANG_KE","Y_QU_JI","Y_FLOW_COLOCATION"]}}
 ];
 for(const scenario of cases)for(const permission of ["observed","table"]){
  const r=cp(raw);scenario.edit(r);const hidden=buildInput(r,"Y",permission,layouts,scenario.extra),full=solveCross(hidden,t,flow),truth=states(full);
  checks.push({id:"full:"+scenario.id+":"+permission,pass:equal(factsT(truth),scenario.expected[permission])});
  // Known physical star positions and the three explicitly disclosed root/epoch identities are identical for all policies.
  // Stems and the ten listed single-condition queries are withheld. No source text enters the policy.
  const start=cp(hidden);for(const a of Object.values(start.anchors))delete a.stem;start.rows=[];
  for(const policy of ["fixed","direct","adaptive"]){
   let i=cp(start),remaining=actionDefs.slice(),paid=0;const steps=[],snapshots=[];
   function snapshot(){const a=solveCross(i,t,flow),v=states(a);return {paid,states:v,metrics:metrics(v,truth),proof:compactProof(a),strength:a.limits.strength,event:a.limits.event};}
   snapshots.push(snapshot());
   while(remaining.length){
    const decision=choose(i,remaining,policy,t,flow),a=remaining.find(x=>x.id===decision.selected.id);
    const before=states(solveCross(i,t,flow)),result=observe(hidden,a); // one paid query, only here
    i=apply(i,a,result);remaining=remaining.filter(x=>x.id!==a.id);paid++;
    const after=states(solveCross(i,t,flow));
    steps.push({paid,action:a.id,candidates:decision.options.map(({id,score,changes})=>({id,score,changes})),alternativeCompletions:decision.selected.alternatives,readResult:result,before,after,changed:F.filter(k=>before[k]!==after[k]),noChange:equal(before,after)});
    if([3,6,10].includes(paid))snapshots.push(snapshot());
   }
   const final=solveCross(i,t,flow),s=openCross(i,t,flow),ok=equal(states(final),truth)&&s.consume(s.answer).audit.pass&&steps.length===10&&new Set(steps.map(x=>x.action)).size===10&&snapshots.every(x=>x.strength==="U"&&x.event==="U");
   checks.push({id:"full replay:"+scenario.id+":"+permission+":"+policy,pass:ok});
   traces.push({scenario:scenario.id,permission,policy,truth,steps,snapshots,stop:"all permitted conditions exhausted; no authorized strength or event inference",pass:ok});
  }
 }
 const aggregate=[];
 for(const permission of ["observed","table"])for(const budget of [3,6,10])for(const policy of ["fixed","direct","adaptive"]){
 const a=traces.filter(t=>t.permission===permission&&t.policy===policy).map(t=>t.snapshots.find(s=>s.paid===budget));
 aggregate.push({permission,budget,policy,scenarios:a.length,exact:a.reduce((s,x)=>s+x.metrics.exact,0),denominator:a.length*F.length,validPositive:a.reduce((s,x)=>s+x.metrics.validPositive,0),laterWithdrawn:a.reduce((s,x)=>s+x.metrics.provisionalLaterWithdrawn.length,0),missedPositive:a.reduce((s,x)=>s+x.metrics.missedPositive.length,0),conflictsFound:a.reduce((s,x)=>s+x.metrics.conflictsFound,0)});
 }
 return {summary:{sourceGroups:1,scenarios:cases.length,policies:3,traces:traces.length,checks:checks.length,passed:checks.filter(c=>c.pass).length,budgets:[3,6,10]},checks,aggregate,traces};
}
