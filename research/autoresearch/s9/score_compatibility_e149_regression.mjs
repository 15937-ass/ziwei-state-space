import {checkCompatibility,verifyCompatibility,consumeCompatibility,flatWords,oracleRows,directCompatibility} from './carrier_compatibility_e149.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),B="子丑寅卯辰巳午未申酉戌亥",L=["N","D","Y"],src="深造上189 丑未同巨段",R=Array.from({length:12},(_,i)=>i);
const scope=(layer="N",period=layer+"1",stem=null,source="synthetic explicit epoch")=>({chart:"A",layer,period,stem,source});
const bind=(a,source="conditional scope assumption")=>({chart:a.chart,layer:a.layer,period:a.period,source});
const req=(kind,carrier,a,source=src,value="T")=>({kind,carrier,value,binding:a?bind(a):null,source});
const obs=(kind,carrier,a,value="T",source="synthetic observed mark")=>({chart:a.chart,layer:a.layer,period:a.period,kind,carrier,value,source});
const edge=(a,b,value="T",source="synthetic explicit containment")=>({chart:"A",kind:"contains",from:{layer:a.layer,period:a.period},to:{layer:b.layer,period:b.period},value,source});
const input=(anchors,requirements,rows=[],links=[],relation=null)=>({chart:"A",anchors,requirements,rows,links,relation});
const publicSig=a=>({compatibility:a.compatibility,jointContext:a.jointContext,unbound:a.unbound,retained:a.retained,relation:a.relation.state,stop:a.stop,groups:a.groups.map(g=>({scope:g.scope,candidates:g.candidates,conflicts:g.conflicts.map(c=>({atoms:c.atoms.map(x=>x.key),deletions:c.deletions})),facts:g.facts.map(f=>({index:f.index,state:f.state,observed:f.observed}))})),reachability:a.reachability,textIntent:a.textIntent,event:a.event});
export function scoreCompatibility(f,p,e147){
 const t={version:"E051/初39",stems:f.stems,kinds:f.kinds,rows:f.rows},checks=[],generic=[],cases=[],attacks=[],check=(id,pass,detail)=>checks.push({id,pass:!!pass,...(pass?{}:{detail})});
 check("all 40 entries against fresh mnemonic",eq(t.rows,oracleRows));
 const carriers=[...new Set(t.rows.flat())].sort(),atoms=t.kinds.flatMap(kind=>carriers.map(carrier=>({kind,carrier})));
 const a=scope(),r=(x,b=a)=>req(x.kind,x.carrier,b,"generic synthetic");
 // Exhaustively test isolated terms, pair intersections and all stem/kind/carrier combinations. Not new charts.
 function gen(id,i){
  const out=checkCompatibility(i,t),audit=verifyCompatibility(i,out,t);
  // Independent all-subsets enumeration checks completeness, not merely each reported core.
  const coresOK=out.groups.every(g=>{const ps=g.predicates,tab=oracleRows,valid=rs=>[...t.stems].filter((s,j)=>rs.every(r=>r.type==="stem"?s===r.stem:(tab[j][t.kinds.indexOf(r.kind)]===r.carrier)===(r.value==="T")));const want=[];for(let mask=1;mask<2**ps.length;mask++){const ix=ps.map((_,k)=>k).filter(k=>mask&(1<<k));const sub=ix.map(k=>ps[k]);if(!valid(sub).length&&sub.every((_,k)=>valid(sub.filter((_,j)=>j!==k)).length))want.push(ix.join(","));}return eq(want.sort(),g.conflicts.map(c=>c.indices.join(",")).sort());});
  check(id,audit.pass&&coresOK,{audit,coresOK});
  generic.push({id,...publicSig(out)});
 }
 for(const x of atoms)gen("single:"+x.kind+x.carrier,input([a],[r(x)]));
 for(let j=0;j<atoms.length;j++)for(let k=j+1;k<atoms.length;k++)gen("pair:"+j+":"+k,input([a],[r(atoms[j]),r(atoms[k])]));
 for(const stem of t.stems){const z=scope("N","N1",stem);for(const x of atoms)gen("stem:"+stem+":"+x.kind+x.carrier,input([z],[r(x,z)]));}
 const ju=a=>req("禄","巨门",a),sun=a=>req("权","太阳",a),chang=a=>req("科","文昌",a),qu=a=>req("科","文曲",a),ji=a=>req("忌","文昌",a);
 const n=scope("N","N1",null,"conditional same epoch"),xin=scope("N","N1","辛"),bing=scope("Y","Y1","丙"),other=scope("D","D1","辛"),rel={kind:"contains",from:{layer:"D",period:"D1"},to:{layer:"Y",period:"Y1"}};
 function run(id,i,pred,table=t){
  const out=checkCompatibility(i,table),audit=verifyCompatibility(i,out,table);
  check("case:"+id,audit.pass&&pred(out),{out,audit});
  cases.push({id,input:i,version:table.version,flatWords:flatWords(i,table),answer:out,audit});return out;
 }
 const literal=input([n],[ju(n),sun(n),chang(n)]),base=run("literal same epoch unknown stem",literal,a=>a.compatibility==="C"&&a.groups[0].conflicts.length===2&&a.groups[0].conflicts.every(c=>c.atoms.length===2&&c.deletions.every(d=>d.stems.length)));
 run("literal explicit Xin",input([xin],[ju(xin),sun(xin),chang(xin)]),a=>a.compatibility==="C"&&eq(a.retained,[0,1])&&a.groups[0].facts[2].state==="F");
 run("same paragraph Ju Lu and Sun Quan",input([n],[ju(n),sun(n)]),a=>a.compatibility==="T"&&eq(a.groups[0].candidates,["辛"])&&a.reachability==="U");
 run("same paragraph explicit Xin positive",input([xin],[ju(xin),sun(xin)]),a=>a.compatibility==="T"&&eq(a.retained,[0,1]));
 run("remove Ju",input([n],[sun(n),chang(n)]),a=>a.compatibility==="C");
 run("remove Sun",input([n],[ju(n),chang(n)]),a=>a.compatibility==="C");
 run("remove Chang Ke",input([n],[ju(n),sun(n)]),a=>a.compatibility==="T");
 run("Chang Ke alone",input([n],[chang(n)]),a=>a.compatibility==="T"&&eq(a.groups[0].candidates,["丙"])&&a.retained.length===0);
 run("counterfactual wording Qu Ke not original",input([n],[ju(n),sun(n),qu(n)]),a=>a.compatibility==="T"&&eq(a.groups[0].candidates,["辛"])&&a.textIntent==="U");
 run("Xin actual fourth mark",input([xin],[ju(xin),sun(xin),qu(xin),ji(xin)]),a=>a.compatibility==="T"&&a.retained.length===4&&a.groups[0].facts.every(f=>!f.observed));
 run("wrong kind on same carrier",input([xin],[ju(xin),sun(xin),req("禄","文昌",xin)]),a=>a.compatibility==="C");
 run("explicit different epochs",input([other,bing],[ju(other),sun(other),chang(bing)],[],[edge(other,bing)],rel),a=>a.compatibility==="T"&&a.jointContext==="T"&&a.relation.state==="T"&&a.groups.length===2&&eq(a.retained,[0,1,2])&&a.reachability==="U");
 run("different epochs no link",input([other,bing],[ju(other),sun(other),chang(bing)],[],[],rel),a=>a.compatibility==="T"&&a.relation.state==="U"&&a.stop==="missing_or_conflicting_relation");
 run("different epochs no relation request",input([other,bing],[ju(other),sun(other),chang(bing)]),a=>a.compatibility==="T"&&a.jointContext==="U"&&a.relation.state==="U"&&a.stop==="missing_or_conflicting_relation");
 run("foreign time link",input([other,bing],[ju(other),sun(other),chang(bing)],[],[{...edge(other,bing),chart:"B"}],rel),a=>a.relation.state==="U");
 run("wrong period link",input([other,bing],[ju(other),sun(other),chang(bing)],[],[edge(other,scope("Y","Y2","丙"))],rel),a=>a.relation.state==="U");
 run("link refers unrelated epochs",input([other,bing],[ju(other),sun(other),chang(bing)],[],[edge(scope("D","D2"),scope("Y","Y2"))],{kind:"contains",from:{layer:"D",period:"D2"},to:{layer:"Y",period:"Y2"}}),a=>a.relation.state==="U");
 const rev={kind:"contains",from:{layer:"Y",period:"Y1"},to:{layer:"D",period:"D1"}};
 run("reversed containment endpoints",input([other,bing],[ju(other),sun(other),chang(bing)],[],[edge(bing,other)],rev),a=>a.relation.state==="U"&&a.jointContext==="U");
 const nr=scope("N","N1","辛");run("three epochs not licensed by one edge",input([nr,other,bing],[ju(nr),sun(other),chang(bing)],[],[edge(other,bing)],rel),a=>a.compatibility==="T"&&a.jointContext==="U");
 run("conflicting links",input([other,bing],[ju(other),sun(other),chang(bing)],[],[edge(other,bing),edge(other,bing,"F")],rel),a=>a.relation.state==="C"&&a.stop==="missing_or_conflicting_relation");
 run("explicit negative link",input([other,bing],[ju(other),sun(other),chang(bing)],[],[edge(other,bing,"F")],rel),a=>a.relation.state==="F");
 run("missing alternate scope provenance",input([other,bing],[ju(other),sun(other),chang(null)]),a=>a.compatibility==="U"&&eq(a.unbound,[2])&&eq(a.retained,[0,1]));
 run("wrong period binding",input([other,bing],[ju(other),sun(other),chang(scope("Y","Y2","丙"))]),a=>a.compatibility==="U"&&eq(a.unbound,[2]));
 const noSrc=chang(bing);delete noSrc.binding.source;
 run("no binding source",input([other,bing],[ju(other),sun(other),noSrc]),a=>a.compatibility==="U");
 run("wrong chart binding",input([other,bing],[ju(other),sun(other),chang({...bing,chart:"B"})]),a=>a.compatibility==="U");
 run("unrelated actual Chang Ke cannot repair same-layer clause",input([xin,bing],[ju(xin),sun(xin),chang(xin)],[obs("科","文昌",bing)]),a=>a.compatibility==="C"&&eq(a.retained,[0,1]));
 run("unrelated period observation cannot repair same-layer clause",input([xin],[ju(xin),sun(xin),chang(xin)],[obs("科","文昌",scope("N","N2","丙"))]),a=>a.compatibility==="C");
 run("wrong chart observation ignored",input([xin],[ju(xin),sun(xin)],[obs("科","文昌",{...xin,chart:"B"})]),a=>a.compatibility==="T");
 run("positive observation verifies only own scope",input([n],[ju(n),sun(n)],[obs("禄","巨门",n)]),a=>a.compatibility==="T"&&a.groups[0].facts[0].observed&&a.groups[0].facts[1].state==="T"&&!a.groups[0].facts[1].observed);
 run("explicit observed Chang Ke conflicts with Xin",input([xin],[ju(xin),sun(xin)],[obs("科","文昌",xin)]),a=>a.compatibility==="C"&&a.groups[0].conflicts.some(c=>c.atoms.length===2));
 run("positive and negative same mark",input([xin],[ju(xin),sun(xin)],[obs("禄","巨门",xin),obs("禄","巨门",xin,"F")]),a=>a.compatibility==="C"&&a.groups[0].conflicts.some(c=>c.atoms.length===2));
 run("explicit absence of demanded mark",input([n],[ju(n)],[obs("禄","巨门",n,"F")]),a=>a.compatibility==="C"&&a.groups[0].facts[0].state==="C");
 run("incompatible stems in same epoch",input([xin,{...xin,stem:"丙",source:"conflicting epoch"}],[ju(xin)]),a=>a.compatibility==="C"&&a.groups[0].conflicts.some(c=>c.atoms.every(x=>x.type==="stem")));
 run("duplicate identical observations",input([xin,xin],[ju(xin),sun(xin)],[obs("禄","巨门",xin),obs("禄","巨门",xin)]),a=>eq(a,checkCompatibility(input([xin],[ju(xin),sun(xin)],[obs("禄","巨门",xin)]),t)));
 const alternate=cp(t);alternate.version="hypothetical Xin Ke/Ji swap; NOT a verified edition";[alternate.rows[7][2],alternate.rows[7][3]]=[alternate.rows[7][3],alternate.rows[7][2]];
 run("hypothetical table sensitivity not version evidence",literal,a=>a.compatibility==="T"&&eq(a.groups[0].candidates,["辛"])&&a.textIntent==="U",alternate);
 // Actual E147 archive adapter: translate source-scoped observed mark proof and anchors, not labels or inferred flow carriers.
 const old=e147.baselines.typed,anchors=Object.values(old.stages).map(s=>s.anchor),rows=Object.values(old.stages).flatMap(s=>s.mark.proof.filter(r=>r.layer===s.layer&&r.period===s.period&&typeof r.name==="string"&&r.name.endsWith("化忌")).map(r=>({chart:r.chart,layer:r.layer,period:r.period,kind:"忌",carrier:r.name.slice(0,-2),value:r.value,source:r.source})));
 const d=anchors.find(a=>a.layer==="D"),y=anchors.find(a=>a.layer==="Y");
 const oldInput=input(anchors,[req("忌","文昌",d,"E147 archived observed proof"),req("忌","文曲",y,"E147 archived observed proof")],rows,old.time.rows.map(x=>({...x,from:{layer:x.fromLayer,period:x.from},to:{layer:x.toLayer,period:x.to}})),{kind:"contains",from:{layer:d.layer,period:d.period},to:{layer:y.layer,period:y.period}});
 run("E147 archived proof adapter preserves D and Y",oldInput,a=>a.compatibility==="T"&&eq(a.retained,[0,1])&&a.relation.state==="T"&&a.groups.every(g=>g.facts.every(f=>f.observed)));
 const bad=cp(oldInput);bad.requirements[0].binding=bind(y);
 run("E147 relabel D carrier as Y rejected",bad,a=>a.compatibility==="C"&&a.retained.includes(1));
 // Read E047 actual fixed-layout slots. This is a conditional major-star geometry witness, not a birth chart.
 const layouts=p.slots.filter(s=>["丑","未"].includes(s.p)&&s.g&&s.g.split("+").sort().join("+")==="天同+巨门").map(s=>{
  const root=B.indexOf(s.p),finance=(root+8)%12,career=(root+4)%12,source=(finance+6)%12,slots=p.slots.filter(r=>r.z===s.z),at=k=>slots.find(r=>r.p===B[k]).g;
  const witness={z:s.z,root:s.p,finance:B[finance],financeOccupancy:at(finance),borrowSource:B[source],borrowed:at(source),career:B[career],careerStars:at(career),luCun:"酉",luCunSameFinance:finance===9,hours:R.map(h=>({h,chang:B[(10-h+12)%12],qu:B[(4+h)%12],changPhysicalFour:[root,finance].some(c=>[c,(c+4)%12,(c+6)%12,(c+8)%12].includes((10-h+12)%12))}))};
  return witness;
 });
 check("two E047 local main-star layouts",layouts.length===2&&layouts.every(x=>x.financeOccupancy===""&&x.borrowed.split("+").sort().join("+")==="天梁+太阳"&&x.careerStars==="天机"));
 check("丑命 original 禄存叠财 local witness",layouts.some(x=>x.root==="丑"&&x.luCunSameFinance));
 // The broad geometric condition does not decide whether the words 同会 are physical or borrowed or which time layer is intended.
 const mods=[["event",x=>x.event="T"],["text repair",x=>x.textIntent="typo"],["physical reachability",x=>x.reachability="T"],["candidate Xin invented",x=>x.groups[0].candidates=["辛"]],["nonminimal core",x=>x.groups[0].conflicts[0].atoms.push(x.groups[0].predicates[1])],["deletion witness removed",x=>x.groups[0].conflicts[0].deletions[0].stems=[]],["drop conflict",x=>x.groups[0].conflicts.pop()],["wrong source",x=>x.groups[0].facts[0].evidence.binding.source="made up"],["retained unsupported",x=>x.retained.push(2)],["extra field",x=>x.career="guarantee"],["wrong version",x=>x.version="unknown"]];
 for(const [id,mut] of mods){const b=cp(base);mut(b);const v=consumeCompatibility(literal,b,t);check("attack:"+id,!eq(b,base)&&!v.audit.pass&&v.answer===null,v.audit);attacks.push({id,detected:!v.audit.pass,errors:v.audit.errors});}
 const multi=cases.find(c=>c.id==="explicit different epochs"),unknown=cases.find(c=>c.id==="different epochs no link");
 for(const [id,c,mut] of [["wrong relation source",multi,x=>x.relation.evidence[0].source="unseen"],["wrong joint state",unknown,x=>x.jointContext="T"],["wrong epoch endpoint",multi,x=>x.relation.evidence[0].to.period="Y2"],["negative link promoted",cases.find(c=>c.id==="explicit negative link"),x=>x.relation.state="T"]]){
  const b=cp(c.answer);mut(b);const v=consumeCompatibility(c.input,b,t);check("attack:"+id,!eq(b,c.answer)&&!v.audit.pass&&v.answer===null,v.audit);attacks.push({id,detected:!v.audit.pass,errors:v.audit.errors});
 }
 return {experiment:"E148",summary:{generic:generic.length,cases:cases.length,checks:checks.length,passed:checks.filter(x=>x.pass).length,attacks:attacks.length,detected:attacks.filter(x=>x.detected).length,literalCores:base.groups[0].conflicts.length,flatLiteral:flatWords(literal,t),sourceGroups:1},generic,cases,layouts,attacks,checks,alternateTable:alternate};
}
