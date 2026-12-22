// E072 S7 Lianzhen source coverage; no fitted model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,properties){
 const M=x=>(x%12+12)%12,B=grade.branches,N=[...Array(12).keys()],lu=[2,3,5,6,5,6,8,9,11,0],check=(v,s)=>{if(!v)throw Error(s)},inc=(o,k)=>o[k]=(o[k]??0)+1;
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const four=(p,q)=>[0,4,6,8].includes(M(q-p)),clamp=(p,a,b)=>[M(p-1),M(p+1)].every(v=>[a,b].includes(v));
 const source=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=458&&+r[0].slice(-3)<=533).map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const star=properties.stars.find(s=>s.name==="廉贞"),reviews=properties.mapping_review_records.filter(x=>x.review_record_id.startsWith("MR-LZ-")),reviewCounts={};reviews.forEach(r=>inc(reviewCounts,r.mapping_disposition.value));
 check(source.length===76&&star.source_claims.length===19&&reviews.length===20&&star.candidate_properties.length===20,"inventory");
 const prev=source.filter(r=>r.condition.startsWith("前格")),inventory={claims:star.source_claims.map(x=>({id:x.claim_key,span:x.source_span_group,locator:x.source_locator})),span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,candidates:star.candidate_properties.map(x=>({id:x.candidate_key,disposition:x.mapping_disposition})),reviews:reviewCounts,career_rows:source.length,explicit:source.filter(r=>r.condition.includes("廉贞")).length,previous:prev.length,previous_linked:prev.filter(r=>Object.values(r.parents).some(x=>x!==null)).length,source};
 const scopes={},geometry=[];
 for(const [role,offset] of [["命",0],["事业",8],["财帛",4]]){
 const total={},bySite=[],witness={};let n=0;
 for(const p of N){
 const c=chart(M(p+8)),same=Object.keys(c).filter(s=>c[s]===p&&s!=="廉贞"),opp=Object.keys(c).filter(s=>c[s]===M(p+6)),family=same[0]??"独坐",ming=M(p+offset),wealth=M(ming-4),careerPal=M(ming-8),spouse=M(ming-2);
 check(c["廉贞"]===p&&same.length<2&&family===["天相","七杀","独坐","破军","天府","贪狼"][p%6]&&opp.join("")===["破军","天府","贪狼","天相","七杀",""][p%6],"family");
 check(c["武曲"]===M(p+4),"wq offset");if(role==="事业")check(c["武曲"]===wealth,"career wealth");
 const geom={site:B[p],family,opp,grade:grade.raw_primary[grade.stars.indexOf("廉贞")][p],fourStars:Object.fromEntries([0,4,6,8].map(d=>[d,Object.keys(c).filter(s=>c[s]===M(p+d))]))};
 if(role==="命")geometry.push(geom);
 const row={site:B[p],family,n:0,counts:{},cross:{}};
 for(const t of N){const m=M(ming-2+t),shen=M(m+2+t);check(M(m+2-t)===ming&&shen===M(ming+2*t),"role");
 for(let y=0;y<60;y++){const g=y%10,b=y%12,a={"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m)};
 const pos={...c,...a},[L,Q,K,J]=hua.rows[g],kind=L==="廉贞"?"禄":J==="廉贞"?"忌":"无",ji=kind==="忌",pair=(q,ss)=>ss.every(s=>four(q,a[s])),cq=pair(p,["文昌","文曲"]),fb=pair(p,["左辅","右弼"]),ky=pair(p,["天魁","天钺"]),anyAssist=["左辅","右弼","文昌","文曲","天魁","天钺"].some(s=>four(p,a[s]));
 const sha=["擎羊","陀罗","火星","铃星"],shaSame=sha.some(s=>a[s]===p),shaTrine=sha.some(s=>[4,8].includes(M(a[s]-p))),shaFour=sha.some(s=>four(p,a[s])),fireSame=["火星","铃星"].some(s=>a[s]===p),fireFour=["火星","铃星"].some(s=>four(p,a[s])),emptySame=["地空","地劫"].some(s=>a[s]===p),emptyFour=["地空","地劫"].some(s=>four(p,a[s])),jiFour=four(p,pos[J]),xingFour=four(p,a["天刑"]);
 const store=four(p,a["禄存"]),luFour=four(p,pos[L]),resource=store||luFour,threeGood=[L,Q,K].every(s=>four(p,pos[s])),goodHua=[L,Q,K].some(s=>four(p,pos[s])),allSix=cq&&fb&&ky;
 const xiang=family==="天相",kill=family==="七杀",solo=family==="独坐",po=family==="破军",fu=family==="天府",tan=family==="贪狼";
 const fuResource=four(c["天府"],pos[L])||four(c["天府"],a["禄存"]),wuFuNoSame=pos[L]!==c["武曲"]&&a["禄存"]!==c["武曲"],ziSha=sha.some(s=>four(c["紫微"],a[s])),ziShaSame=sha.some(s=>a[s]===c["紫微"]),xL=M(p-1),xR=M(p+1);
 if(xiang)check(c["巨门"]===xL&&c["天梁"]===xR,"xiang neighbors");
 const cai=xiang&&(L==="巨门"||(["太阳","天同","天机"].includes(L)&&pos[L]===xL)),xing=xiang&&(pos[J]===xL||(a["擎羊"]===xL&&pos[J]===xR)||(a["擎羊"]===xR&&pos[J]===xL));
 const gate1=p===7&&kill&&threeGood&&!shaFour&&!jiFour;
 const gate2Base=role==="命"&&p===8&&solo&&c["七杀"]===spouse&&shen===spouse,gate2Union=gate2Base&&[L,Q,K].every(s=>four(p,pos[s])||four(shen,pos[s]))&&![...sha,J,"天刑"].some(s=>four(p,pos[s])||four(shen,pos[s])),gate2Both=gate2Base&&[L,Q,K].every(s=>four(p,pos[s])&&four(shen,pos[s]))&&![...sha,J,"天刑"].some(s=>four(p,pos[s])||four(shen,pos[s]));
 const gates={career_wu_wealth:role==="事业"&&c["武曲"]===wealth,career_cq_split:role==="事业"&&((a["文昌"]===p&&a["文曲"]===wealth)||(a["文曲"]===p&&a["文昌"]===wealth)),career_qu_wu:role==="事业"&&a["文曲"]===wealth,resource,luFour,store,emptyFour,empty_with_resource:emptyFour&&resource,empty_no_resource:emptyFour&&!resource,cq,cq_sha:cq&&shaFour,cq_lu_store:cq&&luFour&&store,cq_lu_store_fire:cq&&luFour&&store&&fireFour,zi_qisha_four:four(p,c["紫微"])&&four(p,c["七杀"]),fu_resource_four:four(p,c["天府"])&&fuResource,solo_wufu_nolu_zixiang_sha:solo&&wuFuNoSame&&ziSha,solo_wufu_nolu_zixiang_sha_same:solo&&wuFuNoSame&&ziShaSame,solo_wufu_nolu_zixiang_sha_lian_sha:solo&&wuFuNoSame&&ziSha&&shaSame,xiong1_three_good:p===7&&kill&&threeGood,xiong1_gate:gate1,xiong1_gate_fire:gate1&&fireSame,xiong1_gate_cq:gate1&&cq,xiong2_base:gate2Base,xiong2_union:gate2Union,xiong2_both:gate2Both,xiang_cai:cai,xiang_xing:xing,xiang_both:cai&&xing,xiang_lu_no_fire_cq:xiang&&kind==="禄"&&!fireFour&&cq,xiang_ji_fire:xiang&&ji&&fireFour,xiang_ji_empty:xiang&&ji&&emptySame,xiang_fu_ke_geng:xiang&&g===6&&K==="天府",xiang_fu_ke_ren:xiang&&g===8&&K==="天府",xiang_fu_ke_wu_ji:xiang&&K==="天府"&&J==="武曲",xiang_po_lu_all_six:xiang&&L==="破军"&&allSix,xiang_wu_lu_or_store_fu_ke:xiang&&((L==="武曲"&&four(p,pos[L]))||store||(K==="天府"&&four(p,pos[K]))),kill_sha_trine_no_same:kill&&shaTrine&&!shaSame,kill_sha_same:kill&&shaSame,kill_ji_sha_same:kill&&ji&&shaSame,kill_ji_empty_only_same:kill&&ji&&emptySame&&!shaSame,po_lian_lu:po&&kind==="禄",po_po_lu:po&&L==="破军",po_lian_lu_sha:po&&kind==="禄"&&shaFour,po_po_lu_sha:po&&L==="破军"&&shaFour,po_ji_no_known_sha_empty_xing:po&&ji&&!shaFour&&!emptyFour&&!xingFour,po_ji_any_known_sha_empty_xing:po&&ji&&(shaFour||emptyFour||xingFour),po_ji_all_three:po&&ji&&shaFour&&emptyFour&&xingFour,fu_lian_lu:fu&&kind==="禄",fu_fu_ke:fu&&K==="天府",fu_lian_ji:fu&&ji,fu_wu_ji_no_known_lu:fu&&J==="武曲"&&!fuResource,fu_resource_cq:fu&&fuResource&&cq,fu_zi_quan:fu&&Q==="紫微",fu_zi_ke:fu&&K==="紫微",fu_wu_lu_quan:fu&&(L==="武曲"||Q==="武曲"),fu_wu_ke:fu&&K==="武曲",fu_kill_sha:fu&&sha.some(s=>four(c["七杀"],a[s])),fu_kill_empty_same:fu&&["地空","地劫"].some(s=>a[s]===c["七杀"]),tan_empty_same:tan&&emptySame,tan_empty_resource:tan&&emptySame&&resource,tan_empty_no_resource:tan&&emptySame&&!resource,tan_resource:tan&&resource,tan_no_resource_sha:tan&&!resource&&shaFour,tan_fire_same:tan&&fireSame,tan_fire_lu_store_cq:tan&&fireSame&&luFour&&store&&cq,tan_tan_ji:tan&&J==="贪狼",tan_lian_ji:tan&&ji,tan_qu_ji_opp:tan&&J==="文曲"&&jiFour&&pos[J]===M(p+6)};
 for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);total[k]??=0;row.counts[k]??=0;if(v){inc(total,k);inc(row.counts,k);witness[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],hua:hua.rows[g],ming:B[ming],shen:B[shen],aux:Object.fromEntries(Object.entries(a).map(([s,q])=>[s,B[q]]))}}}
 inc(row.cross,[kind,Number(resource),Number(emptyFour),Number(shaFour),Number(cq)].join("|"));row.n++;n++;
 }}
 check(row.n===720,"site");bySite.push(row);
 }
 check(n===8640&&total.career_wu_wealth===(role==="事业"?8640:0),"n");
 check(total.xiang_fu_ke_geng===144&&total.xiang_fu_ke_ren===144&&total.xiang_fu_ke_wu_ji===144&&total.po_lian_lu===144&&total.po_po_lu===144,"bundles");
 check(total.xiong2_base===(role==="命"?120:0)&&total.xiong1_gate_fire===0,"body / fire");
 check(total.empty_with_resource+total.empty_no_resource===total.emptyFour,"partition");
 const cross={};for(const k of ["禄","忌","无"]){cross[k]={sites_resource_empty_full_2x2:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|").slice(1,3).join(""))).size===4).length,sites_sha_cq_full_2x2:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|").slice(3,5).join(""))).size===4).length}}
 scopes[role]={n,total,bySite,cross,witness};
 }
 const contrast=["甲","丙","庚","壬","癸"].map(s=>({stem:s,slots:hua.rows[hua.stems.indexOf(s)]}));
 return {experiment:"E072",n:25920,inventory,geometry,scopes,contrast,limits:["抽象锚点未联动出生历法五行局；非真人样本","初级阴木火与深造阴火保留差异；化禄小节范围不泛化；传统伦理/性别/灾病词不作现代个体诊断","雄宿乾元为已核三吉化及煞忌刑代理；第二型仅命中心，命身见吉化的并/交口径未裁决；不判完整格局","财荫刑忌、空库露库、强烈刚克及杂曜全集未闭合；无禄仅指已核见禄代理","成组四化非独立干预；原文应象非训练标签；S6模型验收pending，不拟合不训练不进S8"]};
}
const paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs"},refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6"},H="b2e67d18e70007558e75938158659931ef8952ff";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(paths))read(k);
const r={...run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('properties'))),input_commit:H,input_blobs:refs};
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E072.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E072 OK')}else console.log(out);
