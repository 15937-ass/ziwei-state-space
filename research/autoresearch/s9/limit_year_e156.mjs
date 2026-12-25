import {natalExam} from './exam_e152.mjs';
import {strictRecordEqual as equal} from './answer_audit.mjs';
const R=[0,1,2,3,4,5,6,7,8,9,10,11],B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),CQ=["文昌","文曲"],K=["禄","权","科","忌"],LU=[2,3,5,6,5,6,8,9,11,0],AK={N:"natal",D:"decade",Y:"annual"},mod=x=>(x%12+12)%12,cp=x=>JSON.parse(JSON.stringify(x)),good=x=>typeof x==="string"&&!!x.trim(),and=xs=>xs.includes("C")?"C":xs.includes("F")?"F":xs.every(x=>x==="T")?"T":"U",pos=(z,n)=>{let k=M.indexOf(n);return k<6?mod(z+[0,-1,-3,-4,-5,-8][k]):mod(4-z+[0,1,2,3,4,5,6,10][k-6]);},hour=(h,n)=>n==="文昌"?mod(10-h):mod(4+h),area=c=>[c,mod(c+4),mod(c+6),mod(c+8)];
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const unique=a=>a.filter((x,j)=>!a.slice(0,j).some(y=>equal(x,y)));
export function palaceStem(natal,root){return S[(2*(S.indexOf(natal)%5)+2+mod(root-2))%10];}
function context(i){
 const q=i.question??{},a=i.anchors?.[AK[q.layer]],n=i.anchors?.natal,base=x=>x&&x.chart===i.chart&&R.includes(x.root)&&good(x.period)&&good(x.source)&&S.includes(x.stem)&&x.stem.length===1;
 const cycle=x=>base(x)&&Number.isInteger(x.cycle)&&x.cycle>=0&&x.cycle<60&&x.stem===S[x.cycle%10]&&x.branch===B[x.cycle%12];
 if(q.goal!=="exam"||q.role!=="life"||!AK[q.layer])return {gate:"X",a:null,n:null};
 if(!a||a.period!==q.period||a.layer!==q.layer||!n||n.layer!=="N")return {gate:"U",a:null,n:null};
 if(!cycle(n)||!base(a)||q.layer==="Y"&&(!cycle(a)||a.root!==a.cycle%12)||q.layer==="D"&&a.stem!==palaceStem(n.stem,a.root))return {gate:"C",a:null,n:null};
 return {gate:"OK",a,n};
}
const admit=i=>unique((i.rows??[]).filter(r=>r.chart===i.chart&&good(r.source)&&good(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)));
const at=(rs,sites)=>{const p=[...new Set(rs.filter(r=>r.value==="T").map(r=>r.site))],neg=rs.filter(r=>r.value==="F").map(r=>r.site);if(p.length>1||p.some(x=>neg.includes(x)))return {state:"C",sites:[]};const a=p.length?p:R.filter(s=>!neg.includes(s));return {state:!a.length?"C":a.every(s=>sites.includes(s))?"T":a.every(s=>!sites.includes(s))?"F":"U",sites:a,positive:p.length===1};};
const bits=x=>!x.length?"C":x.every(Boolean)?"T":x.every(v=>!v)?"F":"U";
function layoutsFormula(p){return R.filter(z=>p.filter(r=>M.includes(r.name)).every(r=>(pos(z,r.name)===r.site)===(r.value==="T")));}
function mark(i,rows,p,a,name,kind,t){
 if(!a)return {state:"U",rows:[],site:null};const j=S.indexOf(a.stem),rs=rows.filter(r=>r.layer===a.layer&&r.period===a.period&&r.name.endsWith("化"+kind)),own=rs.filter(r=>r.name===name+"化"+kind),physical=at(p.filter(r=>r.name===name),R),s=physical.positive&&physical.sites.length===1?physical.sites[0]:null,wrong=rs.some(r=>r.value==="T"&&r.name!==t.rows[j][K.indexOf(kind)]+"化"+kind);
 if(wrong||physical.state==="C")return {state:"C",rows:rs,site:s};
 if(t.rows[j][K.indexOf(kind)]!==name)return {state:"F",rows:own,site:s};
 if(s===null)return {state:"U",rows:own,site:null};
 const q=at(own,[s]);return {state:q.state==="C"||own.some(r=>r.value==="T"&&r.site!==s)||own.some(r=>r.value==="F"&&r.site===s)?"C":own.some(r=>r.value==="T"&&r.site===s)?"T":"U",rows:own,site:s};
}
function geometry(i,p,ctx,ls){
 const c=ctx.a.root,d=area(c),fixed=n=>p.filter(r=>r.name===n),atSite=(n,s)=>{const a=at(fixed(n),[s]);return a.state==="T"&&!a.positive?"U":a.state;},opp=mod(c+6);
 const native=[3,9].includes(c)?and([atSite("太阳",c),atSite("天梁",c)]):"F";
 const emptyAt=s=>{const e=(i.empty??[]).filter(r=>r.chart===i.chart&&r.site===s&&good(r.source));return e.some(r=>r.value==="T")&&!e.some(r=>r.value==="F");};
 const empt=emptyAt(c)&&ls.every(z=>!M.some(n=>pos(z,n)===c));
 const links=(i.borrow??[]).filter(r=>r.chart===i.chart&&r.layer===ctx.a.layer&&r.period===ctx.a.period&&r.role==="life"&&r.view===c&&good(r.source)),link=links.length&&links.every(r=>r.sourceSite===opp)?links[0]:null;
 const borrowed=[3,9].includes(c)&&empt&&link?and([atSite("太阳",opp),atSite("天梁",opp)]):"U";
 const expanded=ls.map(z=>[...new Set([...d,...d.filter(s=>emptyAt(s)&&!M.some(n=>pos(z,n)===s)).map(s=>mod(s+6))])]);
 return {native,borrowed,link:borrowed==="T"?link:null,domain:d,expanded};
}
function conclusions(i,ctx,geometry,h,marks,form,permission){
 const q=i.question,a=ctx.a,n=ctx.n,period=q.layer!=="N",native=geometry.native==="T",borrowed=geometry.borrowed==="T",claims=[],paths=[],add=(id,state,fact,applies,limit)=>{paths.push({id,state,factPeriod:fact?.period??"fixed",appliesPeriod:applies?.period??null});if(state==="T")claims.push({id,chart:i.chart,factLayer:fact?.layer??"P",factPeriod:fact?.period??"fixed",appliesLayer:applies.layer,appliesPeriod:applies.period,limit});};
 const nativeKe=marks.current.state==="T"&&marks.current.site===a.root,gen=q.layer==="N"&&[0,3,6,9].includes(a.root)?nativeKe?"T":marks.current.state==="T"?"U":marks.current.state:"X";
 add("SUN_GENERAL",gen,n,a,"上213 一般聪明，非考试结论");
 add("SUN_NECESSARY",gen==="T"?h.robust:gen,n,a,"上213 四读共同满足必要前件，非充分");
 add("FORM_WITNESS",!period?form:"X",n,a,"初108 原命阳梁昌禄同度有限结构");
 const intro=period&&native?h.chang:period&&borrowed?"U":period&&[3,9].includes(a.root)?geometry.native==="C"?"C":"U":"X";
 add("INTRO_PERIOD_CHANG",intro,null,a,"初109 文昌会文星的保守子域；无成绩保证；不排除曲及借见");
 const upperDirect=period&&native?marks.currentPattern:period&&borrowed?"U":"X";
 add("UPPER_PERIOD_PATTERN",upperDirect,a,a,"上213–214 同层完整局部星系的有界倾向；不推广到辰戌");
 const inheritanceScope=period&&(native||borrowed),inherited=inheritanceScope?(marks.natalPattern==="C"?"C":marks.natalPattern==="F"?"F":"U"):"X";
 paths.push({id:"UPPER_INHERITANCE",state:inherited,factLayer:"N",factPeriod:n.period,appliesLayer:a.layer,appliesPeriod:a.period,sourcePattern:inheritanceScope?marks.natalPattern:null,transferPermission:inheritanceScope?"U":"X"});
 if(period&&borrowed)paths.push({id:"BORROW_PERIOD_SCOPE",state:"U",factPeriod:"fixed",appliesPeriod:a.period});
 if(period&&native&&h.chang!=="T"&&h.qu==="T")paths.push({id:"INTRO_QU_ONLY_SCOPE",state:"U",factPeriod:"fixed",appliesPeriod:a.period});
 const base=claims.map(x=>x.id),periodClaim="INTRO_PERIOD_CHANG";
 const methodA=base;
 const methodB=base.filter(id=>!["INTRO_PERIOD_CHANG","UPPER_PERIOD_PATTERN"].includes(id)||h.robust==="T");
 const methodC=period&&native?[...new Set([...base,periodClaim])]:base;
 const eitherGate=base.filter(id=>!["INTRO_PERIOD_CHANG","UPPER_PERIOD_PATTERN"].includes(id)||h.readings[1]==="T");
 return {claims,paths,methods:{A:methodA,B:methodB,C:methodC},eitherGate,stop:paths.some(x=>x.state==="U")?"fact_or_text_pending":"bounded",globalConclusion:"U"};
}
export function solve(i,permission,t){
 if(!["observed","derived"].includes(permission))throw Error("permission");
 const ctx=context(i),none=gate=>({gate,claims:[],paths:[],methods:{A:[],B:[],C:[]},eitherGate:[],geometry:null,hour:null,marks:null,form:"U",stop:"scope_or_context",globalConclusion:"U"});
 if(ctx.gate!=="OK")return none(ctx.gate);
 const rows=admit(i),p=rows.filter(r=>r.layer==="P"&&r.period==="fixed"),ls=layoutsFormula(p);if(!ls.length)return none("C");
 const g=geometry(i,p,ctx,ls),hr=p.filter(r=>CQ.includes(r.name)),hs=R.filter(h=>hr.every(r=>(hour(h,r.name)===r.site)===(r.value==="T"))),sites=n=>permission==="derived"?[...new Set(hs.map(h=>hour(h,n)))]:at(p.filter(r=>r.name===n),R).sites;
 const cs=sites("文昌"),qs=sites("文曲"),worlds=permission==="derived"?hs.map(h=>[hour(h,"文昌"),hour(h,"文曲")]):cs.flatMap(c=>qs.map(q=>[c,q]));
 const vec=hs.length?[bits(worlds.map(w=>w.every(s=>g.domain.includes(s)))),bits(worlds.map(w=>w.some(s=>g.domain.includes(s)))),bits(g.expanded.flatMap(d=>worlds.map(w=>w.every(s=>d.includes(s))))),bits(g.expanded.flatMap(d=>worlds.map(w=>w.some(s=>d.includes(s)))))]:["C","C","C","C"];
 const membership=s=>!hs.length?"C":bits(s.map(x=>g.domain.includes(x))),h={candidates:hs,chang:membership(cs),qu:membership(qs),readings:vec,robust:vec.every(x=>x==="T")?"T":vec.every(x=>x==="F")?"F":vec.includes("C")?"C":vec.includes("U")?"U":"AMBIG"};
 const sk=a=>mark(i,rows,p,a,"太阳","科",t),pattern=a=>and([sk(a).state,...[["贪狼","禄"],["太阴","权"],["天机","忌"]].map(([n,k])=>mark(i,rows,p,a,n,k,t).state)]);
 const marks={current:sk(ctx.a),natal:sk(ctx.n),currentPattern:pattern(ctx.a),natalPattern:pattern(ctx.n)};
 const f=and([g.native,at(p.filter(r=>r.name==="禄存"),[ctx.a.root]).state,bits(cs.map(s=>s===ctx.a.root)),h.candidates.length?"T":"C",LU[S.indexOf(ctx.n.stem)]===ctx.a.root?"T":"F"]);
 const out=conclusions(i,ctx,g,h,marks,f,permission);
 // Each source-specific claim carries scoped actual evidence, never the counterfactual completions.
 const fixedNames={SUN_GENERAL:["太阳"],SUN_NECESSARY:["太阳","文昌","文曲"],FORM_WITNESS:["太阳","天梁","禄存","文昌","文曲"],INTRO_PERIOD_CHANG:["太阳","天梁","文昌","文曲"],UPPER_PERIOD_PATTERN:["太阳","天梁","贪狼","太阴","天机"]};
 for(const c of out.claims){const names=fixedNames[c.id],a=ctx.a; c.evidence={anchors:[a,...(a.layer!=="N"?[ctx.n]:[])],rows:rows.filter(r=>r.layer==="P"&&r.period==="fixed"&&names.includes(r.name)||r.layer===a.layer&&r.period===a.period&&(c.id.startsWith("SUN_")&&r.name==="太阳化科"||c.id==="UPPER_PERIOD_PATTERN"&&names.some(n=>K.some(k=>r.name===n+"化"+k)))),permission, ...(c.id==="SUN_NECESSARY"?{geometryRows:p.filter(r=>M.includes(r.name)),empty:cp(i.empty??[])}:{})};}
 return {gate:"OK",geometry:{...g,layouts:ls},hour:h,marks,form:f,...out};
}
// Independently reconstruct layout and shared-hour admissible worlds from fixed E047 rows, then compare decisions.
export function reference(i,permission,prior,t){
 const ctx=context(i);if(ctx.gate!=="OK")return {gate:ctx.gate,ids:[],readings:null};
 const rs=admit(i),p=rs.filter(r=>r.layer==="P"&&r.period==="fixed"),maps=R.map(z=>Object.fromEntries(prior.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)])))),zs=R.filter(z=>p.filter(r=>M.includes(r.name)).every(r=>r.value==="T"?maps[z][r.name]===r.site:maps[z][r.name]!==r.site));
 if(!zs.length)return {gate:"C",ids:[],readings:null};
 const c=ctx.a.root,d=area(c),native=[3,9].includes(c)&&["太阳","天梁"].every(n=>p.some(r=>r.name===n&&r.site===c&&r.value==="T")&&!p.some(r=>r.name===n&&(r.value==="F"&&r.site===c||r.value==="T"&&r.site!==c)));
 const own=n=>R.filter(s=>p.filter(r=>r.name===n).every(r=>r.value==="T"?s===r.site:s!==r.site)),H={文昌:[10,9,8,7,6,5,4,3,2,1,0,11],文曲:[4,5,6,7,8,9,10,11,0,1,2,3]},hours=R.filter(h=>CQ.every(n=>own(n).includes(H[n][h]))),cs=permission==="derived"?[...new Set(hours.map(h=>H.文昌[h]))]:own("文昌"),qs=permission==="derived"?[...new Set(hours.map(h=>H.文曲[h]))]:own("文曲");
 const ws=permission==="derived"?hours.map(h=>[H.文昌[h],H.文曲[h]]):cs.flatMap(x=>qs.map(y=>[x,y])),extended=zs.map(z=>d.concat(d.filter(s=>(i.empty??[]).some(r=>r.chart===i.chart&&r.site===s&&r.value==="T"&&good(r.source))&&!(i.empty??[]).some(r=>r.chart===i.chart&&r.site===s&&r.value==="F"&&good(r.source))&&!Object.values(maps[z]).includes(s)).map(s=>mod(s+6))));
 const rr=hours.length?[bits(ws.map(w=>d.includes(w[0])&&d.includes(w[1]))),bits(ws.map(w=>d.includes(w[0])||d.includes(w[1]))),bits(extended.flatMap(ds=>ws.map(w=>ds.includes(w[0])&&ds.includes(w[1])))),bits(extended.flatMap(ds=>ws.map(w=>ds.includes(w[0])||ds.includes(w[1]))))]:["C","C","C","C"];
 // Positive claims only. Independent fixed carrier and explicit scoped marker check; no use of solve output.
 const correct=(a,n,k)=>{const s=own(n),expected=t.rows[S.indexOf(a.stem)][K.indexOf(k)];if(s.length!==1||expected!==n||!p.some(r=>r.name===n&&r.value==="T"&&r.site===s[0]))return false;const x=rs.filter(r=>r.layer===a.layer&&r.period===a.period&&r.name.endsWith("化"+k));return x.some(r=>r.name===n+"化"+k&&r.site===s[0]&&r.value==="T")&&!x.some(r=>r.value==="T"&&(r.name!==n+"化"+k||r.site!==s[0])||r.value==="F"&&r.name===n+"化"+k&&r.site===s[0]);};
 const ids=[],a=ctx.a,n=ctx.n,period=a.layer!=="N",solar=correct(a,"太阳","科")&&own("太阳")[0]===c;
 if(!period&&[0,3,6,9].includes(c)&&solar){ids.push("SUN_GENERAL");if(rr.every(x=>x==="T"))ids.push("SUN_NECESSARY");}
 if(!period&&native&&hours.length&&cs.length&&cs.every(s=>s===c)&&own("禄存").length===1&&own("禄存")[0]===c&&LU[S.indexOf(n.stem)]===c)ids.push("FORM_WITNESS");
 if(period&&native&&hours.length&&cs.length&&cs.every(s=>d.includes(s)))ids.push("INTRO_PERIOD_CHANG");
 if(period&&native&&[["太阳","科"],["贪狼","禄"],["太阴","权"],["天机","忌"]].every(([x,k])=>correct(a,x,k)))ids.push("UPPER_PERIOD_PATTERN");
 return {gate:"OK",ids:ids.sort(),readings:rr};
}
export function openLimitYear(raw,permission,t,prior){
 const i=freeze(cp(raw)),T=freeze(cp(t)),p=freeze(cp(prior)),calc=()=>solve(i,permission,T),answer=calc(),ref=reference(i,permission,p,T);
 const consume=x=>{try{const v=cp(x),ok=equal(v,calc())&&v.gate===ref.gate&&equal(v.claims.map(c=>c.id).sort(),ref.ids)&&equal(v.hour?.readings??null,ref.readings)&&v.globalConclusion==="U";return {audit:{pass:ok},answer:ok?freeze(v):null};}catch(e){return {audit:{pass:false,error:String(e)},answer:null};}};
 return {answer,consume};
}
const make=(i,n,s,l="P",period="fixed",value="T")=>({chart:i.chart,name:n,site:s,layer:l,period,value,source:"scoped observation"});
function fixture(prior,t,z,h,layer,root,ncycle,view="native"){
 const i={chart:"A",anchors:{},question:{goal:"exam",role:"life",layer,period:layer+"1"},rows:[],empty:[],borrow:[]},map=Object.fromEntries(prior.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)])));
 const nroot=map.太阳,iN={chart:i.chart,layer:"N",period:"N1",root:layer==="N"?root:nroot,cycle:ncycle,stem:S[ncycle%10],branch:B[ncycle%12],source:"observed epoch"};
 i.anchors.natal=iN;if(layer!=="N"){i.anchors.decade={chart:i.chart,layer:"D",period:"D1",root,stem:palaceStem(iN.stem,root),source:"conditional decade anchor"};}
 if(layer==="Y"){const y=R.includes(root)?Array.from({length:60},(_,i)=>i).find(x=>x%12===root&&x%10===5)??root:root;i.anchors.annual={chart:i.chart,layer:"Y",period:"Y1",root,cycle:y,stem:S[y%10],branch:B[y%12],source:"observed epoch"};}
 const full={...map,文昌:hour(h,"文昌"),文曲:hour(h,"文曲"),禄存:LU[ncycle%10]};i.rows=Object.entries(full).map(([n,s])=>make(i,n,s));
 i.empty=prior.slots.filter(r=>r.z===B[z]&&!r.g).map(r=>({chart:i.chart,site:B.indexOf(r.p),value:"T",source:"explicit empty palace observation"}));
 for(const a of Object.values(i.anchors))for(let j=0;j<4;j++){const n=t.rows[S.indexOf(a.stem)][j];i.rows.push(make(i,n+"化"+K[j],full[n],a.layer,a.period));}
 if(view==="borrow")i.borrow=[{chart:i.chart,layer,period:layer+"1",role:"life",view:root,sourceSite:mod(root+6),source:"explicit opposite borrowing"}];
 return i;
}
export function experiment(prior,t){
 const runs=[],checks=[],pairs=[],regression=[],short=x=>({gate:x.gate,ids:x.claims.map(c=>c.id).sort(),claims:x.claims.map(c=>({...c,evidence:{anchors:c.evidence.anchors,rows:c.evidence.rows,permission:c.evidence.permission,...(c.evidence.geometryRows?{geometryRows:c.evidence.geometryRows,empty:c.evidence.empty}:{})}})),paths:x.paths,methods:x.methods,eitherGate:x.eitherGate,hour:x.hour,geometry:x.geometry,marks:x.marks?{current:x.marks.current.state,natal:x.marks.natal.state,currentPattern:x.marks.currentPattern,natalPattern:x.marks.natalPattern}:null,globalConclusion:x.globalConclusion});
 const evaluate=(i,permission)=>{const s=openLimitYear(i,permission,t,prior),v=s.consume(s.answer);return {audit:v.audit.pass,answer:short(s.answer)};};
 const rec=(id,i,permission)=>{const z=evaluate(i,permission);runs.push({id,permission,input:i,...z});checks.push({id,permission,pass:z.audit});return z.answer;};
 const variants=[
 ["full",i=>{}],["hide Chang",i=>i.rows=i.rows.filter(r=>r.name!=="文昌")],["hide Qu",i=>i.rows=i.rows.filter(r=>r.name!=="文曲")],["hide both",i=>i.rows=i.rows.filter(r=>!CQ.includes(r.name))],
 ["Chang conflict",i=>{const r=i.rows.find(r=>r.name==="文昌");i.rows.push({...r,value:"F",source:"local counterproof"});}],
 ["Qu conflict",i=>{const r=i.rows.find(r=>r.name==="文曲");i.rows.push({...r,value:"F",source:"local counterproof"});}],
 ["natal Ke omitted",i=>i.rows=i.rows.filter(r=>!(r.layer==="N"&&r.name==="太阳化科"))],
 ["natal Ke same site counterproof",i=>{const r=i.rows.find(r=>r.layer==="N"&&r.name==="太阳化科");if(r)i.rows.push({...r,value:"F",source:"local counterproof"});}],
 ["natal Ke other site counterproof",i=>{const r=i.rows.find(r=>r.layer==="N"&&r.name==="太阳化科");if(r)i.rows.push({...r,site:mod(r.site+1),value:"F",source:"other palace counterproof"});}],
 ["natal Ke wrong period",i=>i.rows=i.rows.map(r=>r.layer==="N"&&r.name==="太阳化科"?{...r,period:"N2"}:r)],
 ["natal Ke foreign",i=>i.rows=i.rows.map(r=>r.layer==="N"&&r.name==="太阳化科"?{...r,chart:"B"}:r)],
 ["target finance",i=>{i.question.role="finance";i.anchors[AK[i.question.layer]].root=mod(i.anchors[AK[i.question.layer]].root+4);}],
 ["wrong target period",i=>i.question.period="other"],["missing target anchor",i=>delete i.anchors[AK[i.question.layer]]]
 ];
 // All 12 hours, two native layouts, two permissions, three layers, natal stem with and without Sun Ke.
 for(const z of [0,6])for(const ncycle of [4,z===6?1:7])for(const layer of ["N","D","Y"])for(const permission of ["observed","derived"]){
  const root=z===0?9:3;
  for(const h of R){const i=fixture(prior,t,z,h,layer,root,ncycle);rec([z,ncycle,layer,h,"full"].join(":"),i,permission);}
  // one fixed representative each of double, single-Chang, single-Qu, and neither; choose by actual hour table.
  const reps={};for(const h of R){const d=area(root),k=+d.includes(hour(h,"文昌"))+":"+ +d.includes(hour(h,"文曲"));if(reps[k]===undefined)reps[k]=h;}
  for(const h of Object.values(reps)){
   const i=fixture(prior,t,z,h,layer,root,ncycle),base=evaluate(i,permission).answer;
   for(const [label,mut] of variants.slice(1)){const q=cp(i);mut(q);
    // Keep conditional palace stem valid after change of target role/root; annual anchor retains cycle if role changes only.
    if(label==="target finance"){q.anchors=cp(i.anchors);q.question.role="finance";} // scope negative, same observed palace; separate valid finance-center probe below.
    const ans=rec([z,ncycle,layer,h,label].join(":"),q,permission);
    const restored=evaluate(i,permission),pass=restored.audit&&equal(base,restored.answer);
    pairs.push({base:[z,ncycle,layer,h,permission],variant:label,before:base.ids,after:ans.ids,restore:restored.answer.ids,pass});
   }
  }
  const b=fixture(prior,t,z,reps["1:1"]??0,layer,mod(root+6),ncycle,"borrow");
  rec([z,ncycle,layer,"borrow"].join(":"),b,permission);
  const hidden=cp(b);hidden.empty=hidden.empty.filter(x=>x.site!==b.anchors[AK[layer]].root);rec([z,ncycle,layer,"borrow without empty"].join(":"),hidden,permission);
  const wrong=cp(b);wrong.borrow[0].period="other";rec([z,ncycle,layer,"borrow wrong period"].join(":"),wrong,permission);
 }
 // 子午原命实际旧入口 control, as well as valid D/Y scope controls outside 卯酉.
 for(const z of [3,9])for(const h of R)for(const permission of ["observed","derived"]){
  const root=z===3?0:6,i=fixture(prior,t,z,h,"N",root,4),old=natalExam(i,permission,t),a=rec([z,h,"natal control"].join(":"),i,permission),pass=equal(a.ids,old.claims.map(x=>x.id).sort())&&equal(a.hour.readings,old.solar.readings);
  regression.push({z,h,permission,old:old.claims.map(x=>x.id),new:a.ids,pass});
  for(const layer of ["D","Y"])rec([z,h,layer,"scope control"].join(":"),fixture(prior,t,z,h,layer,root,4),permission);
 }
 // Legal current-epoch impossibility (not a source reading decision).
 const annual=Array.from({length:60},(_,x)=>({cycle:x,stem:S[x%10],root:x%12})),decade=[...S].flatMap(n=>R.map(root=>({natalStem:n,root,stem:palaceStem(n,root)})));
 const legality={annualCount:annual.length,decadeCount:decade.length,annualWuMaoYou:annual.filter(a=>a.stem==="戊"&&[3,9].includes(a.root)),decadeWuMaoYou:decade.filter(a=>a.stem==="戊"&&[3,9].includes(a.root)),annual,decade};
 const adversarial=[];for(const z of [0,6])for(const layer of ["N","D","Y"]){const root=z===0?9:3,h=Array.from({length:12},(_,i)=>i).find(h=>area(root).includes(hour(h,"文昌"))&&area(root).includes(hour(h,"文曲")))??1;for(const permission of ["observed","derived"]){const i=fixture(prior,t,z,h,layer,root,4),before=evaluate(i,permission).answer; for(const [label,edit] of [["omit natal companion",q=>q.rows=q.rows.filter(r=>!(r.layer==="N"&&r.name==="太阴化权"))],["conflict natal companion",q=>{let r=q.rows.find(r=>r.layer==="N"&&r.name==="太阴化权");q.rows.push({...r,value:"F"});}],["foreign fixed star",q=>q.rows.push({...q.rows.find(r=>r.layer==="P"&&r.name==="文昌"),chart:"B",value:"F"})],["wrong-period mark conflict",q=>{let r=q.rows.find(r=>r.layer==="N"&&r.name==="太阳化科");q.rows.push({...r,period:"N9",value:"F"});}]]){const q=cp(i);edit(q);const a=rec([z,layer,label].join(":"),q,permission);const independent=before.ids.every(id=>a.ids.includes(id));adversarial.push({z,layer,permission,label,before:before.ids,after:a.ids,independent,pass:independent&&evaluate(q,permission).audit});} if(layer!=="N"){const bad=cp(i),a=bad.anchors[AK[layer]];a.stem="戊";if(layer==="Y")a.cycle=4;const answer=rec([z,layer,"illegal current Wu"].join(":"),bad,permission);adversarial.push({z,layer,permission,label:"illegal current Wu",pass:answer.gate==="C"&&answer.ids.length===0});}}}
 const validFinance=[];for(const z of [0,6])for(const l of ["D","Y"]){const c=z===0?9:3,root=mod(c+4),i=fixture(prior,t,z,1,l,root,4);i.question.role="finance";validFinance.push(rec([z,l,"finance center"].join(":"),i,"observed"));}
 const witnesses={AB:runs.find(r=>r.audit&&r.answer.methods.A.includes("INTRO_PERIOD_CHANG")&&!r.answer.methods.B.includes("INTRO_PERIOD_CHANG")&&r.answer.hour.chang==="T"&&r.answer.hour.qu==="F"),AC:runs.find(r=>r.audit&&!r.answer.methods.A.includes("INTRO_PERIOD_CHANG")&&r.answer.methods.C.includes("INTRO_PERIOD_CHANG")&&r.answer.hour.chang==="F"&&r.answer.hour.qu==="F")};
 const counts={A_B:runs.filter(r=>!equal(r.answer.methods.A,r.answer.methods.B)).length,A_C:runs.filter(r=>!equal(r.answer.methods.A,r.answer.methods.C)).length,upperDirect:runs.filter(r=>r.answer.ids.includes("UPPER_PERIOD_PATTERN")).length,inheritancePending:runs.filter(r=>r.answer.paths.some(x=>x.id==="UPPER_INHERITANCE"&&x.state==="U")).length,borrowedPending:runs.filter(r=>r.answer.paths.some(x=>x.id==="BORROW_PERIOD_SCOPE"&&x.state==="U")).length};
 return {summary:{sourceGroups:1,runs:runs.length,checks:checks.length,passed:checks.filter(x=>x.pass).length,pairs:pairs.length,pairsPassed:pairs.filter(x=>x.pass).length,regression:regression.length,regressionPassed:regression.filter(x=>x.pass).length,adversarial:adversarial.length,adversarialPassed:adversarial.filter(x=>x.pass).length,counts},adversarial,legality,witnesses,regression,pairs,runs,failed:checks.filter(x=>!x.pass)};
}

