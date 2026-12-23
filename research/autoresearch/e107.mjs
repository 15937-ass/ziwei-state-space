import fs from 'node:fs';
function run(f){
 const assert=(x,m)=>{if(!x)throw Error(m)},mod=(x,n=12)=>(x%n+n)%n,key=x=>JSON.stringify(x),eq=(a,b)=>key(a)===key(b),copy=x=>JSON.parse(key(x));
 const fields=f.policy.allowedRoots;
 // Under test: formulas and independent candidates from visible inputs only.
 function calc(x){
  const {g,b,d,age}=x,t=age-1,yg=mod(g+t,10),y=mod(b+t),s=mod(f.tables.small[b%4]+d*t),doctorDir=g%2===0?d:-d;
  return {period:age,yearStem:yg,yearBranch:y,small:s,observation:y,jie:mod(10-y),sui:mod(s-y),jiang:mod(s-f.tables.jiang[y%4]),doctor:mod((s-f.tables.lu[g])*doctorDir),chang:f.tables.chang[yg],qu:f.tables.qu[yg],smallOrigin:"BIRTH_BRANCH_DIRECTION_AGE",yearOrigin:"BIRTH_GANZHI_AGE",doctorOrigin:"BIRTH_STEM_YINYANG_DIRECTION",triggerLayer:"SMALL_LIMIT",observationLayer:"YEAR",jieOrigin:"TARGET_YEAR_BRANCH",flowOrigin:"TARGET_YEAR_STEM",ringEdition:"BASIC_CONDITIONAL"};
 }
 function candidates(v){
  let rows=[];for(let g=0;g<10;g++)for(let b=0;b<12;b++)if(g%2===b%2)for(let d of [1,-1])for(let age=1;age<=12;age++){
   let x={g,b,d,age};if(fields.every(k=>v[k]==null||v[k]===x[k]))rows.push(calc(x));
  }return rows;
 }
 function verdict(rows,claim){
  if(claim.kind==="fineHorse"||claim.kind==="haoPlacement")return "UNSUPPORTED";
  const x=claim.value;if(x.period==null)return "INCOMPLETE";
  if(!rows.length)return "CONFLICT";
  let hits=rows.filter(r=>eq(r,x)).length;
  return hits===0?"CONFLICT":hits===rows.length?"VERIFIED":"MULTI";
 }
 // Generator/reference: sequential sexagenary and palace walking with literal Chinese source-group transcription.
 const B=Array.from("子丑寅卯辰巳午未申酉戌亥"),G=Array.from("甲乙丙丁戊己庚辛壬癸"),idx=z=>B.indexOf(z);
 const advance=(arr,v,d)=>d===1?(arr.indexOf(v)===arr.length-1?arr[0]:arr[arr.indexOf(v)+1]):(arr.indexOf(v)===0?arr[arr.length-1]:arr[arr.indexOf(v)-1]);
 const makeRing=(start,d)=>{let a=[],z=start;for(let j=0;j<12;j++){a.push(z);z=advance(B,z,d);}return a};
 const start=(groups,b)=>groups.find(([a])=>a.includes(b))[1];
 let ref=[],stem=G[0],branch=B[0];
 for(let i=0;i<60;i++){
  for(let d of [1,-1]){
   let ys=stem,yb=branch,sm=start(f.reference.smallGroups,branch),bd=["甲","丙","戊","庚","壬"].includes(stem)?d:-d;
   let doc=makeRing(f.reference.lu[G.indexOf(stem)],bd);
   for(let age=1;age<=12;age++){
    let j="戌";for(let z of B){if(z===yb)break;j=advance(B,j,-1)}
    let r={period:age,yearStem:G.indexOf(ys),yearBranch:idx(yb),small:idx(sm),observation:idx(yb),jie:idx(j),sui:makeRing(yb,1).indexOf(sm),jiang:makeRing(start(f.reference.jiangGroups,yb),1).indexOf(sm),doctor:doc.indexOf(sm),chang:idx(f.reference.chang[G.indexOf(ys)]),qu:idx(f.reference.qu[G.indexOf(ys)]),smallOrigin:"BIRTH_BRANCH_DIRECTION_AGE",yearOrigin:"BIRTH_GANZHI_AGE",doctorOrigin:"BIRTH_STEM_YINYANG_DIRECTION",triggerLayer:"SMALL_LIMIT",observationLayer:"YEAR",jieOrigin:"TARGET_YEAR_BRANCH",flowOrigin:"TARGET_YEAR_STEM",ringEdition:"BASIC_CONDITIONAL"};
    ref.push({root:{g:G.indexOf(stem),b:idx(branch),d,age},r});
    ys=advance(G,ys,1);yb=advance(B,yb,1);sm=advance(B,sm,d);
   }
  }stem=advance(G,stem,1);branch=advance(B,branch,1);
 }
 const distinct=rows=>[...new Set(rows.map(key))].sort();
 const oracle=(rows,claim)=>{
  if(["fineHorse","haoPlacement"].includes(claim.kind))return "UNSUPPORTED";
  if(claim.value.period==null)return "INCOMPLETE";
  const options=distinct(rows),k=key(claim.value);
  return !options.includes(k)?"CONFLICT":options.length===1?"VERIFIED":"MULTI";
 };
 const tally=()=>({n:0,VERIFIED:0,CONFLICT:0,MULTI:0,INCOMPLETE:0,UNSUPPORTED:0,baselineAccept:0,uniqueQuestions:0});
 const scenarios={},sets={},witnesses={};
 function test(label,visible,claim,left,expectedRows,actualRows){
  let v=verdict(actualRows,claim),o=oracle(expectedRows,claim);assert(v===o,"verdict "+label+" "+key(visible)+" "+key(claim));
  let t=scenarios[label]??=tally();t.n++;t[v]++;t.baselineAccept+=Number(claim.kind==="temporal"&&claim.value.period!=null&&eq(left,claim.value));(sets[label]??=new Set()).add(key([visible,claim,left]));
  if(!witnesses[label])witnesses[label]={visible,claim,left,verdict:v,candidates:distinct(expectedRows).length};
 }
 let checks={full:0,same:0,jieAtSmall:0,jieAtYear:0,jieBoth:0,jieXor:0,wrongSmallApplicable:0};
 for(const {root,r} of ref){
  const actual=candidates(root),expected=[r];assert(eq(actual,expected),"forward "+key(root));checks.full++;
  const t=(label,x,left=r)=>test(label,root,{kind:"temporal",value:x},left,expected,actual);
  t("correct",r);
  let bad=copy(r);bad.small=mod(r.small+1);t("single_side_small_value",bad);t("both_sides_small_value",bad,bad);
  const altAge=root.age===12?1:root.age+1;
  const wrong=copy(ref.find(z=>z.root.g===root.g&&z.root.b===root.b&&z.root.d===root.d&&z.root.age===altAge).r);wrong.period=r.period;
  t("both_sides_coherent_alternative_age",wrong,wrong);
  const origin={...r,yearOrigin:"OTHER_SAME_VALUE_SOURCE"};t("both_sides_same_site_wrong_origin",origin,origin);
  const miss={...r,period:null};t("missing_period",miss,miss);
  if(r.small!==r.observation){checks.wrongSmallApplicable++;let sw={...r,small:r.observation,sui:0,jiang:makeRing(start(f.reference.jiangGroups,B[r.yearBranch]),1).indexOf(B[r.observation]),doctor:makeRing(f.reference.lu[root.g],root.g%2===0?root.d:-root.d).indexOf(B[r.observation])};t("both_sides_observation_as_trigger",sw,sw);}
  else checks.same++;
  let s=r.jie===r.small,y=r.jie===r.observation;checks.jieAtSmall+=Number(s);checks.jieAtYear+=Number(y);checks.jieBoth+=Number(s&&y);checks.jieXor+=Number(s!==y);
  for(let scope of ["MONTH","DAY","HOUR"])test("unsupported_fine_horse",root,{kind:"fineHorse",scope,site:2},null,expected,actual);
  for(let scope of ["MONTH","DAY"])for(let name of ["小耗","大耗"])test("application_as_placement",root,{kind:"haoPlacement",scope,name,site:2},null,expected,actual);
 }
 assert(checks.full===1440&&checks.same===120&&checks.jieAtSmall===240&&checks.jieAtYear===240&&checks.jieXor===440,"regression");
 const targets=["yearStem","yearBranch","small","observation","jie","sui","jiang","doctor","chang","qu","period"];
 let masks=[],ambiguityWitness=null,partialUniqueWitness=null,projectionWitness=null;
 for(let mask=0;mask<16;mask++){
  let groups=new Map();
  for(const z of ref){let v=Object.fromEntries(fields.filter((k,i)=>mask&(1<<i)).map(k=>[k,z.root[k]])),k=key(v);if(!groups.has(k))groups.set(k,{v,rows:[]});groups.get(k).rows.push(z);}
  let m={mask,visible:fields.filter((k,i)=>mask&(1<<i)),groups:groups.size,weighted:0,fullUnique:0,fullMulti:0,candidateDisagree:0,projections:Object.fromEntries(targets.map(k=>[k,{unique:0,multi:0,weightedUnique:0,weightedMulti:0}]))};
  for(const {v,rows} of groups.values()){
   const expected=rows.map(z=>z.r),actual=candidates(v),E=distinct(expected),A=distinct(actual);assert(eq(E,A)&&expected.length===actual.length,"candidate mismatch "+key(v));m.weighted+=rows.length;
   if(E.length===1){m.fullUnique++;if(rows.length>1&&!partialUniqueWitness)partialUniqueWitness={visible:v,roots:rows.slice(0,2).map(z=>z.root),record:rows[0].r};}else {m.fullMulti++;if(!ambiguityWitness&&mask===7)ambiguityWitness={visible:v,roots:rows.slice(0,2).map(z=>z.root),records:rows.slice(0,2).map(z=>z.r),candidateCount:E.length};}
   for(let k of targets){let ep=[...new Set(expected.map(z=>z[k]))].sort((a,b)=>a-b),ap=[...new Set(actual.map(z=>z[k]))].sort((a,b)=>a-b);assert(eq(ep,ap),"projection "+k);let p=m.projections[k];if(ep.length===1){p.unique++;p.weightedUnique+=rows.length;if(E.length>1&&!projectionWitness)projectionWitness={visible:v,target:k,answer:ep[0],records:E.length};}else{p.multi++;p.weightedMulti+=rows.length;}}
   if(mask!==15){
    for(const rec of E.map(JSON.parse))test("missing_root_compatible",v,{kind:"temporal",value:rec},rec,expected,actual);
    const invalid={...rows[0].r,small:12};test("missing_root_impossible",v,{kind:"temporal",value:invalid},invalid,expected,actual);
   }
  }
  assert(m.weighted===1440,"mask weights");masks.push(m);
 }
 for(const v of [{g:0,b:1,d:1,age:1},{g:10},{age:0},{d:0}]){
  const actual=candidates(v);assert(actual.length===0,"invalid root");test("invalid_root",v,{kind:"temporal",value:ref[0].r},ref[0].r,[],actual);
 }
 for(const [k,t] of Object.entries(scenarios))t.uniqueQuestions=sets[k].size;
 for(const k of ["single_side_small_value","both_sides_small_value","both_sides_coherent_alternative_age","both_sides_same_site_wrong_origin","both_sides_observation_as_trigger","missing_root_impossible","invalid_root"])assert(scenarios[k].CONFLICT===scenarios[k].n,"false acceptance "+k);
 assert(scenarios.correct.VERIFIED===1440&&scenarios.missing_root_compatible.CONFLICT===0,"coverage");
 assert(scenarios.missing_period.INCOMPLETE===1440&&scenarios.unsupported_fine_horse.UNSUPPORTED===4320&&scenarios.application_as_placement.UNSUPPORTED===5760,"unknown");
 return {experiment:"E107",input_commit:f.input_commit,checks,scenarios,masks,witnesses,ambiguityWitness,partialUniqueWitness,projectionWitness,limits:["Public synthetic structural development, no isolated model; two implementations share inherited source interpretation.","Age 1–12 and sexagenary co-step, not true calendar. Claims are not trusted root evidence; if roots absent, hidden truth cannot disambiguate.","Source types/period are a defined toy contract; original source variants and advanced scope restrictions remain unresolved. No predictive or independent semantic assessment.","Fixed ordered JSON schema; not general schema or arbitrary assertion verifier. Both implementations execute in same JS isolate, separation by input/function, not process."]};
}
const f=JSON.parse(fs.readFileSync(new URL('./E107_fixture.json',import.meta.url),'utf8'));const r=run(f);if(process.argv.includes('--check')){const expected=JSON.parse(fs.readFileSync(new URL('./E107.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E107 OK')}else console.log(JSON.stringify(r,null,2));
