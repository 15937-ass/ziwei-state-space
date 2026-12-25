import {project,projection,financeClean} from './stop_goal_e159.mjs';
import {independent} from './stop_e155.mjs';
import {key} from './conflict_reference_e158.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>key(a)===key(b);
const apply=(i,a,rows)=>({...i,rows:i.rows.filter(r=>!(r.chart===a.chart&&r.layer===a.layer&&r.period===a.period&&r.name===a.name)).concat(cp(rows))});
export function firstFault(f,d){
 const a=project(f.input,'finance',f.input.permission,d,[],{audit:true}),b=project(f.changed,'finance',f.changed.permission,d,[],{audit:true});
 const bare=independent(f.changed,d.e.flowRows),fixed=independent(financeClean(f.changed),d.e.flowRows);
 const cases=[{name:'foreign chart',input:f.changed},{name:'wrong period',input:{...f.input,rows:[...f.input.rows,{...f.wrong,chart:f.input.chart,period:'other'}]}},{name:'foreign physical',input:{...f.input,physical:[{...f.input.physical[0],chart:'foreign',site:0},...f.input.physical]}},{name:'wrong physical period',input:{...f.input,physical:[{...f.input.physical[0],period:'other',site:0},...f.input.physical]}}].map(c=>{const r=project(c.input,'finance',f.input.permission,d,[],{audit:true});return {name:c.name,state:r.status,checks:r.checks,pass:eq(r.status,a.status)&&r.checks.every(q=>q.pass)};});
 const actual=b.status,wrong=Object.keys(actual).filter(k=>actual[k]!==bare[k]);
 return {actual,bare,fixed,wrong,cases,pass:wrong.length===4&&eq(bare,f.failure.reference)&&eq(actual,f.failure.actual)&&eq(fixed,actual)&&cases.every(c=>c.pass)};
}
export function verifySaved(archive,d,group){
 const p=archive.pools,results=[];
 for(const s of group.saved){const r=archive.records.find(r=>eq(r.variant,s.variant)),actions=p.actions[r.actions],domains=p.domains[r.domains],full=r.traces.find(t=>t.policy==='full'&&t.budget===3);let i=cp(p.input[r.input]);
  for(const index of full.steps.slice(0,s.stops.old)){const st=p.step[index];i=apply(i,st.action,st.returned);}
  const now=project(i,group.topic,group.m,d,actions,{audit:true});
  for(const [goal,ws] of Object.entries(s.alternativeAtOldStop))for(const w of ws){let z=cp(i);for(const [id,k] of w.alternative.choices)z=apply(z,actions.find(a=>a.id===id),domains[id][k]);
   const q=project(z,group.topic,group.m,d,actions,{audit:true}),a=projection(now,goal)[w.field]??null,b=projection(q,goal)[w.field]??null;
   results.push({variant:s.variant,goal,field:w.field,choices:w.alternative.choices,current:a,alternative:b,pass:eq(a,w.current)&&eq(b,w.alternative.value)&&!eq(a,b)&&[...now.checks,...q.checks].every(x=>x.pass)});
  }
 }
 return results;
}
