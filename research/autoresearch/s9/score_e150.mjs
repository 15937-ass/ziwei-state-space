import {openExampleA,sourceReceipt,projectAt,CASE_A_RELEASE} from './example_a_e150.mjs';
import {financeAcross,verifyFinance} from './finance_across.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),ids=a=>a?.claims.map(c=>c.id)??[],qids=a=>a?.quotes.map(c=>c.id)??[],doc="1cd57c205297f78004c0d59db7cb77b05ecad53313757e55d8f1c78600609e9a";
function physical(i,name){const p=Object.values(i.cells).flatMap(c=>c.rows??[]).filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===name&&["T","F"].includes(r.value)),pos=[...new Set(p.filter(r=>r.value==="T").map(r=>r.site))];return pos.length===1&&!p.some(r=>r.site===pos[0]&&r.value==="F")?pos[0]:null;}
function physicalBorrow(i,y,position){if(position===null||!y)return false;const c=(y.root+8)%12,op=(c+6)%12,target=i.cells[c],other=i.cells[op];return position===op&&target?.occupancy==="empty"&&!!target.occupancySource&&other?.occupancy==="occupied"&&!!other.occupancySource&&!i.links.some(l=>l.chart===i.chart&&l.layer==="Y"&&l.period===y.period&&l.role==="finance"&&l.view===c&&(l.sourceSite!==op||!l.source));}
function oracle(i,t,answer){
 const y=i.anchors.annual,d=i.anchors.decade,pos=physical(i,"文曲"),sun=physical(i,"太阳"),beam=physical(i,"天梁"),chang=physical(i,"文昌"),ji=j=>t.mutagen[j]?.[3];
 const yearIndex=typeof y?.stem==="string"&&y.stem.length===1?t.stems.indexOf(y.stem):-1,decIndex=typeof d?.stem==="string"&&d.stem.length===1?t.stems.indexOf(d.stem):-1;
 const correct=(a,n,site)=>{if(!a||site===null)return false;const rows=i.overlays.filter(r=>r.chart===i.chart&&r.layer===a.layer&&r.period===a.period&&r.name.endsWith("化忌"));return !rows.some(r=>r.value==="T"&&(r.name!==n+"化忌"||r.site!==site)||r.value==="F"&&r.name===n+"化忌"&&r.site===site);};
 const validY=yearIndex>=0&&ji(yearIndex)==="文曲"&&correct(y,"文曲",pos),flow=yearIndex>=0?t.flow[yearIndex][5]:null,flowOK=flow!==null&&!i.overlays.some(r=>r.chart===i.chart&&r.layer==="Y"&&r.period===y.period&&r.name==="流昌"&&(r.value==="T"&&r.site!==flow||r.value==="F"&&r.site===flow));
 const coloc=!!(validY&&flowOK&&pos===flow),qu=!!(validY&&physicalBorrow(i,y,pos)),sb=!!(y&&physicalBorrow(i,y,sun)&&physicalBorrow(i,y,beam)),opposite=!!(d&&decIndex>=0&&ji(decIndex)==="文昌"&&correct(d,"文昌",chang)&&(d.root+8+6)%12===chang&&physical(i,"天机")===(d.root+8)%12);
 const edges=d&&y?i.timeLinks.filter(r=>r.chart===i.chart&&r.kind==="contains"&&r.fromLayer==="D"&&r.toLayer==="Y"&&r.from===d.period&&r.to===y.period&&r.source):[],link=edges.some(r=>r.value==="T")&&!edges.some(r=>r.value==="F");
 const expected={Y_FLOW_COLOCATION:coloc,Y_JI_BORROW_CARRIER:qu,Y_BORROW_SUNBEAM:sb,D_JI_OPPOSITE:opposite,DY_CONTEXT:!!(link&&coloc&&opposite)},actual=ids(answer);
 return {expected,pass:Object.entries(expected).every(([k,v])=>actual.includes(k)===v)};
}
const summaryAnswer=a=>({claims:ids(a),quotes:qids(a),actions:a?.actions,stop:a?.stop,positions:a?.positions,derived:a?.derived,stages:Object.fromEntries(Object.entries(a?.stages??{}).map(([k,s])=>[k,{target:s.target.answer.status,origin:s.origin?.answer.status??null,mark:s.mark.state,carrier:s.mark.carrier,site:s.mark.site}])),time:a?.time?.state,carrier:a?.carrier?.compatibility});
export function scoreExtended(runs,layouts,f125,e100,f){
 const table={stems:f125.stems,mutagen:f125.mutagen,flow:e100.flowRows,mutagenSource:"E051/初39",flowSource:"E100 CORR-001"},ct={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},base=runs[2].input,receipt=sourceReceipt(base,doc),checks=[],replay=[],citationProbes=[],attacks=[],trace=[],prefix=[];
 const check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 function open(i,phase,permission="observed",options={}){return openExampleA(i,phase,permission,layouts,table,ct,{receipt,...options});}
 const phaseOf=i=>i.anchors.annual?"Y":i.anchors.decade?"D":"N";
 for(const r of runs){
 const i=r.input,phase=phaseOf(i),old=financeAcross(i,table),oldAudit=verifyFinance(i,old,table),z=open(i,phase,"observed",{receipt:r.id.startsWith("same geometry")?null:receipt}),a=z.answer,c=z.consume(a),o=a?oracle(a.visibleInput,table,a):{pass:false},sameOld=equal(old,r.answer);
 const structural=ids(old).filter(k=>!["N_CASE_QUALITY","Y_CASE_STRENGTH"].includes(k)),now=ids(a).filter(k=>k!=="Y_BORROW_SUNBEAM"),sameStructure=equal(structural,now),pass=oldAudit.pass&&sameOld&&c.audit.pass&&o.pass&&sameStructure;
 replay.push({id:r.id,phase,pass,old:ids(old),new:summaryAnswer(a),oldArchiveEqual:sameOld,structuralEqual:sameStructure,oracle:o,visibleInput:a?.visibleInput});
 check("replay:"+r.id,pass,{oldAudit,sameOld,sameStructure,o,old:structural,new:now});}
 const variants=[["baseline",()=>{}],["delete annual",i=>{delete i.anchors.annual;delete i.cells[3];i.overlays=i.overlays.filter(r=>r.layer!=="Y");i.links=[];i.timeLinks=[];}],["change annual stem",i=>i.anchors.annual.stem="甲"],["replace Mao cell",i=>{i.cells[3].occupancy="occupied";i.cells[3].occupancySource="future different";i.cells[3].rows=[{chart:"A",layer:"P",period:"fixed",name:"破军",site:3,value:"T",source:"future"}];}],["reverse year rows",i=>{i.overlays.reverse();i.links.reverse();i.timeLinks.reverse();}],["annual counterproof",i=>{i.overlays.push({...i.overlays.find(r=>r.layer==="Y"),value:"F",source:"future counterproof"});i.timeLinks.push({...i.timeLinks[0],value:"F",source:"future contrary"});}],["replace all annual evidence",i=>{i.anchors.annual={chart:"A",layer:"Y",period:"Y9",root:0,stem:"壬",source:"future altered"};i.cells[3]={site:3,chart:"A",occupancy:"occupied",occupancySource:"future changed",rows:[]};i.overlays=i.overlays.filter(r=>r.layer!=="Y");i.links=[];i.timeLinks=[];}]];
 for(const phase of ["N","D"])for(const permission of ["observed","layout"]){
 const visible=phase==="N"?[5,9]:[1,3,5,7,9,11],first=open(base,phase,permission,{visible}).answer;
 for(const [id,mut] of variants){const i=cp(base);mut(i);const z=open(i,phase,permission,{visible}),a=z.answer,pass=z.consume(a).audit.pass&&equal(first,a)&&!JSON.stringify(a).includes("己未")&&!JSON.stringify(a).includes("future");
 prefix.push({phase,permission,id,pass,answer:summaryAnswer(a),visibleInput:a?.visibleInput});check("full prefix:"+phase+":"+permission+":"+id,pass);}}
 for(const [id,edit,permit,wantN,wantY] of [
 ["genuine full",()=>{},true,true,true],["no trusted receipt",()=>{},false,false,false],
 ["rename natal witness",i=>i.cells[5].rows.find(r=>r.name==="文昌").source="renamed",true,false,true],
 ["rename annual witness",i=>i.overlays.find(r=>r.name==="文曲化忌").source="renamed",true,true,false],
 ["rename borrowed witness",i=>i.links[0].source="renamed",true,true,false],
 ["forged exact source strings without receipt",()=>{},false,false,false],
 ["wrong physical chart with copied provenance",i=>{i.chart="B";for(const c of Object.values(i.cells)){c.chart="B";for(const r of c.rows)r.chart="B";}for(const a of Object.values(i.anchors))a.chart="B";for(const r of [...i.links,...i.overlays,...i.timeLinks])r.chart="B";},true,false,false],
 ["year marker withheld, derivation remains",i=>i.overlays=i.overlays.filter(r=>r.name!=="文曲化忌"),true,true,false],
 ["year flow withheld, derivation remains",i=>i.overlays=i.overlays.filter(r=>r.name!=="流昌"),true,true,false],
 ["year scoped borrow withdrawn",i=>i.links=[],true,true,false],]){
 const i=cp(base);edit(i);const z=open(i,"Y","observed",{receipt:permit?receipt:null}),a=z.answer,c=z.consume(a),q=qids(a),pass=c.audit.pass&&q.includes("N_CASE_QUALITY")===wantN&&q.includes("Y_CASE_STRENGTH")===wantY&&ids(a).includes("Y_FLOW_COLOCATION");
 citationProbes.push({id,pass,claims:ids(a),quotes:q,receipt:permit});check("citation:"+id,pass);}
 for(const n of ["太阳","天梁","文曲"])for(const mode of ["visible","missing","contradiction","restore"]){
 const i=cp(base),r=i.cells[9].rows.find(x=>x.name===n),keep=mode==="visible"||mode==="restore";
 if(mode==="missing")i.cells[9].rows=i.cells[9].rows.filter(x=>x.name!==n);
 if(mode==="contradiction")i.cells[9].rows.push({...r,value:"F",source:"counterproof"});
 if(mode==="restore"){i.cells[9].rows.push({...r,value:"F",source:"counterproof"});i.cells[9].rows.pop();}
 const z=open(i,"Y"),a=z.answer,q=qids(a),o=oracle(a.visibleInput,table,a),expectedN=n==="文曲"||keep,expectedY=keep,pass=z.consume(a).audit.pass&&o.pass&&q.includes("N_CASE_QUALITY")===expectedN&&q.includes("Y_CASE_STRENGTH")===expectedY;
 citationProbes.push({id:n+":"+mode,pass,claims:ids(a),quotes:q,oracle:o});check("citation counter:"+n+":"+mode,pass);}
 const taint=cp(base);taint.cells[5].rows.find(r=>r.name==="文昌").source="未来己未年的结局 future payload";
 const clean=open(base,"N","observed",{visible:[5,9]}).answer,tainted=open(taint,"N","observed",{visible:[5,9]}).answer;
 check("opaque source cannot inject text or grant quote",equal(ids(clean),ids(tainted))&&!JSON.stringify(tainted).includes("future payload")&&!qids(tainted).includes("N_CASE_QUALITY"));
 const baseline=open(base,"Y"),good=baseline.consume(baseline.answer);
 for(const [id,mutate] of [["add unauthorized event",a=>a.globalConclusion="T"],["fake citation",a=>a.quotes[1].meaning="invented conclusion"],["wrong annual source",a=>a.stages.Y.mark.proof[0].source="forged"],["delete fact",a=>a.claims.pop()],["wrong next action",a=>a.actions.push({type:"palace",site:0})],["hide counterproof",a=>a.carrier.retained=[]]]){
 const s=open(base,"Y"),bad=cp(s.answer);mutate(bad);const c=s.consume(bad),pass=c.answer===null&&!c.audit.pass;
 attacks.push({id,pass,audit:c.audit});check("attack:"+id,pass);}
 let blocked=false;try{good.answer.quotes[0].meaning="mutated";}catch(e){blocked=true;}check("consumed answer deep frozen",blocked&&baseline.consume(good.answer).audit.pass);
 for(const permission of ["observed","layout"]){
 let visible=[5,9],paid=0;
 for(const phase of ["N","D","Y"]){const steps=[];for(let loop=0;loop<8;loop++){
 const z=open(base,phase,permission,{visible}),a=z.answer;if(!z.consume(a).audit.pass)throw Error("trace audit");
 const avail=a.actions.filter(x=>x.type==="palace"&&!visible.includes(x.site)&&CASE_A_RELEASE[x.site]&&["N","D","Y"].indexOf(CASE_A_RELEASE[x.site])<=["N","D","Y"].indexOf(phase));
 let chosen=avail[0]??null;
 if(!chosen&&phase==="Y"&&!visible.includes(3)&&a.actions.some(x=>x.type==="borrow_provenance"))chosen={type:"borrow_provenance",site:3};
 steps.push({visible:[...visible],...summaryAnswer(a),selected:chosen,paid,termination:chosen?"actual allowed query":a.actions.length?"await unavailable evidence":"bounded conclusion"});
 if(!chosen)break;visible.push(chosen.site);paid++;}
 trace.push({permission,phase,steps,paid});}}
 const last=trace.filter(x=>x.phase==="Y"),tracePass=last.every(x=>{const a=x.steps.at(-1);return a.claims.includes("Y_FLOW_COLOCATION")&&a.claims.includes("Y_BORROW_SUNBEAM")&&a.claims.includes("Y_SOURCE_STRUCTURE")&&a.quotes.includes("Y_CASE_STRENGTH");});
 check("actual query path reaches annual facts and source quote",tracePass,last.map(x=>x.steps.at(-1)));
 const layout=projectAt(base,"N","layout",layouts,{visible:[5,9]}).layout,witness=layout.visibleMajor.filter(r=>r.value==="T"),B="子丑寅卯辰巳午未申酉戌亥";
 const layoutAll=[...new Set(layouts.slots.map(r=>r.z))].map(z=>{const slots=layouts.slots.filter(r=>r.z===z);const rejects=witness.filter(r=>!(slots.find(x=>x.p===B[r.site])?.g??"").split("+").includes(r.name));return {z,accepted:!rejects.length,firstReject:rejects[0]??null,mao:slots.find(x=>x.p==="卯")?.g};});
 check("independent all 12 layout candidates",layoutAll.length===12&&equal(layoutAll.filter(x=>x.accepted).map(x=>x.z),layout.candidates.map(x=>x.z))&&layoutAll.filter(x=>x.accepted).every(x=>x.mao===""));
 return {summary:{replay:replay.length,replayPassed:replay.filter(x=>x.pass).length,prefix:prefix.length,prefixPassed:prefix.filter(x=>x.pass).length,citation:citationProbes.length,citationPassed:citationProbes.filter(x=>x.pass).length,attacks:attacks.length,attacksPassed:attacks.filter(x=>x.pass).length,checks:checks.length,passed:checks.filter(x=>x.pass).length,tracePaid:last.map(x=>({permission:x.permission,paid:x.paid}))},checks,replay,prefix,citationProbes,attacks,trace,layoutAll};
}
