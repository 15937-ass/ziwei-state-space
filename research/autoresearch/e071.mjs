// E071 S7 Tiantong source coverage; no fitted model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,properties){
 const M=x=>(x%12+12)%12,B=grade.branches,N=[...Array(12).keys()],lu=[2,3,5,6,5,6,8,9,11,0],check=(v,s)=>{if(!v)throw Error(s)},inc=(o,k)=>o[k]=(o[k]??0)+1;
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const four=(p,q)=>[0,4,6,8].includes(M(q-p)),clamp=(p,a,b)=>[M(p-1),M(p+1)].every(v=>[a,b].includes(v));
 const source=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=398&&+r[0].slice(-3)<=457).map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const star=properties.stars.find(s=>s.name==="天同"),reviews=properties.mapping_review_records.filter(x=>x.review_record_id.startsWith("MR-TT-")),reviewCounts={};
 reviews.forEach(r=>inc(reviewCounts,r.mapping_disposition.value));check(source.length===60&&star.source_claims.length===13&&reviews.length===18,"inventory");
 const prev=source.filter(r=>r.condition.startsWith("前格")),inventory={claims:star.source_claims.map(x=>({id:x.claim_key,span:x.source_span_group,locator:x.source_locator,excluded:x.claim_key==="TT-010-SOURCE-MISMATCH"})),span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,candidates:star.candidate_properties.map(x=>({id:x.candidate_key,disposition:x.mapping_disposition})),reviews:reviewCounts,career_rows:source.length,explicit:source.filter(r=>r.condition.includes("天同")).length,previous:prev.length,previous_linked:prev.filter(r=>Object.values(r.parents).some(x=>x!==null)).length,source};
 const scopes={},geometry=[];
 for(const [role,offset] of [["命",0],["事业",8]]){
 const total={},bySite=[],witness={};let n=0;
 for(const p of N){
 const z=M(p+5),c=chart(z);check(c["天同"]===p,"anchor");
 const family=["太阴","巨门","天梁"].filter(s=>[p,M(p+6)].includes(c[s]));check(family.length===1,"family");
 const partner=family[0],same=c[partner]===p,expected=["太阴","巨门","天梁","太阴","巨门","天梁"][p%6];check(partner===expected&&same===(p%6<3),"source families");
 const geom={site:B[p],partner,relation:same?"同度":"相对",grade:grade.raw_primary[grade.stars.indexOf("天同")][p],fourStars:Object.fromEntries([0,4,6,8].map(d=>[d,Object.keys(c).filter(s=>c[s]===M(p+d))]))};
 if(role==="命")geometry.push(geom);
 const row={site:B[p],partner,relation:geom.relation,n:0,counts:{},cross:{}},ming=M(p+offset);
 for(const t of N){const m=M(ming-2+t);check(M(m+2-t)===ming,"role");
 for(let y=0;y<60;y++){const g=y%10,b=y%12,a={"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m)};
 const pos={...c,...a},[L,Q,K,J]=hua.rows[g],kind=L==="天同"?"禄":Q==="天同"?"权":K==="天同"?"科":J==="天同"?"忌":"无",ji=kind==="忌";
 const pair=ss=>ss.every(s=>four(p,a[s])),cq=pair(["文昌","文曲"]),fb=pair(["左辅","右弼"]),ky=pair(["天魁","天钺"]),anyAssist=["左辅","右弼","文昌","文曲","天魁","天钺"].some(s=>four(p,a[s]));
 const sha=["擎羊","陀罗","火星","铃星"],shaSame=sha.some(s=>a[s]===p),shaFour=sha.some(s=>four(p,a[s])),shaAllSame=sha.every(s=>a[s]===p),shaAllFour=sha.every(s=>four(p,a[s])),fireSame=["火星","铃星"].some(s=>a[s]===p),fireFour=["火星","铃星"].some(s=>four(p,a[s])),fireOppOrSame=["火星","铃星"].some(s=>[p,M(p+6)].includes(a[s])),fireBothSame=["火星","铃星"].every(s=>a[s]===p);
 const storeSame=a["禄存"]===p,storeFour=four(p,a["禄存"]),luFour=four(p,pos[L]),resource=storeFour||luFour,goodHua=[L,Q,K].some(s=>four(p,pos[s])),threeGood=[L,Q,K].every(s=>four(p,pos[s])),jiOpp=pos[J]===M(p+6),jiFour=four(p,pos[J]),horseFour=four(p,a["天马"]),horseSame=a["天马"]===p,emptySame=["地空","地劫"].some(s=>a[s]===p);
 const yin=partner==="太阴"&&same,ju=partner==="巨门"&&same,liang=partner==="天梁"&&same,liangFamily=partner==="天梁";
 const reverse14=p===10&&g===3&&Q==="天同"&&L==="太阴"&&K==="天机"&&J==="巨门"&&jiOpp&&threeGood;
 const careerJiYin=p===10&&c["太阴"]===M(ming-8)&&c["天机"]===M(ming-8);
 const maBase=p===6&&yin&&a["擎羊"]===p,maBingXu=maBase&&g===2&&b===10,maBingWu=maBase&&[2,4].includes(g);
 const gates={lu_or_store_same:kind==="禄"||storeSame,resource,resource_sha_four:resource&&shaFour,no_resource_sha_four:!resource&&shaFour,lu_sha_four:kind==="禄"&&shaFour,cq_sha_four:cq&&shaFour,cq_yang:cq&&four(p,a["擎羊"]),fb,fb_ji:fb&&ji,fb_not_ji:fb&&!ji,ky,ji,ji_sha_same:ji&&shaSame,ji_no_sha_same:ji&&!shaSame,ji_no_sha_four:ji&&!shaFour,ji_all_sha_same:ji&&shaAllSame,ji_all_sha_four:ji&&shaAllFour,ji_yang_same:ji&&a["擎羊"]===p,ji_tuo_same:ji&&a["陀罗"]===p,ji_fire_same:ji&&fireSame,fireBothSame,fireOppOrSame,emptySame,maBase,maBingXu,maBingWu,ma_bing:maBase&&g===2,ma_wu:maBase&&g===4,reverse14,reverse14_ming_career:reverse14&&careerJiYin&&role==="命",reverse178:p===10&&ji,reverse_both:reverse14&&p===10&&ji,reverse14_sha:reverse14&&shaFour,reverse178_sha:p===10&&ji&&shaFour,three_good_ji_opp:threeGood&&jiOpp,liang_stable_proxy:liang&&(goodHua||[p,M(p+6)].includes(a["禄存"])),liang_stable_self_hua_proxy:liang&&([L,Q,K].some(s=>pos[s]===p)||[p,M(p+6)].includes(a["禄存"])),liang_stable_horse:liang&&(goodHua||[p,M(p+6)].includes(a["禄存"]))&&horseFour,liang_family_horse:liangFamily&&horseFour,liang_family_horse_same:liangFamily&&horseSame,liang_fire:liang&&fireFour,liang_lu_horse_four:liang&&resource&&horseFour,liang_lu_horse_same:liang&&(a["禄存"]===a["天马"]||pos[L]===a["天马"])&&horseFour,liang_good_cq_same:liang&&goodHua&&a["文昌"]===p&&a["文曲"]===p,liang_ke:liang&&K==="天梁",yin_resource:yin&&resource,yin_lu:yin&&kind==="禄",yin_yin_ji:yin&&J==="太阴",yin_tong_ji:yin&&ji,yin_tong_ji_fire:yin&&ji&&fireFour,yin_resource_yin_ji:yin&&resource&&J==="太阴",ju_tong_ji:ju&&ji,ju_ju_ji:ju&&J==="巨门",ju_tong_lu:ju&&kind==="禄",ju_ju_lu:ju&&L==="巨门",ju_tong_ji_sha:ju&&ji&&shaFour,ju_ju_ji_sha:ju&&J==="巨门"&&shaFour,ju_ji_sha_xing:ju&&jiFour&&shaFour&&four(p,a["天刑"]),ju_all_six:ju&&cq&&fb&&ky,ji_chenxu_chouwei:ji&&[1,4,7,10].includes(p)};
 for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);total[k]??=0;row.counts[k]??=0;if(v){inc(total,k);inc(row.counts,k);witness[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],hua:hua.rows[g],ming:B[ming],aux:Object.fromEntries(Object.entries(a).map(([s,q])=>[s,B[q]]))}}}
 inc(row.cross,[kind,Number(shaSame),Number(shaFour),Number(resource),Number(fb)].join("|"));row.n++;n++;
 }}
 check(row.n===720,"site");bySite.push(row);
 }
 check(n===8640&&total.ji===864&&total.ji_sha_same+total.ji_no_sha_same===864,"denominator");
 check(total.reverse14===72&&total.reverse178===72&&total.reverse_both===0&&total.reverse14_ming_career===(role==="命"?72:0),"reverse");
 check(total.maBingXu===12&&total.maBingWu===144&&total.ma_bing===72&&total.ma_wu===72,"ma year");
 check(total.ji_all_sha_same===0&&total.fireBothSame===0,"literal conjunction");
 check(total.yin_yin_ji===144&&total.yin_tong_ji===144&&total.ju_tong_ji===144&&total.ju_ju_ji===144,"bundles");
 const cross={};for(const k of ["禄","权","科","忌","无"]){cross[k]={sites_sha_resource_full_2x2:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>{const v=x.split("|");return v[2]+v[3]})).size===4).length,sites_sha_same_both:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|")[1])).size===2).length,sites_fb_both:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|")[4])).size===2).length}}
 scopes[role]={n,total,bySite,cross,witness};
 }
 const contrast=["乙","丙","丁","戊","庚","辛"].map(s=>({stem:s,slots:hua.rows[hua.stems.indexOf(s)]}));
 return {experiment:"E071",n:17280,inventory,geometry,scopes,contrast,limits:["抽象正曜锚点未联动真实历法五行局；非真人样本","TT-010来源错配继续隔离；同阴宁静仅紫杀行运，未测实际运限；原文不自行校改","马头带剑丙戌字面与丙戊上下文候选并列；反背p14和p178不同，不自动等同完整格局","三吉化、禄马、煞、成对辅佐等只为已核结构代理；未核桃花、天才、龙池凤阁、墓、刑耗全集等","事业开创、享受、受助、稳定及历史结果不赋真值；整干绑定非独立干预；不拟合、不训练、不进S8；S6独立模型验收pending"]};
}
const paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs"},refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6"},H="43f06230fecf7cc552a6c1024d3a73c769f5f081";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(paths))read(k);
const r={...run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('properties'))),input_commit:H,input_blobs:refs};
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E071.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E071 OK')}else console.log(out);
