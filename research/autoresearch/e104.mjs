import fs from 'node:fs';
function run(f){
 const mod=x=>(x%12+12)%12,ring=(p,d)=>Array.from({length:12},(_,i)=>mod(p+d*i)),assert=(ok,m)=>{if(!ok)throw Error(m)};
 const r={experiment:"E104",input_commit:f.input_commit,matrix:f.matrix,domain:"60 legal abstract birth stem/branch × 2 directions × nominal age 1–12; target g,b co-step conditional",n:0,smallYearSame:0,bySex:[{n:0,same:0},{n:0,same:0}],trigger:[0,0,0],wrongObservation:[0,0,0],wrongBoshiReanchor:0,wrongBoshiDirection:0,wrongJiangBirth:0,wrongSuiBirth:0,jie:{birthSame:0,smallHit:0,yearHit:0,hitDisagreement:0},flow:{correctedRows:0,wrongBirthVector:0,wrongBirthChangQu:0},checks:{valid:0,wrongLayer:0,wrongPeriod:0,missingPeriod:0,wrongAnchorType:0,missingAnchor:0},examples:[],limits:["Abstract source-conditioned development checks, no calendar or formal engine.","Natal doctoral ring as small-limit lookup candidate is composition of E099 and source application, not sole possible school deployment.","Coincidence does not merge identities; no daily/monthly placement invented, no independent model/semantic validation, training, fitting, S8 or Lean."]};
 const gate=(x,q)=>x.layer===q.layer&&x.period!=null&&x.period===q.period&&x.anchorType===q.anchorType&&x.anchor!=null;
 for(let g=0;g<10;g++)for(let b=0;b<12;b++)if(g%2===b%2)for(let sex=0;sex<2;sex++)for(let age=1;age<=12;age++){
 const step=age-1,y=mod(b+step),yg=(g+step)%10,sm=mod(f.smallStart[b%4]+(sex===0?1:-1)*step),d=(g%2===sex?1:-1),yd=(yg%2===sex?1:-1);
 const p=[ring(y,1),ring(f.anchors.jiangqian[y%4],1),ring(f.anchors.boshi[g],d)],bad=[ring(b,1),ring(f.anchors.jiangqian[b%4],1),ring(f.anchors.boshi[yg],yd)];
 r.n++;r.bySex[sex].n++;if(sm===y){r.smallYearSame++;r.bySex[sex].same++}
 for(let i=0;i<3;i++){const hit=p[i].indexOf(sm),other=p[i].indexOf(y);assert(hit>=0&&other>=0,"bijection");r.trigger[i]++;r.wrongObservation[i]+=Number(hit!==other)}
 r.wrongSuiBirth+=Number(p[0].indexOf(sm)!==bad[0].indexOf(sm));r.wrongJiangBirth+=Number(p[1].indexOf(sm)!==bad[1].indexOf(sm));r.wrongBoshiReanchor+=Number(p[2].indexOf(sm)!==bad[2].indexOf(sm));r.wrongBoshiDirection+=Number(p[2].indexOf(sm)!==ring(f.anchors.boshi[g],sex===0?1:-1).indexOf(sm));
 const j=mod(10-y);r.jie.birthSame+=Number(j===mod(10-b));r.jie.smallHit+=Number(j===sm);r.jie.yearHit+=Number(j===y);r.jie.hitDisagreement+=Number((j===sm)!==(j===y));
 const flow=f.flowRows[yg],birth=f.flowRows[g];assert(flow.length===7,"seven");r.flow.correctedRows++;r.flow.wrongBirthVector+=Number(JSON.stringify(flow)!==JSON.stringify(birth));r.flow.wrongBirthChangQu+=Number(flow[5]!==birth[5]||flow[6]!==birth[6]);
 for(const [layer,anchorType,anchor] of [["YEAR","target_year_branch",y],["YEAR","target_year_stem",yg],["NATAL","birth_stem_and_direction",`${g}:${d}`],["YEAR","target_year_trine",y%4],["SMALL_LIMIT","birth_branch_sex_age",`${b}:${sex}:${age}`]]){
 const q={layer,period:layer==="NATAL"?"birth":`nominal:${age}`,anchorType,anchor};assert(gate(q,q),"valid");r.checks.valid++;
 for(const [k,v] of Object.entries({wrongLayer:{layer:"OTHER"},wrongPeriod:{period:"other"},missingPeriod:{period:null},wrongAnchorType:{anchorType:"other"},missingAnchor:{anchor:null}})){assert(!gate({...q,...v},q),k);r.checks[k]++}}
 if(g===0&&b===0&&sex===0&&age===1)r.examples.push({g,b,sex,age,sm,y,jie:j,triggerIndex:p.map(x=>x.indexOf(sm)),wrongYearIndex:p.map(x=>x.indexOf(y)),observationRole:"inspect YEAR twelve palaces; not replace trigger site"});
 }
 return r;
}
const f=JSON.parse(fs.readFileSync(new URL('./E104_fixture.json',import.meta.url),'utf8'));
const r=run(f);if(process.argv.includes('--check')){const expected=JSON.parse(fs.readFileSync(new URL('./E104.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E104 OK')}else console.log(JSON.stringify(r,null,2));
