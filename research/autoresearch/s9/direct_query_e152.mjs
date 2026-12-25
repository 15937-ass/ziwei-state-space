import {referenceNatal,generateMain} from './score_e152.mjs';
import {openCheckedExam} from './exam_e152_checked.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),CQ=["文昌","文曲"],sort=x=>x.slice().sort(),ids=a=>sort((a.claims??a.items??[]).map(c=>c.id));
// Direct method on the predeclared E146 full-major, positive carrier main set.
// It uses the explicit observation permission and two twelve-hour lookup sequences, without learned ordering.
export function directQueries(records,t,prior,book,criteria){
 const traces=[],checks=[],paid={observed:0,derived:0};
 for(const r of records)for(const permission of ["observed","derived"]){
 const raw=generateMain(r,prior,t),full=generateMain({...r,mask:3},prior,t),goal=referenceNatal(full,permission,prior),a=raw.anchors.natal,steps=[];
 let i=cp(raw);
 const initial=referenceNatal(i,permission,prior);
 const relevant=a.stem==="己"||a.stem==="戊";
 while(relevant){
 const have=CQ.filter(n=>i.rows.some(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===n&&r.value==="T"));
 if(have.length===2||permission==="derived"&&have.length>0)break;
 const name=CQ.find(n=>!have.includes(n)),before=referenceNatal(i,permission,prior);
 const row=full.rows.find(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===name);
 if(!row)throw Error("missing full observation");
 i.rows.push(row);paid[permission]++;
 const after=referenceNatal(i,permission,prior);
 steps.push({action:{type:"fixed_star_placement",name},returned:row,before,after});
 }
 const end=referenceNatal(i,permission,prior),newEntry=openCheckedExam(i,permission,t,prior,book,criteria),audit=newEntry.consume(newEntry.answer).audit;
 const pass=equal(end.ids,goal.ids)&&equal(end.ids,ids(newEntry.answer.answer))&&audit.pass;
 traces.push({id:r.id,permission,initial,steps,final:end,goal:goal.ids,stop:"fixed placement facts established or not relevant; no extra source strength",pass});
 checks.push({id:r.id+":"+permission,pass});
 }
 return {summary:{traces:traces.length,passed:checks.filter(c=>c.pass).length,paid},checks,traces};
}
export function checkAllConsumers(records,probes,unified,t,prior,book,criteria){
 const failures=[],checks=[];for(const [group,rs] of [["main",records],["probes",probes],["E143",unified]])for(const r of rs)for(const permission of ["observed","derived"]){
 const i=group==="main"?generateMain(r,prior,t):r.input,s=openCheckedExam(i,permission,t,prior,book,criteria),v=s.consume(s.answer),pass=v.audit.pass;
 checks.push({group,id:r.id,permission,pass});if(!pass)failures.push({group,id:r.id,permission,audit:v.audit});
 }
 // Source strings are provenance, not premise labels: change only those strings and compare reason IDs, candidates and stop.
 const sample=generateMain(records.find(r=>r.stem==="己"&&r.mask===3),prior,t);
 const renamed=cp(sample);renamed.rows=renamed.rows.map((r,k)=>({...r,source:"opaque "+k}));renamed.anchors.natal.source="opaque epoch";
 for(const permission of ["observed","derived"]){const a=openCheckedExam(sample,permission,t,prior,book,criteria).answer.answer,b=openCheckedExam(renamed,permission,t,prior,book,criteria).answer.answer;
 const pass=equal(ids(a),ids(b))&&equal(a.physical.hours,b.physical.hours)&&equal(a.actions,b.actions)&&a.stop===b.stop;checks.push({group:"opaque provenance",id:"rename",permission,pass});if(!pass)failures.push({group:"opaque provenance",permission});}
 return {summary:{checks:checks.length,passed:checks.filter(c=>c.pass).length},checks,failures};
}
