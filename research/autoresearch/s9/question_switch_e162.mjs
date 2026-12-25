// E162: scoped source-clause effects, not a numerical good/bad score.
import {evaluate as natalKe,key} from './natal_ke_e161.mjs';
import {palaceStem} from './limit_year_e156.mjs';
import {scopedBorrow,consumeScoped} from './scoped_borrow.mjs';
const B="子丑寅卯辰巳午未申酉戌亥",S="甲乙丙丁戊己庚辛壬癸",K=["禄","权","科","忌"],M="紫微 天机 太阳 武曲 天同 廉贞 天府 太阴 贪狼 巨门 天相 天梁 七杀 破军".split(" "),R=Array.from({length:12},(_,j)=>j),AK={N:"natal",D:"decade",Y:"annual"},L=["N","D","Y"],LU=[2,3,5,6,5,6,8,9,11,0],offset={life:0,career:4,finance:8};
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>key(a)===key(b),mod=x=>(x%12+12)%12,good=x=>typeof x==="string"&&!!x.trim(),area=c=>[c,mod(c+4),mod(c+6),mod(c+8)],and=(...x)=>x.includes("C")?"C":x.includes("F")?"F":x.every(v=>v==="T")?"T":"U",sort=a=>a.slice().sort((x,y)=>key(x).localeCompare(key(y))),uniq=a=>[...new Map(a.map(x=>[key(x),x])).values()];
const maps=p=>R.map(z=>Object.fromEntries(p.slots.filter(r=>r.z===B[z]&&r.g).flatMap(r=>r.g.split("+").map(n=>[n,B.indexOf(r.p)]))));
const valid=r=>r&&good(r.name)&&good(r.source)&&R.includes(r.site)&&["T","F"].includes(r.value);
const fact=(rows,s)=>{const ps=[...new Set(rows.filter(r=>r.value==="T").map(r=>r.site))],ns=rows.filter(r=>r.value==="F").map(r=>r.site);return ps.length>1||ps.some(x=>ns.includes(x))?"C":ps.length===1?ps[0]===s?"T":"F":ns.includes(s)?"F":"U";};
const claim=(id,topic,state,source,meaning,evidence)=>({id,topic,state,source,meaning,evidence,event:"U"});
// Independent, explicit source-clause unit contract. "original locus" is a competing reading, not an authority.
export function clauses(f,reading){
 const sunSee=reading==="current"?f.sunSeen:f.sunInOriginal,tongSee=reading==="current"?f.tongSeen:f.tongInOriginal;
 const viewSee=reading==="current"?f.sunSeen:f.sunInOriginal;
 const sunR=and(f.originKe,f.temple,f.sunJi,sunSee),tongR=and(f.originKe,f.temple,f.tongJi,tongSee);
 const currentScene=and(f.maoYangLiang,f.sunJi,f.sheepAtSun,viewSee);
 const oldScene=and(f.maoYangLiang,f.natalSunJi,f.natalSheepAtSun);
 const oldSeen=and(oldScene,f.sunSeen);
 return [
 claim("R177_BASE","reputation",and(f.originKe,f.temple),"上177","原局入庙太阳科的声誉依据；不等于当期名声事件",["originKe","temple"]),
 claim("R177_SUN","reputation",sunR,"上177","声誉可能招是非口舌；不是全撤声誉",["originKe","temple","sunJi",reading==="current"?"sunSeen":"sunInOriginal"]),
 claim("R177_TONG","reputation",tongR,"上177","因声誉烦心、少享受；不改为必失名",["originKe","temple","tongJi",reading==="current"?"tongSeen":"tongInOriginal"]),
 claim("V178_NATAL","context",and(f.maoYangLiang,f.natalSunJi),"上178","原局卯日忌变景的局部实例；不推出运年结果",["maoYangLiang","natalSunJi"]),
 claim("V221_NATAL","context",oldScene,"上221","卯阳梁、太阳忌、羊同躔的原局具体结构",["maoYangLiang","natalSunJi","natalSheepAtSun"]),
 claim("C221_CURRENT","competition",currentScene,"上221","运年见变景的竞争倾向；不保证胜利",["maoYangLiang","sunJi","sheepAtSun",reading==="current"?"sunSeen":"sunInOriginal"]),
 claim("C221_ORIGINAL_SEEN","competition",oldSeen,"上221","原局变景被运年见的竞争读法；是否允许跨期直接沿用未定",["maoYangLiang","natalSunJi","natalSheepAtSun","sunSeen"]),
 claim("I109_EXAM","exam",f.intro,"初109","阳梁会文星的保守考试理由；不保证成绩",["intro"]),
 claim("I109_COMP","competition",f.intro,"初109","同一条文的竞争理由；不由声誉段推出",["intro"]),
 claim("T227_CONTEXT","context",and(f.tongJi,tongSee),"上227","天同忌情绪性质的背景提示；不自动撤考试或竞争",["tongJi",reading==="current"?"tongSeen":"tongInOriginal"])
 ];
}
function scopeView(i,physical,p,c,layer,period,role){
 const mm=maps(p),zs=R.filter(z=>physical.filter(r=>M.includes(r.name)).every(r=>(mm[z][r.name]===r.site)===(r.value==="T")));
 if(!zs.length)return {gate:"C",domain:area(c),views:[],borrow:[],unknown:area(c)};
 const cells={};
 for(const s of R){
  const rows=physical.filter(r=>r.site===s),occupied=rows.some(r=>M.includes(r.name)&&r.value==="T"),ee=(i.empty??[]).filter(r=>r.chart===i.chart&&r.site===s&&good(r.source));
  let empty=ee.some(r=>r.value==="T")&&!ee.some(r=>r.value==="F")&&zs.every(z=>!Object.values(mm[z]).includes(s));
  // A supplied central borrow link is scoped; no hidden/inferred transfer if withheld.
  if(s===c&&empty){const links=(i.borrow??[]).filter(r=>r.chart===i.chart&&r.layer===layer&&r.period===period&&r.role===role&&r.view===s&&good(r.source));empty=links.length>0&&links.every(r=>r.sourceSite===mod(s+6));}
  const occupancy=occupied?"occupied":empty?"empty":"unknown";
  cells[s]={chart:i.chart,site:s,occupancy,payload:"partial",rows,...(occupancy==="unknown"?{}:{occupancySource:occupied?"scoped positive major":ee.find(r=>r.value==="T").source})};
 }
 const b={chart:i.chart,anchors:{},links:[],question:{goal:"target",topic:"domain",center:c},observedSites:R,cells,overlays:[]},z=scopedBorrow(b);
 if(!consumeScoped(b,z).audit.pass)throw Error("E145 actual consumer");
 const a=z.answer,views=a.views.flatMap(v=>v.native.concat(v.borrowed)).map(r=>({id:r.id,name:r.name,site:r.site,view:r.viewSite,borrowed:r.borrowed,sources:r.sources}));
 const direct=area(c).flatMap(v=>[v,...(cells[v].occupancy==="empty"&&cells[mod(v+6)].occupancy==="occupied"?[mod(v+6)]:[])].flatMap(s=>uniq(cells[s].rows.filter(r=>r.value==="T"&&!cells[s].rows.some(x=>x.name===r.name&&x.value==="F")).map(r=>[r.name,s,v,s!==v]))));
 if(!eq(sort(views.map(r=>[r.name,r.site,r.view,r.borrowed])),sort(direct)))throw Error("independent view reference");
 return {gate:"OK",domain:a.sites,views,borrow:a.borrow,unknown:a.views.filter(v=>v.occupancy==="unknown").map(v=>v.site),wholeGroup:"U",layouts:zs};
}
function membership(v,rows,name){
 const pos=rows.filter(r=>r.name===name&&r.value==="T"),sites=[...new Set(pos.map(r=>r.site))],neg=rows.filter(r=>r.name===name&&r.value==="F");
 if(sites.length>1||sites.some(s=>neg.some(r=>r.site===s)))return "C";
 if(sites.length!==1)return "U";
 if(v.views.some(r=>r.name===name&&r.site===sites[0]))return "T";
 // Missing empty proof only matters if the actual carrier can be borrowed from it.
 if(v.unknown.some(s=>mod(s+6)===sites[0]))return "U";
 return "F";
}
const stemMarker=(a,name,kind,t)=>t.rows[S.indexOf(a.stem)][K.indexOf(kind)]===name;
function sheep(i,a,site,permission){
 const expected=mod(LU[S.indexOf(a.stem)]+1),rows=i.rows.filter(r=>r.chart===i.chart&&r.layer===a.layer&&r.period===a.period&&r.name==="擎羊"&&valid(r));
 const ss=fact(rows,expected),state=ss==="C"||ss==="F"?"C":expected!==site?"F":ss==="T"?"T":permission==="table"?"T":"U";
 return {state,expected,site,rows,basis:state==="T"?ss==="T"?"observed":"authorized_table":"unresolved",layer:a.layer,period:a.period};
}
export function solve(raw,topic,p,t,permission="observed"){
 const q=raw.question,role=q.role??"life",rank=L.indexOf(q.layer),a=raw.anchors?.[AK[q.layer]],n=raw.anchors?.natal;
 const deny=(gate,reason)=>({gate,reason,topic,claims:[],conditional:[],retained:[],modified:[],notLicensed:[],event:"U",next:[]});
 if(!["reputation","competition","exam"].includes(topic)||!Object.hasOwn(offset,role)||rank<1||!a||!n||a.period!==q.period)return deny("U","question scope");
 // E161 validates released epoch, original mark identity, and E156 independent intro reason.
 // Its life-only answer is not repurposed for career/finance: only facts used for those roles.
 const i=cp(raw);i.rows=uniq((i.rows??[]).filter(r=>r.chart===i.chart&&valid(r)&&(r.layer==="P"&&r.period==="fixed"||L.indexOf(r.layer)>=0&&L.indexOf(r.layer)<=rank&&i.anchors[AK[r.layer]]?.period===r.period)));
 const legacyInput={...i,question:{...q,goal:"exam",role:"life"}},old=natalKe(legacyInput,p,t,"observed",permission);
 if(old.gate!=="OK")return deny(old.gate,"E161 epoch/layout gate");
 const phys=i.rows.filter(r=>r.layer==="P"),sun=old.marks.find(m=>m.layer==="N"&&m.carrier==="太阳"&&m.kind==="科");
 const ps=[...new Set(phys.filter(r=>r.name==="太阳"&&r.value==="T").map(r=>r.site))],sunSite=ps.length===1?ps[0]:null;
 const natalAt=sunSite===null?"U":fact(phys.filter(r=>r.name==="太阳"),n.root),temple=sunSite===null?"U":[3,6].includes(sunSite)?"T":"F";
 const mark=(layer,carrier,kind)=>{const an=i.anchors[AK[layer]],m=old.marks.find(m=>m.layer===layer&&m.carrier===carrier&&m.kind===kind);return m??{state:stemMarker(an,carrier,kind,t)?"U":"F",layer,period:an.period,carrier,kind,site:null,basis:"table_exclusion_or_unresolved",rows:[]};};
 const sunJi=mark(q.layer,"太阳","忌"),tongJi=mark(q.layer,"天同","忌"),natalSunJi=mark("N","太阳","忌");
 const s=sunSite===null?{state:"U",rows:[]}:sheep(i,a,sunSite,permission),ns=sunSite===null?{state:"U",rows:[]}:sheep(i,n,sunSite,permission);
 const view=scopeView(i,phys,p,mod(a.root+offset[role]),q.layer,a.period,role),original=scopeView(i,phys,p,n.root,"N",n.period,"life");
 const maoYangLiang=and(sunSite===null?"U":sunSite===3?"T":"F",fact(phys.filter(r=>r.name==="天梁"),3));
 const intro=role!=="life"?"X":old.claimIds.includes("INTRO_PERIOD_CHANG")?"T":old.geometry.native==="T"?old.hour.chang:membership(view,phys,"太阳")==="F"||membership(view,phys,"天梁")==="F"?"F":"U";
 const f={originKe:and(sun?.state??"F",natalAt),temple,maoYangLiang,sunJi:sunJi.state,tongJi:tongJi.state,natalSunJi:natalSunJi.state,sheepAtSun:s.state,natalSheepAtSun:ns.state,sunSeen:membership(view,phys,"太阳"),tongSeen:membership(view,phys,"天同"),sunInOriginal:membership(original,phys,"太阳"),tongInOriginal:membership(original,phys,"天同"),intro};
 const strict=clauses(f,"current"),wide=clauses(f,"original");
 // Even when the alternate reading has all factual premises, scope authority is U.
 const claims=strict.filter(x=>x.topic===topic&&x.state==="T"&&x.id!=="C221_ORIGINAL_SEEN"),retained=claims.filter(x=>["R177_BASE","I109_EXAM","I109_COMP"].includes(x.id)).map(x=>x.id),modified=claims.filter(x=>!retained.includes(x.id)).map(x=>x.id);
 const conditional=wide.filter(x=>x.topic===topic&&x.state==="T"&&!claims.some(y=>y.id===x.id)).map(x=>({...x,state:"U",condition:"original locus / cross-period reading requires source scope authority"}));
 const notLicensed=strict.filter(x=>x.topic===topic&&!claims.some(y=>y.id===x.id)).map(x=>({id:x.id,state:x.id==="C221_ORIGINAL_SEEN"&&x.state==="T"?"U":x.state,source:x.source}));
 const day=(i.dayNight??null),dayState=day&&day.chart===i.chart&&day.layer==="N"&&day.period===n.period&&good(day.source)&&["day","night"].includes(day.value)?day.value:"U";
 // Distinct neighboring rule; no unauthorized day/night gate on R177 Sun/Tong clauses.
 const adjacent={source:"上177 相邻日夜通则",dayNight:dayState,sourceReceipt:dayState==="U"?null:day,solarTemple:temple,physicalSun:sunSite,permission:"U",reason:"requires independent day/night and period-specific favorable/detrimental conditions; not a premise of R177 Sun/Tong"};
 const visibleJi=old.marks.some(m=>m.layer===q.layer&&m.kind==="忌"&&m.state==="T"&&membership(view,phys,m.carrier)==="T");
 const anyJi=old.marks.some(m=>m.layer===q.layer&&m.kind==="忌"&&m.state==="T");
 // Strong simple direct source lookup and typed effect are equivalent in this bounded contract.
 // Independent direct source lookup: not a re-filter of the typed clause output.
 const all=(...names)=>names.every(k=>f[k]==="T");
 const direct=topic==="reputation"?[...(all("originKe","temple")?["R177_BASE"]:[]),...(all("originKe","temple","sunJi","sunSeen")?["R177_SUN"]:[]),...(all("originKe","temple","tongJi","tongSeen")?["R177_TONG"]:[])]:topic==="competition"?[...(all("maoYangLiang","sunJi","sheepAtSun","sunSeen")?["C221_CURRENT"]:[]),...(f.intro==="T"?["I109_COMP"]:[])]:f.intro==="T"?["I109_EXAM"]:[];
 const policies={direct,typed:claims.map(x=>x.id),blanket:anyJi?[]:retained,visibleBlanket:visibleJi?[]:retained,netZero:anyJi&&retained.length?[]:retained};
 const applicable=x=>x.topic===topic&&!claims.some(c=>c.id===x.id);
 const alternatives=wide.filter(x=>applicable(x)&&["T","U"].includes(x.state));
 const next=uniq([...alternatives.map(x=>"核"+x.source+"的见与适用宫期"),...[...strict,...wide].filter(x=>applicable(x)&&x.state==="U").flatMap(x=>x.evidence.filter(k=>f[k]==="U")),...[...strict,...wide].filter(x=>applicable(x)&&x.state==="C").map(x=>"复核冲突："+x.id)]);
 // No original attribute is rewritten as an annual attribute. Claim-specific source/applicability bindings.
 const bind=x=>({...x,scopeReceipt:{chart:i.chart,sourcePeriod:x.id==="R177_BASE"||x.id.startsWith("V")||x.id==="C221_ORIGINAL_SEEN"?n.period:x.id.startsWith("I109")?"fixed":a.period,originalPeriod:x.id.startsWith("R177")||x.id==="C221_ORIGINAL_SEEN"?n.period:null,appliesLayer:x.id==="R177_BASE"||x.id.startsWith("V")?"N":q.layer,appliesPeriod:x.id==="R177_BASE"||x.id.startsWith("V")?n.period:a.period,role:x.id==="R177_BASE"||x.id.startsWith("V")?"life":role,sourceAuthority:x.state==="T"?"bounded source clause":"unresolved"}});
 return {gate:"OK",topic,role,layer:q.layer,period:q.period,center:mod(a.root+offset[role]),facts:f,markReceipts:{source:sun??null,sunJi,tongJi,natalSunJi,sheep:s,natalSheep:ns},scope:{current:view,original},adjacent,claims:claims.map(bind),conditional:conditional.map(bind),retained,modified,notLicensed,strict,wide,policies,context:strict.filter(x=>x.topic==="context").map(bind),oldExamIds:old.claimIds,event:"U",next,stop:next.length?"bounded/conditional source permission":"bounded source clauses"};
}
function fixture(p,t,e,z,h,layer,root,cycle,ncycle=4){
 const chart="A",m=maps(p)[z],n={chart,layer:"N",period:"N1",root:m.太阳,stem:S[ncycle%10],cycle:ncycle,branch:B[ncycle%12],source:"conditional natal epoch"},d={chart,layer:"D",period:"D1",root:layer==="D"?root:m.太阳,stem:palaceStem(n.stem,layer==="D"?root:m.太阳),source:"conditional decade epoch"},y={chart,layer:"Y",period:"Y1",root,stem:S[cycle%10],cycle,branch:B[cycle%12],source:"conditional annual epoch"},anchors={natal:n,decade:d,...(layer==="Y"?{annual:y}:{})};
 const pos={...m,文昌:mod(10-h),文曲:mod(4+h),禄存:LU[ncycle%10],擎羊:mod(LU[ncycle%10]+1),陀罗:mod(LU[ncycle%10]-1)};
 const row=(name,site,layer,period)=>({chart,name,site,layer,period,value:"T",source:"scoped synthetic observation"});
 const rows=Object.entries(pos).map(([n,s])=>row(n,s,"P","fixed")),auxiliaries=[];
 for(const a of Object.values(anchors)){const j=S.indexOf(a.stem),lu=LU[j];for(const [k,n] of t.rows[j].entries())rows.push(row(n+"化"+K[k],pos[n],a.layer,a.period));
  rows.push(row("擎羊",mod(lu+1),a.layer,a.period));auxiliaries.push({layer:a.layer,period:a.period,stem:a.stem,lu,sheep:mod(lu+1),tuo:mod(lu-1),flowChangQu:a.layer==="N"?null:e.flowRows[j].slice(-2),basis:"table candidate; not independent observation"});
 }
 const empty=R.filter(s=>!Object.values(m).includes(s)).map(site=>({chart,site,value:"T",source:"authorized empty layout"})),borrow=[];
 // Each role request has its own explicit central link when that center is empty.
 for(const a of Object.values(anchors))for(const role of Object.keys(offset)){const s=mod(a.root+offset[role]);if(empty.some(r=>r.site===s))borrow.push({chart,layer:a.layer,period:a.period,role,view:s,sourceSite:mod(s+6),source:"authorized opposite view"});}
 const i={chart,anchors,question:{goal:"exam",role:"life",layer,period:layer+"1"},rows,empty,borrow,...([0,6].includes(h)?{dayNight:{chart,layer:"N",period:"N1",value:h===6?"day":"night",source:"explicit synthetic category; not inferred from hour boundary"}}:{})};
 return {z,h,layer,root,cycle,ncycle,i,auxiliaries};
}
const small=a=>({gate:a.gate,facts:a.facts,claims:a.claims,conditional:a.conditional,retained:a.retained,modified:a.modified,notLicensed:a.notLicensed,context:a.context,policies:a.policies,markReceipts:a.markReceipts,scope:a.scope,adjacent:a.adjacent,oldExamIds:a.oldExamIds,event:a.event,next:a.next});
export function legal(p,t,e,z){
 const runs=[],checks=[],controls=[],check=(name,pass,detail)=>checks.push({name,pass:!!pass,...(!pass?{detail}:{})});
 const sun=maps(p)[z].太阳,topics=["reputation","competition","exam"];
 // All 12 hours, every legal Jia/Geng decade root and annual sexagenary entry;
 // same/opposite odd roots, every odd annual entry as independent Intro109 controls.
 const epochs=[...R.filter(r=>["甲","庚"].includes(palaceStem("戊",r))||[sun,mod(sun+6)].includes(r)).map(root=>["D",root,null]),...Array.from({length:60},(_,j)=>j).filter(j=>["甲","庚"].includes(S[j%10])||[sun,mod(sun+6)].includes(j%12)).map(j=>["Y",j%12,j])];
 for(const h of R)for(const [layer,root,cycle] of epochs){
  const f=fixture(p,t,e,z,h,layer,root,cycle),a=f.i.anchors[AK[layer]],answers=topics.map(topic=>solve(f.i,topic,p,t)),b=answers[0],ji=["甲","庚"].includes(a.stem),maoz=z===6;
  const intro=[sun].includes(root)&&area(root).includes(mod(10-h));
  const expected=topics.map(topic=>topic==="reputation"&&maoz?["R177_BASE"]:topic==="competition"&&intro?["I109_COMP"]:topic==="exam"&&intro?["I109_EXAM"]:[]);
  check("independent legal clause ids "+[z,h,layer,root,cycle],answers.every((x,j)=>x.gate==="OK"&&eq(x.claims.map(c=>c.id),expected[j])&&x.event==="U"&&eq(x.policies.direct,x.policies.typed)),{expected,actual:answers.map(x=>x.claims.map(c=>c.id))});
  check("independent parity/scope "+[z,h,layer,root,cycle],(!ji||b.facts.sunSeen==="F"&&b.facts.tongSeen==="F"&&(!maoz||b.conditional.some(c=>c.id===(a.stem==="甲"?"R177_SUN":"R177_TONG"))))&&(!ji||answers[1].claims.every(c=>c.id!=="C221_CURRENT"))&&answers.every(x=>x.event==="U"),b.facts);
  runs.push({...f,answers:answers.map(small)});
 }
 // Separate original Jia configuration (not a natal solar Ke case), view it in a legitimate odd epoch.
 const originalJia=fixture(p,t,e,z,1,"Y",sun,Array.from({length:60},(_,j)=>j).find(j=>j%12===sun),0),ja=topics.map(x=>solve(originalJia.i,x,p,t));
 check("separate original Jia fragment "+z,ja[0].facts.originKe==="F"&&ja[0].context.find(c=>c.id==="V221_NATAL").state===(z===6?"T":"F")&&ja[1].claims.every(c=>c.id!=="C221_ORIGINAL_SEEN")&&(z!==6||ja[1].conditional.some(c=>c.id==="C221_ORIGINAL_SEEN")),ja[0].facts);
 controls.push({name:"separate original Jia fragment",input:originalJia.i,answers:ja.map(small)});
 // Observation intervention on fully linked Jia/Geng epoch; no changing stem without all dependent rows.
 const select=(stem,h=1)=>runs.find(r=>r.layer==="Y"&&r.h===h&&r.i.anchors.annual.stem===stem);
 for(const stem of ["甲","庚"]){
  const b=select(stem),i=b.i,orig=topics.map(x=>solve(i,x,p,t)),carrier=stem==="甲"?"太阳":"天同",rid=carrier+"化忌";
  const apply=(name,edit,permission="observed")=>{const x=cp(i);edit(x);const a=topics.map(k=>solve(x,k,p,t,permission));controls.push({name:stem+" "+name,input:x,permission,answers:a.map(small)});return a;};
  const missing=apply("hide current Ji",x=>x.rows=x.rows.filter(r=>!(r.layer==="Y"&&r.name===rid)));
  check("Ji missing is U "+z+stem,missing[0].facts[stem==="甲"?"sunJi":"tongJi"]==="U"&&eq(missing[0].retained,orig[0].retained)&&!missing[0].conditional.some(c=>c.id=== (stem==="甲"?"R177_SUN":"R177_TONG")),missing[0]);
  const wrong=apply("wrong period Ji",x=>x.rows=x.rows.map(r=>r.layer==="Y"&&r.name===rid?{...r,period:"Y9"}:r));
  check("wrong period "+z+stem,wrong[0].facts[stem==="甲"?"sunJi":"tongJi"]==="U"&&eq(wrong[0].retained,orig[0].retained),wrong[0]);
  const other=apply("other site negative",x=>{const r=x.rows.find(r=>r.layer==="Y"&&r.name===rid);x.rows.push({...r,site:mod(r.site+1),value:"F",source:"scoped counterproof"});});
  check("other site retains "+z+stem,eq(other[0].claims,orig[0].claims)&&eq(other[0].conditional,orig[0].conditional),other[0]);
  const neg=apply("same site negative",x=>{const r=x.rows.find(r=>r.layer==="Y"&&r.name===rid);x.rows.push({...r,value:"F",source:"scoped counterproof"});});
  check("same site Ji conflict "+z+stem,neg[0].facts[stem==="甲"?"sunJi":"tongJi"]==="C"&&eq(neg[0].retained,orig[0].retained),neg[0]);
  const foreign=apply("foreign negative",x=>{const r=x.rows.find(r=>r.layer==="Y"&&r.name===rid);x.rows.push({...r,chart:"B",value:"F"});});
  check("foreign irrelevant "+z+stem,eq(foreign[0].facts,orig[0].facts),foreign[0]);
  const alien=apply("wrong carrier same kind",x=>{const r=x.rows.find(r=>r.layer==="Y"&&r.name===rid);x.rows.push({...r,name:(carrier==="太阳"?"天同":"太阳")+"化忌",source:"wrong carrier"});});
  check("wrong carrier conflict "+z+stem,alien[0].facts[stem==="甲"?"sunJi":"tongJi"]==="C"&&!alien[0].conditional.some(c=>c.id=== (stem==="甲"?"R177_SUN":"R177_TONG")),alien[0]);
  const hiddenSheep=apply("hide sheep",x=>x.rows=x.rows.filter(r=>!(r.layer==="Y"&&r.name==="擎羊")));
  check("sheep not fabricated "+z+stem,hiddenSheep[0].facts.sheepAtSun===(orig[0].facts.sheepAtSun==="T"?"U":"F")&&eq(hiddenSheep[0].conditional,orig[0].conditional),hiddenSheep[0]);
  const derived=apply("hide sheep table authorized",x=>x.rows=x.rows.filter(r=>!(r.layer==="Y"&&r.name==="擎羊")),"table");
  check("sheep basis separated "+z+stem,derived[0].facts.sheepAtSun===orig[0].facts.sheepAtSun&&(derived[0].facts.sheepAtSun!=="T"||derived[0].markReceipts.sheep.basis==="authorized_table"),derived[0]);
  const noKe=apply("hide natal solar Ke",x=>x.rows=x.rows.filter(r=>!(r.layer==="N"&&r.name==="太阳化科")));
  check("natal Ke separate "+z+stem,noKe[0].facts.originKe==="U"&&!noKe[0].retained.includes("R177_BASE")&&noKe[1].facts.sunJi===orig[1].facts.sunJi,noKe[0]);
  const roles=["career","finance"].map(role=>apply("role "+role,x=>x.question.role=role));
  check("role scope parity "+z+stem,roles.every(xs=>xs.every(a=>a.facts.sunSeen==="F"&&a.facts.tongSeen==="F"&&a.event==="U"&&!a.claims.some(c=>c.id.startsWith("I109")))),roles);
  const bad=apply("wrong target epoch",x=>x.question.period="Y9");
  check("wrong target period "+z+stem,bad.every(x=>x.gate==="U"&&!x.claims.length),bad);
  const illegal=apply("move Jia/Geng to odd epoch without changing cycle",x=>x.anchors.annual.root=sun);
  check("illegal odd epoch "+z+stem,illegal.every(x=>x.gate==="C"&&!x.claims.length),illegal);
  const restore=topics.map(x=>solve(i,x,p,t));check("restoration "+z+stem,eq(restore,orig),restore);
 }
 const positive=runs.find(r=>r.layer==="Y"&&r.root===sun&&r.answers[2].retained.includes("I109_EXAM")),i=positive.i,base=topics.map(t0=>solve(i,t0,p,t));
 const noChang=cp(i);noChang.rows=noChang.rows.filter(r=>!["文昌","文曲"].some(n=>r.name===n||r.name.startsWith(n+"化")));noChang.positionCandidates={文昌:[sun]};noChang.diagnostic={hour:positive.h};
 const after=topics.map(t0=>solve(noChang,t0,p,t));controls.push({name:"Chang Qu strong hide",input:noChang,answers:after.map(small)});
 check("exam/competition independent from reputation "+z,base[2].retained.includes("I109_EXAM")&&base[1].retained.includes("I109_COMP")&&!after[2].retained.includes("I109_EXAM")&&!after[1].retained.includes("I109_COMP")&&eq(base[0].retained,after[0].retained),after);
 const bor=runs.find(r=>r.layer==="Y"&&r.root===mod(sun+6)&&r.h===1),bi=cp(bor.i),before=topics.map(t0=>solve(bi,t0,p,t));
 bi.borrow=bi.borrow.filter(r=>!(r.layer==="Y"&&r.role==="life"&&r.view===bor.root));bi.empty=bi.empty.filter(r=>r.site!==bor.root);
 const ba=topics.map(t0=>solve(bi,t0,p,t));controls.push({name:"borrow without proof",input:bi,answers:ba.map(small)});
 check("borrow proof not fabricated "+z,before[0].scope.current.borrow.some(x=>x[0]===bor.root)&&!ba[0].scope.current.borrow.some(x=>x[0]===bor.root)&&ba.every(x=>x.event==="U"&&!x.claims.some(c=>c.id==="C221_CURRENT")),ba);
 return {z,runs,checks,controls,summary:{runs:runs.length,queries:runs.length*3,checks:checks.length,passed:checks.filter(c=>c.pass).length,controls:controls.length}};
}
// Independent clause admission controls use only truth-valued premises (not generated charts).
export function unit(){
 const base={originKe:"T",temple:"T",maoYangLiang:"T",sunJi:"T",tongJi:"F",natalSunJi:"F",sheepAtSun:"T",natalSheepAtSun:"F",sunSeen:"T",tongSeen:"T",sunInOriginal:"T",tongInOriginal:"T",intro:"T"};
 const cases=[["joint sufficient fragment",{},["R177_BASE","R177_SUN","C221_CURRENT","I109_EXAM","I109_COMP"]],["Tong instead of Sun",{sunJi:"F",tongJi:"T"},["R177_BASE","R177_TONG","I109_EXAM","I109_COMP","T227_CONTEXT"]],["sheep absent",{sheepAtSun:"F"},["R177_BASE","R177_SUN","I109_EXAM","I109_COMP"]],["sheep unknown",{sheepAtSun:"U"},["R177_BASE","R177_SUN","I109_EXAM","I109_COMP"]],["Sun outside view",{sunSeen:"F"},["R177_BASE","I109_EXAM","I109_COMP"]],["temple absent",{temple:"F"},["C221_CURRENT","I109_EXAM","I109_COMP"]],["original Ke missing",{originKe:"U"},["C221_CURRENT","I109_EXAM","I109_COMP"]],["no Chang",{intro:"F"},["R177_BASE","R177_SUN","C221_CURRENT"]],["Ji unknown",{sunJi:"U"},["R177_BASE","I109_EXAM","I109_COMP"]],["natal Jia fragment",{originKe:"F",natalSunJi:"T",natalSheepAtSun:"T",sunJi:"F"},["V178_NATAL","V221_NATAL","C221_ORIGINAL_SEEN","I109_EXAM","I109_COMP"]]];
 return cases.map(([name,edit,expected])=>{const f={...base,...edit},a=clauses(f,"current"),got=a.filter(c=>c.state==="T").map(c=>c.id);return {name,input:f,expected,actual:got,answer:a,pass:eq(got.slice().sort(),expected.slice().sort()),contract:"clause truth-table only; not a legal chart"};});
}
export function openSwitch(i,topic,p,t,permission="observed"){
 const raw=cp(i),P=cp(p),T=cp(t),calc=()=>solve(raw,topic,P,T,permission),answer=calc();
 return {answer,consume:x=>{try{return {pass:eq(x,calc())&&x.event==="U"&&x.claims.every(c=>c.event==="U"&&c.topic===topic)&&x.conditional.every(c=>c.state==="U")};}catch(e){return {pass:false,error:String(e)};}}};
}

