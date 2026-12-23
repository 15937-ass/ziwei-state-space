// E085 finite observation classes and exact fixed-subset query minima.
import fs from 'node:fs';
import crypto from 'node:crypto';
function run(old,hua,grade){
 const req=(v,m)=>{if(!v)throw Error(m)},B=grade.branches,mod=x=>(x%12+12)%12;
 const fields=old.contract.input_fields.slice(1),names=old.contract.output_fields;
 const AND=(...v)=>v.includes(false)?false:v.every(x=>x===true)?true:null,OR=(...v)=>v.includes(true)?true:v.every(x=>x===false)?false:null;
 const eq=(x,y)=>x===null?null:x===y,four=(a,b)=>a===null||b===null?null:[0,4,6,8].includes(mod(B.indexOf(b)-B.indexOf(a)));
 function evaluate(x){let a=eq(x.grade,"庙"),b=eq(x.hua,"禄"),c=OR(four(x.branch,x.horse),four(x.branch,x.fire)),d=four(x.branch,x.bell);return [a,b,c,d,AND(a,b),AND(a,b,c),AND(a,OR(c,d))]}
 const targets={"太阳":[6],"太阴":[4,5]};
 const uniq=new Map(),fullCounts={};let n=0;
 const bump=(x,k,v=1)=>x[k]=(x[k]??0)+v;
 for(let z=0;z<12;z++)for(let s of ["太阳","太阴"]){
 const i=grade.stars.indexOf(s),p=mod(i<6?z+grade.geometry.zi_offsets[i]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[i-6]);
 for(let t=0;t<12;t++)for(let y=0;y<60;y++){
 let g=y%10,b=y%12,slot=hua.rows[g].indexOf(s);
 let x={star:s,branch:B[p],grade:grade.raw_primary[i][p],hua:slot<0?"none":hua.kinds[slot],horse:B[[2,11,8,5][b%4]],fire:B[mod([2,3,1,9][b%4]+t)],bell:B[mod([10,10,3,10][b%4]+t)]};
 let a=evaluate(x),key=JSON.stringify(x);if(!uniq.has(key))uniq.set(key,{x,a,w:0});uniq.get(key).w++;n++;
 let c=fullCounts[s]??={};a.forEach((v,j)=>bump(c[names[j]]??={},String(v)));
 }}
 req(n===old.summary.abstract_views&&uniq.size===old.summary.unique_public_inputs,"input support");
 for(let s of Object.keys(fullCounts))for(let k of names)for(let v of ["true","false"])req((fullCounts[s][k][v]??0)===(old.counts[s][k][v]??0),"baseline");
 const rows=[...uniq.values()],maskFields=m=>fields.filter((_,i)=>m>>i&1),masked=(x,m)=>Object.fromEntries([["star",x.star],...fields.map((k,i)=>[k,m>>i&1?x[k]:null])]);
 const key=(x,m)=>JSON.stringify(masked(x,m));
 const maps=[];for(let m=0;m<64;m++){
 let map=new Map();rows.forEach((r,i)=>{let k=key(r.x,m),g=map.get(k);if(!g){g={ids:[],bits:Array(7).fill(0),weight:0};map.set(k,g)}g.ids.push(i);g.weight+=r.w;r.a.forEach((v,j)=>g.bits[j]|=v?2:1)});maps.push(map);
 }
 const val=b=>b===1?false:b===2?true:null,stats=[],examples={},global={classes:0,predicate_checks:0,local_known:0,local_unknown:0,oracle_known:0,oracle_unknown:0,recovered:0,unsound:0,target_classes:0,target_unknown:0,target_recovered:0},minCounts={};
 const pop=m=>m.toString(2).replace(/0/g,"").length;
 const subs=Array.from({length:64},(_,i)=>i).sort((a,b)=>pop(a)-pop(b)||a-b);
 function minimum(g,m,j){let a=[];for(let d of subs){if(d&m)continue;if(a.length&&pop(d)>pop(a[0]))break;if(g.ids.every(i=>maps[m|d].get(key(rows[i].x,m|d)).bits[j]!==3))a.push(d)}req(a.length>0,"no full resolution");return a}
 for(let m=0;m<64;m++){
 const stat={visible:maskFields(m),classes:maps[m].size,byStar:{}};
 for(let [k,g] of maps[m]){
 const x=JSON.parse(k),local=evaluate(x),s=x.star,b=stat.byStar[s]??={classes:0,weight:0,targets:{},predicate_checks:0,recovered:0};
 b.classes++;b.weight+=g.weight;global.classes++;
 for(let j=0;j<7;j++){
 const l=local[j],o=val(g.bits[j]);global.predicate_checks++;b.predicate_checks++;global[l===null?"local_unknown":"local_known"]++;global[o===null?"oracle_unknown":"oracle_known"]++;
 if(l!==null&&l!==o)global.unsound++;
 if(l===null&&o!==null){global.recovered++;b.recovered++;examples["recovered/"+names[j]]??={input:x,local:l,oracle:o,completions:g.ids.length,first:rows[g.ids[0]].x}}
 if(!targets[s].includes(j))continue;
 const t=b.targets[names[j]]??={classes:0,local_unknown:0,oracle_unknown:0,recovered:0,min_query:{},ambiguous_weight:0};
 t.classes++;global.target_classes++;if(l===null)t.local_unknown++;if(l===null&&o!==null){t.recovered++;global.target_recovered++}
 if(o===null){
 t.oracle_unknown++;t.ambiguous_weight+=g.weight;global.target_unknown++;
 const a=minimum(g,m,j),cost=pop(a[0]);bump(t.min_query,cost);bump(minCounts[s+"/"+names[j]]??={},cost);
 let wkey=s+"/"+names[j]+"/cost"+cost;
 if(!examples[wkey]){
 let i0=g.ids.find(i=>!rows[i].a[j]),i1=g.ids.find(i=>rows[i].a[j]);
 examples[wkey]={input:x,completions:g.ids.length,weight:g.weight,minimum:cost,all_minimum_sets:a.map(maskFields),false_witness:rows[i0].x,true_witness:rows[i1].x};
 }
 }
 }
 }
 stats.push(stat);
 }
 req(global.unsound===0,"local evaluator unsound on supported classes");
 const base=old.examples.positive;
 const negative=[
 {kind:"grade_conflict",input:{...base,grade:"陷"}},
 {kind:"invalid_hua_for_moon",input:{...base,hua:"禄",star:"太阳",branch:base.branch,grade:base.grade}},
 {kind:"horse_unsupported_branch",input:{...base,horse:"子"}}
 ];
 // second mutation can also involve grade, so test a clean impossible grade-consistent Sun? all transformation labels Sun possible. use supported grade with invalid emitter relation instead.
 negative[1]={kind:"fire_bell_joint_impossible",input:{...base,fire:"酉",bell:"酉"}};
 const conflicts=negative.map(r=>({...r,local:evaluate(r.input),candidates:maps[63].get(key(r.input,63))?.ids.length??0}));
 req(conflicts.every(x=>x.candidates===0),"invalid witness unexpectedly supported");
 const sourceLookup={sun:"发射候选",moon:"收敛候选",method:"constant lookup of source description from star; no independent label or transfer evidence"};
 return {experiment:"E085",scope:"public abstract finite support only",summary:{abstract_views:n,unique_full_inputs:rows.length,masks:64,...global},min_query_counts:minCounts,stats,examples,conflicts,sourceLookup,review_requirements:[
 {keys:["PILOT-TY-01","PILOT-TYI-01"],status:"source lookup only",missing:"independent source/annotator and new task where direction is not simply star identity; cross-context invariance criterion"},
 {keys:["PILOT-TY-02"],status:"local only",missing:"source-specific complete emitter list, meeting relation, excess criterion, independent outcome judgement"},
 {keys:["PILOT-TYI-02"],status:"local only",missing:"吉化 scope, moderate convergence definition, independent judgement"},
 {keys:["PILOT-TYI-03"],status:"local only",missing:"complete emitter set and relationship, 吉化 scope, independent semantic criterion; E084 correction retained"}],
 sealing_proposal:{status:"not authorized/not performed",steps:["PI approves scope and source independence before selection","independent reviewer defines claim-specific semantic labels and uncertainty without seeing public proxy answers","keep source/variant/half-turn/equivalent observation/full stem row connected groups intact; reject overlap or no independent groups","hold questions/answers and group manifests in approved private location; freeze hashes and protocol before any evaluation","report structural oracle separately from model and semantic judgement; no training until authorized"]},limits:["counts over mask-specific observation classes, not independent samples; repeated masks share rows","candidate consensus only within E084 finite support under primary grade table and given abstract career center; no birth feasibility or alternative grade resolution","minimum query is nonadaptive worst-case fixed subset of missing raw fields; unit cost per field; not semantic minimum, not learned policy","zero candidates means conflict with this finite fixture, not impossible real birth","no independent semantic scoring, S6 or S8"]};
}
const refs={"E084.json":"ad1b69c17f748c507aee11a491c2f3e8447e7644","E051_fixture.json":"88154189cc2348e49ffdb7bce38751695e0957d7","E053_fixture.json":"3a92c45935eeb1593de708238cc4b2b3277b4ede"};
const input=Object.entries(refs).map(([p,h])=>{const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);return JSON.parse(b.toString('utf8'))});
const r=run(...input);r.input_commit="cbc15fb5fd1e9f420c192bbaaf18bd00fa3b6bd9";r.input_blobs=refs;
const out=JSON.stringify(r,null,2)+'\n';if(process.argv.includes('--check')){if(out!==fs.readFileSync(new URL('E085.json',import.meta.url),'utf8'))throw Error('result mismatch');console.log('E085 OK')}else console.log(out);
