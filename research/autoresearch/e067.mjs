// E067: conditional source coverage, no prediction.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,previous,properties){
 const B=grade.branches,M=x=>(x%12+12)%12,N=Array.from({length:12},(_,i)=>i),Y=Array.from({length:60},(_,i)=>[i%10,i%12]),lu=[2,3,5,6,5,6,8,9,11,0];
 const check=(v,msg)=>{if(!v)throw Error(msg)},inc=(o,k,n=1)=>o[k]=(o[k]||0)+n,chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:4-z+grade.geometry.fu_offsets[i-6])]));
 const aux=(m,t,g,b)=>({"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m),"天姚":M(1+m),"天虚":M(6+b)});
 const four=(p,q)=>[0,4,6,8].includes(M(q-p)),getGrade=(s,p)=>grade.raw_primary[grade.stars.indexOf(s)][p];
 const and=(a,b)=>a===false||b===false?false:a===true&&b===true?true:null,or=(a,b)=>a===true||b===true?true:a===false&&b===false?false:null;
 const star=properties.stars.find(x=>x.name==="天府"),reviews=properties.mapping_review_records.filter(r=>r.review_record_id.startsWith("MR-TF-"));
 check(star.source_claims.length===16&&star.candidate_properties.length===18&&reviews.length===18,"source inventory");
 const section=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=534&&+r[0].slice(-3)<=580);check(section.length===47,"career");
 const source=section.map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],explicit_parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const sha=["擎羊","陀罗","火星","铃星"],six=[...sha,"地空","地劫"],assist=["左辅","右弼","天魁","天钺","文昌","文曲"];
 const total={},bySite=[],witness={},support={},empty={either:{true:0,false:0,unknown:0},both:{true:0,false:0,unknown:0}},key=v=>v===null?"unknown":String(v);
 let n=0;
 for(const z of N){
  const c=chart(z),p=c["天府"],x=c["天相"],q=c["七杀"],ming=M(p+8),wealth=M(ming-4),migration=M(ming-6),left=M(x-1),right=M(x+1);
  check(x===M(p+4)&&x===wealth&&q===M(p+6)&&c["巨门"]===left&&c["天梁"]===right,"geometry");
  const gd=getGrade("天府",p),r={z:B[z],fu:B[p],xiang:B[x],qisha:B[q],ming:B[ming],wealth:B[wealth],grade:gd,n:0,counts:{},patterns:{},empty:{either:{true:0,false:0,unknown:0},both:{true:0,false:0,unknown:0}}};
  for(const t of N){
   const m=M(ming-2+t);check(M(m+2-t)===ming,"role");
   for(const [g,b] of Y){
    const a=aux(m,t,g,b),pos={...c,...a},tr=Object.fromEntries(hua.rows[g].map((s,i)=>[s,hua.kinds[i]])),ls=hua.rows[g][0],js=hua.rows[g][3],ji=pos[js],hlu=pos[ls];check(hlu!==undefined&&ji!==undefined,"carrier");
    const store=four(p,a["禄存"]),hl=four(p,hlu),anyLu=store||hl,dk=a["地空"]===p,dj=a["地劫"]===p;
    const e1=or(!anyLu,or(dk,null)),e2=or(!anyLu,and(dk,null));
    for(const [k,v] of [["either",e1],["both",e2]]){inc(empty[k],key(v));inc(r.empty[k],key(v))}
    const cai=ls==="巨门"||(["太阳","天同","天机"].includes(ls)&&hlu===left);
    const xing=(a["擎羊"]===left&&ji===right)||(a["擎羊"]===right&&ji===left)||ji===left;
    const fsha=sha.some(s=>four(p,a[s])),fshaAll=sha.every(s=>four(p,a[s])),fX=four(p,a["天刑"]),fJ=four(p,ji),xsha=sha.some(s=>four(x,a[s])),xJ=four(x,ji),xX=four(x,a["天刑"]),xAs=assist.some(s=>four(x,a[s])),f6=six.some(s=>four(p,a[s])),x6=six.some(s=>four(x,a[s])),fAs=assist.some(s=>four(p,a[s])),fKe=tr["天府"]==="科",noMajor=Object.values(c).every(v=>v!==ming);
    const gates={lu_store_four:store,hua_lu_four:hl,both_lu_four:store&&hl,any_lu_four:anyLu,lu_none_four:!anyLu,ground_empty_same:dk,ground_robbery_same:dj,ground_empty_robbery_both_same:dk&&dj,empty_readings_disagree:e1!==e2,lu_and_empty_either_true:anyLu&&e1===true,lu_and_empty_both_true:anyLu&&e2===true,cai,xing,cai_and_xing:cai&&xing,lu_and_cai:anyLu&&cai,lu_and_xing:anyLu&&xing,no_lu_and_cai:!anyLu&&cai,no_lu_and_xing:!anyLu&&xing,fu_four_sha_any:fsha,fu_four_sha_all:fshaAll,fu_any_sha_xing_ji:fsha||fX||fJ,fu_all_categories_sha_xing_ji:fsha&&fX&&fJ,xiang_four_sha_any_or_ji_or_xing:xsha||xJ||xX,xiang_assist_any:xAs,xiang_positive_proxy_and_xing:(cai||xAs)&&xing,fu_temple_ke:gd==="庙"&&fKe,fu_temple_ke_and_known_six:gd==="庙"&&fKe&&f6,career_542_partial:!anyLu&&!f6&&!fX&&!fJ&&fAs,career_556_partial:four(p,c["武曲"])&&(store||four(p,pos[hua.rows[g][2]]))&&!x6,career_544_literal:gd==="陷"&&a["天姚"]===p&&tr["文曲"]==="忌"&&a["文曲"]===p,career_544_relaxed:gd==="陷"&&tr["文曲"]==="忌"&&a["文曲"]===p,career_540_exact:B[p]==="午"&&B[ming]==="寅"&&B[x]==="戌"&&g===0&&a["禄存"]===ming&&hlu===ming,career_564_ming_lu:["丑","未"].includes(B[p])&&!xing&&noMajor&&a["禄存"]===ming,career_564_migration_tan_ji:["丑","未"].includes(B[p])&&!xing&&noMajor&&c["贪狼"]===migration&&tr["贪狼"]==="忌"&&a["禄存"]===wealth,upper_lian_fu_xu:B[p]==="戌"&&c["廉贞"]===p&&["寅","午"].includes(B[a["禄存"]])&&["廉贞","武曲"].includes(ls),qisha_tianxu_no_lu:a["天虚"]===q&&!anyLu};
    for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);if(!(k in total))total[k]=0;if(!(k in r.counts))r.counts[k]=0;if(v){inc(total,k);inc(r.counts,k);witness[k]??={z:B[z],fu:B[p],xiang:B[x],year:hua.stems[g]+B[b],month:m+1,hour:B[t],luCarrier:ls,luSite:B[hlu],luStore:B[a["禄存"]],jiCarrier:js,jiSite:B[ji],diKong:B[a["地空"]],tianYao:B[a["天姚"]],cai,xing}}}
    const pat=[anyLu,cai,xing].map(Number).join("");inc(r.patterns,pat);inc(support,pat);r.n++;n++;
   }
  }
  check(r.n===720,"site denominator");
  const prev=previous.bySite.find(v=>v.z===r.z);check(prev&&prev.counts.cai_union===r.counts.cai&&prev.counts.xing_union===r.counts.xing&&prev.counts.cai_and_xing===r.counts.cai_and_xing,"E066 clamp crosscheck "+r.z);
  bySite.push(r);
 }
 check(n===8640,"n");
 for(const s of Object.values(empty))check(Object.values(s).reduce((a,b)=>a+b,0)===n,"empty totals");
 check(total.cai===previous.total.cai_union&&total.xing===previous.total.xing_union&&total.cai_and_xing===previous.total.cai_and_xing,"E066 totals");
 const pairs={};for(const [i,j,name] of [[0,1,"lu_cai"],[0,2,"lu_xing"],[1,2,"cai_xing"]]){
  const cells={"00":0,"01":0,"10":0,"11":0},project=k=>{check(/^[01]{3}$/.test(k),"key");return k[i]+k[j]};
  for(const [k,v] of Object.entries(support))inc(cells,project(k),v);
  check(Object.values(cells).reduce((a,b)=>a+b,0)===n,"pair sum");
  pairs[name]={cells,sites_full_2x2:bySite.filter(r=>new Set(Object.keys(r.patterns).map(project)).size===4).length};
 }
 return {experiment:"E067",n,inventory:{claims:star.source_claims.length,candidates:star.candidate_properties.map(c=>({id:c.candidate_key,disposition:c.mapping_disposition})),reviews:reviews.length,review_dispositions:reviews.reduce((a,r)=>{inc(a,r.mapping_disposition.value);return a},{}),source_span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,career_rows:section.length,explicit_tianfu:section.filter(r=>r[2].includes("天府")).length,previous:section.filter(r=>r[2].startsWith("前格")).length,source},total,empty,bySite,pairs,support,witness,limits:["natal abstract anchor supplied independently, no birth-day/bureau/calendar verification","lu scope actual four-palace positions with natal E051 transformations, no borrowed positions","天空 not computed; do not substitute 地劫; both readings kept; lu-positive not automatically non-empty","露库 composite meaning unresolved; partial proxies not complete labels","CA06-556 any visible 化科 is only an illustrative reading; no-known-six not all sha absence","CA06-564 omitted compound absence gate, CA06-565 ambiguous subject preserved","七杀阴煞 and full activation conditions unknown","no independent property or reality labels; no fit, no S8"]};
}
const refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","previous":"6648ecdd9054243688892b98d5b8be6569ec9a18","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984"},paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","previous":"research/autoresearch/E066.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","state":"research/autoresearch/state.json"};
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(refs))read(k);
const r=run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('previous')),JSON.parse(read('properties')));r.input_commit="088ffe3ff4191b143419c0e370c910c22e1c34ab";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E067.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E067 OK')}else console.log(out);
