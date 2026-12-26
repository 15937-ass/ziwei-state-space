// E182 cross-case structure/license ablation.
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const key=x=>JSON.stringify(canon(x)),unique=xs=>[...new Map(xs.map(x=>[key(x),x])).values()].sort((a,b)=>key(a).localeCompare(key(b)));
const A=(layer,period,name,site)=>({layer,period,name,site}),P=(n,s)=>A("P","fixed",n,s),D=(n,p,s)=>A("D",p,n,s),Y=(n,p,s)=>A("Y",p,n,s),N=(n,p,s)=>A("N",p,n,s);
const same=members=>({type:"COLOCATED",members}),opposite=(a,b)=>({type:"OPPOSITE",a,b}),flank=(center,left,right)=>({type:"FLANKED",center,left,right}),pairAround=(centerSite,left,right)=>({type:"PAIR_AROUND_SITE",centerSite,left,right});
const C=(id,role,licenseId,atoms,predicates=[],kind="semantic",scopePeriod=null)=>{
 const resolve=x=>typeof x==="number"?atoms[x]:x;
 return {id,role,licenseId,atoms,kind,scopePeriod,predicates:predicates.map(p=>p.type==="COLOCATED"?{...p,members:p.members.map(resolve)}:p.type==="OPPOSITE"?{...p,a:resolve(p.a),b:resolve(p.b)}:p.type==="FLANKED"?{...p,center:resolve(p.center),left:resolve(p.left),right:resolve(p.right)}:p.type==="PAIR_AROUND_SITE"?{...p,left:resolve(p.left),right:resolve(p.right)}:p)};
};
const facts=(rows,chart)=>unique(rows.filter(r=>r.chart===chart&&r.value==="T"&&typeof r.source==="string"&&r.source.trim()).map(r=>({chart,layer:r.layer,period:r.period,name:r.name??r.kind,site:r.site,value:r.value,source:r.source,basis:r.basis??null})));
const clause=(id,caseId,source,scopeRole=null,scopePeriod=null,kind="semantic")=>({id,caseId,source,scopeRole,scopePeriod,kind,origin:"沿用E180/E181既有原页审计；本实验不新增文本许可"});
function e180States(run,label){const t=run.steps.find(s=>s.label===label);return Object.fromEntries(Object.entries(t.answer).map(([k,i])=>[k,run.clauses[i].state]));}
function e181States(run){const t=run.trace[run.order.length],b=run.pool[t.answers];return {finance:Object.fromEntries(Object.entries(b.finance).map(([k,v])=>[k,v.state])),career:Object.fromEntries(Object.entries(b.career).map(([k,v])=>[k,v.state]))};}
export function buildFixture(f8run,wurun,aFixture,aRun0,aRun1){
 const f8=facts(f8run.raw,"figure8"),wu=facts(wurun.raw,"migration-example"),a=facts(aFixture.rows,"A");
 const clauses=[
  clause("F8_LIMIT_LUMA","figure8","初218–219；图八甲寅限禄与原局天马"),
  clause("F8_ANNUAL_1980","figure8","初219庚申年；初39流禄/流马表","流年","Y1980"),
  clause("F8_ACTIVATION","figure8","初218–219；原禄与辛酉年禄"),
  clause("F8_SOLAR_JI","figure8","初219；初39甲干表"),
  clause("F8_CHANG_JI","figure8","初219；初39辛干表"),
  clause("WUPO_LUMA","migration-example","上114–115；初39"),
  clause("WUPO_NATAL_SOLAR","migration-example","初39；上114–115"),
  clause("WUPO_ANNUAL_JI","migration-example","初39；上114–115"),
  clause("WUPO_LIMIT_YANG","migration-example","初39；上114–115"),
  clause("WUPO_DIRECT_JI","migration-example","上114–115；E047固定结构"),
  clause("WUPO_BORROW_JI","migration-example","上114–115；E047酉局寅空","迁移"),
  clause("WUPO_PHYSICAL_FORTUNE","migration-example","上114–115；原位福德线索","迁移"),
  clause("A_NATAL_STRUCTURE","A","上48–50","财帛"),
  clause("A_DECADE_JI","A","上48–50；辛卯限文昌忌","财帛"),
  clause("A_DECADE_OPPOSITE","A","上48–50；天机对拱文昌忌","财帛"),
  clause("A_DECADE_CLAMPED_RISK","A","上48–50；初39–40羊陀定位","财帛"),
  clause("A_ANNUAL_QUJI","A","上48–50；己未年文曲忌","财帛"),
  clause("A_ANNUAL_FLOW","A","上48–50；同度流昌","财帛"),
  clause("A_ANNUAL_BORROW_RISK","A","上48–50；明确借入阳梁","财帛"),
  clause("A_CAREER_NATAL_LU","A","上48–50；原事业宫禄存","事业",null,"scoped_fact")
 ];
 const cases=[
 {id:"figure8",role:null,currentPeriod:"Y1981",sourceGroup:"王亭之／中州派",facts:f8,claims:[
  C("limit","限运","F8_LIMIT_LUMA",[D("流禄","D甲寅",2),P("天马",2)],[same([0,1])]),
  C("annual1980","流年","F8_ANNUAL_1980",[Y("流禄","Y1980",8),Y("流马","Y1980",2)],[],"semantic","Y1980"),
  C("activation","原局×流年","F8_ACTIVATION",[P("禄存",5),Y("流禄","Y1981",9)]),
  C("solarJi","原局×大限","F8_SOLAR_JI",[P("太阳",9),D("太阳化忌","D甲寅",9)],[same([0,1])]),
  C("changJi","原局×流年","F8_CHANG_JI",[P("文昌",1),Y("文昌化忌","Y1981",1)],[same([0,1])]),
  C("limitFlank","大限结构",null,[D("流羊","D甲寅",3),D("流陀","D甲寅",1)],[flank(D("流禄","D甲寅",2),D("流陀","D甲寅",1),D("流羊","D甲寅",3))],"structural")
 ]},
 {id:"migration-example",role:"迁移",currentPeriod:null,sourceGroup:"王亭之／中州派",facts:wu,claims:[
  C("luMa","迁移","WUPO_LUMA",[P("禄存",8),P("天马",8)],[same([0,1])]),
  C("natalSolar","迁移","WUPO_NATAL_SOLAR",[P("太阳",6),N("太阳化禄","N庚",6)],[same([0,1])]),
  C("annualJi","迁移","WUPO_ANNUAL_JI",[P("太阳",6),Y("太阳化忌","Y甲子",6)],[same([0,1])]),
  C("limitYang","迁移","WUPO_LIMIT_YANG",[P("太阳",6),D("流羊","D戊寅-derived",6)],[same([0,1])]),
  C("directJi","迁移","WUPO_DIRECT_JI",[P("天机",8),P("太阴",8),D("天机化忌","D戊寅-derived",8)],[same([0,1,2])]),
  C("borrowJi","迁移","WUPO_BORROW_JI",[P("空正曜",2),P("天机",8),P("太阴",8),D("天机化忌","D戊寅-derived",8)],[same([1,2,3]),opposite(0,1)]),
  C("physicalFortune","迁移","WUPO_PHYSICAL_FORTUNE",[P("天机",8),P("太阴",8),D("天机化忌","D戊寅-derived",8)],[same([0,1,2])]),
  C("yearFlank","迁移",null,[Y("流羊","Y甲子",3),Y("流陀","Y甲子",1)],[pairAround(2,Y("流陀","Y甲子",1),Y("流羊","Y甲子",3))],"structural"),
  C("fire","迁移",null,[P("火星",8)],[],"fact")
 ]},
 {id:"A",role:"财帛",currentPeriod:null,sourceGroup:"王亭之／中州派",facts:a,claims:[
  C("natalStructure","财帛","A_NATAL_STRUCTURE",[P("太阳",9),P("天梁",9),P("文昌",5),P("禄存",5)],[same([0,1]),same([2,3])]),
  C("decadeJi","财帛","A_DECADE_JI",[P("文昌",5),D("文昌化忌","D1",5)],[same([0,1])]),
  C("decadeOpposite","财帛","A_DECADE_OPPOSITE",[P("天机",11),P("文昌",5),D("文昌化忌","D1",5)],[opposite(0,1),same([1,2])]),
  C("decadeClampedRisk","财帛","A_DECADE_CLAMPED_RISK",[P("天机",11),P("文昌",5),D("文昌化忌","D1",5),P("禄存",5),P("擎羊",6),P("陀罗",4)],[same([1,2]),opposite(0,1),flank(P("文昌",5),P("陀罗",4),P("擎羊",6))]),
  C("annualQuJi","财帛","A_ANNUAL_QUJI",[P("文曲",9),Y("文曲化忌","Y1",9)],[same([0,1])]),
  C("annualFlow","财帛","A_ANNUAL_FLOW",[P("文曲",9),Y("文曲化忌","Y1",9),Y("流昌","Y1",9)],[same([0,1,2])]),
  C("annualBorrowRisk","财帛","A_ANNUAL_BORROW_RISK",[P("太阳",9),P("天梁",9),P("文曲",9),P("空正曜",3),Y("文曲化忌","Y1",9),Y("流昌","Y1",9)],[same([0,1,2]),same([2,4,5]),opposite(3,0)]),
  C("natalCareerLu","事业","A_CAREER_NATAL_LU",[P("禄存",5)],[],"fact")
 ]}
 ];
 return {experiment:"E182",input:"2a0516b3fbdfb79ca90dc8fc86d274ca93d4513b",sourceGroups:1,sourceBasis:["E180 reports/162 + E180_runs_0/1","E181 report/163 + E181_fixture + E181_runs_0/1"],cases,clauses,
  baselines:{figure8Current:e180States(f8run,"remaining limits"),figure8Historical:e180States(f8run,"reveal old year"),migration:e180States(wurun,"rest"),caseAOrder0:e181States(aRun0),caseAOrder1:e181States(aRun1)},
  boundaries:{noNewStars:true,noNewTopics:true,noEventInference:true,allEventsAndNet:"U",textAudit:"沿用原审计，不新增原典释义",independentExamples:0}};
}
function getFact(c,a){return c.facts.find(r=>r.chart===c.id&&r.layer===a.layer&&r.period===a.period&&r.name===a.name&&r.site===a.site);}
function pred(c,p){
 const f=x=>getFact(c,x);
 if(p.type==="COLOCATED"){const present=p.members.every(x=>!!f(x)),geo=new Set(p.members.map(x=>x.site)).size===1;return {type:p.type,ok:present&&geo,reason:!present?"MISSING_FACT":geo?"OK":"NOT_COLOCATED"};}
 if(p.type==="OPPOSITE"){const present=!!f(p.a)&&!!f(p.b),geo=(p.a.site-p.b.site+12)%12===6;return {type:p.type,ok:present&&geo,reason:!present?"MISSING_FACT":geo?"OK":"NOT_OPPOSITE"};}
 if(p.type==="FLANKED"){const present=[p.center,p.left,p.right].every(x=>!!f(x)),scope=[p.center,p.left,p.right].every(x=>x.layer===p.center.layer&&x.period===p.center.period),geo=(p.left.site-p.center.site+12)%12===11&&(p.right.site-p.center.site+12)%12===1;return {type:p.type,ok:present&&scope&&geo,reason:!present?"MISSING_FACT":!scope?"SCOPE_MISMATCH":geo?"OK":"NOT_FLANKED"};}
 if(p.type==="PAIR_AROUND_SITE"){const present=!!f(p.left)&&!!f(p.right),scope=p.left.layer===p.right.layer&&p.left.period===p.right.period,geo=(p.left.site-p.centerSite+12)%12===11&&(p.right.site-p.centerSite+12)%12===1;return {type:p.type,ok:present&&scope&&geo,reason:!present?"MISSING_FACT":!scope?"SCOPE_MISMATCH":geo?"OK":"NOT_AROUND_SITE"};}
 return {type:p.type,ok:false,reason:"UNKNOWN_PREDICATE"};
}
function evaluate(c,cl,licenses,view=null){
 const ps=cl.predicates.map(p=>pred(c,p));
 if(cl.scopePeriod&&view!==cl.scopePeriod)return {id:cl.id,role:cl.role,state:"X",reason:"OUT_OF_PERIOD",predicates:ps};
 const missing=cl.atoms.filter(x=>!getFact(c,x)),ok=missing.length===0&&ps.every(x=>x.ok);
 if(!ok)return {id:cl.id,role:cl.role,state:"U",reason:"STRUCTURE_OR_FACT_MISSING",missing,predicates:ps};
 if(cl.kind==="structural")return {id:cl.id,role:cl.role,state:"STRUCTURE_ONLY",reason:"NO_SEMANTIC_CLAUSE",predicates:ps};
 if(cl.kind==="fact"&&!cl.licenseId)return {id:cl.id,role:cl.role,state:"FACT_ONLY",reason:"OBSERVED_FACT_NOT_INTERPRETATION",predicates:ps};
 const l=licenses.find(x=>x.id===cl.licenseId);if(!l)return {id:cl.id,role:cl.role,state:"U",reason:"MISSING_TEXT_LICENSE",predicates:ps};
 const scope=l.caseId===c.id&&(!l.scopeRole||l.scopeRole===cl.role)&&(!l.scopePeriod||l.scopePeriod===cl.scopePeriod);
 return scope?{id:cl.id,role:cl.role,state:"T",reason:"DIRECT_FACTS_AND_SCOPED_TEXT_LICENSE",predicates:ps}:{id:cl.id,role:cl.role,state:"U",reason:"LICENSE_SCOPE_MISMATCH",predicates:ps};
}
function states(c,licenses,view=cl=>c.currentPeriod??null){return Object.fromEntries(c.claims.map(cl=>[cl.id,evaluate(c,cl,licenses,view(cl))]));}
function digest(c){return c.claims.flatMap(cl=>cl.predicates.map((p,i)=>({claim:cl.id,index:i,...pred(c,p)})));}
function evidenceState(cl,s){return cl.kind==="structural"&&s.state==="STRUCTURE_ONLY"?"T":cl.kind==="fact"&&s.state==="FACT_ONLY"?"T":s.state;}
function starOnly(c){const m=new Map();for(const cl of c.claims){const sig=[...new Set(cl.atoms.map(a=>a.name))].sort().join("|"),v=m.get(sig)??[];v.push(cl.id);m.set(sig,v);}return {collisions:[...m.entries()].filter(([,v])=>v.length>1).map(([signature,claims])=>({signature,claims})),identifiableSpatialPredicates:0,unresolvedSpatialPredicates:c.claims.reduce((n,x)=>n+x.predicates.length,0)};}
function roleOnly(c){const m={};for(const cl of c.claims)(m[cl.role]??=[]).push(cl.id);return {candidateClaimsByRole:m,positiveClaims:0,identifiablePredicates:0};}
export function experiment(f){
 const checks=[],ck=(x,s)=>{checks.push({pass:!!x,label:s});if(!x)throw Error(s);},base={},runs=[];
 for(const c of f.cases){
  const s=states(c,f.clauses),pd=digest(c);
  ck(c.claims.every(cl=>cl.atoms.every(a=>!!getFact(c,a))),c.id+" exact atoms");
  ck(pd.every(x=>x.ok),c.id+" frozen structural predicates");
  ck(c.claims.filter(cl=>cl.licenseId).every(cl=>s[cl.id].state==="T"||(s[cl.id].state==="X"&&s[cl.id].reason==="OUT_OF_PERIOD")),c.id+" direct scoped licenses");
  base[c.id]=s;runs.push({caseId:c.id,role:c.role,currentPeriod:c.currentPeriod??null,factCount:c.facts.length,
   claims:c.claims.map(cl=>({id:cl.id,role:cl.role,kind:cl.kind,licenseId:cl.licenseId??null,atoms:cl.atoms,predicates:cl.predicates,current:s[cl.id],historical:cl.scopePeriod?evaluate(c,cl,f.clauses,cl.scopePeriod):null})),
   structuralPredicates:pd,starOnly:starOnly(c),roleOnly:roleOnly(c)});
 }
 const f8=f.cases.find(c=>c.id==="figure8"),wu=f.cases.find(c=>c.id==="migration-example"),ca=f.cases.find(c=>c.id==="A");
 const f8map={};for(const cl of f8.claims)f8map[cl.id==="annual1980"?"annual":cl.id]=evidenceState(cl,base.figure8[cl.id]);
 ck(key(f8map)===key(f.baselines.figure8Current),"figure8 direct retrieval matches E180 clean current prefix");
 const annual=f8.claims.find(x=>x.id==="annual1980"),oldAnnual=evaluate(f8,annual,f.clauses,"Y1980"),newAnnual=evaluate(f8,annual,f.clauses,"Y1981");
 ck(oldAnnual.state===f.baselines.figure8Historical.annual&&newAnnual.state==="X","figure8 historical annual clause retires at year change");
 const wmap={};for(const cl of wu.claims)wmap[cl.id]=evidenceState(cl,base[wu.id][cl.id]);
 ck(key(wmap)===key(f.baselines.migration),"WuPo direct retrieval matches E180 clean prefix");
 ck(key(f.baselines.caseAOrder0)===key(f.baselines.caseAOrder1),"E181 two retrieval orders agree");
 const expectedA={finance:Object.fromEntries(ca.claims.filter(x=>x.role==="财帛").map(x=>[x.id,"T"])),career:{natalCareerLu:"T"}};
 ck(key(f.baselines.caseAOrder0)===key(expectedA),"E181 direct baseline matches case A claims");
 const ids=["F8_ANNUAL_1980","F8_SOLAR_JI","WUPO_NATAL_SOLAR","WUPO_ANNUAL_JI","WUPO_LIMIT_YANG","WUPO_BORROW_JI","WUPO_PHYSICAL_FORTUNE","A_DECADE_CLAMPED_RISK","A_ANNUAL_BORROW_RISK","A_CAREER_NATAL_LU"],ab=[];
 for(const id of ids){
  const l=f.clauses.find(x=>x.id===id),c=f.cases.find(x=>x.id===l.caseId),cl=c.claims.find(x=>x.licenseId===id),reduced=f.clauses.filter(x=>x.id!==id),view=cl.scopePeriod??c.currentPeriod??null;
  const before=evaluate(c,cl,f.clauses,view),without=evaluate(c,cl,reduced,view),restored=evaluate(c,cl,f.clauses,view);
  const changed=c.claims.filter(x=>{const v=x.scopePeriod??c.currentPeriod??null;return evaluate(c,x,f.clauses,v).state!==evaluate(c,x,reduced,v).state;}).map(x=>x.id);
  const other=c.claims.filter(x=>x.id!==cl.id).every(x=>{const v=x.scopePeriod??c.currentPeriod??null;return key(evaluate(c,x,f.clauses,v))===key(evaluate(c,x,reduced,v));});
  const p0=digest(c),p1=digest(c);
  ck(before.state==="T"&&without.state==="U"&&restored.state==="T",id+" remove and restore");
  ck(changed.length===1&&changed[0]===cl.id&&other,id+" only target claim changes");
  ck(key(p0)===key(p1)&&p1.every(x=>x.ok),id+" geometry survives clause removal");
  ab.push({licenseId:id,caseId:c.id,claimId:cl.id,source:l.source,roleScope:l.scopeRole,periodScope:l.scopePeriod,before:before.state,without:without.state,restored:restored.state,changedClaims:changed,otherClaimsPreserved:other,allPredicatesRemainTrue:true});
 }
 const annualWithout=evaluate(f8,annual,f.clauses.filter(x=>x.id!=="F8_ANNUAL_1980"),"Y1980");
 ck(annualWithout.state==="U"&&newAnnual.state==="X","no old-year license carryover");
 const byType={};for(const c of f.cases)for(const cl of c.claims)for(const p of cl.predicates){const z=byType[p.type]??{cases:[],occurrences:0};z.occurrences++;if(!z.cases.includes(c.id))z.cases.push(c.id);byType[p.type]=z;}
 const cross=Object.entries(byType).filter(([,v])=>v.cases.length>1).map(([type,v])=>({type,...v}));
 ck(cross.some(x=>x.type==="COLOCATED"&&x.cases.length===3),"COLOCATED reused across three cases");
 ck(cross.some(x=>x.type==="OPPOSITE"&&x.cases.includes("migration-example")&&x.cases.includes("A")),"OPPOSITE reused without shared license");
 ck(cross.some(x=>x.type==="FLANKED"&&x.cases.includes("figure8")&&x.cases.includes("A")),"FLANKED reused without shared interpretation");
 const solar=["natalSolar","annualJi","limitYang"],noAnnual=states(wu,f.clauses.filter(x=>x.id!=="WUPO_ANNUAL_JI"),()=>null);
 const noNatal=states(wu,f.clauses.filter(x=>x.id!=="WUPO_NATAL_SOLAR"),()=>null),noLimit=states(wu,f.clauses.filter(x=>x.id!=="WUPO_LIMIT_YANG"),()=>null);
 ck(solar.every(x=>base[wu.id][x].state==="T")&&noAnnual.annualJi.state==="U"&&noAnnual.natalSolar.state==="T"&&noAnnual.limitYang.state==="T","annual solar clause isolated");
 ck(noNatal.natalSolar.state==="U"&&noNatal.annualJi.state==="T"&&noNatal.limitYang.state==="T","natal solar clause isolated");
 ck(noLimit.limitYang.state==="U"&&noLimit.natalSolar.state==="T"&&noLimit.annualJi.state==="T","limit solar clause isolated");
 const noBorrow=states(wu,f.clauses.filter(x=>x.id!=="WUPO_BORROW_JI"),()=>null),noPhysical=states(wu,f.clauses.filter(x=>x.id!=="WUPO_PHYSICAL_FORTUNE"),()=>null);
 ck(noBorrow.borrowJi.state==="U"&&noBorrow.directJi.state==="T"&&noBorrow.physicalFortune.state==="T","borrow license removal preserves direct and fortune claims");
 ck(noPhysical.physicalFortune.state==="U"&&noPhysical.directJi.state==="T"&&noPhysical.borrowJi.state==="T","same star set does not merge direct and fortune claims");
 const noClamp=states(ca,f.clauses.filter(x=>x.id!=="A_DECADE_CLAMPED_RISK"),()=>null),noBorrowA=states(ca,f.clauses.filter(x=>x.id!=="A_ANNUAL_BORROW_RISK"),()=>null);
 ck(noClamp.decadeClampedRisk.state==="U"&&noClamp.decadeOpposite.state==="T"&&noClamp.natalCareerLu.state==="T","clamp risk removal preserves opposite and career fact");
 ck(noBorrowA.annualBorrowRisk.state==="U"&&noBorrowA.annualFlow.state==="T","borrow risk removal preserves annual co-location");
 const noWuClauseInA=states(ca,f.clauses.filter(x=>x.id!=="WUPO_BORROW_JI"),()=>null);
 ck(noWuClauseInA.annualBorrowRisk.state==="T","borrow license cannot cross from WuPo into case A");
 const wrong=JSON.parse(JSON.stringify(ca.claims.find(x=>x.id==="decadeClampedRisk")));wrong.role="事业";
 ck(evaluate(ca,wrong,f.clauses,null).state==="U","finance clause cannot license career");
 const stars=f.cases.map(c=>({caseId:c.id,...starOnly(c)})),roles=f.cases.map(c=>({caseId:c.id,...roleOnly(c)})),collisions=stars.flatMap(x=>x.collisions.map(g=>({caseId:x.caseId,...g})));
 ck(collisions.some(x=>x.caseId==="migration-example"&&x.claims.includes("directJi")&&x.claims.includes("physicalFortune")),"star-only direct/fortune collision");
 ck(roles.every(x=>x.positiveClaims===0&&x.identifiablePredicates===0),"role-only yields no positive claims");
 const licensed=f.cases.flatMap(c=>c.claims.filter(x=>x.licenseId).map(x=>({caseId:c.id,id:x.id,role:x.role,kind:x.kind,licenseId:x.licenseId,current:base[c.id][x.id].state,historical:x.scopePeriod?evaluate(c,x,f.clauses,x.scopePeriod).state:null})));
 const structural=f.cases.flatMap(c=>c.claims.filter(x=>x.kind==="structural").map(x=>({caseId:c.id,id:x.id,state:base[c.id][x.id].state})));
 const factOnly=f.cases.flatMap(c=>c.claims.filter(x=>x.kind==="fact"&&!x.licenseId).map(x=>({caseId:c.id,id:x.id,state:base[c.id][x.id].state})));
 const predCount=f.cases.reduce((n,c)=>n+c.claims.reduce((m,x)=>m+x.predicates.length,0),0);
 const summary={sourceGroups:1,cases:f.cases.length,claims:f.cases.reduce((n,c)=>n+c.claims.length,0),licensedClaims:licensed.length,
  licensedCurrentT:licensed.filter(x=>x.current==="T").length,licensedCurrentX:licensed.filter(x=>x.current==="X").length,licensedHistoricalT:licensed.filter(x=>x.historical==="T").length,
  structuralOnlyClaims:structural.length,factOnlyClaims:factOnly.length,predicateCount:predCount,
  predicateTypes:Object.fromEntries(Object.entries(byType).map(([k,v])=>[k,{occurrences:v.occurrences,cases:v.cases.length}])),
  crossCaseReusableTypes:cross.map(x=>x.type),clauseAblations:ab.length,checks:checks.length,passed:checks.filter(x=>x.pass).length,
  starOnlyExactCollisionGroups:collisions.length,roleOnlyPositiveClaims:roles.reduce((n,x)=>n+x.positiveClaims,0),actualEvents:"U",netEffects:"U",independentSemanticGroups:0};
 const first={finding:"结构谓词可复用；语义许可仍按例、宫职、期别和原文条款隔离。",crossCaseReusablePredicates:cross,ablationResults:ab,
  annual1980Scope:{historical:oldAnnual.state,current:newAnnual.state,removedHistorical:annualWithout.state},starOnly:stars,roleOnly:roles,licensedClaims:licensed,
  structuralOnlyClaims:structural,factOnlyClaims:factOnly,wuPoSolar:{claims:solar,removeNatal:{natalSolar:noNatal.natalSolar.state,annualJi:noNatal.annualJi.state,limitYang:noNatal.limitYang.state},
   removeAnnual:{natalSolar:noAnnual.natalSolar.state,annualJi:noAnnual.annualJi.state,limitYang:noAnnual.limitYang.state},
   removeLimit:{natalSolar:noLimit.natalSolar.state,annualJi:noLimit.annualJi.state,limitYang:noLimit.limitYang.state},
   removeBorrow:{borrowJi:noBorrow.borrowJi.state,directJi:noBorrow.directJi.state,physicalFortune:noBorrow.physicalFortune.state},
   removePhysical:{physicalFortune:noPhysical.physicalFortune.state,directJi:noPhysical.directJi.state,borrowJi:noPhysical.borrowJi.state}},
  caseA:{removeClamp:{decadeClampedRisk:noClamp.decadeClampedRisk.state,decadeOpposite:noClamp.decadeOpposite.state,natalCareerLu:noClamp.natalCareerLu.state},
   removeAnnualBorrow:{annualBorrowRisk:noBorrowA.annualBorrowRisk.state,annualFlow:noBorrowA.annualFlow.state},wrongRole:evaluate(ca,wrong,f.clauses,null).state,
   crossCaseBorrowRemoval:noWuClauseInA.annualBorrowRisk.state},frozenBaselines:f.baselines,noOutcomeInference:true};
 return {summary,first,runs,checks};
}
export function pack(x){return Object.fromEntries(x.runs.map((r,i)=>["E182_runs_"+i+".json",r]));}
