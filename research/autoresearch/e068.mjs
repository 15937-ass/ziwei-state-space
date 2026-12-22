// E068: relational support and stem bundle coverage, not prediction.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,previous,properties){
 const B=grade.branches,M=x=>(x%12+12)%12,N=Array.from({length:12},(_,i)=>i),Y=Array.from({length:60},(_,i)=>[i%10,i%12]),lu=[2,3,5,6,5,6,8,9,11,0];
 const check=(v,msg)=>{if(!v)throw Error(msg)},inc=(o,k,n=1)=>o[k]=(o[k]||0)+n,chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:4-z+grade.geometry.fu_offsets[i-6])]));
 const aux=(m,t,g,b)=>({"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m),"台辅":M(6+t),"封诰":M(2+t)});
 const four=(p,q)=>[0,4,6,8].includes(M(q-p)),getGrade=(s,p)=>grade.raw_primary[grade.stars.indexOf(s)][p],clamp=(p,a,b)=>[M(p-1),M(p+1)].every(v=>[a,b].includes(v));
 const star=properties.stars.find(x=>x.name==="紫微"),reviews=properties.mapping_review_records.filter(x=>x.review_record_id.startsWith("MR-ZW-"));check(star.source_claims.length===25&&star.candidate_properties.length===5&&reviews.length===12,"source inventory");
 const section=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=47&&+r[0].slice(-3)<=152);check(section.length===106,"career");
 const source=section.map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],explicit_parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const sha=["擎羊","陀罗","火星","铃星"],six=[...sha,"地空","地劫"],pairs=[["左辅","右弼"],["天魁","天钺"],["文昌","文曲"]];
 const geom=N.map(z=>{const c=chart(z),same=Object.keys(c).filter(s=>s!=="紫微"&&c[s]===z),op=Object.keys(c).filter(s=>c[s]===M(z+6));return {site:B[z],family:same.join("+")||"独坐",opposite:op,fu:B[c["天府"]],xiang:B[c["天相"]],both_fu_xiang_four:four(z,c["天府"])&&four(z,c["天相"]),grade:getGrade("紫微",z)}});
 const scopes={},example=[],contrast=[];
 for(const role of ["命","事业"]){
  const total={},bySite=[],witness={},support={};
  let n=0;
  for(const z of N){
   const c=chart(z),p=z,fu=c["天府"],x=c["天相"],ming=M(p+(role==="事业"?8:0)),wealth=M(ming-4),spouse=M(ming-2),l=M(x-1),r=M(x+1);
   check(c["巨门"]===l&&c["天梁"]===r,"xiang relation");
   const gf=geom[z],row={...gf,n:0,counts:{},patterns:{},stems:{}};
   for(const t of N){
    const m=M(ming-2+t);check(M(m+2-t)===ming,"role");
    for(const [g,b] of Y){
     const a=aux(m,t,g,b),pos={...c,...a},tr=Object.fromEntries(hua.rows[g].map((s,i)=>[s,hua.kinds[i]])),ls=hua.rows[g][0],js=hua.rows[g][3],hlu=pos[ls],ji=pos[js];
     check(hlu!==undefined&&ji!==undefined,"carrier");
     const [fb,ky,cq]=pairs.map(ss=>ss.every(s=>four(p,a[s]))),any6=pairs.flat().some(s=>four(p,a[s])),all6=fb&&ky&&cq,fbClamp=clamp(p,a["左辅"],a["右弼"]),ytClamp=clamp(p,a["擎羊"],a["陀罗"]),fireClamp=clamp(p,a["火星"],a["铃星"]),anySha=sha.some(s=>four(p,a[s])),allSha=sha.every(s=>four(p,a[s])),anySix=six.some(s=>four(p,a[s])),empty=six.slice(4).some(s=>four(p,a[s]));
     const fuLu=four(fu,a["禄存"])||four(fu,hlu),fuWuLu=ls==="武曲"&&four(fu,hlu),fuLianLu=ls==="廉贞"&&four(fu,hlu),fuStore=four(fu,a["禄存"]),fuDiKong=a["地空"]===fu;
     const caiBroad=ls==="巨门"||(["太阳","天同","天机"].includes(ls)&&hlu===l),caiNarrow=ls==="巨门"||(ls==="天同"&&hlu===l),xingBroad=(a["擎羊"]===l&&ji===r)||(a["擎羊"]===r&&ji===l)||ji===l,xingNarrow=["巨门","天同"].includes(js)&&ji===l;
     const major=gf.both_fu_xiang_four,majorResourceProxy=major&&fuLu&&caiNarrow,strictProxy=majorResourceProxy&&all6;
     const zKe=tr["紫微"]==="科",fKe=tr["天府"]==="科",zQuan=tr["紫微"]==="权",zHua=zKe||zQuan;
     const family=gf.family,split=ss=>ss.some((s,i)=>a[s]===p&&a[ss[1-i]]===spouse),juLu=ls==="巨门";
     const gates={major_fu_xiang_four:major,fu_lu_given_major:major&&fuLu,fu_wu_lu_given_major:major&&fuWuLu,fu_lian_lu_given_major:major&&fuLianLu,fu_store_given_major:major&&fuStore,fu_dikong_given_major:major&&fuDiKong,xiang_cai_narrow_given_major:major&&caiNarrow,xiang_cai_broad_given_major:major&&caiBroad,xiang_xing_narrow_given_major:major&&xingNarrow,xiang_xing_broad_given_major:major&&xingBroad,cai_scope_diff:major&&caiNarrow!== (major&&caiBroad),xing_scope_diff:major&&xingNarrow!== (major&&xingBroad),major_resource_proxy:majorResourceProxy,strict_proxy:strictProxy,fb_pair:fb,ky_pair:ky,cq_pair:cq,all_six_assist:all6,any_six_assist:any6,fb_clamp:fbClamp,fb_clamp_and_sha:fbClamp&&anySha,fb_clamp_exact_example:p===1&&fbClamp&&a["擎羊"]===9&&a["陀罗"]===7,yt_clamp:ytClamp,fire_clamp:fireClamp,all_four_sha:allSha,assist_and_sha:any6&&anySha,assist_and_all_sha:any6&&allSha,all_six_assist_and_sha:all6&&anySha,zi_hua_without_any_six:zHua&&!any6,zi_hua_no_known_support:zHua&&!major&&!any6&&!four(p,a["台辅"])&&!four(p,a["封诰"]),fall_no_major_no_six:gf.grade==="陷"&&!major&&!any6,fall_no_major_no_six_with_known_empty:gf.grade==="陷"&&!major&&!any6&&empty,zi_fu_same:family==="天府",zi_fu_same_six:family==="天府"&&all6,zi_fu_same_zike:family==="天府"&&zKe,zi_fu_same_fuke:family==="天府"&&fKe,zi_fu_same_zike_fuke:family==="天府"&&zKe&&fKe,zi_fu_same_ziquan_fuke:family==="天府"&&zQuan&&fKe,zi_fu_same_fuke_ziquan_absent:family==="天府"&&fKe&&!zQuan,zi_fu_same_zike_any_sha:family==="天府"&&zKe&&anySha,zi_fu_same_fuke_any_sha:family==="天府"&&fKe&&anySha,zi_fu_same_ziquan:family==="天府"&&zQuan,zi_tan_ke:family==="贪狼"&&zKe,zi_tan_ke_six:family==="贪狼"&&zKe&&all6,zi_tan_fb_opposite:family==="贪狼"&&pairs[0].some((s,i)=>a[s]===p&&a[pairs[0][1-i]]===M(p+6)),zi_pojun_fb_same:family==="破军"&&a["左辅"]===p&&a["右弼"]===p,zi_xiang_ju_lu:family==="天相"&&juLu&&hlu===l,zi_xiang_xing:family==="天相"&&xingBroad,zi_xiang_xing_and_no_known_six:family==="天相"&&xingBroad&&!anySix,zi_sha_ke:family==="七杀"&&zKe,zi_sha_quan:family==="七杀"&&zQuan,zi_ziwu_split:role==="事业"&&["子","午"].includes(B[p])&&(split(pairs[0])||split(pairs[2]))};
     for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);if(!(k in total))total[k]=0;if(!(k in row.counts))row.counts[k]=0;if(v){inc(total,k);inc(row.counts,k);witness[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],fu:B[fu],xiang:B[x],luCarrier:ls,jiCarrier:js,zuofu:B[a["左辅"]],youbi:B[a["右弼"]],yang:B[a["擎羊"]],tuo:B[a["陀罗"]],fourHua:hua.rows[g]}}}
     if(gates.fb_clamp_exact_example&&example.length<12)example.push({role,site:B[p],month:m+1,hour:B[t],year:hua.stems[g]+B[b]});
     const pat=[major,any6,anySha].map(Number).join("");inc(support,pat);inc(row.patterns,pat);inc(row.stems,hua.stems[g]);row.n++;n++;
    }
   }
   check(row.n===720,"site count");bySite.push(row);
  }
  check(n===8640,"denominator");check(bySite.filter(r=>r.counts.fb_clamp>0).map(r=>r.site).join("")==="丑未","source clamp scope");check(total.zi_fu_same_zike_fuke===0&&total.zi_fu_same_ziquan===total.zi_fu_same_ziquan_fuke,"hua groups");
  const cross={};for(const [i,j,name] of [[0,1,"major_assist"],[1,2,"assist_sha"]]){const cells={"00":0,"01":0,"10":0,"11":0},project=k=>{check(/^[01]{3}$/.test(k),"key");return k[i]+k[j]};for(const [k,v] of Object.entries(support))inc(cells,project(k),v);check(Object.values(cells).reduce((a,b)=>a+b,0)===n,"cells");cross[name]={cells,sites_full_2x2:bySite.filter(r=>new Set(Object.keys(r.patterns).map(project)).size===4).length}}
  scopes[role]={n,total,bySite,cross,witness};
 }
 for(const s of ["乙","庚","壬"]){const g=hua.stems.indexOf(s);contrast.push({stem:s,slots:Object.fromEntries(hua.kinds.map((k,i)=>[k,hua.rows[g][i]]))})}
 const k=hua.kinds;check(k.join("")==="禄权科忌","hua kinds");
 check(previous.n===8640&&previous.total.cai===1296&&previous.total.xing===1452,"previous");
 return {experiment:"E068",n:17280,inventory:{claims:star.source_claims.length,candidates:star.candidate_properties.map(c=>({id:c.candidate_key,disposition:c.mapping_disposition})),reviews:reviews.length,review_dispositions:reviews.reduce((a,r)=>{inc(a,r.mapping_disposition.value);return a},{}),source_span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,career_rows:section.length,explicit_ziwei:section.filter(r=>r[2].includes("紫微")).length,previous:section.filter(r=>r[2].startsWith("前格")).length,source},geom,scopes,example,contrast,limits:["抽象紫微锚点独立给定，不验证真实生日历法五行局","命/事业中心分别限定，互不作为独立真人样本","百官朝拱完整聚合条件未闭合；府相几何、禄、夹局、辅佐、煞分开；strict_proxy只为局部严格示例","在野孤君不得由缺已核辅佐或庙陷表独立赋值；空曜全集未闭合","紫微通论天相天同/巨门限定与天相专论广义夹局分列，不裁决","紫微科、府科及紫权按整干绑定，不是独立干预","scope-specific source claims not independent ability/outcome labels; S6 independent model gate pending"]};
}
const refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","previous":"14336bfa0f82e1ef220b7935d5323d9ee6258aa2","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984"},paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","previous":"research/autoresearch/E067.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","state":"research/autoresearch/state.json"};
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(refs))read(k);
const r=run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('previous')),JSON.parse(read('properties')));r.input_commit="d2ce7542d4fe130c3cb715084272bc5570c55d4c";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E068.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E068 OK')}else console.log(out);
