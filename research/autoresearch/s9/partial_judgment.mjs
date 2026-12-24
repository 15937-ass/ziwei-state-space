import {strictRecordEqual} from './answer_audit.mjs';
const eq=strictRecordEqual,copy=x=>JSON.parse(JSON.stringify(x)),uniq=a=>[...new Set(a)],mod=x=>(x%12+12)%12,range=Array.from({length:12},(_,i)=>i),M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),S="甲乙丙丁戊己庚辛壬癸",B="子丑寅卯辰巳午未申酉戌亥";
const validSite=x=>Number.isInteger(x)&&x>=0&&x<12;
const F=(v,reason,evidence=[])=>({v,reason,evidence});
const status=x=>x.v==="C"?"U":x.v;
const all=(...xs)=>F(xs.some(x=>x.v==="F")?"F":xs.some(x=>x.v==="C")?"C":xs.every(x=>x.v==="T")?"T":"U","conjunction",xs.flatMap(x=>x.evidence));
const not=x=>F(x.v==="T"?"F":x.v==="F"?"T":x.v,"verified absence in specified domain, not global nonexistence",x.evidence);
const four=c=>[c,mod(c+4),mod(c+8),mod(c+6)];
const lu=[2,3,5,6,5,6,8,9,11,0];
function position(z,n){let i=M.indexOf(n);return i<6?mod(z+[0,-1,-3,-4,-5,-8][i]):mod(4-z+[0,1,2,3,4,5,6,10][i-6])}
function admitted(i,r){return r.chart===i.chart&&r.source&&validSite(r.site)&&["T","F"].includes(r.value)}
function fixed(i){return i.rows.filter(r=>admitted(i,r)&&r.layer==="P"&&r.period==="fixed")}
function epoch(i){
 if(typeof i.chart!=="string"||!i.chart.trim())return F("U","missing chart identity");
 const q=i.question,a=i.anchors?.[q.layer==="N"?"natal":q.layer==="Y"?"annual":"decade"];
 if(!a||a.chart!==i.chart||a.layer!==q.layer||a.period!==q.period||!a.source||!validSite(a.root))return F("U","missing matching epoch");
 const si=S.indexOf(a.stem);
 if(si<0)return F("U","missing stem");
 if(q.layer==="Y"&&si%2!==a.root%2)return F("C","stem/annual branch parity mismatch",[a]);
 if(!Number.isInteger(a.cycle)||a.cycle<0||a.cycle>=60)return F("U","no verified sexagenary epoch",[a]);
 if(a.stem!==S[a.cycle%10]||a.branch!==B[a.cycle%12]||q.layer==="Y"&&a.root!==a.cycle%12)return F("C","epoch identity mismatch",[a]);
 return {...F("T","epoch consistent",[a]),anchor:a};
}
function geometry(i){
 const r=fixed(i).filter(r=>M.includes(r.name));
 // Positive placements and uncontested explicit negatives restrict candidates; T/F conflict is not repaired by guessing.
 const contradictory=r.filter(x=>r.some(y=>x.name===y.name&&x.site===y.site&&x.value!==y.value));
 if(contradictory.length)return {v:"C",candidates:[],reason:"contradictory fixed major",evidence:contradictory};
 const candidates=range.filter(z=>r.every(x=>(position(z,x.name)===x.site)===(x.value==="T")));
 return {v:candidates.length?"T":"C",candidates,reason:candidates.length?"visible rows compatible with at least one E045 layout":"no compatible fourteen-major layout",evidence:r};
}
function observed(i,n,sites,layer="P",period="fixed"){
 const rs=i.rows.filter(r=>admitted(i,r)&&r.name===n&&r.layer===layer&&r.period===period);
 const pos=uniq(rs.filter(r=>r.value==="T").map(r=>r.site));
 if(pos.length>1||pos.some(p=>rs.some(r=>r.value==="F"&&r.site===p)))return F("C","incompatible placements or explicit contradiction",rs);
 if(pos.length)return F(sites.includes(pos[0])?"T":"F",sites.includes(pos[0])?"verified permitted placement":"verified unique placement outside permitted domain",rs.filter(r=>r.value==="T"));
 if(sites.every(s=>rs.some(r=>r.site===s&&r.value==="F")))return F("F","explicit exclusions cover every permitted site",rs.filter(r=>r.value==="F"&&sites.includes(r.site)));
 return F("U","not observed; absence not established",rs);
}
function knownLu(i,sites){
 const a=i.anchors?.natal,raw=observed(i,"禄存",sites);
 if(raw.v==="T"&&(!a||a.chart!==i.chart||!a.source||!S.includes(a.stem)))return F("U","fixed Lu stem not established",raw.evidence);
 if(raw.v==="T"&&raw.evidence.some(r=>r.site!==lu[S.indexOf(a.stem)]))return F("C","fixed Lu incompatible with natal stem",raw.evidence);
 return raw;
}
function carrier(i,a,n,stem){
 if(a.stem!==stem)return F("F","verified stem selects different Ke carrier",[a]);
 return all(observed(i,n,[a.root]),observed(i,n+"化科",[a.root],a.layer,a.period),F("T","matching carrier stem",[a]));
}
function claim(id,meaning,source,scope,evidence,limit){return {id,meaning,source,scope,evidence:uniq(evidence.map(r=>JSON.stringify(r))).map(JSON.parse),limit}}
function stopAnswer(gate,detail){return {vector:[gate,"X","X","X","X","X",false],claims:[],pending:[],detail,globalConclusion:"U"}}
export function answerPartial(i){
 const e=epoch(i),g=geometry(i);
 if(typeof i.chart!=="string"||!i.chart.trim())return stopAnswer("U",{epoch:e});
 if(e.v==="C"||g.v==="C")return stopAnswer("C",{epoch:e,geometry:g});
 if(e.v!=="T")return stopAnswer("U",{epoch:e,geometry:g});
 const q=i.question,a=e.anchor,c=a.root,dom=four(c),p=(n,s)=>observed(i,n,s),inDom=n=>p(n,dom),claims=[],pending=[];
 if(q.goal!=="exam"||q.role!=="life")return stopAnswer("OK",{epoch:e,geometry:g,scope:"question outside frozen life/exam subset"});
 let general="X",form="X",relative="X",annual="X",wen="X",layerPending=false;
 const ke=carrier(i,a,"天梁","己"),wk=carrier(i,a,"文昌","丙");
 const opposite=[0,6].includes(c),together=[3,9].includes(c);
 const chang=inDom("文昌"),qu=inDom("文曲"),absence=all(not(chang),not(qu)),L=knownLu(i,[c,mod(c+6)]);
 // Reuse explicit source geometry, not inferred unobserved star rows.
 const solo=p("天梁",[c]),sun=p("太阳",[mod(c+6)]);
 const trine=[mod(c+4),mod(c+8)];
 const tong=p("天同",trine);
 const machine=p("天机",trine),yin=p("太阴",trine);
 const machineSite=machine.evidence.find(r=>r.name==="天机"&&r.value==="T")?.site;
 const yinSite=yin.evidence.find(r=>r.name==="太阴"&&r.value==="T")?.site;
 const tongSite=tong.evidence.find(r=>r.name==="天同"&&r.value==="T")?.site;
 // Every compatible major layout must support the asserted group relation; missing constituent is still unknown.
 const groups=all(tong,machine,yin,F(machine.v==="T"&&yin.v==="T"?(machineSite===yinSite?"T":"F"):"U","机阴同度",machine.evidence.concat(yin.evidence)),F(tong.v==="T"?(g.candidates.every(z=>M.filter(n=>position(z,n)===tongSite).join(",")==="天同")?"T":"F"):"U","天同独坐",tong.evidence));
 const special=all(solo,sun,groups,L);
 let grade=F("U","no frozen structural witness");
 if(q.layer==="N"){
  general=status(ke);
  if(general==="T")claims.push(claim("TL_GENERAL","天梁化科的一般利试倾向，尤指专业考试","upper214","natal life; not a particular year's outcome",ke.evidence,"not success; no strength weight"));
  if(opposite)grade=all(solo,sun,chang,L); // sufficient physical 昌禄 structural witness, special qualification separately checked
  else if(together)grade=all(p("太阳",[c]),solo,p("文昌",[c]),knownLu(i,[c]));
  else grade=F("F","outside these two sufficient structural witnesses");
  form=status(grade);
  if(form==="T")claims.push(claim("FORM_WITNESS","阳梁昌禄限定结构前件","upper169 §12; intro108; upper215","natal physical domain only; no outcome",grade.evidence,"not an exhaustive definition or automatic rank"));
  if(opposite){
   relative="U";
   if(ke.v==="T"&&special.v==="T"&&grade.v==="T")relative="FORM";
   else if(ke.v==="T"&&special.v==="T"&&absence.v==="T")relative="WEAK";
   if(relative==="FORM"||relative==="WEAK")claims.push(claim(relative==="FORM"?"TL_FORM":"TL_WEAK",relative==="FORM"?"子午特例成格前件支持较强的利试表述":"子午特例不见昌曲仍保留较弱利试倾向","upper215","natal life; comparison with formed counterpart",all(ke,special,relative==="FORM"?grade:absence).evidence,"ordinal comparison only, no numeric strength, no exam outcome"));
   else pending.push({id:"TL_RELATIVE",reason:"special structure, Ke or explicit Chang/Qu placement not fully established",condition:[ke.v,special.v,grade.v,absence.v],minimal:"resolve missing/conflicting local premises; no assumption from hidden rows"});
  }
 }else if(q.layer==="Y"){
  const y= together?all(p("太阳",[c]),solo,chang):F("F","outside native 卯酉 same-site sufficient subset");
  annual=status(y);
  if(annual==="T")claims.push(claim("ANNUAL_YL","年限命宫阳梁会文星利考试甄选（文昌子域）","intro109","annual life "+q.period,y.evidence,"only tendency; no outcome"));
  layerPending=ke.v==="T";
  if(layerPending)pending.push({id:"TL_LAYER",reason:"upper214–215 does not explicitly bridge natal special strength into this annual carrier",readings:["natal personality and exam tendency only","possible annual applicability of general Ke, not established here"],common:"verified annual Tianliang Ke fact only",minimal:"source explicitly applying this Ke clause to annual life, with relevant conditions"});
  if(wk.v==="T"&&[2,6,10].includes(c)){
   wen="AMBIG";
   pending.push({id:"WEN_FALL_SCOPE",source:"upper211",readings:["fall qualification concerns learning/name-reality paragraph only; annual exam tendency may remain","fall qualification also limits later annual exam sentence; do not assert direction"],common:"verified annual 文昌化科; no definitive exam tendency common to both",minimal:"text or adjudicated example explicitly relating 寅午戌 fall to annual exam clause"});
  }else{
   wen=status(wk);
   if(wen==="T")claims.push(claim("ANNUAL_WEN","文昌科年限利典试或研习的限定倾向","upper210–211","annual life "+q.period,wk.evidence,"not success; other sites not generalized"));
  }
 }
 return {vector:["OK",general,form,relative,annual,wen,layerPending],claims,pending,detail:{epoch:e,geometry:{v:g.v,candidates:g.candidates,reason:g.reason},ke,wk,grade,special,absence,chang,qu,lu:L,groups},globalConclusion:"U"};
}
export function materializePartial(f,c){
 const i=copy(f.bases[c.base]),e=c.edit;
 i.rows=i.rows.filter(r=>!(e.omit??[]).includes(r.name));
 if(e.retag){const [n,l,p]=e.retag;i.rows=i.rows.map(r=>r.name===n?{...r,layer:l,period:p}:r)}
 if(e.move){const [n,s]=e.move;i.rows=i.rows.map(r=>r.name===n?{...r,site:s}:r)}
 if(e.negate)i.rows=i.rows.map(r=>e.negate.includes(r.name)?{...r,value:"F",source:r.source+" explicit exclusion"}:r);
 if(e.counter)i.rows.push(...i.rows.filter(r=>e.counter.includes(r.name)).map(r=>({...r,value:"F",source:r.source+" counterproof"})));
 if(e.duplicate)i.rows.push(...copy(i.rows));
 if(e.foreign)i.rows.push(...i.rows.filter(r=>["文昌","文曲","天梁化科"].includes(r.name)).map(r=>({...r,chart:"B",site:mod(r.site+1),source:"foreign"})));
 if(e.noAnchor)i.anchors={};
 if(e.role)i.question.role=e.role;
 return i;
}
// Independent direct recompute: construct set of permitted assignments, compare fixed placements and distinct evidence groups.
// No calls to answerPartial, epoch, geometry, observed, carrier, knownLu, or rule result.
export function directPartial(i){
 const q=i.question,a=i.anchors?.[q.layer==="N"?"natal":"annual"],invalid=g=>[g,"X","X","X","X","X",false];
 if(typeof i.chart!=="string"||!i.chart.trim())return invalid("U");
 const physical=i.rows.filter(r=>r.chart===i.chart&&r.source&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&["T","F"].includes(r.value));
 const majorRows=physical.filter(r=>r.layer==="P"&&r.period==="fixed"&&M.includes(r.name));
 const compatible=[];
 for(let z=0;z<12;z++){
  const cells=Array.from({length:12},()=>[]);
  for(const [ns,start,ds] of [[M.slice(0,6),z,[0,11,9,8,7,4]],[M.slice(6),4-z,[0,1,2,3,4,5,6,10]]])ns.forEach((n,k)=>cells[(start+ds[k]+12)%12].push(n));
  if(majorRows.every(r=>cells[r.site].includes(r.name)===(r.value==="T")))compatible.push(cells);
 }
 if(!compatible.length)return invalid("C");
 if(!a||a.chart!==i.chart||a.layer!==q.layer||a.period!==q.period||!a.source||!Number.isInteger(a.root)||a.root<0||a.root>11||!S.includes(a.stem))return invalid("U");
 if(q.layer==="Y"&&S.indexOf(a.stem)%2!==a.root%2)return invalid("C");
 if(!Number.isInteger(a.cycle)||a.cycle<0||a.cycle>59)return invalid("U");
 if(S[a.cycle%10]!==a.stem||B[a.cycle%12]!==a.branch||q.layer==="Y"&&a.cycle%12!==a.root)return invalid("C");
 if(q.role!=="life"||q.goal!=="exam")return invalid("OK");
 const c=a.root,opp=(c+6)%12,domain=range.filter(s=>[0,4,6,8].includes((s-c+12)%12)),tr=domain.filter(s=>s!==c&&s!==opp);
 function read(n,ss,l="P",p="fixed"){
  const rr=physical.filter(r=>r.name===n&&r.layer===l&&r.period===p),yes=range.filter(s=>rr.some(r=>r.site===s&&r.value==="T")),no=range.filter(s=>rr.some(r=>r.site===s&&r.value==="F"));
  if(yes.length>1||yes.some(s=>no.includes(s)))return "?";
  if(yes.length===1)return ss.includes(yes[0])?"1":"0";
  return ss.every(s=>no.includes(s))?"0":"?";
 }
 const meet=(...v)=>v.includes("0")?"0":v.every(x=>x==="1")?"1":"?";
 const st=v=>({"1":"T","0":"F","?":"U"}[v]);
 const k=(n,s)=>a.stem===s?meet(read(n,[c]),read(n+"化科",[c],q.layer,q.period)):"0";
 const tl=k("天梁","己"),wc=k("文昌","丙"),s=read("太阳",[opp]),b=read("天梁",[c]),w=read("文昌",domain),u=read("文曲",domain),cp=[0,6].includes(c),co=[3,9].includes(c);
 function readLu(ss){const x=read("禄存",ss),n=i.anchors?.natal;if(x!=="1")return x;if(!n||n.chart!==i.chart||!n.source||!S.includes(n.stem))return "?";return read("禄存",[lu[S.indexOf(n.stem)]])==="1"?"1":"?"}
 if(q.layer==="N"){
  const l=readLu([c,opp]),grade=cp?meet(b,s,w,l):co?meet(read("太阳",[c]),b,read("文昌",[c]),readLu([c])):"0";
  const group=meet(read("天同",tr),read("天机",tr),read("太阴",tr),compatible.every(cells=>tr.some(x=>cells[x].length===1&&cells[x][0]==="天同")&&tr.some(x=>cells[x].includes("天机")&&cells[x].includes("太阴")))?"1":"0");
  const special=meet(b,s,l,group),relative=!cp?"X":tl==="1"&&special==="1"?(grade==="1"?"FORM":w==="0"&&u==="0"?"WEAK":"U"):"U";
  return ["OK",st(tl),st(grade),relative,"X","X",false];
 }
 const y=co?meet(read("太阳",[c]),b,w):"0";
 return ["OK","X","X","X",st(y),wc==="1"&&[2,6,10].includes(c)?"AMBIG":st(wc),tl==="1"];
}
function decisions(v){const ids=[];if(v[1]==="T")ids.push("TL_GENERAL");if(v[2]==="T")ids.push("FORM_WITNESS");if(v[3]==="WEAK")ids.push("TL_WEAK");if(v[3]==="FORM")ids.push("TL_FORM");if(v[4]==="T")ids.push("ANNUAL_YL");if(v[5]==="T")ids.push("ANNUAL_WEN");return ids.sort()}
function baselines(i,v){
 if(v[0]!=="OK"||i.question.role!=="life")return {grade:[],allKe:[]};
 const grade=v[2]==="T"?["FORM_WITNESS",...(v[3]==="FORM"?["TL_FORM"]:[])]:[];
 // Stronger grade-only baseline also preserves already established annual intro109/211 reasons, but no general/weak Tianliang branch.
 if(v[4]==="T")grade.push("ANNUAL_YL");if(v[5]==="T")grade.push("ANNUAL_WEN");
 const a=i.anchors[i.question.layer==="N"?"natal":"annual"],rr=i.rows.filter(r=>r.chart===i.chart&&r.layer===i.question.layer&&r.period===i.question.period&&r.value==="T"&&r.name.endsWith("化科")&&r.site===a.root);
 const allKe=rr.length?["EXAM_BY_ANY_KE"]:[];
 return {grade:grade.sort(),allKe};
}
export function scorePartial(f){
 const runs=[],checks=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(detail===undefined?{}:{detail})});
 const sums={typed:0,direct:0,gradeExact:0,gradeMiss:0,gradeExtra:0,allKePositiveExact:0,allKeFalsePositive:0,allKeFalseNegative:0,positiveCases:0,weak:0,formed:0,ambiguities:0,pendingLayer:0,claimItems:0};
 for(const c of f.cases){
  const i=materializePartial(f,c),before=JSON.stringify(i),a=answerPartial(i),b=directPartial(i),gold=decisions(c.expected),ids=a.claims.map(x=>x.id).sort(),alt=baselines(i,b),positive=gold.some(x=>x!=="FORM_WITNESS"),anyKe=alt.allKe.length>0;
  sums.typed+=+eq(a.vector,c.expected);sums.direct+=+eq(b,c.expected);sums.gradeExact+=+eq(alt.grade,gold);sums.gradeMiss+=gold.filter(x=>!alt.grade.includes(x)).length;sums.gradeExtra+=alt.grade.filter(x=>!gold.includes(x)).length;
  sums.allKePositiveExact+=+(positive===anyKe);sums.allKeFalsePositive+=+(!positive&&anyKe);sums.allKeFalseNegative+=+(positive&&!anyKe);sums.positiveCases+=+positive;sums.weak+=+(a.vector[3]==="WEAK");sums.formed+=+(a.vector[3]==="FORM");sums.ambiguities+=+(a.vector[5]==="AMBIG");sums.pendingLayer+=+a.vector[6];sums.claimItems+=ids.length;
  check(c.id+":frozen",eq(a.vector,c.expected),{actual:a.vector,expected:c.expected});
  check(c.id+":independent",eq(b,c.expected)&&eq(a.vector,b),{direct:b,actual:a.vector});
  check(c.id+":claims and evidence",eq(ids,gold)&&a.claims.every(x=>x.evidence.length&&x.evidence.every(r=>i.rows.some(y=>eq(y,r))||Object.values(i.anchors).some(y=>eq(y,r))))&&a.globalConclusion==="U"&&JSON.stringify(i)===before,{ids,gold});
  runs.push({id:c.id,expected:c.expected,answer:a,direct:b,baselines:alt});
 }
 const get=id=>runs.find(r=>r.id===id).answer;
 const ids=id=>get(id).claims.map(x=>x.id).sort();
 check("weak/general survive independent removal of relative premises",["weak_missing_chang","weak_missing_qu","weak_missing_both","weak_missing_lu","weak_missing_sun","weak_missing_tong","weak_missing_yin","weak_lu_conflict","weak_chang_conflict"].every(id=>eq(ids(id),["TL_GENERAL"])&&get(id).vector[3]==="U"));
 check("Ke withdraw and restore, structural form separate",["weak_missing_ke","weak_wrong_ke_layer","weak_wrong_ke_period","weak_ke_negative","weak_ke_conflict"].every(id=>!ids(id).includes("TL_GENERAL")&&!ids(id).includes("TL_WEAK"))&&eq(ids("zi_weak"),ids("weak_restored")));
 check("formation support and relative clause restored",eq(ids("zi_form"),ids("form_restored"))&&eq(ids("form_chang_hidden"),["TL_GENERAL"])&&eq(ids("form_chang_conflict"),["TL_GENERAL"]));
 check("annual intro109 reason remains after Ke removed",eq(ids("mao_annual_ke_wen"),ids("mao_annual_no_ke"))&&get("mao_annual_ke_wen").vector[6]&&!get("mao_annual_no_ke").vector[6]);
 check("scope ambiguity preserves common fact and stops directional inference",["wen_yin","wen_wu","wen_xu"].every(id=>get(id).pending.some(p=>p.id==="WEN_FALL_SCOPE")&&!ids(id).includes("ANNUAL_WEN"))&&ids("wen_zi").includes("ANNUAL_WEN"));
 check("old logical boundary rejected before semantics",answerPartial({...f.oldBoundary,question:{goal:"exam",role:"life",layer:"Y",period:"Y1"}}).vector[0]==="C");
 check("foreign and repeat unchanged",["weak_duplicate","weak_foreign"].every(id=>eq(get(id).vector,get("zi_weak").vector)&&eq(ids(id),ids("zi_weak"))));
 // New counterproof: unchanged formation while a source-specific Ke reason is removed.
 const original=materializePartial(f,f.cases.find(c=>c.id==="zi_form")),minus={...original,rows:original.rows.filter(r=>r.name!=="天梁化科")};
 const a=answerPartial(original),b=answerPartial(minus),restore=answerPartial(original);
 check("remove Ke retains formation, removes enhanced relative and general",eq(b.claims.map(x=>x.id),["FORM_WITNESS"])&&eq(a,restore),{before:a.vector,after:b.vector,restored:restore.vector});

