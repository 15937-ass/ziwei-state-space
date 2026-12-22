// E066: relational source coverage, not prediction.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,properties){
 const B=grade.branches,mod=x=>(x%12+12)%12,req=(x,m)=>{if(!x)throw Error(m)},N=Array.from({length:12},(_,i)=>i),Y=Array.from({length:60},(_,i)=>[i%10,i%12]),lu=[2,3,5,6,5,6,8,9,11,0];
 const count=(o,k)=>o[k]=(o[k]||0)+1;
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,mod(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const aux=(m,t,g,b)=>({"左辅":mod(4+m),"右弼":mod(10-m),"文昌":mod(10-t),"文曲":mod(4+t),"地空":mod(11-t),"地劫":mod(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":mod(lu[g]+1),"陀罗":mod(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":mod([2,3,1,9][b%4]+t),"铃星":mod([10,10,3,10][b%4]+t)});
 const four=(p,q)=>[0,4,8,6].includes(mod(q-p)),getGrade=(s,p)=>grade.raw_primary[grade.stars.indexOf(s)][p];
 const stars=properties.stars.find(x=>x.name==="天相"),reviews=properties.mapping_review_records.filter(r=>r.review_record_id.startsWith("MR-TX-"));
 req(stars.candidate_properties.length===3&&reviews.length===19,"candidate count");
 const rows=career.trim().split("\n").map(JSON.parse),section=rows.filter(r=>+r[0].slice(-3)>=705&&+r[0].slice(-3)<=748);req(section.length===44,"career count");
 const source=section.map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],explicit_parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const total={},bySite=[],witness={},patterns={},stable=[],cross={};
 const six=["擎羊","陀罗","火星","铃星","地空","地劫"];
 const majorSites=[];
 for(const z of N){
  const c=chart(z),p=c["天相"],l=mod(p-1),r=mod(p+1),opp=mod(p+6),fp=c["天府"];req(c["巨门"]===l&&c["天梁"]===r&&c["破军"]===opp&&fp===mod(p-4),"fixed relation");
  const family=["廉贞","武曲","紫微"].find(s=>c[s]===p||c[s]===opp);req(!!family,"family");
  const info={z:B[z],p:B[p],family,relation:c[family]===p?"same":"opposite",fu:B[fp],liang:B[r],fuGrade:getGrade("天府",fp),liangGrade:getGrade("天梁",r),n:0,counts:{},stems:{},clampPatterns:{}};
  if(["巳","亥"].includes(B[p]))stable.push({p:B[p],fu:B[fp],liang:B[r],fuGrade:info.fuGrade,liangGrade:info.liangGrade,literal_source_branch:B[r]==="子"&&["丑","未"].includes(B[fp])&&info.fuGrade==="庙"&&info.liangGrade==="庙"});
  majorSites.push({p:B[p],z:B[z],ju:B[l],liang:B[r],po:B[opp],fu:B[fp],family,relation:info.relation});
  for(const t of N){
   const m=mod(p+6+t);req(mod(m+2-t)===mod(p+8),"career role");
   for(const [g,b] of Y){
    const a=aux(m,t,g,b),pos={...c,...a},tr=Object.fromEntries(hua.rows[g].map((s,i)=>[s,hua.kinds[i]])),ls=hua.rows[g][0],js=hua.rows[g][3];
    req(pos[ls]!=null&&pos[js]!=null,"carrier");
    const cai=ls==="巨门",alt=!cai&&["太阳","天同","天机"].includes(ls)&&pos[ls]===l;
    const luRejected=a["禄存"]===l;req(luRejected===(a["擎羊"]===p),"broken lu clamp equivalence");
    const jiAt=pos[js],yang=a["擎羊"];
    const xingYang=(yang===l&&jiAt===r)||(yang===r&&jiAt===l);
    const xingLiang=jiAt===l; // exact other neighbour of Tianliang
    const xingLiangWithoutYang=xingLiang&&yang!==l&&yang!==r;
    const xing=xingYang||xingLiang;
    const yangTuo=a["禄存"]===p;req(yangTuo===(a["擎羊"]===r&&a["陀罗"]===l),"yangtuo equivalence");
    const noSix=six.every(s=>!four(p,a[s]));
    const pairs=[["天魁","天钺"],["左辅","右弼"],["文昌","文曲"]].map(ss=>ss.every(s=>four(p,a[s])));
    const allPairs=pairs.every(Boolean);
    const reliefNecessary=xingLiang&&tr["天梁"]==="科"&&noSix;
    const fuLuSame=a["禄存"]===fp,fuHuaKe=tr["天府"]==="科";
    const lianLu=four(p,c["廉贞"])&&tr["廉贞"]==="禄";
    const caiAny=cai||alt,poLuQuan=["禄","权"].includes(tr["破军"]);
    const poKnownShaJi=six.some(s=>a[s]===opp)||jiAt===opp;
    const gates={cai_primary:cai,cai_alternative:alt,cai_union:caiAny,lu_cai_rejected:luRejected,xing_yang_primary:xingYang,xing_liang_alternative:xingLiang,xing_liang_no_adjacent_yang:xingLiangWithoutYang,xing_union:xing,primary_overlap:xingYang&&xingLiang,yangtuo_clamp:yangTuo,yangtuo_and_known_six_or_ji:yangTuo&&(!noSix||four(p,jiAt)),cai_and_xing:caiAny&&xing,liang_ke_with_xing:xingLiang&&tr["天梁"]==="科",relief_necessary:reliefNecessary,relief_plus_all_three_pairs:reliefNecessary&&allPairs,po_lu_quan_and_xing:poLuQuan&&xing,po_known_sha_ji_same_and_cai:poKnownShaJi&&caiAny,fu_lu_same:fuLuSame,fu_hua_ke:fuHuaKe,lu_same_fu_and_lian_lu:lianLu&&fuLuSame,lian_lu_and_cai:lianLu&&caiAny,career_712_partial:lianLu&&(fuLuSame||caiAny),lian_lu:lianLu,cai_ju_lu_and_lu_rejected:cai&&luRejected,fu_lu_same_and_cai:fuLuSame&&caiAny,fu_lu_same_and_xing:fuLuSame&&xing,known_no_six:noSix};
    info.n++;
    for(const [k,v] of Object.entries(gates)){if(v){count(total,k);count(info.counts,k);witness[k]??={z:B[z],p:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],lu:ls,ji:js,yang:B[yang],jiAt:B[jiAt],fu:B[fp],luStore:B[a["禄存"]]}}}
    const k=[caiAny?1:0,xing?1:0,fuLuSame?1:0].join("");count(patterns,k);count(info.clampPatterns,k);
    const stem=hua.stems[g];info.stems[stem]??={n:0,cai:0,xing:0,fuLu:0,poLuQuan:0};const v=info.stems[stem];v.n++;v.cai+=caiAny;v.xing+=xing;v.fuLu+=fuLuSame;v.poLuQuan+=poLuQuan;
   }
  }
  req(info.n===720,"denominator");
  bySite.push(info);
 }
 const n=bySite.reduce((a,b)=>a+b.n,0);
 req(n===8640&&new Set(bySite.map(x=>x.p)).size===12,"full coverage");
 req(bySite.filter(x=>["辰","戌","丑","未"].includes(x.p)).every(x=>!x.counts.xing_yang_primary),"source exclusion");
 const allKeys=["cai_primary","cai_alternative","cai_union","lu_cai_rejected","xing_yang_primary","xing_liang_alternative","xing_liang_no_adjacent_yang","xing_union","primary_overlap","yangtuo_clamp","yangtuo_and_known_six_or_ji","cai_and_xing","liang_ke_with_xing","relief_necessary","relief_plus_all_three_pairs","po_lu_quan_and_xing","po_known_sha_ji_same_and_cai","fu_lu_same","fu_hua_ke","lu_same_fu_and_lian_lu","lian_lu_and_cai","career_712_partial","lian_lu","cai_ju_lu_and_lu_rejected","fu_lu_same_and_cai","fu_lu_same_and_xing","known_no_six"];
 for(const k of allKeys)total[k]??=0;
 for(const r of bySite)for(const k of allKeys)r.counts[k]??=0;
 const pairSupport={};for(const [i,j,name] of [[0,1,"cai_xing"],[0,2,"cai_fuLu"],[1,2,"xing_fuLu"]]){let cells={};for(const [k,v] of Object.entries(patterns)){const a=k.split(",");cells[a[i]+a[j]]=(cells[a[i]+a[j]]||0)+v}pairSupport[name]={cells,sites_full_2x2:bySite.filter(r=>new Set(Object.keys(r.clampPatterns).map(k=>{let a=k.split(",");return a[i]+a[j]})).size===4).length}}
 return {experiment:"E066",n,source_inventory:{claims:stars.source_claims.length,candidates:stars.candidate_properties.map(c=>({id:c.candidate_key,layer:c.layer,disposition:c.mapping_disposition})),reviews:reviews.length,review_dispositions:reviews.reduce((a,r)=>{count(a,r.mapping_disposition.value);return a},{}),career_rows:section.length,explicit_tianxiang:section.filter(r=>r[2].includes("天相")).length,previous:section.filter(r=>r[2].startsWith("前格")).length,source},geometry:{majorSites,stable_literal:stable,wu_xiang_same:majorSites.filter(r=>r.family==="武曲"&&r.relation==="same").map(r=>r.p)},total,bySite,patterns,pairSupport,witness,unknown:["府库充盈/空露完整语义未编译","刑忌化解的全部吉煞条件未闭合","破军合宫见煞忌的完整范围未定；仅测试对宫同度已知煞忌","事业宫前格需原文继承，不以无显式边代表无前件","无独立性质真值"],limits:["abstract anchor supplied independently, no birth day/bureau/calendar verification","source-specific natal E051 table, no dynamic layers","no borrowed views in position tests","cai_primary assumes 巨门化禄; alternative limited to named same-palace stars; 禄存 rejected path is not blanket exclusion of all positive branches","xingLiang alternate includes cases with sheep present, separately counted without adjacent sheep","known six/pair counts are not full source predicates; no numeric softness or prediction","co-occurrence support not independent causal contrast"]};
}
const refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","sidecar":"75572aa16e0f8cc5308ce5e2448091062857fc22"},paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","sidecar":"knowledge/core/14star-property-normalization/TIANXIANG_SOURCE_SPAN_REVIEW_v0.1.csv","state":"research/autoresearch/state.json"};
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(refs))read(k);
const r=run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('properties')));r.input_commit="37543bc32008dbcb0650a3285ba698aa1e4ebc0b";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E066.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E066 OK')}else console.log(out);
