// E048: independent geometry; does not import the production Python resolver.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const gitBlob=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
function run(csv,src,prior){
 const B=[..."子丑寅卯辰巳午未申酉戌亥"], roles=["命宫","兄弟宫","夫妻宫","子女宫","财帛宫","疾厄宫","迁移宫","交友宫","事业宫","田宅宫","福德宫","父母宫"];
 const mod=x=>(x%12+12)%12, eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), req=(a,msg)=>{if(!a)throw Error(msg)};
 const ids=roles.map((_,i)=>"P"+String(i+1).padStart(2,"0"));
 const rows=csv.trim().split(/\r?\n/).slice(1).map(line=>{const [id,name,alias,opp,t1,t2]=line.split(",");return {id,name,alias,opp:roles.indexOf(opp),tri:[roles.indexOf(t1),roles.indexOf(t2)].sort((a,b)=>a-b)}});
 req(rows.length===12&&rows.every((r,i)=>r.id===ids[i]&&r.name===roles[i]&&r.opp>=0&&r.tri.every(t=>t>=0)),"ontology mapping");
 const markers=["triad_palace_ids=tuple(sorted((triad_1_id, triad_2_id)))","if branch in branches:","if not branch:","if len(raw_palaces) != 12:","stars = palace.raw.get(field, [])","_STAR_FIELDS = (\"major_stars\", \"minor_stars\", \"adjective_stars\")","if source == target:","if target == entry.opposite_palace_id:","if target in entry.triad_palace_ids:"];
 req(markers.every(s=>src.includes(s)),"source contract changed");
 const role=(m,p)=>mod(m-p), site=(m,r)=>mod(m-r);
 const geo=(p,q)=>{const d=mod(q-p);return d===0?"SELF":d===6?"OPPOSITE":d===4||d===8?"TRIAD":null};
 const ont=(r,t)=>r===t?"SELF":rows[r].opp===t?"OPPOSITE":rows[r].tri.includes(t)?"TRIAD":null;
 const totals={role_roundtrip:0,opposite:0,triad_set:0,four_set:0,ordered_triad_aligned:0,ordered_triad_reversed:0,neighbors:0,pair_relation:0};
 const relationCounts={SELF:0,OPPOSITE:0,TRIAD:0,NONE:0}, views=[];
 for(let m=0;m<12;m++){
   for(let p=0;p<12;p++){
     const r=role(m,p);req(site(m,r)===p&&role(m,site(m,p))===p,"roundtrip");totals.role_roundtrip++;
     const o=site(m,rows[r].opp),t=rows[r].tri.map(x=>site(m,x)),expected=[mod(p+4),mod(p+8)];
     req(o===mod(p+6),"opposite");totals.opposite++;
     req(eq(t.slice().sort((a,b)=>a-b),expected.slice().sort((a,b)=>a-b)),"triad set");totals.triad_set++;
     req(new Set([p,o,...t]).size===4,"four set");totals.four_set++;
     if(eq(t,expected))totals.ordered_triad_aligned++;else{req(eq(t,expected.slice().reverse()),"triad order");totals.ordered_triad_reversed++;}
     req(site(m,mod(r-1))===mod(p+1)&&site(m,mod(r+1))===mod(p-1),"neighbors");totals.neighbors++;
     for(let q=0;q<12;q++){const a=geo(p,q),b=ont(r,role(m,q));req(a===b,"pair relation");totals.pair_relation++;relationCounts[a??"NONE"]++;}
     views.push({origin:B[m],site:B[p],role:ids[r],opposite:B[o],ontology_sorted_triad:t.map(x=>B[x]),directional_triad:expected.map(x=>B[x]),neighbors_plus_minus:[B[mod(p+1)],B[mod(p-1)]]});
   }
 }
 // Deliberately separate resolver's visible branch guards from actual execution.
 // This surrogate checks only nonempty and unique labels; it is not the product resolver.
 const branchGuard=a=>a.length===12&&a.every(x=>typeof x==="string"&&x.trim()!=="")&&new Set(a).size===12;
 const exactMap=(a,m)=>a.every((p,r)=>p===B[site(m,r)]);
 const geomMap=a=>a.every((p,r)=>B.includes(p)&&a.every((q,t)=>B.includes(q)&&geo(B.indexOf(p),B.indexOf(q))===ont(r,t)));
 const inferredMap=a=>B.includes(a[0])&&exactMap(a,B.indexOf(a[0]));
 const mutation={swap:{n:0,guard_accept:0,geometry_accept:0,exact_accept:0,inferred_accept:0,relation_blind_examples:[]},reverse:{n:0,guard_accept:0,geometry_accept:0,exact_accept:0,inferred_accept:0},rotate:{n:0,guard_accept:0,geometry_accept:0,exact_accept:0,inferred_accept:0},invalidBranch:{n:0,guard_accept:0,geometry_accept:0,exact_accept:0,inferred_accept:0},duplicateBranch:{n:0,guard_accept:0,geometry_accept:0,exact_accept:0,inferred_accept:0}};
 function assess(type,a,m,detail){const x=mutation[type];x.n++;if(branchGuard(a))x.guard_accept++;if(geomMap(a)){x.geometry_accept++;if(type==="swap"&&x.relation_blind_examples.length<4)x.relation_blind_examples.push({origin:B[m],detail,map:a});}if(exactMap(a,m))x.exact_accept++;if(inferredMap(a))x.inferred_accept++;}
 for(let m=0;m<12;m++){
   const a=roles.map((_,r)=>B[site(m,r)]);req(branchGuard(a)&&geomMap(a)&&exactMap(a,m)&&inferredMap(a),"clean");
   for(let r=0;r<12;r++)for(let t=r+1;t<12;t++){const b=a.slice();[b[r],b[t]]=[b[t],b[r]];assess("swap",b,m,[ids[r],ids[t]]);}
   assess("reverse",roles.map((_,r)=>B[mod(m+r)]),m);
   for(let k=1;k<12;k++)assess("rotate",a.map(p=>B[mod(B.indexOf(p)+k)]),m,k);
   const b=a.slice();b[1]="INVALID";assess("invalidBranch",b,m);
   const c=a.slice();c[1]=c[0];assess("duplicateBranch",c,m);
 }
 // Geometry checks for E047 slots; an illustrative read-only opposite reference, NOT a traditional borrowing rule.
 req(prior.slots.length===144&&prior.empty_slots===24,"E047 input");
 const index=new Map(prior.slots.map(x=>[x.z+x.p,x]));
 const emptyCases=[];
 const native=x=>!Object.hasOwn(x,"major_stars")?"UNKNOWN":!Array.isArray(x.major_stars)?"INVALID":x.major_stars.length===0?"EMPTY":"PRESENT";
 const project=(local,opposite)=>({nativeStatus:native(local),nativeStars:native(local)==="EMPTY"||native(local)==="PRESENT"?local.major_stars.slice():null,oppositeReference:native(local)==="EMPTY"&&native(opposite)==="PRESENT"?{source:opposite.site,stars:opposite.major_stars.slice()}:null});
 let emptyWithOpposite=0,emptyWithEmptyOpposite=0,unchanged=0,unknownPreserved=0,missingOppositePreserved=0,presentNotBorrowed=0;
 const stars=x=>x.g?x.g.split("+"):[];
 for(const x of prior.slots){
   const y=index.get(x.z+B[mod(B.indexOf(x.p)+6)]);req(y,"missing opposite");
   const local={site:x.p,major_stars:stars(x)},opposite={site:y.p,major_stars:stars(y)};
   const before=JSON.stringify(local),v=project(local,opposite);
   req(JSON.stringify(local)===before&&eq(v.nativeStars,local.major_stars),"native overwritten");unchanged++;
   const u=project({site:x.p},opposite);req(u.nativeStatus==="UNKNOWN"&&u.nativeStars===null&&u.oppositeReference===null,"unknown collapsed");unknownPreserved++;
   if(x.g===""){
     if(y.g){emptyWithOpposite++;req(eq(v.oppositeReference.stars,opposite.major_stars)&&v.oppositeReference.source===y.p,"reference");}
     else{emptyWithEmptyOpposite++;req(v.oppositeReference===null,"empty opposite");}
     const w=project(local,{site:y.p});req(w.nativeStatus==="EMPTY"&&w.nativeStars.length===0&&w.oppositeReference===null,"unknown opposite");missingOppositePreserved++;
     emptyCases.push({anchor:x.z,site:x.p,opposite:y.p,oppositeStars:stars(y),nativeStatus:v.nativeStatus});
   }else{req(v.oppositeReference===null,"present borrowed");presentNotBorrowed++;}
 }
 return {experiment:"E048",input_commit:"85f8b1f3417aa83779b86a4dd8f17470b50551f5",ontology_blob:"31cca6ceda62a5ed73a4ff096a32c3ba7cdbfa2b",resolver_blob:"c2f0458eb0aaa7e0e98e14b5a4a9267db39034cf",E047_blob:"b94b27ab48dbee697d176c508e3445142670520a",scope:"abstract geometry; resolver static inspection and branch-guard surrogate only",origins:12,centers_per_origin:12,excluded:0,totals,relationCounts,mutation,empty_reference:{n:24,emptyWithOpposite,emptyWithEmptyOpposite,unchanged,unknownPreserved,missingOppositePreserved,presentNotBorrowed,cases:emptyCases},views};
}
const csv=read("../../knowledge/wp05/palace_ontology_v0.1.csv"),src=read("../../src/product/palace_structure.py"),prior=read("./E047.json");
if(gitBlob(csv)!=="31cca6ceda62a5ed73a4ff096a32c3ba7cdbfa2b"||gitBlob(src)!=="c2f0458eb0aaa7e0e98e14b5a4a9267db39034cf"||gitBlob(prior)!=="b94b27ab48dbee697d176c508e3445142670520a")throw Error("frozen input mismatch");
const out=run(csv,src,JSON.parse(prior));
if(process.argv.includes("--check")){if(JSON.stringify(out)!==JSON.stringify(JSON.parse(read("./E048.json"))))throw Error("E048 mismatch");console.log("E048 OK")}else console.log(JSON.stringify(out,null,2));
