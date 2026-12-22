// E065 bounded conditional coverage, not prediction.
import fs from 'node:fs';
import crypto from 'node:crypto';
function run(prev,hua,grade,career,edges){
 const B=grade.branches,mod=x=>(x%12+12)%12,req=(x,m)=>{if(!x)throw Error(m)};
 const Y=Array.from({length:60},(_,i)=>[i%10,i%12]),N=Array.from({length:12},(_,i)=>i),lu=[2,3,5,6,5,6,8,9,11,0];
 const focus=prev.geometry.focus;req(focus.length===24,"focus");
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,mod(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const aux=(m,t,g,b)=>({"左辅":mod(4+m),"右弼":mod(10-m),"文昌":mod(10-t),"文曲":mod(4+t),"地空":mod(11-t),"地劫":mod(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":mod(lu[g]+1),"陀罗":mod(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":mod([2,3,1,9][b%4]+t),"铃星":mod([10,10,3,10][b%4]+t)});
 const four=(p,q)=>[0,4,8,6].includes(mod(q-p));
 const pairs=[["文昌","文曲"],["左辅","右弼"],["地空","地劫"]];
 const tri=(p,positions,names)=>names.filter(s=>four(p,positions[s])).length;
 const two=(a,b)=>a===true||b===true?true:a===false&&b===false?false:null;
 const both=(a,b)=>a===false||b===false?false:a===true&&b===true?true:null;
 const key=v=>v===null?"unknown":String(v);
 const stats={};const bump=(obj,k,n=1)=>{obj[k]=(obj[k]||0)+n};
 const getGrade=(s,p)=>grade.raw_primary[grade.stars.indexOf(s)][p];
 const witness={}, byFocus=[], hourCoupling={};
 for(const f of focus){
  const z=B.indexOf(f.z),p=B.indexOf(f.p),c=chart(z),ming=mod(p+8);
  req(c[f.s]===p&&B[ming]===f.natal_m,"geometry mismatch");
  const s=f.s,gd=getGrade(s,p),fam=s+"/"+f.family+"/"+f.relation;
  const R={star:s,z:f.z,p:f.p,family:f.family,relation:f.relation,grade:gd,n:0,relaxed_n:0,relaxed_pair_states:{},constrained_pair_states:{},constrained_colocation_states:{},aux_patterns:{},partial_gates:{},stem_support:{},sun_opposite_contrast:{}};
  for(const t of N)for(const m of N){
   const x=aux(m,t,0,0),a=pairs.map(q=>tri(p,x,q)), k=a.join(",");
   bump(R.relaxed_pair_states,k);R.relaxed_n++;
   if(mod(m+2-t)!==ming)continue;
   bump(R.constrained_pair_states,k);bump(R.constrained_colocation_states,pairs.map(q=>q.filter(n=>x[n]===p).length).join(","));
   const classKey=s+"/"+f.p;hourCoupling[classKey]??={byChangQu:{},byFuBi:{}};
   for(const [name,i,j] of [["byChangQu",0,2],["byFuBi",1,2]]){const h=hourCoupling[classKey][name];h[a[i]]??=[];if(!h[a[i]].includes(a[j]))h[a[i]].push(a[j])}
   for(const [g,b] of Y){
    R.n++;const positions={...c,...aux(m,t,g,b)},table=hua.rows[g],trans=Object.fromEntries(table.map((name,i)=>[name,hua.kinds[i]]));
    const gradeMoon=getGrade("太阴",c["太阴"]),gradeSun=getGrade("太阳",c["太阳"]);
    const six=["擎羊","陀罗","火星","铃星","地空","地劫"];
    const allSix=tri(p,positions,six),fullNoSha=allSix>0?false:null; // other sha not all covered; do not infer true
    const q=tri(p,positions,["文昌","文曲"]),fb=tri(p,positions,["左辅","右弼"]),kk=tri(p,positions,["地空","地劫"]);
    const knownGather=tri(p,positions,["陀罗","铃星"])>0; // partial list in ZZ-TYI-005
    const outer=knownGather?true:null;
    const fall=gradeMoon==="陷",ji=trans["太阴"]==="忌";
    const overAnd=two(both(fall,ji),outer),overOr=two(two(fall,ji),outer);
    const compensate=four(c["太阴"],c["太阳"])&&(gradeSun==="庙"||trans["太阳"]==="禄");
    const localComp=compensate?true:false;
    const gates=s==="太阴"?{over_AND_reading:overAnd,over_OR_reading:overOr,compensation_necessary_AND:both(overAnd,localComp),compensation_necessary_OR:both(overOr,localComp),sun_compensation_geometry:localComp,moon_temple_and_lu:gd==="庙"&&trans[s]==="禄",moon_ji:ji,known_six_absent:allSix===0,full_no_sha:fullNoSha,empty_pair_and_changqu_pair:kk===2&&q===2,empty_pair_and_no_changqu:kk===2&&q===0}:{sun_temple:gd==="庙",sun_lu:trans[s]==="禄",sun_ji:trans[s]==="忌",sun_temple_and_known_emitter:gd==="庙"&&tri(p,positions,["天马","火星","铃星"])>0,sun_overemission_full:gd==="庙"?null:false,fu_bi_pair:fb===2,known_six_absent:allSix===0,full_no_sha:fullNoSha,sun_fall_ji_no_six:gd==="陷"&&trans[s]==="忌"&&allSix===0};
    for(const [name,v] of Object.entries(gates)){R.partial_gates[name]??={};bump(R.partial_gates[name],key(v));const w=s+"/"+name+"/"+key(v);if(!witness[w])witness[w]={z:f.z,p:f.p,m:m+1,h:B[t],year:hua.stems[g]+B[b],grade:gd,trans:trans[s]??null,knownGather,fall,ji,compensate,q,fb,kk,allSix}}
    if(s==="太阴"){bump(R.partial_gates.over_readings_disagree??={},String(overAnd!==overOr));bump(R.partial_gates.comp_readings_disagree??={},String(both(overAnd,localComp)!==both(overOr,localComp)))}
    const stemKey=trans[s]??"none";bump(R.stem_support,stemKey);
    if(s==="太阴"&&f.family==="太阳"&&f.relation===6&&["禄","忌"].includes(trans["太阳"])){const k=trans["太阳"];R.sun_opposite_contrast[k]??={n:0,known_six_absent:0,changqu_pair:0,fu_bi_pair:0,empty_pair:0,patterns:{}};let t=R.sun_opposite_contrast[k];t.n++;t.known_six_absent+=allSix===0;t.changqu_pair+=q===2;t.fu_bi_pair+=fb===2;t.empty_pair+=kk===2;bump(t.patterns,[q,fb,kk,allSix].join(","))}
   }
  }
  req(R.n===720&&R.relaxed_n===144,"sample count");byFocus.push(R);
 }
 const totals={};for(const r of byFocus){let t=totals[r.star]??={n:0,grade_by_site:{},relaxed_cells:0,constrained_cells:0,lost_cells:0,focus_with_full_3x3_changqu_kongjie:0,focus_with_full_3x3_fubi_kongjie:0,gates:{}};t.n+=r.n;t.grade_by_site[r.p]=r.grade;t.relaxed_cells+=Object.keys(r.relaxed_pair_states).length;t.constrained_cells+=Object.keys(r.constrained_pair_states).length;t.lost_cells+=Object.keys(r.relaxed_pair_states).filter(k=>!(k in r.constrained_pair_states)).length;
 for(const [name,x] of Object.entries(r.partial_gates)){t.gates[name]??={};for(const [v,n] of Object.entries(x))bump(t.gates[name],v,n)}
 const ks=Object.keys(r.constrained_pair_states).map(x=>x.split(","));
 t.focus_with_full_3x3_changqu_kongjie+=new Set(ks.map(x=>x[0]+","+x[2])).size===9?1:0;t.focus_with_full_3x3_fubi_kongjie+=new Set(ks.map(x=>x[1]+","+x[2])).size===9?1:0;
 }
 const sourceRows=career.trim().split("\n").map(JSON.parse);req(sourceRows.length===888,"source rows");
 const ids=["CA03-257","CA03-258","CA03-273","CA03-274","CA03-278","CA04-332","CA06-582","CA06-593","CA06-594","CA07-614","CA07-615","CA07-617"];
 const selected=ids.map(id=>{let r=sourceRows.find(x=>x[0]===id);req(r,id);return {id,condition:r[2],explicit_parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[id]??null]))}});
 return {experiment:"E065",n:byFocus.reduce((a,b)=>a+b.n,0),totals,byFocus,hourCoupling,witness,selected_source_rows:selected,limits:["partial gates only: literal temple/fall, no grade ranking, no definition of overemission, not all convergent or emitting stars present","four-directions counts are actual natal positions, no borrowed stars; any-vs-all and source-specific relationship not silently resolved","fixed career role enforces E052; ziwei anchor independently supplied, not verified calendar or bureau/day feasibility","counts are correlated abstract inputs, not people, not labels","two possible readings of 落陷、化忌 are alternatives, not a ruling","full_no_sha never true on partial coverage; false means at least one of six known in four directions, scoped to this illustrative predicate","no model fit or S6 independent test"]};
}
const refs={"previous":"fc3eb0b89b20f28705259d51edc1b5a943fd6fe0","hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8"};
const paths={"previous":"E064.json","hua":"E051_fixture.json","grade":"E053_fixture.json","aux":"e050.mjs","life":"E052_fixture.json","career":"p09.jsonl","edges":"edges.json","state":"state.json"};
const read=k=>{const b=fs.readFileSync(new URL(paths[k],import.meta.url));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(refs))read(k);
const r=run(JSON.parse(read('previous')),JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')));r.input_commit="9f5ef645bf63d4b2a3e44c8a0e2553a55b49f270";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E065.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E065 OK')}else console.log(out);
