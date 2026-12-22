// E074 S7 Jumen material/structure audit; no fitted model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
function run(hua,grade,career,edges,properties){
 const M=x=>(x%12+12)%12,B=grade.branches,N=[...Array(12).keys()],lu=[2,3,5,6,5,6,8,9,11,0],check=(v,s)=>{if(!v)throw Error(s)},inc=(o,k)=>o[k]=(o[k]??0)+1;
 const chart=z=>Object.fromEntries(grade.stars.map((s,i)=>[s,M(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6])]));
 const four=(p,q)=>[0,4,6,8].includes(M(q-p));
 const source=career.trim().split("\n").map(JSON.parse).filter(r=>+r[0].slice(-3)>=663&&+r[0].slice(-3)<=704).map(r=>({id:r[0],page:r[1],condition:r[2],target:r[5],parents:Object.fromEntries(Object.entries(edges).map(([k,v])=>[k,v[r[0]]??null]))}));
 const star=properties.stars.find(s=>s.name==="巨门"),reviews=properties.mapping_review_records.filter(x=>x.review_record_id.startsWith("MR-JM-")),reviewCounts={};reviews.forEach(r=>inc(reviewCounts,r.mapping_disposition.value));
 const prev=source.filter(r=>r.condition.startsWith("前格")),inventory={claims:star.source_claims.map(x=>({id:x.claim_key,span:x.source_span_group,locator:x.source_locator})),span_groups:new Set(star.source_claims.map(x=>x.source_span_group)).size,candidates:star.candidate_properties.map(x=>({id:x.candidate_key,disposition:x.mapping_disposition})),reviews:reviewCounts,career_rows:source.length,explicit:source.filter(r=>r.condition.includes("巨门")).length,previous:prev.length,previous_linked:prev.filter(r=>Object.values(r.parents).some(x=>x!==null)).length,source};
 check(source.length===42&&reviews.length===20&&star.source_claims.length===20&&star.candidate_properties.length===20,"inventory");
 const geometry=[],scopes={};
 for(const [role,offset] of [["命",0],["事业",8]]){
 const total={},bySite=[],witness={};let n=0;
 for(const p of N){
 const c=chart(M(7-p)),ming=M(p+offset),family=["天机","天同","太阳"][p%3],same=c[family]===p,sg=grade.raw_primary[grade.stars.indexOf("太阳")][c["太阳"]],jg=grade.raw_primary[grade.stars.indexOf("巨门")][p],jg2=grade.raw_secondary[p][13-grade.stars.indexOf("巨门")],sf=four(p,c["太阳"]),bright=sf&&["庙","旺"].includes(sg),temple=sf&&sg==="庙",fallen=sf&&sg==="陷",jiFamily=family==="天机",tongFamily=family==="天同",sunFamily=family==="太阳";
 check(c["巨门"]===p&&[p,M(p+6)].includes(c[family])&&same===[1,2,3,7,8,9].includes(p),"family");
 const geom={site:B[p],family,relation:same?"同度":"相对",giant_grade:jg,giant_grade_secondary:jg2,source_prose_fallen:[4,10].includes(p),sun_site:B[c["太阳"]],sun_grade:sg,sun_relation:M(c["太阳"]-p),sun_four:sf,sun_bright:bright,sun_temple:temple,sun_fallen:fallen,fourStars:Object.fromEntries([0,4,6,8].map(d=>[d,Object.keys(c).filter(s=>c[s]===M(p+d))]))};if(role==="命")geometry.push(geom);
 const row={site:B[p],n:0,counts:{},cross:{}};
 for(const t of N){const m=M(ming-2+t),shen=M(m+2+t);check(M(m+2-t)===ming,"role");
 for(let y=0;y<60;y++){const g=y%10,b=y%12,a={"左辅":M(4+m),"右弼":M(10-m),"文昌":M(10-t),"文曲":M(4+t),"地空":M(11-t),"地劫":M(11+t),"天魁":[1,0,11,11,1,0,1,6,3,3][g],"天钺":[7,8,9,9,7,8,7,2,5,5][g],"禄存":lu[g],"擎羊":M(lu[g]+1),"陀罗":M(lu[g]-1),"天马":[2,11,8,5][b%4],"火星":M([2,3,1,9][b%4]+t),"铃星":M([10,10,3,10][b%4]+t),"天刑":M(9+m)};
 const pos={...c,...a},[L,Q,K,J]=hua.rows[g],kind=L==="巨门"?"禄":Q==="巨门"?"权":J==="巨门"?"忌":"无",jl=L==="巨门",jq=Q==="巨门",jj=J==="巨门",lq=jl||jq,pair=ss=>ss.every(s=>four(p,a[s])),any=ss=>ss.some(s=>four(p,a[s])),local=ss=>ss.some(s=>a[s]===p),bothLocal=ss=>ss.every(s=>a[s]===p);
 const cq=pair(["文昌","文曲"]),cqAny=any(["文昌","文曲"]),fb=pair(["左辅","右弼"]),fbAny=any(["左辅","右弼"]),ky=pair(["天魁","天钺"]),kyAny=any(["天魁","天钺"]),allSix=cq&&fb&&ky,threeAny=cqAny&&fbAny&&kyAny;
 const sha=["擎羊","陀罗","火星","铃星"],shaSame=local(sha),shaFour=any(sha),shaCount=sha.filter(s=>four(p,a[s])).length,empty=any(["地空","地劫"]),xing=four(p,a["天刑"]),fire=local(["火星","铃星"]),fireBoth=bothLocal(["火星","铃星"]),store=four(p,a["禄存"]),storeSame=a["禄存"]===p,ma=four(p,a["天马"]),resource=store||four(p,pos[L]),good=[L,Q,K].some(s=>four(p,pos[s])),cqJi=["文昌","文曲"].includes(J)&&four(p,pos[J]);
 const zw=[0,6].includes(p),cx=[4,10].includes(p),sh=[5,11].includes(p),mao=p===3,mingScope=role==="命",careerScope=role==="事业",jiLu=L==="天机",mBase=mingScope&&mao&&(jl||jiLu)&&store,chen=mingScope&&p===4&&jl&&J==="文昌"&&a["文昌"]===p&&c["天同"]===M(p+6)&&Q==="太阳"&&sf,stone=mingScope&&zw,gradeConflict=cx&&jg!=="陷";
 const gates={jiFamily,tongFamily,sunFamily,same,sunFour:sf,sunBright:bright,sunTemple:temple,sunFallen:fallen,sunOutside:!sf,sunBrightOutsideSunFamily:bright&&!sunFamily,sunBrightSunFamily:bright&&sunFamily,proseFallen:cx,tableFallen:jg==="陷",proseTableConflict:gradeConflict,jl,jq,jj,lq,jiFamily_lq:jiFamily&&lq,jiFamily_lq_no_same_sha:jiFamily&&lq&&!shaSame,jiFamily_lq_no_four_sha:jiFamily&&lq&&!shaFour,bright_ji:bright&&jj,temple_ji:temple&&jj,fallen_ji:fallen&&jj,ji_sha_four:jj&&shaFour,ji_sha_empty_xing:jj&&shaFour&&empty&&xing,ji_no_sha_four:jj&&!shaFour,ji_one_or_less_sha:jj&&shaCount<=1,bright_ji_sha:bright&&jj&&shaFour,cq,cqAny,fb,fbAny,ky,kyAny,cq_no_fb:cq&&!fb,fb_no_cq:fb&&!cq,cq_fb:cq&&fb,neither_cq_fb:!cq&&!fb,cq_ji:cq&&jj,fb_ji:fb&&jj,fire,fireBoth,stone,stone_AND:stone&&jl&&jq,stone_OR:stone&&lq,stone_lu:stone&&jl,stone_quan:stone&&jq,stone_lu_or_quan_or_store:stone&&(lq||store),stone_lu_or_quan_or_good:stone&&(lq||good),chen_base:mingScope&&p===4&&jl,chen_strict:chen,chen_no_sha_four:chen&&!shaFour,chen_sha_four:chen&&shaFour,mao_base:mBase,mao_giant_lu:mingScope&&mao&&jl&&store,mao_ji_lu:mingScope&&mao&&jiLu&&store,mao_no_same_sha:mBase&&!shaSame,mao_no_four_sha:mBase&&!shaFour,mao_all_six:mBase&&allSix,mao_no_same_all_six:mBase&&!shaSame&&allSix,mao_no_four_all_six:mBase&&!shaFour&&allSix,mao_no_same_three_any:mBase&&!shaSame&&threeAny,mao_no_four_three_any:mBase&&!shaFour&&threeAny,career_zw_sun_wealth:careerScope&&zw&&c["太阳"]===M(ming-4),career_zw_sun_wealth_good:careerScope&&zw&&c["太阳"]===M(ming-4)&&good,career_zw_resource:careerScope&&zw&&resource,career_zw_yang:careerScope&&zw&&a["擎羊"]===p,career_cx_ji_sha:careerScope&&cx&&jj&&shaFour,career_cx_fire:careerScope&&cx&&fire,career_sh_luma:careerScope&&sh&&resource&&ma,career_sh_cq:careerScope&&sh&&cq,career_sh_cq_ji:careerScope&&sh&&cqJi,career_sh_sha_ji:careerScope&&sh&&shaFour&&jj,career_sh_lq_ky:careerScope&&sh&&lq&&ky,career_sh_lq_ky_any:careerScope&&sh&&lq&&kyAny,career_sh_fire:careerScope&&sh&&fire,career_reputation_proxy:careerScope&&(jl||storeSame)};
 for(const [k,v] of Object.entries(gates)){check(typeof v==="boolean",k);total[k]??=0;row.counts[k]??=0;if(v){inc(total,k);inc(row.counts,k);witness[k]??={site:B[p],year:hua.stems[g]+B[b],month:m+1,hour:B[t],hua:hua.rows[g],ming:B[ming],shen:B[shen],aux:Object.fromEntries(Object.entries(a).map(([s,q])=>[s,B[q]]))}}}
 inc(row.cross,[kind,Number(cq),Number(fb),Number(shaFour)].join("|"));row.n++;n++;
 }}
 check(row.n===720,"site");bySite.push(row);
 }
 check(n===8640&&total.jl===864&&total.jq===864&&total.jj===864&&total.sunFour===5760&&total.sunBright===2880&&total.sunTemple===720&&total.sunBrightOutsideSunFamily===1440&&total.fireBoth===0,"denominator");
 check(total.stone_AND===0&&total.stone_OR===(role==="命"?288:0)&&total.chen_strict===(role==="命"?6:0),"special");
 check(total.cq_no_fb+total.fb_no_cq+total.cq_fb+total.neither_cq_fb===n,"partition");
 const cross={};for(const k of ["禄","权","忌","无"]){cross[k]={sites_cq_fb_full_2x2:bySite.filter(r=>new Set(Object.keys(r.cross).filter(x=>x.startsWith(k+"|")).map(x=>x.split("|").slice(1,3).join(""))).size===4).length}}
 scopes[role]={n,total,bySite,cross,witness};
 }
 check(hua.rows.every(r=>!(r[0]==="巨门"&&r[1]==="巨门")),"single stem");
 check(N.filter(t=>M(10-t)===4).join()==="6","Chen hour");
 check(geometry.every((x,p)=>x.sun_relation===M(4-2*p)),"solar relative offset");
 const maoParity=N.map(t=>{const m=M(1+t),p=3,cqAny=[M(10-t),M(4+t)].some(q=>four(p,q)),fbAny=[M(4+m),M(10-m)].some(q=>four(p,q));return {hour:B[t],cqAny,fbAny}});
 check(maoParity.every(x=>!(x.cqAny&&x.fbAny)),"Mao parity");check(scopes["命"].total.mao_no_same_three_any===0,"Mao support");
 return {experiment:"E074",n:17280,inventory,geometry,scopes,contrast:["丁","辛","癸","乙","甲","庚","戊"].map(s=>({stem:s,slots:hua.rows[hua.stems.indexOf(s)]})),independent_checks:{stone_joint_stems:0,chen_hour:"午",chen_compatible_years:6,sun_offset:"(4-2p) mod 12",maoParity},limits:["抽象锚点未联动出生历法五行局；非真人样本","石中隐玉禄权合取/析取以及初级讲义宽口径并列，不裁决","深造通论辰戌陷与固定表不同，保留原值；庙、庙旺分开","事业实际职业、刑耗完整范围、煞刑轻重、吉曜全集未知；所有计数仅局部结构代理","仅原局材料覆盖，不训练不拟合不进S8；S6独立模型验收pending"]};
}
const paths={"hua":"research/autoresearch/E051_fixture.json","grade":"research/autoresearch/E053_fixture.json","career":"research/autoresearch/p09.jsonl","edges":"research/autoresearch/edges.json","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","aux":"research/autoresearch/e050.mjs","life":"research/autoresearch/E052_fixture.json","minor":"research/autoresearch/e054.mjs"},refs={"hua":"88154189cc2348e49ffdb7bce38751695e0957d7","grade":"3a92c45935eeb1593de708238cc4b2b3277b4ede","career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","edges":"5ed145257cf428b3affbffbae1bbfe3ae96d0fb8","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","aux":"f9765e2e87145938785b3691ed456b94b39dc1ab","life":"c7bf3653b064840ca4e88c8a6824afbb11aac6f3","minor":"6db49e1f944fb997688f6e183cb488e324f560f6"},H="3395ba390a03311f4f6c903b355fb6af44602352";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
for(const k of Object.keys(paths))read(k);
const r={...run(JSON.parse(read('hua')),JSON.parse(read('grade')),read('career'),JSON.parse(read('edges')),JSON.parse(read('properties'))),input_commit:H,input_blobs:refs};
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E074.json',import.meta.url),'utf8'))throw Error('mismatch');console.log('E074 OK')}else console.log(out);
