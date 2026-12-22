// E070 S7 Wuqu source coverage, no fitted model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,properties){
 const M=x=>(x%12+12)%12,B=grade.branches,N=[...Array(12).keys()],lu=[2,3,5,6,5,6,8,9,11,0],check=(v,s)=>{if(!v)throw Error(s)},inc=(o,k)=>o[k]=(o[k]??0)+1;
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const four=(p,q)=>[0,4,6,8].includes(M(q-p)),clamp=(p,a,b)=>[M(p-1),M(p+1)].every(v=>[a,b].includes(v));
 const source=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=336&&+r[0].slice(-3)<=397).map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const star=properties.stars.find(s=>s.name==="武曲"),reviews=properties.mapping_review_records.filter(x=>x.review_record_id.startsWith("MR-WQ-")),reviewCounts={};
 reviews.forEach(r=>inc(reviewCounts,r.mapping_disposition.value));check(source.length===62&&star.source_claims.length===15&&reviews.length===18,"inventory");
 const prev=source.filter(r=>r.condition.startsWith("前格")),inventory={claims:star.source_claims.map(x=>({id:x.claim_key,span:x.source_span_group,locator:x.source_locator})),span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,candidates:star.candidate_properties.map(x=>({id:x.candidate_key,disposition:x.mapping_disposition})),reviews:reviewCounts,career_rows:source.length,explicit:source.filter(r=>r.condition.includes("武曲")).length,previous:prev.length,previous_linked:prev.filter(r=>Object.values(r.parents).some(x=>x!==null)).length,source};
 const scopes={},geometry=[];
 for(const [role,offset] of [["命",0],["事业",8],["财帛",4]]){
 const total={},bySite=[],witness={};let n=0;
 for(const p of N){
 const z=M(p+4),c=chart(z),same=Object.keys(c).filter(s=>c[s]===p&&s!=="武曲"),opp=Object.keys(c).filter(s=>c[s]===M(p+6)),family=same[0]??"独坐",expected=["天府","贪狼","天相","七杀","独坐","破军"][p%6],expectedOpp=["七杀","","破军","天府","贪狼","天相"][p%6];
 check(c["武曲"]===p&&family===expected&&same.length<2&&opp.join("")===expectedOpp,"source family");
 const geom={site:B[p],family,opp,grade:grade.raw_primary[grade.stars.indexOf("武曲")][p],fourStars:Object.fromEntries([0,4,6,8].map(d=>[d,Object.keys(c).filter(s=>c[s]===M(p+d))]))};
 if(role==="命")geometry.push(geom);
 const row={site:B[p],family,n:0,counts:{},cross:{}},ming=M(p+offset);
 for(const t of N){const m=M(ming-2+t);check(M(m+2-t)===ming,"role");
 for(let y=0;y<60;y++){const g=y%10,b=y%12,a={"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m)};
 const pos={...c,...a},[L,Q,K,J]=hua.rows[g],kind=L==="武曲"?"禄":Q==="武曲"?"权":K==="武曲"?"科":J==="武曲"?"忌":"无";
 const pair=ss=>ss.every(s=>four(p,a[s])),cq=pair(["文昌","文曲"]),fb=pair(["左辅","右弼"]),ky=pair(["天魁","天钺"]),anyAssist=["左辅","右弼","文昌","文曲","天魁","天钺"].some(s=>four(p,a[s]));
 const sha=["擎羊","陀罗","火星","铃星"],shaSame=sha.some(s=>a[s]===p),shaTrine=sha.some(s=>[4,8].includes(M(a[s]-p))),shaFour=sha.some(s=>four(p,a[s])),shaOpp=sha.some(s=>a[s]===M(p+6)),ytFour=["擎羊","陀罗"].some(s=>four(p,a[s])),ytBoth=pair(["擎羊","陀罗"]),ytClamp=clamp(p,a["擎羊"],a["陀罗"]),storeSame=a["禄存"]===p,storeFour=four(p,a["禄存"]),luFour=four(p,pos[L]),resource=storeFour||luFour;
 check(ytClamp===storeSame,"clamp equivalence");
 const fireSame=["火星","铃星"].some(s=>a[s]===p),fireBoth=["火星","铃星"].every(s=>a[s]===p),fireFour=["火星","铃星"].some(s=>four(p,a[s])),emptySame=["地空","地劫"].some(s=>a[s]===p),emptyBoth=["地空","地劫"].every(s=>a[s]===p),jiSame=pos[J]===p,jiFour=four(p,pos[J]),xingFour=four(p,a["天刑"]);
 const fu=family==="天府",tan=family==="贪狼",xiang=family==="天相",kill=family==="七杀",po=family==="破军",solo=family==="独坐";
 const tanFire=["火星","铃星"].some(s=>a[s]===c["贪狼"]),tanLu=L==="贪狼",wuLuTanQuan=L==="武曲"&&Q==="贪狼";
 const l=M(p-1),rr=M(p+1);if(xiang)check(c["巨门"]===l&&c["天梁"]===rr,"xiang neighbors");
 const cai=xiang&&(L==="巨门"||(["太阳","天同","天机"].includes(L)&&pos[L]===l)),xing=xiang&&(pos[J]===l||(a["擎羊"]===l&&pos[J]===rr)||(a["擎羊"]===rr&&pos[J]===l));
 const gates={cq,fb,ky,cq_with_fb_or_ky:cq&&(fb||ky),cq_without_fb_ky:cq&&!fb&&!ky,cq_solo:solo&&cq,ytFour,ytBoth,ytClamp,storeSame,storeFour,store_other_four:storeFour&&!storeSame,luFour,resource,clamp_wu_ji:ytClamp&&J==="武曲",clamp_any_same_ji:ytClamp&&jiSame,clamp_partner_ji:ytClamp&&jiSame&&J!=="武曲",clamp_resource:ytClamp&&resource,fireSame,fireBoth,fireFour,fire_yt_both:fireSame&&ytBoth,fire_yt_any:fireSame&&ytFour,fire_siwu:fireSame&&[5,6].includes(p),wu_ke_lian_lu:K==="武曲"&&L==="廉贞"&&four(p,c["廉贞"]),wu_ji_or_tuo:J==="武曲"||a["陀罗"]===p,wu_ji_and_tuo:J==="武曲"&&a["陀罗"]===p,fu_resource_no_known_sha_ji_xing:fu&&resource&&!shaFour&&!jiFour&&!xingFour,fu_sha_trine_no_same:fu&&shaTrine&&!shaSame,fu_sha_same:fu&&shaSame,fu_ke:fu&&K==="天府",fu_ke_no_resource:fu&&K==="天府"&&!resource,tan_ji:tan&&J==="贪狼",tan_lu_no_known_sha_assist:tan&&tanLu&&!shaFour&&anyAssist,tan_lu_sha:tan&&tanLu&&shaFour,tan_fire:tan&&tanFire,tan_fire_wu_ke:tan&&tanFire&&K==="武曲",tan_wu_lu_quan:tan&&wuLuTanQuan,xiang_cai_proxy:cai,xiang_xing_proxy:xing,xiang_both_proxy:cai&&xing,kill_sha_trine_no_same:kill&&shaTrine&&!shaSame,kill_sha_four_no_same:kill&&shaFour&&!shaSame,kill_sha_same:kill&&shaSame,kill_fire_mao:kill&&p===3&&a["火星"]===p,kill_fire_you:kill&&p===9&&a["火星"]===p,kill_resource:kill&&resource,kill_any_sha_empty_same:kill&&(shaSame||emptySame),kill_both_groups_same:kill&&shaSame&&emptySame,solo_tan_fire:solo&&tanFire,solo_empty_same:solo&&emptySame,solo_empty_both:solo&&emptyBoth,po_lu:po&&L==="破军",po_lu_ky:po&&L==="破军"&&ky,po_lu_fb:po&&L==="破军"&&fb,po_lu_both:po&&L==="破军"&&ky&&fb,po_lu_neither:po&&L==="破军"&&!ky&&!fb,po_lian_ji_four:po&&J==="廉贞"&&jiFour,po_xing_same:po&&a["天刑"]===p};
 for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);total[k]??=0;row.counts[k]??=0;if(v){inc(total,k);inc(row.counts,k);witness[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],hua:hua.rows[g],ming:B[ming],aux:Object.fromEntries(Object.entries(a).map(([s,q])=>[s,B[q]]))}}}
 inc(row.cross,[kind,Number(cq),Number(fb||ky),Number(shaSame),Number(shaTrine),Number(resource)].join("|"));row.n++;n++;
 }}
 check(row.n===720,"site");bySite.push(row);
 }
 check(n===8640&&total.ytClamp===total.storeSame,"n/clamp");
 check(total.fireBoth===0&&total.solo_empty_both===0,"pair same");
 check(total.tan_wu_lu_quan===144&&total.po_lu===144,"bundles");
 const cross={};for(const k of ["禄","权","科","忌","无"]){cross[k]={sites_cq_support_full_2x2:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|").slice(1,3).join(""))).size===4).length,sites_local_remote_sha_full_2x2:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|").slice(3,5).join(""))).size===4).length}}
 scopes[role]={n,total,bySite,cross,witness};
 }
 const contrast=["甲","己","庚","壬","戊","癸"].map(s=>({stem:s,slots:hua.rows[hua.stems.indexOf(s)]}));
 return {experiment:"E070",n:25920,inventory,geometry,scopes,contrast,limits:["抽象正曜锚点未联动真实历法五行局；不同宫职不算独立真人样本","昌曲/辅弼/魁钺按双星均在实际四正为代理；无已核煞忌刑不等于完整无煞忌刑；财荫刑忌沿用E068宽代理，未裁决","火贪铃贪只检查贪狼与任一火铃同度，不声称完整格局；四煞空劫词组分列","武曲财星/行动/刚烈及传统职业场景非现实标签；整干四化不是独立干预","未核杂曜、纳音及完整运限反应；S6独立模型验收pending；不训练不拟合不进S8"]};
}
const paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs"},refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6"},H="f7750862ce0f6694c0273dc7f0f1ef75e20ae8f9";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(paths))read(k);
const r={...run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('properties'))),input_commit:H,input_blobs:refs};
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E070.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E070 OK')}else console.log(out);
