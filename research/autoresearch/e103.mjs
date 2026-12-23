// E103 source-family coverage and conservative query gates.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const f=JSON.parse(read("E103_fixture.json"));
const checked=p=>{const s=read(p);if(createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex")!==f.input_blobs[p])throw Error("input changed "+p);return JSON.parse(s)};
function run(f,t,p,a92,a93,a94,a96,a99){
 const N=Array.from({length:12},(_,i)=>i),B=[..."子丑寅卯辰巳午未申酉戌亥"],mod=x=>(x%12+12)%12,req=(x,m)=>{if(!x)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),uniq=x=>[...new Set(x)].sort((a,b)=>a-b);
 const tab=t.tables.filter(x=>x.source==="upper"),raw=(n,b)=>{const x=tab.find(z=>z.names.includes(n));return x?x.rows[b][x.names.indexOf(n)]:null},known=n=>N.filter(b=>raw(n,b)&&raw(n,b)!=="·");
 const get=(a,n)=>a.rows.map(r=>(r.positions??r.p)[a.names.indexOf(n)]),red=get(a92,"红鸾"),joy=get(a92,"天喜"),rob=get(a93,"劫杀"),year=get(a93,"年解"),month=get(a96,"月解"),sky=N.map(b=>mod(b+1)),flow=N.map(y=>mod(10-y)),qian=N.map(b=>mod([0,9,6,3][b%4]+5));
 req(eq(red,N.map(b=>mod(3-b)))&&eq(joy,red.map(b=>mod(b+6)))&&eq(year,flow),"prior mismatch");
 req(eq(rob,N.map(b=>[5,2,11,8][b%4]))&&a99.rows.every(r=>r.p[1][5]===qian[r.b]),"rob prior");
 const compare=(name,positions)=>({name,reachable:uniq(positions),known:known(name),missing:uniq(positions).filter(b=>!known(name).includes(b)),extra:known(name).filter(b=>!positions.includes(b))});
 const sameCross=(x,y)=>x.reduce((s,a)=>s+y.filter(b=>a===b).length,0);
 const redOpp=N.map(b=>({b,raw:raw("红惊",b),opposite:raw("天喜",mod(b+6)),same:raw("红惊",b)===raw("天喜",mod(b+6))}));
 const redShift=N.map(k=>({offset:k,same:N.filter(b=>raw("红惊",b)===raw("天喜",mod(b+k))).length}));
 const pos=a94.rows.map(r=>({g:r.s,b:r.b,positive:r.p[a94.names.indexOf("截空正")],side:r.p[a94.names.indexOf("截空傍")]}));
 req(pos.length===60&&pos.every(r=>r.positive%2===r.g%2&&r.side%2!==r.g%2),"roles");
 const roles={positive:compare("截空",pos.map(r=>r.positive)),side:compare("截空",pos.map(r=>r.side)),union:compare("截空",pos.flatMap(r=>[r.positive,r.side])),positiveSideSameGrade:pos.filter(r=>raw("截空",r.positive)===raw("截空",r.side)).length,rows:pos.length,swappedRoleRejected:pos.length*2};
 const comparisons={sky:compare("天空",sky),redCandidate:compare("红惊",red),robNatalCandidate:compare("劫煞",rob),robFlowCandidate:compare("劫煞",qian),jieMonth:compare("解神",month),jieNatalYear:compare("解神",year),jieFlowYear:compare("解神",flow),jieFamily:compare("解神",year.concat(month,flow))};
 req(Object.values(comparisons).every(x=>x.missing.length===0)&&roles.union.missing.length===0,"missing");
 const gate=(q)=>{
  if(!Number.isInteger(q.site)||!N.includes(q.site))return "UNKNOWN_OR_INVALID_SITE";
  if(q.kind==="raw"){if(q.source!=="upper"||raw(q.name,q.site)==null)return "UNSUPPORTED";return raw(q.name,q.site)==="·"?"UNSPECIFIED":"RAW_LABEL";}
  if(q.name==="天空"){if(q.layer!=="NATAL"||!N.includes(q.b))return "SCOPE_OR_INPUT_UNKNOWN";return sky[q.b]===q.site?"CONDITIONAL_LABEL":"PLACEMENT_CONFLICT";}
  if(q.name==="年解"||q.name==="月解"){
   if(q.name==="月解"&&(q.layer!=="NATAL"||!Number.isInteger(q.m)||q.m<1||q.m>12))return "SCOPE_OR_INPUT_UNKNOWN";
   if(q.name==="年解"&&(!["NATAL","YEAR"].includes(q.layer)||!N.includes(q.b)))return "SCOPE_OR_INPUT_UNKNOWN";
   const s=q.name==="月解"?month[q.m-1]:flow[q.b];return s===q.site?"GENERIC_FAMILY_LABEL_ONLY":"PLACEMENT_CONFLICT";
  }
  if(q.name==="红鸾"||q.name==="劫杀"||q.name==="劫煞")return "IDENTITY_OR_SCOPE_UNRESOLVED";
  if(q.name==="截空"){
   const x=pos.find(r=>r.g===q.g&&r.b===q.b);if(q.layer!=="NATAL"||!x||!["正","傍"].includes(q.role))return "SCOPE_OR_INPUT_UNKNOWN";
   if(x[q.role==="正"?"positive":"side"]!==q.site)return "ROLE_OR_PLACEMENT_CONFLICT";
   return "GENERIC_ROLE_LABEL_ONLY";
  }
  return "UNSUPPORTED";
 };
 let checks={};const test=(key,q,want)=>{let got=gate(q);req(got===want,key+":"+got);checks[key]=(checks[key]||0)+1};
 for(const b of N){
  test("sky",{name:"天空",layer:"NATAL",b,site:sky[b]},"CONDITIONAL_LABEL");
  test("sky_shift",{name:"天空",layer:"NATAL",b,site:mod(sky[b]+1)},"PLACEMENT_CONFLICT");
  test("sky_missing",{name:"天空",layer:"NATAL",site:sky[b]},"SCOPE_OR_INPUT_UNKNOWN");
  test("sky_wrong_layer",{name:"天空",layer:"YEAR",b,site:sky[b]},"SCOPE_OR_INPUT_UNKNOWN");
  for(const layer of ["NATAL","YEAR"]){test("jie_family",{name:"年解",layer,b,site:flow[b]},"GENERIC_FAMILY_LABEL_ONLY");test("jie_shift",{name:"年解",layer,b,site:mod(flow[b]+1)},"PLACEMENT_CONFLICT")}
  test("jie_family",{name:"月解",layer:"NATAL",m:b+1,site:month[b]},"GENERIC_FAMILY_LABEL_ONLY");
  test("jie_shift",{name:"月解",layer:"NATAL",m:b+1,site:mod(month[b]+1)},"PLACEMENT_CONFLICT");
  test("jie_wrong_layer",{name:"月解",layer:"YEAR",m:b+1,site:month[b]},"SCOPE_OR_INPUT_UNKNOWN");
  test("red_alias_block",{name:"红鸾",layer:"NATAL",b,site:red[b]},"IDENTITY_OR_SCOPE_UNRESOLVED");
  test("rob_alias_block",{name:"劫杀",layer:"NATAL",b,site:rob[b]},"IDENTITY_OR_SCOPE_UNRESOLVED");
  test("rob_alias_block",{name:"劫煞",layer:"YEAR",b,site:qian[b]},"IDENTITY_OR_SCOPE_UNRESOLVED");
  test("red_raw",{kind:"raw",source:"upper",name:"红惊",site:b},"RAW_LABEL");
  test("rob_raw",{kind:"raw",source:"upper",name:"劫煞",site:b},known("劫煞").includes(b)?"RAW_LABEL":"UNSPECIFIED");
 }
 for(const r of pos)for(const role of ["正","傍"]){const q={name:"截空",layer:"NATAL",g:r.g,b:r.b,role,site:r[role==="正"?"positive":"side"]};test("cut_generic",q,"GENERIC_ROLE_LABEL_ONLY");test("cut_role_swap",{...q,role:role==="正"?"傍":"正"},"ROLE_OR_PLACEMENT_CONFLICT");test("cut_missing_role",{...q,role:null},"SCOPE_OR_INPUT_UNKNOWN")}
 req(p.legalCounts.reachable===332&&p.legalCounts.missingReachable===0&&redOpp.every(r=>r.same),"base");
 return {experiment:f.experiment,input_commit:f.input_commit,sky:{rows:N.map(b=>({b,site:sky[b],grade:raw("天空",sky[b])})),sourceExample:{b:"午",site:"未"}},comparisons,red:{opposite_grade_match:redOpp.filter(r=>r.same).length,n:12,rows:redOpp,shift_contrast:redShift,decision:"candidate alias only; raw header retained"},rob:{same_branch:nSame(rob,qian),n:12,independent_branch_same:sameCross(rob,qian),independent_branch_n:144,decision:"same placement on same given branch; distinct source layer, table identity unresolved"},jie:{same_branch:nSame(year,flow),n:12,independent_branch_same:sameCross(year,flow),independent_branch_n:144,monthReachable:uniq(month),familyReachable:uniq(year.concat(month,flow)),decision:"family coverage supported, individual subtype grade not separately stated"},roles,coverage:{E102_conditional:332,plus_exact_sky:344,plus_family_union:350,plus_unresolved_candidate_red_rob:366,note:"scenario counts by source table cells; final 16 are unresolved alias/scope not accepted"},checks,limits:["Only source-conditioned structural/lookup tests; no actual calendar or production engine.","Generic family/role raw grade does not authorize individual semantic grade; candidate aliases not promoted.","No independent second transcription or semantic validation; no training, fitting, S8 or Lean."]};
 function nSame(x,y){return x.filter((a,i)=>a===y[i]).length}
}
const out=run(f,...["E102_fixture.json","E102.json","E092.json","E093.json","E094.json","E096.json","E099.json"].map(checked));
if(process.argv.includes("--check")){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(read("E103.json"))))throw Error("E103 mismatch");console.log("E103 OK")}else console.log(JSON.stringify(out,null,2));