function evalActual(i,permission,t,p){
 const s=openLimitYear(i,permission,t,p),v=s.consume(s.answer);return {pass:v.audit.pass,answer:s.answer};
}
function minimalWitness(seed,p,t,kind){
 const pred=i=>{const z=evalActual(i,seed.permission,t,p);if(!z.pass)return false;
  const a=z.answer,h=a.hour;if(!h||a.geometry.native!=="T")return false;
  return kind==="AB"?a.methods.A.includes("INTRO_PERIOD_CHANG")&&!a.methods.B.includes("INTRO_PERIOD_CHANG")&&h.chang==="T"&&h.qu==="F":
    !a.methods.A.includes("INTRO_PERIOD_CHANG")&&a.methods.C.includes("INTRO_PERIOD_CHANG")&&h.chang==="F"&&h.qu==="F"&&h.readings.every(x=>x==="F");};
 let i=cp(seed.input);for(const field of ["rows","empty"]){for(let j=i[field].length-1;j>=0;j--){const q=cp(i);q[field].splice(j,1);if(pred(q))i=q;}}
 const singleDeletion=i.rows.map((r,j)=>{const q=cp(i);q.rows.splice(j,1);return {removed:r,retainsDifference:pred(q)};});
 return {kind,seed:seed.id,permission:seed.permission,input:i,answer:evalActual(i,seed.permission,t,p).answer,singleDeletion,minimal:pred(i)&&singleDeletion.every(x=>!x.retainsDifference)};
}
export function boundaries(prior,t,runs){
 const witness=(kind)=>runs.find(x=>x.audit&&x.input.anchors?.natal?.stem!=="戊"&&x.input.question.layer==="Y"&&x.id.endsWith(":full")&&x.permission==="observed"&&x.answer.geometry?.native==="T"&&(kind==="AB"?x.answer.methods.A.includes("INTRO_PERIOD_CHANG")&&!x.answer.methods.B.includes("INTRO_PERIOD_CHANG")&&x.answer.hour.chang==="T"&&x.answer.hour.qu==="F":!x.answer.methods.A.includes("INTRO_PERIOD_CHANG")&&x.answer.methods.C.includes("INTRO_PERIOD_CHANG")&&x.answer.hour.readings.every(v=>v==="F")));
 const minimal=[minimalWitness(witness("AB"),prior,t,"AB"),minimalWitness(witness("AC"),prior,t,"AC")];
 const traces=[],tests=[],attacks=[];
 const snap=(i,m)=>{const z=evalActual(i,m,t,prior);return {audit:z.pass,claims:z.answer.claims,paths:z.answer.paths,hour:z.answer.hour,geometry:z.answer.geometry,marks:z.answer.marks?{current:z.answer.marks.current.state,natal:z.answer.marks.natal.state,natalPattern:z.answer.marks.natalPattern}:null,globalConclusion:z.answer.globalConclusion};};
 const has=(a,id)=>a.claims.some(c=>c.id===id);
 for(const z of [0,6])for(const permission of ["observed","derived"]){
  const c=z===0?9:3,h=R.find(h=>area(c).includes(hour(h,"文昌"))&&area(c).includes(hour(h,"文曲")));
  const n=fixture(prior,t,z,h,"N",c,4),n0=snap(n,permission),nc=cp(n),r=nc.rows.find(r=>r.name==="文昌");nc.rows.push({...r,value:"F",source:"same-site counterproof"});const n1=snap(nc,permission),n2=snap(n,permission);
  traces.push({z,permission,kind:"general retained when necessary premise withdrawn",input:n,changed:nc,steps:[n0,n1,n2],pass:n0.audit&&n1.audit&&n2.audit&&has(n0,"SUN_GENERAL")&&has(n0,"SUN_NECESSARY")&&has(n1,"SUN_GENERAL")&&!has(n1,"SUN_NECESSARY")&&equal(n0,n2)});
  for(const layer of ["D","Y"]){
   const i=fixture(prior,t,z,h,layer,c,4),a=snap(i,permission),ke=cp(i),k=ke.rows.find(r=>r.layer==="N"&&r.name==="太阳化科");ke.rows.push({...k,value:"F"});const k1=snap(ke,permission);
   const counter=cp(i),v=counter.rows.find(r=>r.name==="文昌");counter.rows.push({...v,value:"F"});const b=snap(counter,permission),rest=snap(i,permission);
   traces.push({z,permission,kind:"period reason independent of natal Ke; Chang counterproof withdraws only period reason",input:i,ke,counter,steps:[a,k1,b,rest],pass:[a,k1,b,rest].every(x=>x.audit)&&has(a,"INTRO_PERIOD_CHANG")&&has(k1,"INTRO_PERIOD_CHANG")&&!has(b,"INTRO_PERIOD_CHANG")&&k1.paths.some(x=>x.id==="UPPER_INHERITANCE"&&x.state==="C")&&equal(a,rest)});
   // Scope-positive native geometry requires a genuine positive placement, not merely inferred from layout.
   const missing=cp(i),sun=missing.rows.find(r=>r.layer==="P"&&r.name==="太阳");missing.rows=missing.rows.filter(r=>!(r.layer==="P"&&r.name==="太阳"));for(const s of R.filter(s=>s!==sun.site))missing.rows.push({...sun,site:s,value:"F"});
   const m=snap(missing,permission);tests.push({z,permission,layer,kind:"no observed native Sun",input:missing,answer:m,pass:m.audit&&!has(m,"INTRO_PERIOD_CHANG")});
   for(const h2 of R){
    const j=fixture(prior,t,z,h2,layer,mod(c+6),4,"borrow"),j0=snap(j,permission),j1=cp(j);j1.empty.push({...j1.empty.find(r=>r.site===mod(c+6)),value:"F"});const a1=snap(j1,permission);
    tests.push({z,permission,layer,kind:"borrow explicit and conflicting empty",h:h2,input:j,changed:j1,answer:j0,changedAnswer:a1,pass:j0.audit&&a1.audit&&j0.geometry.borrowed==="T"&&a1.geometry.borrowed!=="T"&&!has(j0,"INTRO_PERIOD_CHANG")&&!has(a1,"INTRO_PERIOD_CHANG")});
   }
  }
 }
 const i=minimal[0].input,s=openLimitYear(i,"observed",t,prior);
 for(const [id,edit] of [["wrong applied period",a=>a.claims[0].appliesPeriod="N1"],["wrong fact layer",a=>a.claims[0].factLayer="Y"],["fabricated evidence",a=>a.claims[0].evidence.rows.push({...a.claims[0].evidence.rows[0],source:"not in input"})],["invent event",a=>a.globalConclusion="T"],["promote inherited",a=>a.paths.find(p=>p.id==="UPPER_INHERITANCE").state="T"]]){
  const a=cp(s.answer);edit(a);const v=s.consume(a);attacks.push({id,pass:!v.audit.pass&&v.answer===null});
 }
 const summary={minimal:minimal.filter(x=>x.minimal).length,minimalTotal:minimal.length,traces:traces.length,tracesPassed:traces.filter(x=>x.pass).length,tests:tests.length,testsPassed:tests.filter(x=>x.pass).length,attacks:attacks.length,attacksPassed:attacks.filter(x=>x.pass).length,allPass:minimal.every(x=>x.minimal)&&traces.every(x=>x.pass)&&tests.every(x=>x.pass)&&attacks.every(x=>x.pass)};
 return {summary,minimal,traces,tests,attacks};
}
export function compactRun(r){
 const a=r.answer,rows=r.input.rows.map(x=>[x.chart,x.layer,x.period,x.name,x.site,x.value,x.source]),claim=c=>({...c,evidence:{anchors:c.evidence.anchors,rows:c.evidence.rows.map(x=>rows.findIndex(y=>equal(y,[x.chart,x.layer,x.period,x.name,x.site,x.value,x.source]))),permission:c.evidence.permission,...(c.evidence.geometryRows?{geometryRows:c.evidence.geometryRows.map(x=>rows.findIndex(y=>equal(y,[x.chart,x.layer,x.period,x.name,x.site,x.value,x.source]))),empty:c.evidence.empty}:{})}});
 return {...r,input:{...r.input,rows},answer:{...a,claims:a.claims.map(claim)}};
}
