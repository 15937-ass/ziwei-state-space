import * as old from './carrier_compatibility.mjs';
import * as revised from './carrier_compatibility_e149.mjs';
import {scoreCompatibility as scoreOld} from './score_compatibility.mjs';
import {scoreCompatibility as scoreNew} from './score_compatibility_e149_regression.mjs';
import {scoreE149Core} from './e149_working.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x));
const reverse=x=>Array.isArray(x)?x.map(reverse):x&&typeof x==="object"?Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverse(v)])):x;
// Independent presence-bit truth table. No call to solver or its relation comparator.
export function directEdge(i,used){
 const r=i.relation;
 if(!r)return used.length>1?"U":"not_requested";
 const ids=used.map(x=>x.layer+":"+x.period),from=r.from,to=r.to;
 if(r.kind!=="contains"||from?.layer!=="D"||to?.layer!=="Y"||ids.length!==2||!ids.includes("D:"+from.period)||!ids.includes("Y:"+to.period))return "U";
 let bits=0;
 for(const l of i.links??[]){
  if(l.chart!==i.chart||l.kind!=="contains"||l.from?.layer!=="D"||l.to?.layer!=="Y"||l.from.period!==from.period||l.to.period!==to.period||typeof l.source!=="string"||!l.source.trim())continue;
  if(l.value==="T")bits|=1;if(l.value==="F")bits|=2;
 }
 return ["U","T","F","C"][bits];
}
const names={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"},table=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"],K=["禄","权","科","忌"],S="甲乙丙丁戊己庚辛壬癸";
export function directStems(i){
 const groups=new Map(),unbound=[],valid=r=>r&&r.chart===i.chart&&["N","D","Y"].includes(r.layer)&&typeof r.period==="string"&&!!r.period.trim()&&typeof r.source==="string"&&!!r.source.trim(),anchors=i.anchors.filter(a=>valid(a)&&(a.stem==null||[...S].includes(a.stem))),mark=r=>K.includes(r.kind)&&typeof r.carrier==="string"&&!!r.carrier.trim()&&["T","F"].includes(r.value??"T"),id=r=>JSON.stringify([r.layer,r.period]);
 for(let n=0;n<i.requirements.length;n++){const q=i.requirements[n],b=q.binding;if(!mark(q)||typeof q.source!=="string"||!q.source.trim()||!valid(b)||!anchors.some(a=>id(a)===id(b))){unbound.push(n);continue;}if(!groups.has(id(b)))groups.set(id(b),{scope:{layer:b.layer,period:b.period},queries:[]});groups.get(id(b)).queries.push(q);}
 return {unbound,groups:[...groups.values()].map(g=>{const k=id(g.scope),a=anchors.filter(x=>id(x)===k),r=i.rows.filter(x=>valid(x)&&mark(x)&&id(x)===k).concat(g.queries);return {scope:g.scope,candidates:[...S].filter((s,j)=>a.every(x=>x.stem==null||x.stem===s)&&r.every(x=>(names[table[j][K.indexOf(x.kind)]]===x.carrier)===((x.value??"T")==="T")))};})};
}
export function oracle(i,a){
 const d=directStems(i),compatibility=d.groups.some(g=>!g.candidates.length)?"C":d.unbound.length?"U":"T",relation=directEdge(i,d.groups.map(g=>g.scope)),joint=compatibility!=="T"?compatibility:relation==="not_requested"||relation==="T"?"T":relation;
 return {pass:equal(d.groups,a.groups.map(({scope,candidates})=>({scope,candidates})))&&equal(d.unbound,a.unbound)&&a.compatibility===compatibility&&a.relation.state===relation&&a.jointContext===joint,compatibility,relation,joint};
}
export function signature(a){return {compatibility:a.compatibility,jointContext:a.jointContext,relation:a.relation.state,edgeCount:a.relation.evidence.length,retained:a.retained,unbound:a.unbound,groups:a.groups.map(g=>({scope:g.scope,candidates:g.candidates,facts:g.facts.map(f=>({index:f.index,state:f.state,observed:f.observed}))})),stop:a.stop};}
export function scoreExtended(f,p,e147,e148){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},before=scoreOld(f,p,e147),after=scoreNew(f,p,e147),initial=scoreE149Core(old,e148,f,before,after),X=cp(e148.cases.find(c=>c.id==="explicit different epochs").input),checks=[],matrix=[],probes=[],attacks=[];
 const check=(id,pass)=>checks.push({id,pass:!!pass});
 check("frozen E148 score identical",equal(before,after)&&before.checks.every(x=>x.pass)&&after.checks.every(x=>x.pass));
 const {generic,...main}=before;check("E148 main archive",equal(main,e148));
 check("40 cells independently transcribed",equal(t.rows,table.map(r=>[...r].map(c=>names[c]))));
 const order=(r,m)=>{for(const [j,k] of ["from","to"].entries())if(m&(1<<j))r[k]=reverse(r[k]);};
 for(const signs of ["T","F","TF"])for(let mask=0;mask<4**(1+signs.length);mask++){
 const i=cp(X);i.links=[...signs].map((s,j)=>{const l=cp(X.links[0]);l.value=s;order(l,mask>>(2*(j+1)));return l});order(i.relation,mask);
 const expected=signs==="TF"?"C":signs,oa=old.checkCompatibility(cp(i),cp(t)),ov=old.verifyCompatibility(i,oa,t),s=revised.openCompatibility(i,t),a=s.answer,c=s.consume(a),d=oracle(i,a),pass=d.pass&&a.relation.state===expected&&a.jointContext===expected&&c.audit.pass&&c.answer!==null;
 matrix.push({signs,mask,expected,old:oa.jointContext,oldAccepted:ov.pass,new:signature(a),direct:d,pass});check("order:"+signs+":"+mask,pass);
 }
 function probe(id,edit,expected,n,extra=()=>true){
  const i=cp(X);edit(i);const frozen=cp(i),tab=cp(t),s=revised.openCompatibility(i,tab),c=s.consume(s.answer),a=s.answer,d=oracle(i,a),pass=c.audit.pass&&d.pass&&a.relation.state===expected&&a.relation.evidence.length===n&&extra(a)&&equal(i,frozen)&&equal(tab,t);
  probes.push({id,input:i,result:signature(a),direct:d,audit:c.audit,pass});check("probe:"+id,pass);
 }
 probe("no edge",i=>i.links=[],"U",0,a=>a.retained.length===3);
 probe("no request",i=>i.relation=null,"U",0);
 probe("wrong period",i=>i.links[0].to.period="Y2","U",0);
 probe("reverse direction",i=>{const l=i.links[0];[l.from,l.to]=[l.to,l.from];},"U",0);
 probe("foreign chart",i=>i.links[0].chart="B","U",0);
 probe("wrong kind",i=>i.links[0].kind="other","U",0);
 probe("missing source",i=>delete i.links[0].source,"U",0);
 probe("empty source",i=>i.links[0].source=" ","U",0);
 probe("missing polarity",i=>delete i.links[0].value,"U",0);
 probe("unknown polarity",i=>i.links[0].value="U","U",0);
 probe("missing endpoint field",i=>delete i.links[0].to.period,"U",0);
 probe("more than two used epochs",i=>{const a={chart:"A",layer:"N",period:"N1",stem:"辛",source:"synthetic N"};i.anchors.push(a);i.requirements.push({kind:"禄",carrier:"巨门",value:"T",binding:a,source:"synthetic N query"});},"U",0,a=>a.groups.length===3);
 probe("unrelated extra edge",i=>i.links.push({...cp(i.links[0]),to:{layer:"Y",period:"Y2"}}),"T",1);
 probe("exact duplicate",i=>i.links.push(cp(i.links[0])),"T",1);
 probe("reordered duplicate",i=>i.links.push(reverse(i.links[0])),"T",1);
 probe("duplicate metadata not another witness",i=>i.links.push({...cp(i.links[0]),extra:"not authority"}),"T",1);
 probe("distinct source survives",i=>i.links.push({...cp(i.links[0]),source:"second source"}),"T",2);
 probe("positive and negative",i=>i.links.push({...cp(i.links[0]),value:"F"}),"C",2);
 probe("negative first",i=>i.links.unshift({...cp(i.links[0]),value:"F"}),"C",2);
 probe("both polarities plus duplicate",i=>i.links.push({...cp(i.links[0]),value:"F"},reverse(i.links[0])),"C",2);
 probe("unknown field cannot authorize wrong period",i=>{i.links[0].to.period="Y2";i.links[0].to.extra="Y1";},"U",0);
 probe("unknown field is not evidence authority",i=>{i.links[0].to.extra="opaque";i.relation.from.extra="opaque";},"T",1);
 probe("all input objects reordered",i=>{const q=reverse(i);for(const k of Object.keys(i))delete i[k];Object.assign(i,q);},"T",1);
 probe("missing binding source",i=>delete i.requirements[2].binding.source,"U",0,a=>a.unbound.includes(2)&&a.compatibility==="U");
 probe("misbound annual predicate to decade",i=>i.requirements[2].binding=cp(i.requirements[0].binding),"U",0,a=>a.compatibility==="C"&&a.retained.includes(0)&&a.retained.includes(1));
 const changes={link:a=>a.relation.evidence[0].source="wrong",binding:a=>a.groups[0].facts[0].evidence.binding.source="wrong",row:a=>a.groups[0].witnesses[0].tableRow[3]="无",usedRow:a=>a.groups[0].witnesses[0].tableRow[0]="无",edgePeriod:a=>a.relation.evidence[0].to.period="Y2",extra:a=>a.relation.evidence[0].extra="fake",deleteSource:a=>delete a.relation.evidence[0].source,tableOrder:a=>a.groups[0].witnesses[0].tableRow.reverse()};
 for(const [kind,mut] of Object.entries(changes))for(const mode of ["direct","copy","postconsume"]){
 const i=cp(X),tab=cp(t),s=revised.openCompatibility(i,tab),good=s.consume(s.answer),bad=mode==="direct"?s.answer:mode==="copy"?cp(s.answer):good.answer;let blocked=false;try{mut(bad)}catch(e){blocked=true;}
 const a=s.consume(bad),pass=equal(i,X)&&equal(tab,t)&&equal(good.answer,revised.openCompatibility(X,t).answer)&&(mode==="postconsume"?blocked&&a.audit.pass:!a.audit.pass&&a.answer===null);
 attacks.push({kind,mode,blocked,accepted:a.audit.pass,inputUnchanged:equal(i,X),tableUnchanged:equal(tab,t),pass});check("attack:"+kind+":"+mode,pass);
 }
 const i=cp(X),tab=cp(t),s=revised.openCompatibility(i,tab),a=cp(s.answer),permuted=s.consume(reverse(a)),serialized=s.consume(JSON.parse(JSON.stringify(a)));
 i.links[0].source="caller changed";tab.rows[7][3]="无";const preserved=s.consume(a),repeat=revised.openCompatibility(X,t).consume(a);
 check("object key order in verified answer",permuted.audit.pass&&permuted.answer!==null);
 check("serialization and repeated call",serialized.audit.pass&&repeat.audit.pass&&equal(serialized.answer,repeat.answer));
 check("caller mutation after snapshot",preserved.audit.pass&&equal(preserved.answer,a));
 check("malformed candidate rejected",s.consume(null).answer===null&&s.consume(undefined).answer===null);
 check("reference oracle frozen",Object.isFrozen(revised.oracleRows)&&revised.oracleRows.every(Object.isFrozen));
 const summary={oldMatrixCorrect:matrix.filter(r=>r.old===r.expected).length,oldMatrixRejected:matrix.filter(r=>!r.oldAccepted).length,matrix:matrix.length,matrixPassed:matrix.filter(r=>r.pass).length,probes:probes.length,probesPassed:probes.filter(r=>r.pass).length,attacks:attacks.length,attacksPassed:attacks.filter(r=>r.pass).length,checks:checks.length,passed:checks.filter(r=>r.pass).length,E148:before.summary,initial:initial.summary};
 return {summary,checks,matrix,probes,attacks,firstOldFailure:matrix.find(r=>r.old!==r.expected),initial};
}
