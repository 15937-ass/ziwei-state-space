// E069 S7 source coverage, no fitted model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,properties){
 const M=x=>(x%12+12)%12,B=grade.branches,N=[...Array(12).keys()],lu=[2,3,5,6,5,6,8,9,11,0],check=(v,s)=>{if(!v)throw Error(s)},inc=(o,k)=>o[k]=(o[k]??0)+1;
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const four=(p,q)=>[0,4,6,8].includes(M(q-p)),clamp=(p,a,b)=>[M(p-1),M(p+1)].every(v=>[a,b].includes(v)),gradeOf=(s,p)=>grade.raw_primary[grade.stars.indexOf(s)][p];
 const source=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=153&&+r[0].slice(-3)<=255).map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const star=properties.stars.find(s=>s.name==="天机"),reviews=properties.mapping_review_records.filter(x=>x.review_record_id.startsWith("MR-TJ-")),reviewCounts={};
 reviews.forEach(r=>inc(reviewCounts,r.mapping_disposition.value));check(source.length===103&&star.source_claims.length===15&&reviews.length===17,"inventory");
 const previous=source.filter(r=>r.condition.startsWith("前格")),inventory={claims:star.source_claims.map(x=>({id:x.claim_key,span:x.source_span_group,locator:x.source_locator})),span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,candidates:star.candidate_properties.map(x=>({id:x.candidate_key,disposition:x.mapping_disposition})),reviews:reviewCounts,career_rows:source.length,explicit:source.filter(r=>r.condition.includes("天机")).length,previous:previous.length,previous_linked:previous.filter(r=>Object.values(r.parents).some(x=>x!==null)).length,source};
 const scopes={},geometry=[];
 for(const role of ["命","事业"]){
 const total={},bySite=[],witness={},negative={};let n=0;
 for(const p of N){
 const z=M(p+1),c=chart(z);check(c["天机"]===p,"anchor");
 const family=["巨门","天梁","太阴"].filter(s=>[p,M(p+6)].includes(c[s]));check(family.length===1,"family");
 const partner=family[0],relation=c[partner]===p?"同度":"相对",expected=["巨门","天梁","太阴","巨门","天梁","太阴"][p%6];check(partner===expected&&relation===([2,3,4].includes(p%6)?"同度":"相对"),"source families");
 const jmtl=["天机","太阴","天同","天梁"].every(s=>four(p,c[s])),yin=partner==="太阴"&&relation==="同度",ju=partner==="巨门"&&relation==="同度",liang=partner==="天梁"&&relation==="同度";
 const zfClamp=clamp(p,c["紫微"],c["天府"])&&c["紫微"]===c["贪狼"],sunGrade=gradeOf("太阳",c["太阳"]),sunBright=["庙","旺"].includes(sunGrade),sunToJu=four(c["巨门"],c["太阳"]),tjJuOpp=c["巨门"]===M(p+6);
 const geom={site:B[p],partner,relation,jmtl,zi_tan_fu_clamp:zfClamp,sunGrade,sun_to_ju_offset:M(c["太阳"]-c["巨门"]),ju_offset:M(c["巨门"]-p),grade:gradeOf("天机",p),fourStars:Object.fromEntries([0,4,6,8].map(d=>[d,Object.keys(c).filter(s=>c[s]===M(p+d))]))};
 if(role==="命")geometry.push(geom);
 const row={site:B[p],n:0,counts:{},hua_by_support:{}},ming=M(p+(role==="事业"?8:0));
 for(const t of N){const m=M(ming-2+t);check(M(m+2-t)===ming,"role");
 for(let y=0;y<60;y++){const g=y%10,b=y%12,a={"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m)};
 const pos={...c,...a},[L,Q,K,J]=hua.rows[g],kind=L==="天机"?"禄":Q==="天机"?"权":K==="天机"?"科":J==="天机"?"忌":"无";
 const cq=clamp(p,a["文昌"],a["文曲"]),fb=clamp(p,a["火星"],a["铃星"]),oneFire=["火星","铃星"].some(s=>a[s]===p),bothFire=["火星","铃星"].every(s=>a[s]===p),anySha=["擎羊","陀罗","火星","铃星"].some(s=>four(p,a[s])),anyEmpty=["地空","地劫"].some(s=>four(p,a[s])),anyMove=four(p,a["天马"]),anyAssist=["左辅","右弼","文昌","文曲","天魁","天钺"].some(s=>four(p,a[s]));
 const kyStrict=["天魁","天钺"].every(s=>[p,M(p+6)].includes(a[s])),kyBroad=["天魁","天钺"].every(s=>four(p,a[s]));
 const gates={jmtl,zfClamp,cq,fb,cq_fb:cq&&fb,oneFire,bothFire,kyStrict,kyBroad,ky_scope_diff:kyBroad&&!kyStrict,tianque_four_proxy:sunBright&&sunToJu&&tjJuOpp,tianque_opposition_proxy:sunBright&&[0,6].includes(M(c["太阳"]-c["巨门"]))&&tjJuOpp,ji_any_sha:kind==="忌"&&anySha,ji_any_empty:kind==="忌"&&anyEmpty,ji_any_move:kind==="忌"&&anyMove,ji_all_three_proxy:kind==="忌"&&anySha&&anyEmpty&&anyMove,ji_any_three_proxy:kind==="忌"&&(anySha||anyEmpty||anyMove),ji_none_known_three:kind==="忌"&&!anySha&&!anyEmpty&&!anyMove,quan_fb_same:kind==="权"&&a["左辅"]===p&&a["右弼"]===p,ke_cq_clamp:kind==="科"&&cq,lu_cq_clamp:kind==="禄"&&cq,quan_any_sha:kind==="权"&&anySha,quan_no_known_sha:kind==="权"&&!anySha,wu_lu_yin_ji_wealth:p===6&&kind==="禄"&&J==="太阴"&&c["太阴"]===M(ming-4)&&role==="事业",yin_lu_ji:yin&&kind==="禄"&&J==="太阴",yin_lu_ke_quan:yin&&K==="天机"&&L==="太阴"&&Q==="天同"&&four(p,c["天同"]),yin_ziquan_fuke_clamp:yin&&Q==="紫微"&&K==="天府"&&clamp(p,c["紫微"],c["天府"]),ju_lu_same:ju&&L==="巨门",ju_tj_lu_same:ju&&L==="天机",ju_lu_or_store_same:ju&&(pos[L]===p||a["禄存"]===p),ju_lu_or_store_and_fire:ju&&(pos[L]===p||a["禄存"]===p)&&oneFire,ju_tj_ji:ju&&J==="天机",ju_ju_ji:ju&&J==="巨门",liang_empty_same:liang&&["地空","地劫"].some(s=>a[s]===p),liang_both_empty_same:liang&&["地空","地劫"].every(s=>a[s]===p),sihai_ke_ming_ju_ji:[5,11].includes(p)&&kind==="科"&&J==="巨门"&&c["巨门"]===ming&&c["天同"]===ming&&role==="事业",assist_and_sha:anyAssist&&anySha};
 for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);total[k]??=0;row.counts[k]??=0;if(v){inc(total,k);witness[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],hua:hua.rows[g],ming:B[ming]}}else negative[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],hua:hua.rows[g],ming:B[ming]}}
 inc(row.hua_by_support,kind+"|"+Number(anySha)+"|"+Number(cq));n++;row.n++;
 }}
 check(row.n===720,"denominator");bySite.push(row);
 }
 check(n===8640,"n");check(total.yin_lu_ji===144&&total.yin_lu_ke_quan===144&&total.yin_ziquan_fuke_clamp===144,"stem bundles");check(total.sihai_ke_ming_ju_ji===(role==="事业"?144:0),"scope");check(total.wu_lu_yin_ji_wealth===(role==="事业"?72:0),"wealth");check(total.zfClamp===1440,"clamp");
 const cross={};for(const kind of ["禄","权","科","忌","无"]){cross[kind]={sites_sha_both:bySite.filter(r=>Object.keys(r.hua_by_support).some(k=>k.startsWith(kind+"|0|"))&&Object.keys(r.hua_by_support).some(k=>k.startsWith(kind+"|1|"))).length,sites_cq_both:bySite.filter(r=>Object.keys(r.hua_by_support).some(k=>k.startsWith(kind+"|")&&k.endsWith("|0"))&&Object.keys(r.hua_by_support).some(k=>k.startsWith(kind+"|")&&k.endsWith("|1"))).length}}
 scopes[role]={n,total,bySite,cross,witness,negative};
 }
 const contrast=["乙","丙","丁","戊","辛","壬"].map(s=>({stem:s,slots:hua.rows[hua.stems.indexOf(s)]}));
 return {experiment:"E069",n:17280,inventory,geometry,scopes,contrast,limits:["抽象紫微锚点独立于五行局与生日；不是正式排盘或真人样本","机月同梁为四正实际星名覆盖代理，不是完整格局判定；天阙照射/朝冲、魁钺同宫对拱、火铃/空劫组词分别保留代理口径","未核天才、龙池凤阁、博士、天虚阴煞、天巫、虚耗等；缺项不当不存在","事业稳定、计划、机会、应象均为来源主张，不赋标签；整干绑定非独立干预","运限天机及禄忌相冲留待时层条件闭合；S6模型验收pending；不训练、不拟合、不进S8"]};
}
const paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs"},refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6"},H="69e428284c7162bedc2be2b8149ce12ae5853d00";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(paths))read(k);
const r={...run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('properties'))),input_commit:H,input_blobs:refs};
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E069.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E069 OK')}else console.log(out);