export function replayFirst(first,p,t){
 const results=first.results.map(r=>{const a=solve(r.input,r.topic,p,t);return {name:r.name,before:r.pass,needed:r.needed,after:{gate:a.gate,next:a.next,retained:a.retained,conditional:a.conditional},pass:a.gate==="OK"&&a.next.includes(r.needed)&&a.next.some(x=>x.includes("适用宫期"))&&a.event==="U"};});
 const seed=cp(first.results[0].input),phys=seed.rows.find(r=>r.layer==="P"&&r.name==="太阳");seed.rows.push({...phys,layer:"Y",period:"Y1",name:"太阳化忌"});
 const rep=openSwitch(seed,"reputation",p,t),comp=openSwitch(seed,"competition",p,t),a=rep.answer,b=comp.answer;
 const mutations=[["cross question",rep,x=>{x.topic="exam";}],["invent event",rep,x=>{x.event="T";}],["conditional promoted",rep,x=>{x.claims.push({...x.conditional[0],state:"T"});}],["strip natal basis",rep,x=>{x.claims=[];}],["rewrite origin period",rep,x=>{x.claims[0].scopeReceipt.sourcePeriod="Y1";}],["invent victory",comp,x=>{x.claims.push({...x.conditional[0],state:"T",meaning:"必胜"});}],["wrong applies period",comp,x=>{x.conditional[0].scopeReceipt.appliesPeriod="other";}],["erase next",rep,x=>{x.next=[];}]];
 const attacks=mutations.map(([name,s,edit])=>{const x=cp(s.answer);edit(x);return {name,pass:!eq(x,s.answer)&&!s.consume(x).pass};});
 return {results,attacks,authentic:[rep.consume(a).pass,comp.consume(b).pass],pass:results.every(x=>x.pass)&&attacks.every(x=>x.pass)&&rep.consume(a).pass&&comp.consume(b).pass};
}
// Lossless common-evidence pooling. No answer is used as a premise; all original inputs, checks and output fields are preserved.
export function compact(z){
 const pools={},indices={};
 const put=(n,v)=>{if(v===undefined)return null;const k=key(v),p=pools[n]??=[],idx=indices[n]??=new Map();if(!idx.has(k)){idx.set(k,p.length);p.push(v);}return idx.get(k);};
 const input=i=>({chart:i.chart,question:put("questions",i.question),anchors:put("anchors",i.anchors),rows:i.rows.map(r=>put("rows",r)),empty:put("empty",i.empty),borrow:put("borrow",i.borrow),dayNight:put("dayNight",i.dayNight),other:Object.fromEntries(Object.entries(i).filter(([k])=>!["chart","question","anchors","rows","empty","borrow","dayNight"].includes(k)))});
 const answer=a=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,put("answer_"+k,v)]));
 return {z:z.z,summary:z.summary,checks:z.checks,runs:z.runs.map(({i,answers,auxiliaries,...r})=>({...r,input:input(i),auxiliaries:put("auxiliaries",auxiliaries),answers:answers.map(answer)})),controls:z.controls.map(({input:i,answers,...r})=>({...r,input:input(i),answers:answers.map(answer)})),pools};
}
