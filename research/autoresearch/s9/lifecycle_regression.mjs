import {same} from './core.mjs';
import {starRows} from './adapters.mjs';
import {rowEntry,closureEntry,createLedger,applyEvent,evaluateLedger,buildConfig} from './lifecycle.mjs';
export function packState(s){return {status:s.status,claims:Object.fromEntries(Object.entries(s.claims).map(([k,v])=>[k,{state:v.state,support:v.support,pending:v.pending,failed:v.failed,conflicted:v.conflicted}]))};}

export function claimCode(c){return c.state==="supported"?"S:"+c.support.join(","):c.state==="pending"?"P":c.state==="unsupported"?"N":c.state==="conflicted"?"C":"NA";}

export function clearGroup(s){
 const z=packState(s);
 return {status:Object.fromEntries(Object.keys(z.status).map(k=>[k,"U"])),claims:Object.fromEntries(Object.entries(z.claims).map(([k,v])=>[k,{state:"pending",support:[],pending:[...new Set([...v.support,...v.pending,...v.failed,...v.conflicted])],failed:[],conflicted:[]}]))};
}

export function expectedChecks(step,previous,got){
 const out=[];
 for(const [k,want] of Object.entries(step.paths)){
  const actual=got.status[k],prev=previous?.paths[k],kind=step.op==="invalidate"&&prev==="T"&&want==="T"?"retain_path":step.op==="invalidate"&&prev==="T"&&["U","F"].includes(want)?"withdraw_path":step.op==="restore"&&prev!=="T"&&want==="T"?"restore_path":want==="C"?"conflict_path":want==="U"?"unknown_path":"path";
  out.push({type:"path",k,kind,want,actual,pass:actual===want});
 }
 for(const [k,want] of Object.entries(step.claims)){
  const actual=claimCode(got.claims[k]),prev=previous?.claims[k],before=prev?.startsWith("S:"),after=want.startsWith("S:");
  const kind=step.op==="invalidate"&&before&&after?"retain_claim":step.op==="invalidate"&&before&&!after&&["P","N"].includes(want)?"withdraw_claim":step.op==="restore"&&!before&&after?"restore_claim":want==="C"?"conflict_claim":want==="P"?"unknown_claim":"claim";
  out.push({type:"claim",k,kind,want,actual,pass:actual===want});
 }
 return out;
}

export function scenarioEvents(sc,c){
 const pairs=sc.topic==="career"?["initial","positive","adverse","scopeCheck"].flatMap(k=>c[k]):c.rows;
 const rows=starRows(pairs,sc.source).map(rowEntry),byName=new Map();
 for(const r of rows){if(byName.has(r.row.name))throw Error("fixture name ambiguous");byName.set(r.row.name,r);}
 const ref=x=>{const r=byName.get(x);if(!r)throw Error("unknown reference "+x);return r;};
 const closures=sc.coverage.map(x=>closureEntry({source:sc.source+":coverage",layer:"N",period:"N",key:x.key,dependsOn:x.dependsOn.map(n=>ref(n).id)}));
 return sc.steps.map(step=>{
  const {op,ref:name}=step;let event;
  if(op==="observe_all")event={type:"add",records:[...rows,...closures]};
  else if(op==="reissue")event={type:"add",records:[ref(name)]};
  else if(op==="add_independent"||op==="add_negative"||op==="add_wrong_scope"){
   const base=ref(name).row,r=op==="add_independent"?rowEntry({...base,source:base.source+":independent"}):op==="add_negative"?rowEntry({...base,source:base.source+":negative",value:"F"}):rowEntry({...base,source:base.source+":wrong_scope",layer:"Y",period:"other"});
   byName.set(op==="add_independent"?"independent:"+name:op==="add_negative"?"negative:"+name:"wrong_scope",r);event={type:"add",records:[r]};
  }else event={type:op,ids:[ref(name).id]};
  return event;
 });
}

