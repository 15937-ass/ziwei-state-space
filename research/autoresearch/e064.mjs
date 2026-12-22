// E064: source coverage and bounded legal main-star comparisons; no fit.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
function run(career,properties,hua){
 const require=(v,m)=>{if(!v)throw Error(m)};
 const B="子丑寅卯辰巳午未申酉戌亥",mod=x=>(x+120)%12;
 const charts=Array.from({length:12},(_,z)=>{let c=Array.from({length:12},()=>[]);for(const [names,b,off] of [[["紫微","天机","太阳","武曲","天同","廉贞"],z,[0,-1,-3,-4,-5,-8]],[["天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"],4-z,[0,1,2,3,4,5,6,10]]])names.forEach((n,i)=>c[mod(b+off[i])].push(n));return c.map(x=>x.sort())});
 const pos=(c,s)=>c.findIndex(x=>x.includes(s)),rel=(c,p,s)=>mod(pos(c,s)-p),view=(c,p)=>[0,4,8,6].map(d=>c[mod(p+d)]);
 const rows=career.trim().split("\n").map(JSON.parse), idx=id=>rows.find(x=>x[0]===id);
 require(rows.length===888&&new Set(rows.map(x=>x[0])).size===888,"career identity");
 require(properties.stars.length===14&&properties.mapping_review_records.length===241,"candidate identity");
 const total=properties.stars.reduce((n,s)=>n+s.candidate_properties.length,0),claims=properties.stars.reduce((n,s)=>n+s.source_claims.length,0);
 require(total===182&&claims===250,"candidate count");
 const supported=properties.mapping_review_records.filter(r=>r.target_ref.endsWith("QI-01")&&r.mapping_disposition.value==="supported_candidate").map(r=>r.review_record_id);
 require(supported.length===2,"directional candidates");
 const sections={sun:rows.filter(x=>+x[0].slice(-3)>=256&&+x[0].slice(-3)<=335),moon:rows.filter(x=>+x[0].slice(-3)>=581&&+x[0].slice(-3)<=622)};
 const counts=Object.fromEntries(Object.entries(sections).map(([k,v])=>[k,{rows:v.length,explicit:v.filter(x=>/太阳|太阴/.test(x[2])).length,previous:v.filter(x=>x[2].startsWith("前格")).length}]));
 const focus=[];
 charts.forEach((c,z)=>{for(const s of ["太阳","太阴"]){let p=pos(c,s);let partner=s==="太阳"?["太阴","巨门","天梁"]:["太阳","天机","天同"];let q=partner.map(t=>[t,rel(c,p,t)]).filter(x=>x[1]===0||x[1]===6);require(q.length===1,"unique family");focus.push({z:B[z],p:B[p],s,family:q[0][0],relation:q[0][1],four:view(c,p),role:"事业",natal_m:B[mod(p+8)]})}});
 const families={};for(const x of focus){let k=x.s+"/"+x.family+"/"+x.relation;(families[k]??=[]).push([x.z,x.p])}
 const shared=[];for(let z=0;z<12;z++){let a=focus[2*z],b=focus[2*z+1];if(a.p===b.p)shared.push({z:a.z,branch:a.p})}
 const exactBranchRelation={};for(let s of ["太阳","太阴"]){let a=focus.filter(x=>x.s===s);exactBranchRelation[s]={branches:new Set(a.map(x=>x.p)).size,branch_to_family_relation_unique:a.every(x=>a.filter(y=>y.p===x.p).every(y=>y.family===x.family&&y.relation===x.relation)),family_pair_same_branch:0}}
 const stemRecords=[];for(const x of focus.filter(x=>x.s==="太阴"&&x.family==="太阳"&&x.relation===6)){let c=charts[B.indexOf(x.z)],p=B.indexOf(x.p);for(let i=0;i<hua.stems.length;i++){let r=hua.rows[i];let k=r.indexOf("太阳");if(k===0||k===3)stemRecords.push({z:x.z,p:x.p,stem:hua.stems[i],sun_hua:hua.kinds[k],other_hua:r.map((s,j)=>({star:s,kind:hua.kinds[j],relative_major_position:c.some(t=>t.includes(s))?rel(c,p,s):null})).filter(t=>t.star!=="太阳")})}}
 const pairs=stemRecords.filter(x=>x.sun_hua==="禄").map(x=>{let y=stemRecords.find(y=>y.z===x.z&&y.sun_hua==="忌");return {z:x.z,p:x.p,lu:x.stem,ji:y.stem,other_transform_slots_changed:x.other_hua.filter((t,i)=>JSON.stringify(t)!==JSON.stringify(y.other_hua[i])).length,lu_other:x.other_hua,ji_other:y.other_hua}});
 const rules=["CA03-256","CA03-257","CA03-258","CA03-272","CA03-273","CA03-274","CA03-278","CA03-287","CA03-288","CA03-292","CA03-294","CA03-295","CA04-304","CA04-305","CA04-306","CA04-307","CA04-310","CA04-311","CA04-312","CA04-318","CA04-319","CA04-331","CA04-332","CA06-581","CA06-582","CA06-593","CA06-594","CA06-598","CA07-614","CA07-615","CA07-617"].map(id=>{let r=idx(id);require(!!r,id);return r});
 return {experiment:"E064",candidate_inventory:{stars:14,claims,total,reviews:241,supported_QI01:supported},career:{all:888,explicit_sun_or_moon:rows.filter(x=>/太阳|太阴/.test(x[2])).length,sections:counts,selected:rules},geometry:{focus_count:focus.length,distinct_charts:12,half_turn_groups:6,families,shared,exactBranchRelation,focus},fourhua_contrast:{eligible_layouts:pairs.length,rows:stemRecords,pairs,isolated_single_change:pairs.filter(x=>x.other_transform_slots_changed===0).length},independent_directional_targets:0,model_gate:"pending",limits:["source-specific coverage only; same author, not independent expert judgments","abstract main-star layouts and separately crossed stem rows, not verified birth snapshots","lexical counts do not close antecedents","not all modifiers calculated; unknown is not absent","no fit or model test"]};
}
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../..');
const refs={"career":"91940748bf96ea519bfd1c58fe7a347e048cb48c","properties":"ebb1e332d897b5b72b951a3c7be7f1df93f7f984","hua":"88154189cc2348e49ffdb7bce38751695e0957d7","layout":"4a7cb0aeac523ccdd4f4cd09db480d5475e7b7fa"};
const paths={"career":"research/autoresearch/p09.jsonl","properties":"knowledge/core/14star-property-normalization/14STAR_PROPERTY_NORMALIZATION_BASELINE_v0.1.json","hua":"research/autoresearch/E051_fixture.json","state":"research/autoresearch/state.json","layout":"research/autoresearch/e045.py"};
const read=k=>{const b=fs.readFileSync(path.join(root,paths[k]));const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(sha!==refs[k])throw Error('input blob changed '+k);return b.toString('utf8')};
const r=run(read('career'),JSON.parse(read('properties')),JSON.parse(read('hua')));r.input_commit="62e8f601103042aaa16573e7ba3b34cab56909f7";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(path.join(dir,'E064.json'),'utf8'))throw Error('result mismatch');console.log('E064 OK')}else console.log(out);