// Same-chart identity is essential even when all missing keys happen to compare equal.
 const base=materializePartial(f,f.cases.find(c=>c.id==="zi_weak")),bad=copy(base);
 delete bad.chart;for(const r of bad.rows)delete r.chart;delete bad.anchors.natal.chart;
 const noChart=answerPartial(bad);
 check("untagged chart cannot join untagged rows/anchor",noChart.vector[0]==="U"&&noChart.claims.length===0&&eq(noChart.vector,directPartial(bad)),noChart.vector);
 const dup=copy(base);dup.rows.push(...copy(dup.rows));const d=answerPartial(dup),orig=answerPartial(base);
 check("duplicate evidence cannot multiply proof rows",eq(d.claims,orig.claims),{normal:orig.claims.map(c=>[c.id,c.evidence.length]),duplicate:d.claims.map(c=>[c.id,c.evidence.length])});
 // Complete explicit absence certificate versus one negative row or missing observation.
 const absent=copy(base);absent.rows=absent.rows.filter(r=>!["文昌","文曲"].includes(r.name));
 const excluded=copy(absent);
 for(const name of ["文昌","文曲"])for(const site of [0,4,6,8])excluded.rows.push({chart:"A",layer:"P",period:"fixed",name,site,source:"explicit domain exclusion "+name+" "+site,value:"F"});
 const partial=copy(excluded);partial.rows=partial.rows.filter(r=>r.source!=="explicit domain exclusion 文曲 8");
 const a0=answerPartial(absent),a1=answerPartial(partial),a2=answerPartial(excluded);
 check("complete domain exclusions support weaker clause, partial do not",a0.vector[3]==="U"&&a1.vector[3]==="U"&&a2.vector[3]==="WEAK"&&[absent,partial,excluded].every(x=>eq(answerPartial(x).vector,directPartial(x))),{none:a0.vector,partial:a1.vector,full:a2.vector});
 const wrong=copy(excluded);wrong.rows.push({chart:"A",layer:"P",period:"fixed",name:"文曲",site:8,source:"explicit positive counterproof",value:"T"});
 const a3=answerPartial(wrong);
 check("contradictory domain absence withdraws only relative claim",a3.vector[3]==="U"&&a3.vector[1]==="T"&&a3.detail.qu.v==="C"&&eq(a3.vector,directPartial(wrong)),a3.vector);
 const wrongLu=copy(base);wrongLu.rows=wrongLu.rows.map(r=>r.name==="禄存"?{...r,site:0,source:"deliberately wrong 己 fixed Lu"}:r);
 const wl=answerPartial(wrongLu);check("wrong Lu site cannot activate weaker clause",wl.vector[1]==="T"&&wl.vector[3]==="U"&&wl.detail.lu.v==="C"&&eq(wl.vector,directPartial(wrongLu)),wl.vector);
 const scope=copy(base);scope.question={goal:"exam",layer:"Y",period:"Y1",role:"life"};scope.anchors.annual={chart:"A",layer:"Y",period:"Y1",root:1,cycle:25,stem:"己",branch:"丑",source:"verified conditional annual scope"};
 const as=answerPartial(scope);check("natal carrier not copied to annual scope",as.vector[0]==="OK"&&as.vector[1]==="X"&&as.vector[3]==="X"&&as.claims.length===0&&eq(as.vector,directPartial(scope)),as.vector);
 const probes={noChart:noChart.vector,duplicate:{normal:orig.claims.map(c=>[c.id,c.evidence.length]),duplicated:d.claims.map(c=>[c.id,c.evidence.length])},absence:{missing:a0.vector,partial:a1.vector,complete:a2.vector,conflict:a3.vector,certificate:a2.detail.absence.evidence},wrongLu:wl.vector,crossLayer:as.vector};

 return {experiment:"E142",input_commit:f.input_commit,summary:{cases:f.cases.length,...sums,checks:checks.length,passed:checks.filter(x=>x.pass).length},runs,checks,extra:{probes,oldBoundary:answerPartial({...f.oldBoundary,question:{goal:"exam",role:"life",layer:"Y",period:"Y1"}}),formedKeWithdrawal:{before:a.vector,after:b.vector,restored:restore.vector}},decision:"bounded natal general and relative reasons; source ambiguity on annual transfer and Wen Chang fall preserved; no numeric weights or event claims"};
}
