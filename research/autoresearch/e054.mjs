// E054 finite source-constrained geometry, not production chart.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E054_fixture.json',import.meta.url),'utf8'));
const run=function(f){
 const mod=x=>(x%12+12)%12,B=f.branches,names=f.rules.map(x=>x[0]),N=Array.from({length:12},(_,i)=>i),req=(q,m)=>{if(!q)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const valid=(k,v)=>Number.isInteger(v)&&(k==="d"?v>=1&&v<=30:v>=0&&v<12);
 function place(x){
 if(Object.keys(f.fields).some(k=>Object.hasOwn(x,k)&&!valid(k,x[k])))return {status:"invalid_input",stars:[]};
 return {status:"ok",stars:f.rules.map(([name,deps,a,s])=>{
 if(!deps.every(k=>valid(k,x[k])))return null;
 let p=a+s*x[deps[0]];
 if(name==="三台")p+=x.d-1;
 if(name==="八座")p-=x.d-1;
 if(name==="恩光"||name==="天贵")p+=x.d-2;
 return mod(p);
 })};
 }
 function walk(a,n,dir=1){for(let i=0;i<n;i++)a=mod(a+dir);return a}
 function oracle({b,m,h,d}){let l=walk(4,m),r=walk(10,m,-1),c=walk(10,h,-1),q=walk(4,h),red=walk(3,b,-1);return [walk(6,b,-1),walk(6,b),red,walk(red,6),walk(1,m),walk(9,m),walk(q,2),walk(q,2,-1),walk(l,d-1),walk(r,d-1,-1),walk(walk(c,d-1),1,-1),walk(walk(q,d-1),1,-1)]}
 const controls={n:0,oracle_matches:0,dependency_tests:0,unknown_fields:0,known_fields:0,missing_mismatch:0,invalid_input:0},rows=[];
 for(const b of N)for(const m of N)for(const h of N)for(let d=1;d<=30;d++){
 const x={b,m,h,d},v=place(x).stars;controls.n++;if(eq(v,oracle(x)))controls.oracle_matches++;
 req(mod(v[0]+v[1])===0&&mod(v[2]-v[0])===9&&mod(v[3]-v[2])===6&&mod(v[5]-v[4])===8&&mod(v[6]-v[7])===4&&mod(v[8]+v[9])===2,"identities");
 for(const k of Object.keys(f.fields)){const y={...x};delete y[k];const vv=place(y).stars;controls.dependency_tests++;f.rules.forEach((r,i)=>{const exp=r[1].includes(k)?null:v[i];if(exp===null)controls.unknown_fields++;else controls.known_fields++;if(vv[i]!==exp)controls.missing_mismatch++})}
 rows.push({x,v});}
 for(const k of Object.keys(f.fields))for(const bad of [k==="d"?0:-1,k==="d"?31:12,1.5,"1",null]){req(place({[k]:bad}).status==="invalid_input","bad accepted");controls.invalid_input++}
 const targets={year_branch:x=>x.b,month:x=>x.m,hour:x=>x.h,day_residue:x=>(x.d-1)%12,exact_day:x=>x.d,all_inputs:x=>[x.b,x.m,x.h,x.d].join(",")};
 const enc={year4:[0,1,2,3],month2:[4,5],hour2:[6,7],day4:[8,9,10,11],all:names.map((_,i)=>i),minimal:[2,4,6,8],no_day:[0,1,2,3,4,5,6,7]};
 function stats(ix){const g=new Map();for(const r of rows){const k=ix.map(i=>r.v[i]).join(",");if(!g.has(k))g.set(k,[]);g.get(k).push(r.x)}const unique={},max={},hist={};for(const [t,fn] of Object.entries(targets)){let u=0,c=0;for(const a of g.values()){let counts=new Map();for(const x of a){let k=fn(x);counts.set(k,(counts.get(k)||0)+1)}if(counts.size===1)u+=a.length;c+=Math.max(...counts.values())}unique[t]=u;max[t]=c}for(const a of g.values())hist[a.length]=(hist[a.length]||0)+1;return {stars:ix.map(i=>names[i]),keys:g.size,unique,max_exact:max,candidate_hist:hist}}
 const encoding=Object.fromEntries(Object.entries(enc).map(([k,v])=>[k,stats(v)]));
 const key=v=>v.join(","),patterns=new Map();for(const r of rows){const k=key(r.v);if(!patterns.has(k))patterns.set(k,r)}
 const invalidByStar=names.map((star,i)=>{let conflicts=0;for(const r of patterns.values()){let v=[...r.v];v[i]=mod(v[i]+1);if(!patterns.has(key(v)))conflicts++}return {star,n:patterns.size,conflicts}});
 const alias={n:12,reverse_year_changes:N.filter(b=>b!==mod(-b)).length,reverse_year_valid:N.filter(b=>patterns.has(key(place({b:mod(-b),m:0,h:0,d:1}).stars))).length};
 const dayExample=[1,13,25].map(d=>({d,stars:Object.fromEntries(names.map((s,i)=>[s,B[place({b:0,m:0,h:0,d}).stars[i]]]))}));
 const recoverGivenParent={n:0,day_residue_unique:0,exact_day_unique:0};for(const m of N)for(const h of N)for(let d=1;d<=30;d++){const r=place({b:0,m,h,d}).stars.slice(8);const ds=Array.from({length:30},(_,i)=>i+1).filter(dd=>eq(place({b:0,m,h,d:dd}).stars.slice(8),r));recoverGivenParent.n++;recoverGivenParent.day_residue_unique+=Number(new Set(ds.map(x=>(x-1)%12)).size===1);recoverGivenParent.exact_day_unique+=Number(ds.length===1)}
 const yearJoin={n:8640,prior_patterns:2880,after_patterns:60*144,scope:"E050 full vector identifies stem, month, hour and branch mod4; red bird identifies exact branch; partition intersection, not engine diff"};
 req(controls.n===51840&&controls.oracle_matches===controls.n&&controls.missing_mismatch===0&&encoding.all.keys===20736&&encoding.minimal.keys===encoding.all.keys&&encoding.all.unique.exact_day===0&&encoding.all.unique.day_residue===51840&&invalidByStar.every(x=>x.conflicts===x.n)&&recoverGivenParent.exact_day_unique===0,"main assertions");
 req(place({b:2}).stars[0]===4&&place({b:2}).stars[1]===8&&place({b:5}).stars[2]===10&&place({b:5}).stars[3]===4&&place({h:3}).stars[6]===9&&place({h:3}).stars[7]===5,"source examples");
 return {experiment:f.experiment,input_commit:f.input_commit,controls,encoding,invalidByStar,alias,dayExample,recoverGivenParent,yearJoin,lean_status:"not_run"};
};
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E054.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E054 mismatch');console.log('E054 OK');}else console.log(JSON.stringify(result,null,2));
