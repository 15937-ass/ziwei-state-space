import {answerPartial,directPartial} from './partial_judgment.mjs';
import {sharedHour,auditedShared,scoreShared} from './shared_hour.mjs';
import {strictRecordEqual} from './answer_audit.mjs';
const R=Array.from({length:12},(_,k)=>k),B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",N="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),CQ=["文昌","文曲"],K=["禄","权","科","忌"],L=[2,3,5,6,5,6,8,9,11,0],mod=x=>(x%12+12)%12,cp=x=>JSON.parse(JSON.stringify(x)),eq=strictRecordEqual,uniq=x=>x.filter((r,k)=>!x.slice(0,k).some(y=>eq(r,y))),sort=a=>a.slice().sort(),src=x=>typeof x==="string"&&!!x.trim();
const CARR={甲:["廉贞","破军","武曲","太阳"],戊:["贪狼","太阴","太阳","天机"],己:["武曲","贪狼","天梁","文曲"]};
const domain=c=>[c,mod(c+4),mod(c+8),mod(c+6)],position=(z,n)=>{const k=N.indexOf(n);return k<6?mod(z+[0,-1,-3,-4,-5,-8][k]):mod(4-z+[0,1,2,3,4,5,6,10][k-6])};
const value=xs=>!xs.length?"C":xs.every(Boolean)?"T":xs.every(x=>!x)?"F":"U";
const fixed=(i,n)=>i.rows.filter(r=>r.layer==="P"&&r.period==="fixed"&&r.name===n);
function read(rows,site){
 const pos=[...new Set(rows.filter(r=>r.value==="T").map(r=>r.site))];
 if(pos.length>1||pos.some(s=>rows.some(r=>r.value==="F"&&r.site===s)))return "C";
 if(pos.length)return pos[0]===site?"T":"F";
 return rows.some(r=>r.value==="F"&&r.site===site)?"F":"U";
}
function clean(i){
 const good=r=>r.chart===i.chart&&src(r.source)&&src(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)&&((r.layer==="P"&&r.period==="fixed")||(["N","D","Y"].includes(r.layer)&&src(r.period)));
 return {chart:i.chart,question:cp(i.question),anchors:cp(i.anchors),rows:uniq(i.rows.filter(good))};
}
const meta={
 SUN_GENERAL:["太阳化科一般聪明性质仍可保留","上213","非典试结果"],
 SUN_NECESSARY:["昌曲交会的必要前提在所列解释下满足","上213","必要非充分，不给利试方向或结果"],
 WU_LIMIT:["仅武曲化科不主科名，不能作为利试依据","上208","不排除其他考试理由"],
 WU_REPUTATION:["武曲化科有限范围声誉","上208","非科名或考试结果"],
 TL_GENERAL:["天梁化科的一般利试倾向，尤指专业考试","上214","不是某次考试结果"],
 FORM_WITNESS:["阳梁昌禄限定结构前件","上169 §12；初108；上215","非完整成格定义"],
 TL_FORM:["子午成格特例相对较强利试","上215","仅相对比较，不是结果"],
 TL_WEAK:["子午不见昌曲特例仍有较弱利试","上215","仅相对比较，不是结果"]
};
const claim=(id,evidence,proof)=>({id,meaning:meta[id][0],source:meta[id][1],limit:meta[id][2],evidence:uniq(evidence),...(proof?{proof}:{})});
const ids=a=>sort(a.claims.map(c=>c.id));
const hourSite=(h,n)=>n==="文昌"?mod(10-h):mod(4+h);
function markState(i,a,n,k){
 const name=n+"化"+k,rs=i.rows.filter(r=>r.layer==="N"&&r.period===a.period&&r.name.endsWith("化"+k)),expected=rs.filter(r=>r.name===name);
 if(rs.some(r=>r.value==="T"&&r.name!==name))return {v:"C",name,rows:rs};
 const ps=[...new Set(expected.filter(r=>r.value==="T").map(r=>r.site))];
 if(ps.length>1||ps.some(s=>expected.some(r=>r.value==="F"&&r.site===s)))return {v:"C",name,rows:rs};
 if(!ps.length)return {v:expected.some(r=>r.value==="F"&&fixed(i,n).some(t=>t.value==="T"&&t.site===r.site))?"F":"U",name,rows:rs};
 const physical=read(fixed(i,n),ps[0]);
 return {v:physical==="F"||physical==="C"?"C":physical==="T"?"T":"U",name,site:ps[0],rows:rs};
}
function carrier(i,a,n,marks){
 const base=fixed(i,n),primary=marks[2],p=read(base,a.root);
 const v=primary.v==="C"||p==="C"?"C":p==="F"||primary.v==="F"||primary.site!==undefined&&primary.site!==a.root?"F":p==="T"&&primary.v==="T"?"T":"U";
 return {v,evidence:uniq([a,...base,...primary.rows])};
}
function readings(zs,hs,c,lookup){
 const d=domain(c),worlds=zs.flatMap(z=>hs.map(h=>{
  const expanded=[...new Set(d.concat(d.filter(s=>!N.some(n=>lookup(z,n)===s)).map(s=>mod(s+6))))];
  const p=CQ.map(n=>hourSite(h,n)),inside=d.map(s=>s),phys=p.map(s=>inside.includes(s)),borrow=p.map(s=>expanded.includes(s));
  return {z,h,states:[phys.every(Boolean),phys.some(Boolean),borrow.every(Boolean),borrow.some(Boolean)]};
 }));
 const states=[0,1,2,3].map(k=>value(worlds.map(w=>w.states[k])));
 return {states,worlds,gate:!worlds.length?"C":states.every(x=>x==="T")?"T":states.every(x=>x==="F")?"F":states.some(x=>x==="U")?"U":"AMBIG"};
}
export function examConditions(raw){
 const i=clean(raw),a=i.anchors.natal,q=i.question;
 const empty=gate=>({gate,carrier:null,marks:[],hour:null,solar:null,relative:"X",claims:[],next:[],stop:gate,globalConclusion:"U"});
 if(!src(i.chart)||!a||!src(a.source))return empty("missing_context");
 if(q.goal!=="exam"||q.role!=="life"||q.layer!=="N"||q.period!==a.period)return empty("outside_natal_exam");
 if(!CARR[a.stem])return empty("outside_stem_subset");
 const p=answerPartial(i);
 if(p.vector[0]!=="OK")return empty("context_"+p.vector[0]);
 const n=CARR[a.stem][2],zs=p.detail.geometry.candidates;
 if(n!=="武曲"&&![0,6].includes(a.root))return empty("outside_root_subset");
 const marks=CARR[a.stem].map((n,k)=>markState(i,a,n,K[k])),c=carrier(i,a,n,marks),hour=sharedHour(i),claims=[],next=[];
 let solar=null,relative="X",stop="carrier_not_established";
 if(n==="天梁"){
  // Formation is a structural witness, independent of the transformed carrier. Suppress only Ke-dependent reasons if its own evidence is invalid.
  const j=c.v==="T"?i:{...i,rows:i.rows.filter(r=>!(r.layer==="N"&&r.period===a.period&&r.name==="天梁化科"))};
  const u=auditedShared(j);
  if(!u.audit.pass)throw Error("E144 audit failed");
  relative=u.answer.relative;
  if(c.v==="T")claims.push(claim("TL_GENERAL",c.evidence));
  for(const x of u.answer.claims.filter(x=>x.id!=="TL_GENERAL"))claims.push(claim(x.id,x.evidence,x.derivation));
  if(u.answer.nextClaim.length)next.push(...u.answer.nextClaim);
  stop=next.length?"query_fixed_placement":hour.status==="C"?"resolve_hour_conflict":c.v!=="T"?"carrier_not_established":relative==="U"?"relative_unresolved":"bounded_relative_comparison";
 }else if(c.v==="T"){
  if(n==="太阳"){
   claims.push(claim("SUN_GENERAL",c.evidence));
   const r=readings(zs,hour.hours,a.root,position);
   solar={gate:r.gate,readings:r.states,geometry:zs,hours:hour.hours,domain:domain(a.root),interpretations:["physical_both","physical_either","borrowed_both","borrowed_either"],proof:{source:"初37–38/E050；初63–64/E141；上213",rows:uniq([...i.rows.filter(r=>r.layer==="P"&&r.period==="fixed"&&N.includes(r.name)),...hour.rows])}};
   if(r.gate==="T")claims.push(claim("SUN_NECESSARY",[...c.evidence,...solar.proof.rows],solar));
   if(r.gate==="U"&&hour.hours.length>1)next.push({type:"fixed_star_placement",name:"文昌"});
   stop=r.gate==="C"?"resolve_hour_conflict":r.gate==="U"&&next.length?"query_fixed_placement":r.gate==="AMBIG"?"textual_readings_unresolved":r.gate==="T"?"necessary_only_not_sufficient":r.gate==="F"?"necessary_premise_not_met_in_subset":"unresolved_structure";
  }else{
   claims.push(claim("WU_LIMIT",c.evidence),claim("WU_REPUTATION",c.evidence));stop="reason_specific_limit";
  }
 }
 return {gate:"OK",carrier:{name:n,...c},marks,hour,solar,relative,claims,next,stop,globalConclusion:"U"};
}
// Reference from prior E047 slot table and separately frozen E051 table, plus manual hour sequences.
const HT={"文昌":[10,9,8,7,6,5,4,3,2,1,0,11],"文曲":[4,5,6,7,8,9,10,11,0,1,2,3]};
function lookupFrom(prior){const map=Object.fromEntries(R.map(z=>[z,{}]));for(const s of prior.slots)if(s.g)for(const n of s.g.split("+"))map[B.indexOf(s.z)][n]=B.indexOf(s.p);return map;}
function ref(i,t,prior){
 const a=i.anchors.natal,q=i.question,empty=gate=>({gate,carrier:null,marks:[],hours:null,solar:null,relative:"X",ids:[],next:[],stop:gate});
 if(!src(i.chart)||!a||!src(a.source))return empty("missing_context");
 if(q.goal!=="exam"||q.role!=="life"||q.layer!=="N"||q.period!==a.period)return empty("outside_natal_exam");
 if(!["甲","戊","己"].includes(a.stem))return empty("outside_stem_subset");
 const rs=uniq(i.rows.filter(r=>r.chart===i.chart&&src(r.source)&&src(r.name)&&R.includes(r.site)&&["T","F"].includes(r.value)&&((r.layer==="P"&&r.period==="fixed")||(["N","D","Y"].includes(r.layer)&&src(r.period)))));
 const x={chart:i.chart,question:q,anchors:i.anchors,rows:rs},vec=directPartial(x);
 if(vec[0]!=="OK")return empty("context_"+vec[0]);
 const map=lookupFrom(prior),names=t.rows[t.stems.indexOf(a.stem)],n=names[2];
 if(n!=="武曲"&&![0,6].includes(a.root))return empty("outside_root_subset");
 const p=rs.filter(r=>r.layer==="P"&&r.period==="fixed"),hours=R.filter(h=>p.filter(r=>CQ.includes(r.name)).every(r=>(HT[r.name][h]===r.site)===(r.value==="T")));
 const zs=R.filter(z=>p.filter(r=>N.includes(r.name)).every(r=>(map[z][r.name]===r.site)===(r.value==="T")));
 const check=(rows,s)=>{const yes=R.filter(k=>rows.some(r=>r.site===k&&r.value==="T"));if(yes.length>1||yes.some(k=>rows.some(r=>r.site===k&&r.value==="F")))return "C";if(yes.length)return yes[0]===s?"T":"F";return rows.some(r=>r.site===s&&r.value==="F")?"F":"U";};
 const marks=names.map((n,k)=>{
  const name=n+"化"+t.kinds[k],rows=rs.filter(r=>r.layer==="N"&&r.period===a.period&&r.name.endsWith("化"+t.kinds[k])),correct=rows.filter(r=>r.name===name),loc=R.filter(s=>correct.some(r=>r.site===s&&r.value==="T")),base=p.filter(r=>r.name===n);
  if(rows.some(r=>r.value==="T"&&r.name!==name)||loc.length>1||loc.some(s=>correct.some(r=>r.site===s&&r.value==="F")))return {v:"C",name,rows};
  if(!loc.length)return {v:correct.some(r=>r.value==="F"&&base.some(b=>b.value==="T"&&b.site===r.site))?"F":"U",name,rows};
  const state=check(base,loc[0]);return {v:["F","C"].includes(state)?"C":state,name,site:loc[0],rows};
 });
 const primary=marks[2],base=p.filter(r=>r.name===n),v=check(base,a.root);
 const cv=v==="C"||primary.v==="C"?"C":v==="F"||primary.v==="F"||primary.site!==undefined&&primary.site!==a.root?"F":v==="T"&&primary.v==="T"?"T":"U";
 let solar=null,relative="X",out=[],next=[],stop="carrier_not_established";
 if(cv==="T"&&n==="太阳"){
  out=["SUN_GENERAL"];
  const d=[0,4,8,6].map(k=>(a.root+k)%12),bits=[[],[],[],[]];
  for(const z of zs)for(const h of hours){
   const ext=new Set(d);for(const s of d)if(!Object.values(map[z]).includes(s))ext.add((s+6)%12);
   const c=HT.文昌[h],u=HT.文曲[h];
   [d.includes(c)&&d.includes(u),d.includes(c)||d.includes(u),ext.has(c)&&ext.has(u),ext.has(c)||ext.has(u)].forEach((b,k)=>bits[k].push(b));
  }
  const states=bits.map(a=>!a.length?"C":a.includes(true)&&a.includes(false)?"U":a[0]?"T":"F");
  const gate=!hours.length||!zs.length?"C":states.every(s=>s==="T")?"T":states.every(s=>s==="F")?"F":states.includes("U")?"U":"AMBIG";
  solar={gate,readings:states,geometry:zs,hours,domain:d};
  if(gate==="T")out.push("SUN_NECESSARY");
  if(gate==="U"&&hours.length>1)next=[{type:"fixed_star_placement",name:"文昌"}];
  stop=gate==="C"?"resolve_hour_conflict":next.length?"query_fixed_placement":gate==="AMBIG"?"textual_readings_unresolved":gate==="T"?"necessary_only_not_sufficient":gate==="F"?"necessary_premise_not_met_in_subset":"unresolved_structure";
 }else if(n==="天梁"){
  out=cv==="T"?["TL_GENERAL"]:[];const d=[0,4,8,6].map(k=>(a.root+k)%12);
  const worlds=hours.map(h=>{
   const completed={...x,rows:p.filter(r=>!CQ.includes(r.name)).concat(rs.filter(r=>!(r.layer==="P"&&r.period==="fixed")),CQ.map(n=>({chart:x.chart,layer:"P",period:"fixed",name:n,site:HT[n][h],value:"T",source:"reference completion"})))};
   const a=directPartial(completed),b=CQ.map(n=>d.includes(HT[n][h])),items=[];
   if(a[2]==="T")items.push("FORM_WITNESS");
   if(cv==="T"&&a[3]==="FORM"&&b.every(Boolean))items.push("TL_FORM");
   if(cv==="T"&&a[3]==="WEAK"&&b.every(v=>!v))items.push("TL_WEAK");
   return items;
  });
  if(worlds.length)out.push(...worlds[0].filter(k=>worlds.every(w=>w.includes(k))));
  relative=out.includes("TL_FORM")?"FORM":out.includes("TL_WEAK")?"WEAK":"U";
  if(hours.length>1&&worlds.some(w=>!eq(sort(w),sort(worlds[0]))))next=[{type:"fixed_star_placement",name:"文昌"}];
  stop=next.length?"query_fixed_placement":!hours.length?"resolve_hour_conflict":cv!=="T"?"carrier_not_established":relative==="U"?"relative_unresolved":"bounded_relative_comparison";
 }else if(cv==="T"){out=["WU_LIMIT","WU_REPUTATION"];stop="reason_specific_limit";}
 return {gate:"OK",carrier:{name:n,v:cv,evidence:uniq([a,...base,...primary.rows])},marks,hours,solar,relative,ids:sort(out),next,stop};
}
const sig=a=>({gate:a.gate,carrier:a.carrier,marks:a.marks,hours:a.hour?.hours??null,solar:a.solar?Object.fromEntries(["gate","readings","geometry","hours","domain"].map(k=>[k,a.solar[k]])):null,relative:a.relative,ids:ids(a),next:a.next,stop:a.stop});
export function verifyExam(i,a,t,prior){
 const e=ref(i,t,prior),errors=[];
 if(!eq(sig(a),e))errors.push("direct predicates");
 if(a.globalConclusion!=="U")errors.push("event");
 if(!eq(sort(Object.keys(a)),sort(["gate","carrier","marks","hour","solar","relative","claims","next","stop","globalConclusion"])))errors.push("answer keys");
 const raw=clean(i);
 for(const c of a.claims){
  const m=meta[c.id];if(!m||!eq([c.meaning,c.source,c.limit],m))errors.push(c.id+":meaning/scope");
  if(!eq(sort(Object.keys(c)),sort(["id","meaning","source","limit","evidence",...(c.proof?["proof"]:[])])))errors.push(c.id+":keys");
  if(!c.evidence.length||c.evidence.some(r=>!raw.rows.some(x=>eq(x,r))&&!Object.values(raw.anchors).some(x=>eq(x,r))))errors.push(c.id+":nonobserved evidence");
  const sub={...raw,rows:c.evidence.filter(r=>raw.rows.some(x=>eq(x,r)))};
  if(!ref(sub,t,prior).ids.includes(c.id))errors.push(c.id+":insufficient evidence");
  if(c.id==="SUN_NECESSARY"&&!eq(c.proof,a.solar))errors.push(c.id+":proof");
  if(!["SUN_NECESSARY","TL_FORM","TL_WEAK","FORM_WITNESS"].includes(c.id)&&Object.hasOwn(c,"proof"))errors.push(c.id+":unrelated proof");
  if(["TL_FORM","TL_WEAK","FORM_WITNESS"].includes(c.id)){const j=a.carrier?.v==="T"?raw:{...raw,rows:raw.rows.filter(r=>!(r.layer==="N"&&r.period===raw.anchors.natal.period&&r.name==="天梁化科"))};const u=auditedShared(j);if(!u.audit.pass||!eq(c.proof,u.answer.claims.find(x=>x.id===c.id)?.derivation))errors.push(c.id+":E144 proof");}
 }
 if(a.hour&&a.gate==="OK"){
  const h=sharedHour(raw);if(!eq(h,a.hour))errors.push("hour provenance");
  if(a.solar){if(!eq(sort(Object.keys(a.solar)),sort(["gate","readings","geometry","hours","domain","interpretations","proof"])))errors.push("solar keys");const expectedRows=uniq([...raw.rows.filter(r=>r.layer==="P"&&r.period==="fixed"&&N.includes(r.name)),...h.rows]);if(!eq(a.solar.proof,{source:"初37–38/E050；初63–64/E141；上213",rows:expectedRows})||!eq(a.solar.interpretations,["physical_both","physical_either","borrowed_both","borrowed_either"]))errors.push("solar proof");}
 }
 return {pass:errors.length===0,errors};
}
export function consumeExam(i,a,t,prior){const audit=verifyExam(i,a,t,prior);return {answer:audit.pass?a:null,audit};}
export function auditedExam(i,t,prior){return consumeExam(i,examConditions(i),t,prior);}
const mk=(i,n,s,layer="P",period="fixed",value="T")=>({chart:i.chart,name:n,site:s,layer,period,value,source:"E146 conditional "+n+" "+s});
function fixture(t,prior){
 const map=lookupFrom(prior),groups=[];
 for(const stem of ["戊","己","甲"])for(const z of [3,9]){
  const names=t.rows[t.stems.indexOf(stem)],root=map[z][names[2]],i={chart:"A",question:{goal:"exam",role:"life",layer:"N",period:"N1"},anchors:{natal:{chart:"A",layer:"N",period:"N1",root,stem,cycle:t.stems.indexOf(stem),branch:B[t.stems.indexOf(stem)],source:"conditional epoch"}},rows:[]};
  const worlds=R.map(h=>{
   const x=cp(i),pos={...map[z],"文昌":HT.文昌[h],"文曲":HT.文曲[h],"禄存":L[t.stems.indexOf(stem)],"地空":mod(11-h),"地劫":mod(11+h)};
   // Auxiliary hour-linked rows documented as concomitant changes, not injected as extra hour evidence into masked questions.
   x.rows=Object.entries(pos).filter(([n])=>!["地空","地劫"].includes(n)).map(([n,s])=>mk(x,n,s));
   x.rows.push(...names.map((n,k)=>mk(x,n+"化"+t.kinds[k],pos[n],"N","N1")));
   return {h,coMoves:{"地空":pos.地空,"地劫":pos.地劫,...(stem==="己"?{"文曲化忌":pos.文曲}:{})},input:x};
  });
  groups.push({stem,z,root,worlds});
 }return groups;
}
const masked=(x,mask)=>({...cp(x),rows:x.rows.filter(r=>r.name!=="文昌"||mask&1).filter(r=>!["文曲","文曲化忌"].includes(r.name)||mask&2)});
export function scoreExam(t,prior,f142){
 const groups=fixture(t,prior),checks=[],runs=[],probes=[],check=(id,ok,detail)=>checks.push({id,pass:!!ok,...(ok?{}:{detail})});
 const legacy=scoreShared(f142);check("E144 full replay",legacy.checks.every(c=>c.pass),legacy.summary);
 let count={cases:0,full:0,primary:0,verified:0,solar:{T:0,F:0,U:0,AMBIG:0,C:0},tl:{FORM:0,WEAK:0,U:0},baselines:{anyKe:{correct:0,extra:0,missing:0},bothRequired:{correct:0,extra:0,missing:0}},positive:0,queries:0};
 function test(id,i,fn){
  const a=examConditions(i),audit=verifyExam(i,a,t,prior);check(id,audit.pass&&fn(a),{a,audit});probes.push({id,input:i,answer:a,audit});return a;
 }
 for(const g of groups)for(const w of g.worlds){
  const full=examConditions(w.input);count.full++;
  check(g.stem+":"+g.z+":"+w.h+":all four carriers",full.marks.every(m=>m.v==="T")&&full.carrier.v==="T",full);
  for(let mask=0;mask<4;mask++){
   const i=masked(w.input,mask),a=examConditions(i),audit=verifyExam(i,a,t,prior),id=[g.stem,g.z,w.h,mask].join(":");
   count.cases++;count.primary+=+(a.carrier?.v==="T");count.verified+=+audit.pass;
   check(id+":direct and evidence",audit.pass,audit);
   check(id+":co-carrier and hour",a.marks.every((m,k)=>m.v===(g.stem==="己"&&k===3&&!(mask&2)?"U":"T"))&&a.hour.hours.includes(w.h),a);
   if(a.solar)count.solar[a.solar.gate]++;if(g.stem==="己")count.tl[a.relative]++;
   const positive=ids(a).includes("TL_GENERAL");count.positive+=+positive;
   const both=a.hour.stars.every(s=>s.membership==="T");
   for(const [k,b] of Object.entries({anyKe:a.carrier.v==="T",bothRequired:a.carrier.v==="T"&&both})){
    const s=count.baselines[k];s.correct+=+(positive===b);s.extra+=+(!positive&&b);s.missing+=+(positive&&!b);
   }
   let reveal=null;
   if(a.next.length){count.queries++;const row=w.input.rows.find(r=>r.name===a.next[0].name&&r.layer==="P"),input={...i,rows:[...i.rows,row]},b=examConditions(input),v=verifyExam(input,b,t,prior);check(id+":reveal",v.pass&&eq(ids(b),ids(full))&&b.relative===full.relative&&b.solar?.gate===full.solar?.gate&&!b.next.length,{b,v,full});reveal={row,answer:b};}
   runs.push({id,stem:g.stem,z:g.z,h:w.h,mask,coMoves:w.coMoves,answer:a,reveal});
  }
 }
 for(const g of groups){
  const w=g.worlds[1],i=w.input,n=CARR[g.stem][2],mark=n+"化科",base=examConditions(i),tag=g.stem+":"+g.z;
  const rm=(x,n)=>({...cp(x),rows:x.rows.filter(r=>r.name!==n)});
  test(tag+":withdraw Ke",rm(i,mark),a=>a.carrier.v==="U"&&!a.claims.length);
  test(tag+":restore Ke",i,a=>eq(a,base));
  test(tag+":wrong Ke layer",{...i,rows:i.rows.map(r=>r.name===mark?{...r,layer:"Y",period:"Y1"}:r)},a=>a.carrier.v==="U"&&!a.claims.length);
  test(tag+":wrong Ke period",{...i,rows:i.rows.map(r=>r.name===mark?{...r,period:"N2"}:r)},a=>a.carrier.v==="U"&&!a.claims.length);
  test(tag+":wrong Ke site",{...i,rows:i.rows.map(r=>r.name===mark?{...r,site:mod(r.site+1)}:r)},a=>a.carrier.v==="C"&&!a.claims.length);
  test(tag+":wrong Ke carrier",{...i,rows:i.rows.map(r=>r.name===mark?{...r,name:(n==="太阳"?"天梁":"太阳")+"化科"}:r)},a=>a.carrier.v==="C"&&!a.claims.length);
  test(tag+":negative Ke",{...i,rows:i.rows.concat({...i.rows.find(r=>r.name===mark),value:"F",source:"explicit counterproof"})},a=>a.carrier.v==="C"&&!a.claims.length);
  test(tag+":foreign Ke",{...rm(i,mark),rows:rm(i,mark).rows.concat({...i.rows.find(r=>r.name===mark),chart:"B"})},a=>a.carrier.v==="U"&&!a.claims.length);
  test(tag+":wrong question layer",{...i,question:{...i.question,layer:"Y",period:"Y1"}},a=>a.gate==="outside_natal_exam"&&!a.claims.length);
  test(tag+":wrong epoch",{...i,anchors:{natal:{...i.anchors.natal,cycle:11}}},a=>a.gate==="context_C"&&!a.claims.length);
  test(tag+":wrong role",{...i,question:{...i.question,role:"finance"}},a=>a.gate==="outside_natal_exam"&&!a.claims.length);
  test(tag+":duplicate",{...i,rows:i.rows.concat(cp(i.rows))},a=>eq(a,base));
  const bad={...i,rows:i.rows.map(r=>r.name==="文曲"?{...r,site:mod(r.site+1)}:r)};
  test(tag+":shared-hour conflict",bad,a=>a.hour.status==="C"&&a.carrier.v==="T"&&ids(a).includes(n==="太阳"?"SUN_GENERAL":n==="天梁"?"TL_GENERAL":"WU_LIMIT")&&!ids(a).some(k=>["SUN_NECESSARY","TL_FORM","TL_WEAK","FORM_WITNESS"].includes(k)));
  const explicit=masked(i,0),d=domain(g.root);for(const n of CQ)for(const s of R.filter(s=>s!==HT[n][w.h]))explicit.rows.push(mk(explicit,n,s,"P","fixed","F"));
  test(tag+":explicit exclusions",explicit,a=>eq(a.hour.hours,[w.h])&&eq(ids(a),ids(base)));
 }
 for(const g of groups.filter(g=>g.stem==="己")){
  const w=g.worlds.find(w=>examConditions(w.input).relative==="FORM"),i=w.input,a=examConditions(i);
  const without={...i,rows:i.rows.filter(r=>r.name!=="天梁化科")};
  test("structure independent of removed Ke "+g.z,without,x=>eq(ids(x),["FORM_WITNESS"])&&x.relative==="U");
  test("restore Ke and relative "+g.z,i,x=>eq(x,a));
  const fake={...i,rows:i.rows.concat({...i.rows.find(r=>r.name==="天梁化科"),name:"太阳化科",source:"wrong extra carrier"})};
  test("extra wrong Ke revokes only Ke reasons "+g.z,fake,x=>x.carrier.v==="C"&&eq(ids(x),["FORM_WITNESS"]));
  const wrongQu={...i,rows:i.rows.map(r=>r.name==="文曲化忌"?{...r,site:mod(r.site+1)}:r)};
  test("co-carrier conflict tracked separately "+g.z,wrongQu,x=>x.marks[3].v==="C"&&eq(ids(x),ids(a)));
 }
 const solarFull=runs.filter(r=>r.stem==="戊"&&r.mask===3),tlFull=runs.filter(r=>r.stem==="己"&&r.mask===3);
 check("solar full includes satisfied blocked and ambiguity",["T","F","AMBIG"].every(v=>solarFull.some(r=>r.answer.solar.gate===v)),solarFull.map(r=>r.answer.solar.gate));
 check("TL full general survives every hour; strong weak unknown",["FORM","WEAK","U"].every(v=>tlFull.some(r=>r.answer.relative===v))&&tlFull.every(r=>ids(r.answer).includes("TL_GENERAL")));
 const sg=groups.find(g=>g.stem==="戊"),si=sg.worlds.find(w=>examConditions(w.input).solar.gate==="T").input,lg=groups.find(g=>g.stem==="己"),li=lg.worlds.find(w=>examConditions(w.input).relative==="FORM").input,wi=groups.find(g=>g.stem==="甲").worlds[0].input;
 const attacks=[
 ["solar necessary becomes sufficient",si,a=>a.claims.find(c=>c.id==="SUN_NECESSARY").limit="足以保证录取"],
 ["solar generalized exam direction",si,a=>a.claims.find(c=>c.id==="SUN_GENERAL").meaning="必利典试"],
 ["solar false provenance",si,a=>a.solar.proof.rows[0].source="fabricated"],
 ["solar hidden field",si,a=>a.solar.event="必过"],
 ["solar wrong reading",si,a=>a.solar.readings[0]="F"],
 ["solar wrong domain",si,a=>a.solar.domain=[0,1,2,3]],
 ["solar extra claim",si,a=>a.claims.push({...a.claims[0],id:"SUN_EXAM"})],
 ["carrier shifted",si,a=>a.carrier.name="天梁"],
 ["mark identity shifted",li,a=>a.marks[3].name="文昌化忌"],
 ["wrong stop",si,a=>a.stop="guaranteed"],
 ["wrong query",si,a=>a.next.push({type:"fixed_star_placement",name:"文曲"})],
 ["relative rank changed",li,a=>a.relative="WEAK"],
 ["relative source changed",li,a=>a.claims.find(c=>c.id==="TL_FORM").source="上208"],
 ["structure evidence removed",li,a=>a.claims.find(c=>c.id==="FORM_WITNESS").evidence=a.claims.find(c=>c.id==="FORM_WITNESS").evidence.filter(r=>r.name!=="太阳")],
 ["relative proof hours changed",li,a=>a.claims.find(c=>c.id==="TL_FORM").proof.hours=[11]],
 ["general evidence removed",li,a=>a.claims.find(c=>c.id==="TL_GENERAL").evidence=a.claims.find(c=>c.id==="TL_GENERAL").evidence.filter(r=>r.name!=="天梁化科")],
 ["wu limit generalized to failure",wi,a=>a.claims.find(c=>c.id==="WU_LIMIT").meaning="考试必败"],
 ["wu unsupported proof",wi,a=>a.claims.find(c=>c.id==="WU_LIMIT").proof={fake:true}],
 ["hour classification changed",li,a=>a.hour.stars[0].placement="fabricated"],
 ["event conclusion",li,a=>a.globalConclusion="T"],
 ["extra top field",li,a=>a.outcome="guarantee"]
 ];
 const mutationResults=[];
 for(const [id,i,mut] of attacks){const good=examConditions(i),bad=cp(good);mut(bad);const v=consumeExam(i,bad,t,prior),changed=!eq(good,bad),detected=!v.audit.pass&&v.answer===null;check("mutation:"+id,changed&&detected,v);mutationResults.push({id,changed,detected,errors:v.audit.errors});}
 const solarReadings=solarFull.map(r=>({z:r.z,h:r.h,gate:r.answer.solar.gate,readings:r.answer.solar.readings,hours:r.answer.hour.hours}));
 const readingDisagreements={bothVsEither:solarReadings.filter(r=>r.readings[0]!==r.readings[1]||r.readings[2]!==r.readings[3]).length,physicalVsBorrowed:solarReadings.filter(r=>r.readings[0]!==r.readings[2]||r.readings[1]!==r.readings[3]).length};
 check("necessary only; no solar or Wu direct direction",runs.filter(r=>r.stem!=="己").every(r=>!r.answer.claims.some(c=>["TL_GENERAL","TL_FORM","TL_WEAK","SUN_EXAM"].includes(c.id))));
 return {experiment:"E146",input_commit:"3fbe325e1a242ebe9199d78d6bea8a39939f5bf3",summary:{...count,groups:groups.length,legacy:legacy.summary.checks,legacyPassed:legacy.summary.passed,probes:probes.length,mutations:mutationResults.length,mutationsDetected:mutationResults.filter(r=>r.changed&&r.detected).length,readingDisagreements,checks:checks.length,passed:checks.filter(x=>x.pass).length},runs,probes,solarReadings,mutationResults,checks};
}
export function compactExam(z){return {...z,runs:z.runs.map(({answer,reveal,...r})=>({...r,answer:{carrier:answer.carrier,marks:answer.marks.map(m=>({name:m.name,v:m.v,...(m.site!==undefined?{site:m.site}:{})})),hours:answer.hour.hours,solar:answer.solar?{gate:answer.solar.gate,readings:answer.solar.readings,geometry:answer.solar.geometry,domain:answer.solar.domain}:null,relative:answer.relative,claims:answer.claims.map(c=>c.id),next:answer.next,stop:answer.stop,globalConclusion:answer.globalConclusion},reveal:reveal?{row:reveal.row,answer:sig(reveal.answer)}:null})),checks:z.checks.map(({detail,...c})=>c.pass?c:{...c,detail})};}
