// Fresh observation after the bounded stopping contract: reopen, not pre-read.
import {openCross} from './cross_period_e153.mjs';
import {openSwitch} from './question_switch_e162.mjs';
import {key} from './natal_ke_e161.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>key(a)===key(b);
export function revisions(f,fp,e,d){
 const choose=(g,goal)=>g.runs.find(r=>r.goal===goal&&r.budget===2&&eq(r.ix,[1,1])).trace[1];
 const fi=cp(fp[choose(f,"all")].visible);
 const finance=i=>{const z=openCross(i,{...d.t,version:"E051/初39"},d.e.flowRows),a=z.answer;return {states:Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.state])),proof:Object.fromEntries(Object.entries(a.facts).map(([k,v])=>[k,v.deps])),allowed:a.allowed,limits:a.limits,audit:z.consume(a).audit.pass};};
 const before=finance(fi),newSheep={...fi.rows.find(r=>r.layer==="N"&&r.name==="擎羊"),value:"F",source:"fresh scoped counterproof"},s1={...fi,rows:fi.rows.concat(newSheep)},after1=finance(s1),newFlow={...fi.rows.find(r=>r.layer==="Y"&&r.name==="流昌"),value:"F",source:"fresh scoped counterproof"},s2={...s1,rows:s1.rows.concat(newFlow)},after2=finance(s2);
 const allKeys=Object.keys(before.states),changed=(a,b)=>allKeys.filter(k=>a.states[k]!==b.states[k]),withdrawn=(a,b)=>a.allowed.filter(k=>!b.allowed.includes(k));
 const financePass=before.audit&&after1.audit&&after2.audit&&eq(changed(before,after1),["N_CLIP_D_JI"])&&eq(changed(after1,after2),["Y_FLOW_COLOCATION"])&&before.states.N_CLIP_D_JI==="T"&&before.states.Y_FLOW_COLOCATION==="T"&&after1.states.N_CLIP_D_JI==="C"&&after2.states.Y_FLOW_COLOCATION==="C"&&after2.limits.event==="U";
 // Form a common visible state by combining two actual paid disjoint receipts from same cohort.
 const ex=cp(e.tracePool[choose(e,"exam")].visible),rep=e.tracePool[choose(e,"reputation")].paid[0][1];ex.rows=ex.rows.concat(cp(rep));
 const sw=(i,g)=>{const x=openSwitch(i,g,d.p,d.t),a=x.answer;return {gate:a.gate,claims:a.claims,conditional:a.conditional,notLicensed:a.notLicensed,retained:a.retained,next:a.next,event:a.event,audit:x.consume(a).pass};};
 const queries=["reputation","competition","exam"],a=queries.map(g=>sw(ex,g)),neg={...ex.rows.find(r=>r.name==="文昌"&&r.layer==="P"),value:"F",source:"fresh scoped counterproof"},nx={...ex,rows:ex.rows.concat(neg)},b=queries.map(g=>sw(nx,g));
 const examPass=[...a,...b].every(x=>x.audit&&x.event==="U")&&a[0].retained.includes("R177_BASE")&&eq(a[0].retained,b[0].retained)&&a[1].retained.includes("I109_COMP")&&a[2].retained.includes("I109_EXAM")&&!b[1].retained.includes("I109_COMP")&&!b[2].retained.includes("I109_EXAM")&&b[2].notLicensed.some(x=>x.id==="I109_EXAM"&&x.state==="C");
 return {finance:{input:fi,before,updates:[{row:newSheep,answer:after1,withdrawn:withdrawn(before,after1)},{row:newFlow,answer:after2,withdrawn:withdrawn(after1,after2)}],pass:financePass},exam:{input:ex,queries,before:a,update:neg,after:b,pass:examPass},pass:financePass&&examPass};
}
