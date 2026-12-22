import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E053_fixture.json',import.meta.url),'utf8'));
const run=function(f){
const assert=(x,m)=>{if(!x)throw Error(m)},mod=x=>(x%12+12)%12,s=f.stars,b=f.branches,A=f.raw_primary,B=f.raw_secondary;
assert(A.length===14&&A.every(x=>x.length===12)&&B.length===12&&B.every(x=>x.length===14),"table shapes");
const rows=s.flatMap((star,i)=>b.map((branch,j)=>({star,branch,grade:A[i][j],i,j})));
const counts={},diff=[],special=[],half=[],byStar={};
for(const r of rows){counts[r.grade]=(counts[r.grade]||0)+1;if(r.grade!==B[r.j][13-r.i])diff.push({star:r.star,branch:r.branch,primary:r.grade,secondary:B[r.j][13-r.i]});if(r.grade==="地")special.push({star:r.star,branch:r.branch});if(r.j<6){const other=A[r.i][r.j+6];half.push({star:r.star,sites:r.branch+b[r.j+6],grades:[r.grade,other],same:r.grade===other});}}
const cap=(data,key,target)=>{let groups=new Map();for(const r of data){const k=JSON.stringify(key(r)),t=JSON.stringify(target(r));if(!groups.has(k))groups.set(k,new Map());const v=groups.get(k);v.set(t,(v.get(t)||0)+1)}const v=[...groups.values()];return {n:data.length,keys:v.length,ambiguous_keys:v.filter(x=>x.size>1).length,unique_inputs:v.filter(x=>x.size===1).reduce((n,x)=>n+[...x.values()].reduce((a,b)=>a+b,0),0),max_exact:v.reduce((n,x)=>n+Math.max(...x.values()),0)}};
for(const star of s){const rr=half.filter(r=>r.star===star);byStar[star]=rr.filter(r=>r.same).length}
const shift={};for(const k of [1,2,6])shift[k]={n:168,detected:rows.filter(r=>r.grade!==A[r.i][mod(r.j+k)]).length};
const lookup=(star,branch,version)=>{if(version!=="primary")return {status:"unknown_version"};if(star!=null&&!s.includes(star)||branch!=null&&!b.includes(branch))return {status:"invalid_input"};const vals=[...new Set(rows.filter(r=>(star==null||r.star===star)&&(branch==null||r.branch===branch)).map(r=>r.grade))].sort();return {status:vals.length===1?"determined":"ambiguous",values:vals}};
const missing={star_missing:rows.filter(r=>lookup(null,r.branch,"primary").status==="ambiguous").length,branch_missing:rows.filter(r=>lookup(r.star,null,"primary").status==="ambiguous").length,version_missing:rows.filter(r=>lookup(r.star,r.branch,null).status==="unknown_version").length,exact:rows.filter(r=>lookup(r.star,r.branch,"primary").values[0]===r.grade).length,invalid_examples:[lookup("不存在","子","primary"),lookup("紫微","不存在","primary")]};
const layout=z=>{const cells=Array.from({length:12},()=>[]);s.forEach((star,i)=>cells[mod(i<6?z+f.geometry.zi_offsets[i]:f.geometry.fu_anchor_constant-z+f.geometry.fu_offsets[i-6])].push(i));return cells};
const charts=Array.from({length:12},(_,z)=>layout(z)),cells=charts.flatMap((c,z)=>c.map((ids,p)=>({z,p,ids,grades:ids.map(i=>A[i][p])})));
const pairs=cells.filter(r=>r.z<6&&r.ids.length).map(r=>{const t=cells[(r.z+6)*12+mod(r.p+6)];assert(JSON.stringify(r.ids)===JSON.stringify(t.ids),"half turn layout");return {zi:b[r.z],site:b[r.p],opposite:b[t.p],stars:r.ids.map(i=>s[i]),grades:r.grades,opposite_grades:t.grades,same:JSON.stringify(r.grades)===JSON.stringify(t.grades)}});
const occupied=cells.filter(r=>r.ids.length);
const encoding={star_only:cap(rows,r=>r.star,r=>r.grade),star_branch_mod6:cap(rows,r=>[r.star,r.j%6],r=>r.grade),star_branch:cap(rows,r=>[r.star,r.branch],r=>r.grade),system_half:cap(occupied,r=>[r.z%6,r.p%6,r.ids],r=>r.grades),system_with_absolute:cap(occupied,r=>[r.z%6,r.p,r.ids],r=>r.grades),grade_to_location:cap(rows,r=>[r.star,r.grade],r=>r.branch)};
const result={experiment:f.experiment,input_commit:f.input_commit,table:{cells:rows.length,matches:rows.length-diff.length,conflicts:diff,counts,special,missing_cells:0},half_turn:{n:half.length,same:half.filter(r=>r.same).length,changed:half.filter(r=>!r.same).length,by_star_same:byStar,records:half},system_half_turn:{n:pairs.length,same:pairs.filter(r=>r.same).length,changed:pairs.filter(r=>!r.same).length,records:pairs},encoding,shift,missing,lean_status:"not_run"};
assert(rows.length===168&&diff.length===0&&half.length===84&&result.half_turn.same===41&&pairs.length===60&&occupied.length===120&&missing.exact===168&&missing.star_missing===168&&missing.branch_missing===168&&missing.version_missing===168,"checks");
return result;
};
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E053.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E053 mismatch');console.log('E053 OK');}else console.log(JSON.stringify(result,null,2));
