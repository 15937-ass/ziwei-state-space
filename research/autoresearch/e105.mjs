import fs from 'node:fs';
function run(f){
 const mod=x=>(x%12+12)%12,assert=(ok,m)=>{if(!ok)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const includes=(arr,k,i)=>arr.some(x=>x[0]===k&&x[1]===i);
 const rows=[];for(let k=0;k<3;k++)for(let i=0;i<12;i++){
 const restricted=includes(f.scope.exclusiveMonthDay,k,i),day=includes(f.scope.explicitDay,k,i),year=includes(f.scope.explicitYearContext,k,i),small=includes(f.scope.explicitSmall,k,i);
 const variant=f.variants.find(x=>x.family===k&&x.index===i);
 rows.push({family:k,index:i,basic:f.basic[k][i],advanced:f.advanced[k][i],relation:variant?.relation??"same spelling and ordinal; not semantic equivalence",application:{SMALL_LIMIT:restricted?"EXCLUDED":small?"EXPLICIT":"GROUP_CONTEXT",YEAR:restricted?"EXCLUDED":year?"EXPLICIT_CONTEXT":"OBSERVATION_ONLY",MONTH:restricted?"EXPLICIT":"UNKNOWN",DAY:restricted||day?"EXPLICIT":"UNKNOWN",HOUR:restricted?"EXCLUDED":"UNKNOWN"},reanchorMonthDay:"UNKNOWN",sourcePage:k===0&&i>=3?240:239});
 }
 const duplicates=lists=>{let m={};lists.forEach((a,k)=>a.forEach((n,i)=>(m[n]??=[]).push([k,i])));return Object.fromEntries(Object.entries(m).filter(([n,v])=>v.length>1));};
 const dup={basic:duplicates(f.basic),advanced:duplicates(f.advanced)};
 const counts={};for(const row of rows)for(const [scope,value] of Object.entries(row.application)){counts[scope]??={};counts[scope][value]=(counts[scope][value]??0)+1;}
 const tests={scope:{restrictedOther:0,restrictedAllowed:0,dayExplicit:0,noReanchor:0},identity:{exact:0,crossFamilyNameOnlyRejected:0,unresolvedAliasRejected:0},provenance:[]};
 for(const row of rows){assert(row.reanchorMonthDay==="UNKNOWN","no inferred reanchor");tests.scope.noReanchor++;if(row.application.MONTH==="EXPLICIT"){assert(row.application.DAY==="EXPLICIT"&&row.application.SMALL_LIMIT==="EXCLUDED"&&row.application.YEAR==="EXCLUDED"&&row.application.HOUR==="EXCLUDED","exclusive");tests.scope.restrictedAllowed+=2;tests.scope.restrictedOther+=3;}if(row.application.DAY==="EXPLICIT")tests.scope.dayExplicit++;}
 const identity=(q,x)=>q.edition===x.edition&&q.family===x.family&&q.index===x.index&&q.name===x.name;
 for(const edition of ["basic","advanced"])for(let k=0;k<3;k++)for(let i=0;i<12;i++){const q={edition,family:k,index:i,name:f[edition][k][i]};assert(identity(q,q),"identity");tests.identity.exact++;for(let k2=0;k2<3;k2++)if(k2!==k)for(let j=0;j<12;j++)if(f[edition][k2][j]===q.name){assert(!identity(q,{...q,family:k2,index:j}),"family");tests.identity.crossFamilyNameOnlyRejected++;}}
 for(const v of f.variants){const q={edition:"basic",family:v.family,index:v.index,name:f.basic[v.family][v.index]};assert(!identity(q,{...q,edition:"advanced",name:f.advanced[v.family][v.index]}),"alias");tests.identity.unresolvedAliasRejected++;}
 const gate=(q,x)=>q.family===x.family&&q.origin===x.origin&&q.period===x.period&&q.period!=null&&q.anchor===x.anchor&&q.direction===x.direction&&q.index===x.index&&q.site===x.site;
 for(let k=0;k<3;k++){let rec={family:k,n:0,positionOnlyAcceptWrongOrigin:0,typedRejectWrongOrigin:0,typedRejectWrongValue:0,wrongValueN:0,typedRejectMissingPeriod:0};const span=k===2?10:12;
 for(let b=0;b<span;b++)for(let y=0;y<span;y++)for(let sex=0;sex<(k===2?2:1);sex++)for(let i=0;i<12;i++){
 const anchor=k===2?b:y,other=k===2?y:b,origin=k===2?"BIRTH_STEM":"TARGET_YEAR_BRANCH",direction=z=>k===2?(z%2===sex?1:-1):1,place=z=>mod((k===2?f.anchors.boshi[z]:k===1?f.anchors.jiangqian[z%4]:z)+direction(z)*i);
 const q={family:k,origin,period:k===2?"birth":"year:target",anchor,direction:direction(anchor),index:i,site:place(anchor)};
 const x={...q,origin:k===2?"TARGET_YEAR_STEM":"BIRTH_BRANCH",anchor:other,direction:direction(other),site:place(other)};
 assert(gate(q,q),"positive");rec.n++;if(x.site===q.site)rec.positionOnlyAcceptWrongOrigin++;assert(!gate(q,x),"origin");rec.typedRejectWrongOrigin++;
 if(anchor!==other){rec.wrongValueN++;assert(!gate(q,{...x,origin}),"value");rec.typedRejectWrongValue++;}
 assert(!gate(q,{...q,period:null}),"period");rec.typedRejectMissingPeriod++;
 }tests.provenance.push(rec);}
 assert(rows.length===36&&rows.filter(x=>x.basic===x.advanced).length===32,"transcription");
 assert(tests.provenance.map(x=>x.positionOnlyAcceptWrongOrigin).join(",")==="144,432,432","crosscheck");
 return {experiment:"E105",input_commit:f.input_commit,rows,exactNameOrdinal:32,alignedSlots:36,duplicates:dup,applicationCounts:counts,tests,limits:["Ordinal alignment not proof of alias, position or semantics; advanced 岁前大耗 placement remains unresolved.","Generic small-limit group context does not independently establish every item. Explicit month/day applications do not establish monthly/daily placement.","Provenance gate is a synthetic research contract, not actual calendar or production integration. No independent model or semantic assessment, training, fitting, S8 or Lean."]};
}
const f=JSON.parse(fs.readFileSync(new URL('./E105_fixture.json',import.meta.url),'utf8'));const r=run(f);if(process.argv.includes('--check')){const expected=JSON.parse(fs.readFileSync(new URL('./E105.json',import.meta.url),'utf8'));if(JSON.stringify(r)!==JSON.stringify(expected))throw Error('result mismatch');console.log('E105 OK')}else console.log(JSON.stringify(r,null,2));
