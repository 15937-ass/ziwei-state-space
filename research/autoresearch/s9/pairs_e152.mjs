import {openCheckedExam} from './exam_e152_checked.mjs';
import {natalExam} from './exam_e152.mjs';
import {referenceNatal,generateMain,visibleKey} from './score_e152.mjs';
import {unifiedAnswer} from './unified_answer.mjs';
import {examConditions} from './exam_conditions.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),sort=x=>x.slice().sort(),ids=a=>sort((a.claims??a.items??[]).map(x=>x.id)),R=Array.from({length:12},(_,i)=>i),CQ=["文昌","文曲"],G="TL_GENERAL",W="FORM_WITNESS",F="TL_FORM",L="TL_WEAK",full=sort([G,W,F]),general=[G],structure=[W],both=sort([G,W]),weak=sort([G,L]);
const omit=(i,n)=>{i.rows=i.rows.filter(r=>!n.includes(r.name));};
const set=(i,n,patch)=>{i.rows=i.rows.map(r=>r.name===n?{...r,...patch}:r);};
const positive=(i,n)=>i.rows.find(r=>r.name===n&&r.value==="T");
const baseAt=(base,h)=>{const i=cp(base);set(i,"文昌",{site:(10-h+12)%12});set(i,"文曲",{site:(4+h)%12});return i;};
function comparison(i,t,prior,book,criteria,permission){
 const s=openCheckedExam(i,permission,t,prior,book,criteria),c=s.consume(s.answer),a=s.answer.answer,root=i.anchors.natal.root,ke=i.rows.some(r=>r.chart===i.chart&&r.layer==="N"&&r.period===i.anchors.natal.period&&r.name==="天梁化科"&&r.site===root&&r.value==="T");
 const direct=referenceNatal(i,permission,prior),out={stemOnly:i.anchors.natal.stem==="己"?[G]:[],stemPlusKe:i.anchors.natal.stem==="己"&&ke?[G]:[],E143:ids(unifiedAnswer(i,book)),E146:ids(examConditions(i)),direct:direct.ids,new:ids(a)};
 return {audit:c.audit,methods:out,answer:a};
}
const methods=["stemOnly","stemPlusKe","E143","E146","direct","new"];
export function scorePairs(f,t,prior,book,criteria,negative){
 const cases=[],checks=[],pairs=[],attacks=[],counts={};const check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 for(const name of ["ziForm","wuForm"]){
 const b=cp(f.bases[name]),root=b.anchors.natal.root,good=cp(b),r=positive(b,"天梁化科");
 const transforms=[
 ["withdraw Ke",i=>omit(i,["天梁化科"]),structure,structure],
 ["wrong Ke layer",i=>set(i,"天梁化科",{layer:"Y",period:"Y1"}),structure,structure],
 ["wrong Ke period",i=>set(i,"天梁化科",{period:"N2"}),structure,structure],
 ["wrong Ke carrier",i=>set(i,"天梁化科",{name:"太阳化科"}),structure,structure],
 ["wrong Ke site",i=>set(i,"天梁化科",{site:(root+1)%12}),structure,structure],
 ["negative Ke only",i=>set(i,"天梁化科",{value:"F"}),structure,structure],
 ["positive plus negative Ke",i=>i.rows.push({...r,value:"F",source:"counterproof"}),structure,structure],
 ["extra incompatible Ke",i=>i.rows.push({...r,name:"太阳化科",source:"wrong carrier"}),structure,structure],
 ["negative-only outside root",i=>{omit(i,["天梁化科"]);for(const site of R.filter(s=>s!==root))i.rows.push({...r,site,value:"F",source:"negative-only outside root"});},structure,structure],
 ["foreign Ke",i=>set(i,"天梁化科",{chart:"B"}),structure,structure],
 ["remove both fixed stars",i=>omit(i,CQ),general,general],
 ["remove Chang only",i=>omit(i,["文昌"]),general,full],
 ["remove Qu only",i=>omit(i,["文曲"]),both,full],
 ["contradict Chang",i=>i.rows.push({...positive(i,"文昌"),value:"F",source:"fixed counterproof"}),general,general],
 ["contradict Qu",i=>i.rows.push({...positive(i,"文曲"),value:"F",source:"fixed counterproof"}),general,general],
 ["remove Lu",i=>omit(i,["禄存"]),general,general],
 ["remove trine Tiantong",i=>omit(i,["天同"]),both,both],
 ["foreign irrelevant",i=>i.rows.push({...r,chart:"B",name:"太阳化科",source:"foreign"}),full,full],
 ];
 for(const [id,mut,wObs,wDer] of transforms)for(const permission of ["observed","derived"]){
 const changed=cp(b);mut(changed);const a=comparison(good,t,prior,book,criteria,permission),z=comparison(changed,t,prior,book,criteria,permission),expected=permission==="observed"?wObs:wDer,rest=comparison(good,t,prior,book,criteria,permission);
 const pass=a.audit.pass&&z.audit.pass&&rest.audit.pass&&equal(a.methods.new,full)&&equal(z.methods.new,expected)&&equal(a.answer,rest.answer);
 const removed=full.filter(x=>!expected.includes(x)),retained=full.filter(x=>expected.includes(x)),key=id.startsWith("remove")||id.startsWith("contradict")?"structure_control":id==="foreign irrelevant"?"irrelevant_control":"ke_control";
 for(const method of methods){const g=counts[permission+":"+method+":"+key]??={permission,method,group:key,pairs:0,bothCorrect:0,binaryPairs:0,failedToWithdraw:0,wrongWithdrawal:0,extra:0,validAnswer:0,missing:0};
 const x=a.methods[method],y=z.methods[method];g.pairs++;g.bothCorrect+=+(equal(x,full)&&equal(y,expected));g.binaryPairs+=+(x.includes(G)===full.includes(G)&&y.includes(G)===expected.includes(G));g.failedToWithdraw+=removed.filter(k=>y.includes(k)).length;g.wrongWithdrawal+=retained.filter(k=>!y.includes(k)).length;g.extra+=y.filter(k=>!expected.includes(k)).length;g.missing+=expected.filter(k=>!y.includes(k)).length;g.validAnswer+=+(y.length>0&&y.every(k=>expected.includes(k)));}
 pairs.push({base:name,permission,id,expected:{base:full,changed:expected,removed,retained},baseMethods:a.methods,changedMethods:z.methods,restore:rest.methods.new,changed:changed,answer:z.answer,audit:z.audit,pass});
 check(name+":"+permission+":"+id,pass,{a:a.methods.new,z:z.methods.new,expected,audit:z.audit});
 }
 // Weak and single-visible contrast at the same exact stem and root, independently select h by explicit membership.
 const d=[root,(root+4)%12,(root+8)%12,(root+6)%12],hs=R.map(h=>({h,c:d.includes((10-h+12)%12),q:d.includes((4+h)%12)}));
 for(const h of hs){const i=baseAt(b,h.h),w=h.c&&h.q?full:h.c?both:h.q?general:weak;
 for(const permission of ["observed","derived"]){const z=comparison(i,t,prior,book,criteria,permission),pass=z.audit.pass&&equal(z.methods.new,w);cases.push({name,permission,h:h.h,expected:w,actual:z.methods,pass});check("full hour:"+name+":"+permission+":"+h.h,pass,{actual:z.methods.new,w,audit:z.audit});}}
 }
 for(const permission of ["observed","derived"]){const s=openCheckedExam(negative.input,permission,t,prior,book,criteria),c=s.consume(s.answer);check("first fault repair:"+permission,c.audit.pass&&equal(ids(c.answer.answer),structure),{audit:c.audit,ids:ids(s.answer.answer)});}
 const good=f.bases.ziForm,s=openCheckedExam(good,"derived",t,prior,book,criteria);
 for(const [id,mut] of [
 ["forged source",a=>a.answer.claims[0].source="unknown"],["altered strength",a=>a.answer.claims.find(x=>x.id===F).limit="guaranteed success"],["remove evidence",a=>a.answer.claims.find(x=>x.id===G).evidence=a.answer.claims.find(x=>x.id===G).evidence.filter(r=>r.name!=="天梁化科")],["invent event",a=>a.answer.globalConclusion="T"],["fake hour",a=>a.answer.physical.hours=[11]],["wrong application period",a=>a.answer.claims[0].appliesPeriod="Y1"],["wrong action",a=>a.answer.actions.push({type:"fixed_star_placement",name:"文曲"})],["delete independent claim",a=>a.answer.claims=a.answer.claims.filter(c=>c.id!==W)]
 ]){const bad=cp(s.answer);mut(bad);const c=s.consume(bad),pass=!c.audit.pass&&c.answer===null;attacks.push({id,pass,audit:c.audit});check("attack:"+id,pass);}
 const c=s.consume(s.answer);let frozen=false;try{c.answer.answer.claims[0].meaning="mutated";}catch(e){frozen=true;}check("consumed snapshot frozen",frozen&&s.consume(c.answer).audit.pass);
 return {summary:{pairs:pairs.length,pairsPassed:pairs.filter(x=>x.pass).length,fullHours:cases.length,fullHoursPassed:cases.filter(x=>x.pass).length,attacks:attacks.length,attacksPassed:attacks.filter(x=>x.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,sourceGroups:1},checks,counts:Object.values(counts),pairs,cases,attacks};
}
export function scoreMainQueries(records,t,prior,book,criteria){
 const checks=[],runs=[],counts={observed:0,derived:0},noChange={observed:0,derived:0};
 for(const r of records)for(const permission of ["observed","derived"]){
 const i=generateMain(r,prior,t),full=generateMain({...r,mask:3},prior,t),truth=referenceNatal(full,permission,prior),s=openCheckedExam(i,permission,t,prior,book,criteria),first=s.consume(s.answer),steps=[];
 let a=s.answer.answer,raw=cp(i),audits=[first.audit.pass];
 while(a.actions.some(x=>x.type==="fixed_star_placement")&&steps.length<2){
 const action=a.actions.find(x=>x.type==="fixed_star_placement"),row=full.rows.find(x=>x.name===action.name&&x.layer==="P"&&x.period==="fixed");
 if(!row||raw.rows.some(x=>equal(x,row)))break;
 raw.rows.push(row);
 const z=openCheckedExam(raw,permission,t,prior,book,criteria),b=z.answer.answer;audits.push(z.consume(z.answer).audit.pass);counts[permission]++;const unchanged=equal(ids(a),ids(b));noChange[permission]+=+unchanged;
 steps.push({action,row,before:ids(a),after:ids(b),noChange:unchanged});a=b;
 }
 const pass=audits.every(Boolean)&&equal(ids(a),truth.ids)&&a.globalConclusion==="U";
 checks.push({id:r.id+":"+permission,pass,...(pass?{}:{actual:ids(a),expected:truth.ids,audits,actions:a.actions})});
 runs.push({id:r.id,permission,paid:steps.length,steps,initial:ids(first.answer?.answer??s.answer.answer),final:ids(a),expected:truth.ids,pass});
 }
 return {summary:{runs:runs.length,passed:runs.filter(x=>x.pass).length,counts,noChange},checks,runs};
}
