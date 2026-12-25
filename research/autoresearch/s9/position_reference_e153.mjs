import {strictRecordEqual as eq} from './answer_audit.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),R=Array.from({length:12},(_,i)=>i),K=["禄","权","科","忌"],S="甲乙丙丁戊己庚辛壬癸";
const tableRows=["廉破武阳","机梁紫阴","同机昌廉","阴同机巨","贪阴阳机","武贪梁曲","阳武府同","巨阳曲昌","梁紫府武","破巨阴贪"],short={廉:"廉贞",破:"破军",武:"武曲",阳:"太阳",机:"天机",梁:"天梁",紫:"紫微",阴:"太阴",同:"天同",昌:"文昌",巨:"巨门",贪:"贪狼",曲:"文曲",府:"天府"};
const mnemonic=tableRows.map(x=>[...x].map(n=>short[n]));
const good=x=>typeof x==="string"&&x.trim().length>0;
const bound=(r,a)=>a&&r.chart===a.chart&&r.layer===a.layer&&r.period===a.period;
const stateAll=x=>x.includes("C")?"C":x.includes("F")?"F":x.includes("U")?"U":"T";
// Direct finite reference: enumerate table rows and absolute positions independently. No use of adapter projection,
// returned compatibility answers, or generated claim IDs as truth. Distinct local observation and period quantifier.
export function directPosition(i,permission){
 const facts=i.requirements.map((q,index)=>{
 const a=q.binding,valid=a&&a.chart===i.chart&&["N","D","Y"].includes(a.layer)&&good(a.period)&&good(a.source)&&good(q.source)&&good(q.carrier)&&K.includes(q.kind)&&(q.value??"T")==="T"&&i.anchors.some(x=>bound(x,a)&&good(x.source)&&(x.stem==null||[...S].includes(x.stem)));
 const raw=i.rows.filter(r=>i.anchors.some(x=>bound(r,x))&&bound(r,a)&&r.chart===i.chart&&["N","D","Y"].includes(r.layer)&&good(r.period)&&good(r.source)&&good(r.carrier)&&K.includes(r.kind)&&["T","F"].includes(r.value)&&(r.extent==="period"?(r.site==null):R.includes(r.site)));
 const carriers=[...new Set(raw.map(r=>r.carrier))],global=[];
 for(const k of K)for(const n of carriers){
 const x=raw.filter(r=>r.kind===k&&r.carrier===n);
 if(x.some(r=>r.value==="T"))global.push([k,n,true]);
 if(x.some(r=>r.extent==="period"&&r.value==="F")||R.every(s=>x.some(r=>r.extent!=="period"&&r.site===s&&r.value==="F")))global.push([k,n,false]);
 }
 const anchorStems=i.anchors.filter(r=>bound(r,a)&&good(r.source)&&r.stem!=null&&[...S].includes(r.stem)).map(r=>r.stem);
 const allowed=[...S].filter((s,j)=>anchorStems.every(x=>x===s)&&global.every(([k,n,v])=>(mnemonic[j][K.indexOf(k)]===n)===v));
 const elig=allowed.map(s=>mnemonic[S.indexOf(s)][K.indexOf(q.kind)]===q.carrier),tableState=!valid?"U":!allowed.length?"C":elig.every(Boolean)?"T":elig.every(x=>!x)?"F":"U";
 const pr=(i.physical??[]).filter(r=>r.chart===i.chart&&r.layer==="P"&&r.period==="fixed"&&r.name===q.carrier&&good(r.source)&&R.includes(r.site)&&["T","F"].includes(r.value));
 const positives=new Set(pr.filter(r=>r.value==="T").map(r=>r.site)),excluded=new Set(pr.filter(r=>r.value==="F").map(r=>r.site));
 const physical=R.filter(s=>!excluded.has(s)&&(!positives.size||positives.size===1&&positives.has(s))),site=physical.length===1&&positives.size===1?physical[0]:null;
 const own=raw.filter(r=>r.carrier===q.carrier&&r.kind===q.kind),pos=new Set(own.filter(r=>r.extent!=="period"&&r.value==="T").map(r=>r.site)),neg=new Set(own.filter(r=>r.extent!=="period"&&r.value==="F").map(r=>r.site)),periodNegative=own.some(r=>r.extent==="period"&&r.value==="F")||neg.size===12;
 const candidates=physical.filter(s=>!periodNegative&&!neg.has(s)&&(!pos.size||pos.size===1&&pos.has(s)));
 let state="U";
 if(valid){
  if(tableState==="C"||physical.length===0||!candidates.length&&(pos.size||tableState==="T"))state="C";
  else if(tableState==="F"||periodNegative||site!==null&&neg.has(site))state="F";
  else if(site!==null&&tableState==="T"&&(permission==="table"||pos.has(site)))state="T";
 }
 return {index,state,tableState,physical,site,candidates,periodNegative,observed:state==="T"&&pos.has(site)};
 });
 const scopes=i.requirements.map(r=>r.binding).filter(a=>a&&a.chart===i.chart&&["N","D","Y"].includes(a.layer)&&good(a.period)&&good(a.source)&&i.anchors.some(x=>bound(x,a)&&good(x.source)&&(x.stem==null||[...S].includes(x.stem))));
 const uniq=[...new Set(scopes.map(x=>x.layer+"/"+x.period))],e=i.relation;let relation=!e&&uniq.length<=1?"not_requested":"U";
 if(e&&e.kind==="contains"&&e.from?.layer==="D"&&e.to?.layer==="Y"&&uniq.length===2&&uniq.includes("D/"+e.from.period)&&uniq.includes("Y/"+e.to.period)){
 const v=(i.links??[]).filter(r=>r.chart===i.chart&&r.kind==="contains"&&r.from?.layer===e.from.layer&&r.from?.period===e.from.period&&r.to?.layer===e.to.layer&&r.to?.period===e.to.period&&good(r.source)&&["T","F"].includes(r.value)).map(r=>r.value);
 relation=v.includes("T")?v.includes("F")?"C":"T":v.includes("F")?"F":"U";
 }
 const positionState=facts.length?stateAll(facts.map(f=>f.state)):"U",jointContext=positionState!=="T"?positionState:relation==="not_requested"?"T":relation;
 return {facts,relation,positionState,jointContext};
}
export function comparePosition(i,a,p){
 const d=directPosition(i,p),actual=a.positionFacts.map((f,index)=>({index,state:f.state,tableState:f.tableState,physical:f.physical.candidates,site:f.physical.knownSite,candidates:f.positionCandidates,periodNegative:f.periodNegative,observed:f.observed}));
 return {pass:eq(actual,d.facts)&&a.relation.state===d.relation&&a.positionState===d.positionState&&a.jointContext===d.jointContext&&a.event==="U"&&a.textIntent==="U"&&a.reachability==="U",expected:d,actual};
}
