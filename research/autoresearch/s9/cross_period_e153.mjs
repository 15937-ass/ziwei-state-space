import {projectAt} from './example_a_e153.mjs';
import {openPositionCompatibility} from './position_compatibility_e153.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),L=["N","D","Y"],K=["禄","权","科","忌"],AK={N:"natal",D:"decade",Y:"annual"},valid=x=>typeof x==="string"&&!!x.trim(),site=x=>Number.isInteger(x)&&x>=0&&x<12,mod=x=>(x+12)%12;
const lu=[2,3,5,6,5,6,8,9,11,0]; // 初39第十二诀；原局干，不用限羊陀代替
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const unique=a=>a.filter((r,k)=>!a.slice(0,k).some(x=>equal(x,r)));
const conjunction=xs=>xs.includes("C")?"C":xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U";
function placement(rows,expected=null,derive=false){
 const pos=[...new Set(rows.filter(r=>r.value==="T").map(r=>r.site))];
 const conflict=pos.length>1||pos.some(s=>rows.some(r=>r.site===s&&r.value==="F"))||expected!==null&&(pos.some(s=>s!==expected)||rows.some(r=>r.site===expected&&r.value==="F"));
 const state=conflict?"C":pos.length===1?"T":derive&&expected!==null?"T":"U";
 return {state,site:state==="T"?(pos[0]??expected):null,basis:state!=="T"?"unresolved":pos.length?"observed":"derived",rows:cp(rows),expected};
}
const at=(p,s)=>p.state==="T"?(p.site===s?"T":"F"):p.state;
export function buildInput(raw,phase,permission,layouts,supplement=[]){
 const p=projectAt(raw,phase,"observed",layouts),i=p.input,rank=L.indexOf(phase),anchors=Object.fromEntries(Object.entries(i.anchors).map(([k,a])=>[a.layer,a]));
 // Supplemental rows are optional explicit observations, never author conclusions. Raw release is caller's trusted observation envelope.
 const extra=unique(supplement.filter(r=>L.includes(r.release)&&L.indexOf(r.release)<=rank&&r.chart===i.chart&&L.includes(r.layer)&&L.indexOf(r.layer)<=rank&&anchors[r.layer]?.period===r.period&&site(r.site)&&valid(r.name)&&valid(r.source)&&["T","F"].includes(r.value)).map((r,k)=>({chart:r.chart,layer:r.layer,period:r.period,name:r.name,site:r.site,value:r.value,source:"s"+(k+1)})));
 const rows=unique([...i.overlays,...extra].map(({chart,layer,period,name,site,value,source})=>({chart,layer,period,name,site,value,source})));
 return {chart:i.chart,anchors,physical:Object.values(i.cells).flatMap(c=>c.rows).map(({chart,layer,period,name,site,value,source})=>({chart,layer,period,name,site,value,source})),rows,phase,permission};
}
export function solveCross(input,t,flow){
 const i=cp(input),derive=i.permission==="table",positions={},marks=[],scoped={},facts={},checks=[];
 const admitted=i.physical.filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&site(r.site)&&valid(r.source)&&["T","F"].includes(r.value));
 for(const name of [...new Set(admitted.map(r=>r.name))].sort())positions[name]=placement(admitted.filter(r=>r.name===name));
 const get=n=>positions[n]??placement([]),epoch=l=>i.anchors[l],index=l=>{const s=epoch(l)?.stem;return typeof s==="string"&&s.length===1?t.stems.indexOf(s):-1;};
 const current=l=>i.rows.filter(r=>r.chart===i.chart&&r.layer===l&&r.period===epoch(l)?.period&&site(r.site)&&valid(r.source)&&["T","F"].includes(r.value));
 function mark(l,k,n){
  const a=epoch(l),j=index(l),p=get(n),wanted=j<0?null:t.rows[j][K.indexOf(k)],raw=current(l).filter(r=>r.name.endsWith("化"+k)),own=raw.filter(r=>r.name===n+"化"+k);
  if(!a)return {state:"U",site:null,basis:"unreleased",rows:[]};
  const req={chart:i.chart,anchors:[a],physical:i.physical,rows:raw.map(r=>({...r,kind:k,carrier:r.name.slice(0,-2)})),requirements:[{kind:k,carrier:n,binding:{chart:i.chart,layer:l,period:a.period,source:a.source},source:"caller mark predicate"}]};
  const s=openPositionCompatibility(req,t,i.permission),audit=s.consume(s.answer);checks.push({layer:l,kind:k,name:n,pass:audit.audit.pass});
  const truth=audit.answer?.positionFacts[0]?.state??"U",pos=placement(own,p.state==="T"?p.site:null,false);
  let state=p.state==="C"?"C":truth==="C"||pos.state==="C"||wanted!==null&&wanted!==n&&own.some(r=>r.value==="T")?"C":wanted!==null&&wanted!==n?"F":p.state!=="T"?"U":truth==="F"?"F":own.some(r=>r.value==="T"&&r.site===p.site)&&truth==="T"?"T":derive&&truth==="T"&&wanted===n?"T":"U";
  return {layer:l,period:a.period,name:n,kind:k,state,site:state==="T"?p.site:null,physicalId:state==="T"?JSON.stringify([i.chart,"P","fixed",p.site,n]):null,basis:state==="T"?(own.some(r=>r.value==="T"&&r.site===p.site)?"observed":"derived"):"unresolved",rows:raw,physical:p,tableCarrier:wanted,anchor:a,audit:truth};
 }
 // Only current admitted layers. Keep one physical star and separate scoped attributes.
 for(const l of L.filter(l=>epoch(l))){
  const j=index(l),names=[...new Set([...Object.keys(positions),...current(l).filter(r=>/化[禄权科忌]$/.test(r.name)).map(r=>r.name.slice(0,-2))])];
  for(const k of K)for(const n of names.filter(n=>j>=0&&t.rows[j][K.indexOf(k)]===n||current(l).some(r=>r.name===n+"化"+k)))marks.push(mark(l,k,n));
  const a=epoch(l),s=lu[j];
  scoped[l]={};
  for(const [n,x] of [["擎羊",s===undefined?null:mod(s+1)],["陀罗",s===undefined?null:mod(s-1)],["流昌",l==="N"||j<0?null:flow[j][5]]]){
   if(l==="N"&&n==="流昌")continue;
   const p=placement(current(l).filter(r=>r.name===n),x,derive);
   scoped[l][n]={...p,layer:l,period:a.period,identity:p.state==="T"?JSON.stringify([i.chart,l,a.period,n,p.site]):null,anchor:a};
  }
 }
 const getMark=(l,k,n)=>marks.find(m=>m.layer===l&&m.kind===k&&m.name===n)??{state:epoch(l)&&index(l)>=0&&t.rows[index(l)][K.indexOf(k)]!==n?"F":"U",site:null,basis:"unresolved"};
 const nc=getMark("N","科","文昌"),dc=getMark("D","忌","文昌"),dq=getMark("D","科","文曲"),yq=getMark("Y","忌","文曲"),yflow=scoped.Y?.流昌??placement([]),sheep=scoped.N?.擎羊??placement([]),tuo=scoped.N?.陀罗??placement([]);
 const same=(a,b)=>conjunction([a.state,b.state])==="T"?(a.site===b.site?"T":"F"):conjunction([a.state,b.state]);
 const dcenter=epoch("D")&&site(epoch("D").root)?mod(epoch("D").root+8):null,ji=get("天机");
 const opp=dc.state==="T"&&dcenter!==null?conjunction([dc.site===mod(dcenter+6)?"T":"F",at(ji,dcenter)]):conjunction([dc.state,ji.state,dcenter===null?"U":"T"]);
 const clip=conjunction([dc.state,sheep.state,tuo.state]);const clipState=clip==="T"?([sheep.site,tuo.site].sort((a,b)=>a-b).join(",")===[mod(dc.site+1),mod(dc.site-1)].sort((a,b)=>a-b).join(",")?"T":"F"):clip;
 function fact(id,state,deps,meaning){facts[id]={state,deps,meaning};}
 fact("N_CHANG_KE",nc.state,[nc],"原局文昌科（干表推导与明见分开）");
 fact("D_CHANG_JI",dc.state,[dc],"大限文昌忌");
 fact("D_QU_KE",dq.state,[dq],"大限文曲科");
 fact("SAME_CHANG_CROSS_PERIOD",nc.state==="T"&&dc.state==="T"?(nc.physicalId===dc.physicalId?"T":"F"):conjunction([nc.state,dc.state]),[nc,dc],"同一物理文昌原科限忌，非同层冲突");
 fact("D_OPPOSITE",opp,[dc,{financeCenter:dcenter,tianji:ji}],"限财亥与限忌原位对拱");
 fact("N_CLIP_D_JI",clipState,[dc,sheep,tuo],"原局羊陀夹大限化忌的物理载星位置");
 fact("Y_QU_JI",yq.state,[yq],"流年文曲忌");
 fact("Y_FLOW_COLOCATION",same(yq,yflow),[yq,yflow],"本期不同身份同度，不转化或叠加");
 const physical=Object.entries(positions).filter(([,p])=>p.state==="T").map(([n,p])=>({id:JSON.stringify([i.chart,"P","fixed",p.site,n]),name:n,site:p.site,basis:p.basis}));
 // Natal auxiliary entities are physical too, without merging with D/Y counterparts.
 for(const n of ["擎羊","陀罗"]){const p=scoped.N?.[n];if(p?.state==="T")physical.push({id:JSON.stringify([i.chart,"P","fixed",p.site,n]),name:n,site:p.site,basis:p.basis});}
 const allowed=Object.entries(facts).filter(([,v])=>v.state==="T").map(([k])=>k);
 return {physical,marks,scoped,facts,allowed,checks,limits:{strength:"U",event:"U",transfer:"U"},stop:"bounded facts; no licensed strength function"};
}
export function openCross(input,t,flow){
 const authority=freeze(cp({input,t,flow})),calculate=()=>solveCross(authority.input,authority.t,authority.flow),answer=calculate();
 const consume=c=>{try{const a=cp(c),ok=equal(a,calculate())&&a.checks.every(x=>x.pass);return {audit:{pass:ok},answer:ok?freeze(a):null};}catch(e){return {audit:{pass:false,error:String(e)},answer:null};}};
 return {answer,consume};
}
// Baselines intentionally lose identity or period. Their outputs are compared to scoped attribute tuples, not prediction labels.
export function baselineViews(a){
 const ts=a.marks.filter(m=>m.state==="T").map(m=>({id:m.physicalId,name:m.name,layer:m.layer,period:m.period,kind:m.kind})),latest=L.filter(l=>ts.some(t=>t.layer===l)).at(-1);
 return {scoped:ts,current:ts.filter(x=>x.layer===latest),overwrite:[...new Map(ts.map(x=>[x.id,x])).values()],merged:[...new Map(ts.map(x=>[x.name+"|"+x.kind,{name:x.name,kind:x.kind}])).values()]};
}