export function lifecycleScore(fixture,input){
 const fc=input["E121_fixture.json"],ff=input["E122_fixture.json"],metadata=input["E123_fixture.json"].metadata;
 const methods=["recompute","append_only","clear_group"],stats=Object.fromEntries(methods.map(m=>[m,{total:0,match:0,byKind:{},errors:[]}]));
 const runs=[],controls=[],savedConfigs=[];
 function control(id,pass,details={}){controls.push({id,pass,...details});}
 for(const sc of fixture.scenarios){
  const f=sc.topic==="career"?fc:ff,c=f.cases[sc.case],cfg=buildConfig(sc.topic,c,sc.mode,f,metadata),events=scenarioEvents(sc,c);
  let led=createLedger(),append=createLedger();const saved={},trace=[];
  for(const [i,event] of events.entries()){
   const step=sc.steps[i];led=applyEvent(led,event);
   if(event.type==="add")append=applyEvent(append,event);
   const direct=evaluateLedger(led,cfg),other=evaluateLedger(append,cfg),group=event.type==="invalidate"?clearGroup(direct):direct;
   const outputs={recompute:direct,append_only:other,clear_group:group};
   const scores={};
   for(const m of methods){
    const rows=expectedChecks(step,sc.steps[i-1],outputs[m]);scores[m]=rows;
    for(const r of rows){const s=stats[m];s.total++;s.match+=r.pass;const q=s.byKind[r.kind]??={n:0,correct:0};q.n++;q.correct+=r.pass;if(!r.pass)s.errors.push({scenario:sc.id,i,op:step.op,ref:step.ref,...r});}
   }
   const projection=packState(direct);
   if(step.save)saved[step.save]={projection,roots:direct.roots};
   if(step.recover){
    const old=saved[step.recover];
    control(sc.id+"_recover_"+i,same(projection,old.projection)&&same(direct.roots,old.roots),{pathsAndRoots:same(direct.roots,old.roots),claimStates:same(projection,old.projection)});
   }
   // Recompute using just currently active record list in reverse order, ignoring historical events.
   const reverse={entries:[...led.entries].reverse()},fresh=evaluateLedger(reverse,cfg);
   control(sc.id+"_order_"+i,same(direct,fresh));
   const activeIds=new Set([...direct.active,...direct.activeClosures]);
   control(sc.id+"_provenance_"+i,Object.values(direct.roots).every(ids=>ids.every(id=>activeIds.has(id))));
   if(i>0&&step.op==="reissue"){
    control(sc.id+"_duplicate_"+i,same(projection,trace.at(-1).state)&&same(direct.roots,trace.at(-1).roots)&&led.entries.length===trace.at(-1).ledgerCount);
   }
   if(step.op==="add_wrong_scope")control(sc.id+"_wrong_scope_"+i,same(projection,trace.at(-1).state)&&same(direct.roots,trace.at(-1).roots));
   if(step.op==="add_independent")control(sc.id+"_independent_"+i,direct.active.length===trace.at(-1).activeCount+1&&same(projection,trace.at(-1).state)&&!same(direct.roots,trace.at(-1).roots));
   if(step.op==="add_negative"||step.ref?.startsWith("negative:")&&step.op==="restore"){
    if(Object.values(step.paths).includes("C"))control(sc.id+"_conflict_"+i,Object.values(direct.claims).some(c=>c.conflicts.some(x=>x.rows.some(r=>r.value==="T")&&x.rows.some(r=>r.value==="F"))));
   }
   trace.push({i,event,op:step.op,ref:step.ref,ledgerCount:led.entries.length,activeCount:direct.active.length,activeClosures:direct.activeClosures,state:projection,roots:direct.roots,observations:direct.observations,claims:direct.claims,baselines:{append_only:packState(other),clear_group:packState(group)},scores});
  }
  runs.push({scenario:sc.id,topic:sc.topic,mode:sc.mode,qualified:cfg.qualified,trace});
 }
 // Minimal independent API controls, not claims about actual charts.
 const row=rowEntry({source:"a",layer:"N",period:"N",name:"天同",site:11}),l=createLedger(),a=applyEvent(l,{type:"add",records:[row]}),b=applyEvent(a,{type:"invalidate",ids:[row.id]}),c=applyEvent(b,{type:"add",records:[row,row]}),d=applyEvent(c,{type:"restore",ids:[row.id]});
 control("inactive_reissue_no_resurrection",same(b,c)&&same(a,d)&&l.entries.length===0);
 let threw=0;for(const event of [{type:"restore",ids:["absent"]},{type:"add",records:[{...row,row:{...row.row,site:0}}]},{type:"add",records:[closureEntry({source:"a",layer:"Y",period:"I",key:"test",dependsOn:[row.id]})]}]){try{applyEvent(a,event)}catch{threw++}}
 control("reject_unknown_tampered_cross_scope",threw===3,{threw});
 return {stats,controls,runs};
}
