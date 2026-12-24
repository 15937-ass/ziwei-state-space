import fs from 'node:fs';
function run(f,fx){
 const R=Array.from({length:12},(_,i)=>i),B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x%12+12)%12,key=JSON.stringify,eq=(a,b)=>key(a)===key(b),sort=a=>[...a].sort(),U=a=>[...new Set(a)].sort((a,b)=>a-b),same=(a,b)=>eq(sort(a),sort(b));
 const C=R.map(z=>R.map(p=>f.offsets.flatMap((o,i)=>mod((i<6?z:4-z)+o)===p?[f.stars[i]]:[]).sort()));
 const T=R.map(()=>R.map(()=>[]));for(const l of f.csv.split("\n")){const [id,name]=l.split(",");for(const s of f.idx[id])T[B.indexOf(s[0])][B.indexOf(s[1])]=name.replace("独坐","").match(/../gu).sort()}
 if(!eq(C,T))throw Error("table");
 const S=R.flatMap(z=>R.flatMap(n=>R.flatMap(d=>R.map(y=>[z,n,d,y]))));
 const ok=(x,a,table)=> (a.p===null||a.p===x[a.layer])&&(a.stars===null||same(a.stars,table[x[0]][x[a.layer]]));
 function solve(a){return R.flatMap(z=>{const g=[1,2,3].map(l=>R.filter(p=>a.filter(v=>v.layer===l).every(v=>(v.p===null||v.p===p)&&(v.stars===null||same(v.stars,C[z][p])))));return g[0].flatMap(n=>g[1].flatMap(d=>g[2].map(y=>[z,n,d,y])))})}
 const proj=x=>[0,1,2,3].map(i=>U(x.map(v=>v[i]))),role=x=>[2,3].map(i=>U(x.map(v=>mod(v[i]-v[1]))));
 const rows=[],stats={tests:0,agree:0,duplicate:0,duplicateUnchanged:0,swapped:0,swappedLegal:0,swappedAnchoredConflict:0,wrongLayerSources:0,omissions:0,omissionExpands:0,partialFields:0,partialExpands:0};
 const ev=(c,name,a,orig=null)=>{const s=solve(a),r=S.filter(x=>a.every(v=>ok(x,v,T)));stats.tests++;if(!eq(s,r))throw Error("candidate "+c+" "+name);stats.agree++;const o={name,n:s.length,roots:proj(s),relativeRolesAtNatal:role(s),example:s[0]??null};if(orig!==null)o.same=eq(s,orig);return {o,s}};
 for(const c of fx.cases)for(const scope of c.scope==="D_or_Y"?[2,3]:[3]){
  const a=[{...c.n,layer:1,source:"n"},...(c.d?[{...c.d,layer:2,source:"d"}]:[]),{...c.t,layer:scope,source:"t"}];
  const full=ev(c.id,"full",a),r={id:c.id,scope,observations:a,full:full.o,variants:[],minimalSupports:{}};
  const targets=[["z",x=>x[0]],["n",x=>x[1]],["d",x=>x[2]],["y",x=>x[3]],["dRole",x=>mod(x[2]-x[1])],["yRole",x=>mod(x[3]-x[1])]];
  const subsets=[];for(let mask=0;mask<1<<a.length;mask++){const b=a.filter((_,i)=>mask>>i&1),v=ev(c.id,"subset-"+mask,b);subsets.push({mask,b,s:v.s});}
  for(const [field,fn] of targets){const values=U(full.s.map(fn));if(values.length!==1){r.minimalSupports[field]=null;continue}const good=subsets.filter(v=>v.s.length&&eq(U(v.s.map(fn)),values));r.minimalSupports[field]={value:values[0],supports:good.filter(v=>!good.some(w=>w.mask!==v.mask&&(w.mask&v.mask)===w.mask)).map(v=>v.b.map(x=>x.source))}}
  for(const v of a){const b=a.filter(x=>x.source!==v.source),w=ev(c.id,"omit-"+v.source,b,full.s);stats.omissions++;stats.omissionExpands+=Number(w.s.length>full.s.length);r.variants.push(w.o);
   for(const field of ["p","stars"])if(v[field]!==null){const w=ev(c.id,"mask-"+v.source+"-"+field,a.map(x=>x.source===v.source?{...x,[field]:null}:x),full.s);stats.partialFields++;stats.partialExpands+=Number(w.s.length>full.s.length);r.variants.push(w.o);}
   const dup=ev(c.id,"copy-"+v.source,[...a,{...v}],full.s);stats.duplicate++;stats.duplicateUnchanged+=Number(dup.o.same);r.variants.push({...dup.o,rawRecords:a.length+1,uniqueSources:a.length});
  }
  if(c.d){const swapped=a.map(v=>v.layer===2?{...v,layer:3}:v.layer===3?{...v,layer:2}:v);
   const sw=ev(c.id,"swap-D-Y-without-source-anchor",swapped,full.s);stats.swapped++;stats.swappedLegal+=Number(sw.s.length>0);
   const anchored=ev(c.id,"swap-D-Y-with-source-anchor",[...a,...swapped.filter(v=>v.layer!==1)],full.s);stats.swappedAnchoredConflict+=Number(!anchored.s.length);
   const mismatch=swapped.filter(v=>a.find(w=>w.source===v.source).layer!==v.layer).map(v=>v.source);stats.wrongLayerSources+=mismatch.length;r.variants.push(sw.o,{...anchored.o,sourceLayerMismatch:mismatch});
  }
  rows.push(r);
 }
 const pairs=[];
 for(const scope of [2,3]){const a=rows.find(r=>r.id==="I-A"&&r.scope===scope),b=rows.find(r=>r.id==="I-B-reading"&&r.scope===scope);pairs.push({kind:"I",scope,originalDiff:!eq(a.full.roots[1],b.full.roots[1]),targetSame:eq(a.full.roots[scope],b.full.roots[scope]),anchorSame:eq(a.full.roots[0],b.full.roots[0]),withoutNatalSame:eq(a.variants.find(x=>x.name==="omit-n").roots,b.variants.find(x=>x.name==="omit-n").roots)});}
 const a=rows.find(r=>r.id==="II-A-reading"),b=rows.find(r=>r.id==="II-B");pairs.push({kind:"II",sameNatal:eq(a.full.roots[1],b.full.roots[1]),sameYear:eq(a.full.roots[3],b.full.roots[3]),differentDecade:!eq(a.full.roots[2],b.full.roots[2]),anchorSame:eq(a.full.roots[0],b.full.roots[0]),withoutDecadeSame:eq(a.variants.find(x=>x.name==="omit-d").roots,b.variants.find(x=>x.name==="omit-d").roots),yearOnlySame:eq(a.variants.find(x=>x.name==="omit-d").roots[3],b.variants.find(x=>x.name==="omit-d").roots[3])});
 return {experiment:"E115",input_commit:fx.input_commit,stats,pairs,rows};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const r=run(read('./E112_fixture.json'),read('./E115_fixture.json'));
if(process.argv.includes('--check')){if(JSON.stringify(r)!==JSON.stringify(read('./E115.json')))throw Error('result mismatch');console.log('E115 OK')}else console.log(JSON.stringify(r,null,2));
