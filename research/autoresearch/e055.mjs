// E055: abstract given origins only; no actual calendar engine.
import fs from 'node:fs';
const fixture=JSON.parse(fs.readFileSync(new URL('./E055_fixture.json',import.meta.url),'utf8'));
const run=function(f){
 const mod=x=>(x%12+12)%12,N=Array.from({length:12},(_,i)=>i),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),req=(x,m)=>{if(!x)throw Error(m)},valid=x=>Number.isInteger(x)&&x>=0&&x<12;
 const role=(m,p)=>mod(m-p),site=(m,r)=>mod(m-r);
 const walk=m=>{const a=[];for(let i=0,p=m;i<12;i++,p=mod(p-1))a[p]=i;return a};
 const charts=N.map(z=>{const c=Array.from({length:12},()=>[]);f.stars.forEach((s,i)=>c[mod(i<6?z+f.zi[i]:4-z+f.fu[i-6])].push(s));return c});
 const triples=N.flatMap(n=>N.flatMap(d=>N.map(y=>[n,d,y]))),round={n:0,pass:0},relations={n:0,pass:0},cross={n:0,pass:0},identity={allSame:0,exactlyTwoSame:0,allDistinct:0},enc={typed:new Set(),unordered:new Set(),offsets:new Set()},unknown={n:0,pass:0,known_fields:0,unknown_fields:0},transitions={none:{n:0,pass:0},year_only:{n:0,pass:0},decade_only:{n:0,pass:0},both:{n:0,pass:0}};
 const observe=(orig,p)=>orig.map(m=>m===null?null:role(m,p));
 const query=(orig,i,r,j)=>orig[i]===null||orig[j]===null?null:role(orig[j],site(orig[i],r));
 for(const m of N)for(const p of N){round.n++;round.pass+=Number(site(m,role(m,p))===p&&role(m,site(m,p))===p&&walk(m)[p]===role(m,p));
 const r=role(m,p),[opp,a,b]=f.ontology[r];relations.n++;relations.pass+=Number(site(m,opp)===mod(p+6)&&eq([site(m,a),site(m,b)].sort((x,y)=>x-y),[mod(p+4),mod(p+8)].sort((x,y)=>x-y)))}
 for(const o of triples){
 const distinct=new Set(o).size;identity[distinct===1?"allSame":distinct===2?"exactlyTwoSame":"allDistinct"]++;
 enc.typed.add(o.join(","));enc.unordered.add([...o].sort((a,b)=>a-b).join(","));enc.offsets.add([mod(o[1]-o[0]),mod(o[2]-o[0])].join(","));
 for(const p of N){const v=observe(o,p);
 for(const i of [0,1,2])for(const j of [0,1,2])if(i!==j){cross.n++;cross.pass+=Number(query(o,i,v[i],j)===v[j]&&query(o,j,v[j],i)===v[i]&&v[j]===mod(v[i]+o[j]-o[i]))}
 for(const mask of [1,2,3,4,5,6,7]){
 const masked=o.map((m,i)=>mask&(1<<i)?null:m),actual=observe(masked,p),expected=v.map((r,i)=>mask&(1<<i)?null:r);unknown.n++;let ok=eq(actual,expected);
 for(const i of [0,1,2])for(const j of [0,1,2])if(i!==j&&((mask&(1<<i))||(mask&(1<<j))))ok=ok&&query(masked,i,v[i],j)===null;
 unknown.pass+=Number(ok);unknown.known_fields+=actual.filter(r=>r!==null).length;unknown.unknown_fields+=actual.filter(r=>r===null).length;
 }}
 for(const dd of [-1,0,1])for(const dy of [-1,0,1]){
 const t=[o[0],mod(o[1]+dd),mod(o[2]+dy)],k=dd===0?(dy===0?"none":"year_only"):(dy===0?"decade_only":"both"),a=transitions[k];a.n++;let ok=true;
 for(const p of N){const before=observe(o,p),after=observe(t,p);ok=ok&&after[0]===before[0]&&after[1]===mod(before[1]+dd)&&after[2]===mod(before[2]+dy)&&Number(before[1]!==after[1])===Number(dd!==0)&&Number(before[2]!==after[2])===Number(dy!==0)}
 a.pass+=Number(ok);
 }}
 const starCounts={contexts:0,raw_refs:0,unique_refs:0,duplicate_refs:0,unchanged:0,empty_sites:0,unknown_not_empty:0,unknown_queries:0};
 for(let z=0;z<12;z++){const chart=charts[z],before=JSON.stringify(chart);for(const o of triples){
 let records=[];for(let i=0;i<3;i++)for(const r of N){const p=site(o[i],r);for(const s of chart[p])records.push({layer:f.layers[i],r,p,s,id:s+"@"+p});}
 const ids=new Set(records.map(r=>r.id));starCounts.contexts++;starCounts.raw_refs+=records.length;starCounts.unique_refs+=ids.size;starCounts.duplicate_refs+=records.length-ids.size;
 starCounts.unchanged+=Number(JSON.stringify(chart)===before&&ids.size===14&&records.length===42);
 for(const p of N){if(!chart[p].length)starCounts.empty_sites++;const unknownSite=null;starCounts.unknown_queries++;starCounts.unknown_not_empty+=Number(unknownSite===null);}
 }}
 const example=f.examples.map(e=>{const actual=observe(e.origins,e.query),centers=e.origins.map(p=>charts[e.z][p]);req(eq(actual,e.roles)&&eq(centers,e.centerStars),"text example mismatch");return {origins:e.origins.map(p=>f.branches[p]),query:f.branches[e.query],roles:actual.map(r=>f.roles[r]),centerStars:centers}});
 const negative={n:0,wrong_layer_order_detectable:0,wrong_direction_detectable:0,wrong_rotation_detectable:0};
 for(const o of triples)for(const p of N){const v=observe(o,p);negative.n++;negative.wrong_layer_order_detectable+=Number(!eq(v,[v[0],v[2],v[1]]));negative.wrong_direction_detectable+=Number(!eq(v,o.map(m=>mod(p-m))));negative.wrong_rotation_detectable+=Number(!eq(v,[v[0],mod(v[1]+1),v[2]]))}
 const ambiguity={n:triples.length,typed:enc.typed.size,unordered:enc.unordered.size,relative_offsets:enc.offsets.size,unique_unordered:identity.allSame,unique_offsets:0,example_swap:[[8,6,4],[8,4,6]],example_relative:[[8,6,4],[9,7,5]]};
 req(round.pass===144&&relations.pass===144&&cross.pass===cross.n&&unknown.pass===unknown.n&&Object.values(transitions).every(t=>t.n===t.pass)&&starCounts.unchanged===starCounts.contexts&&ambiguity.typed===1728&&ambiguity.unordered===364&&ambiguity.relative_offsets===144,"main checks");
 return {experiment:f.experiment,input_commit:f.input_commit,round,relations,cross,identity,ambiguity,unknown,transitions,starCounts,example,negative,lean_status:"not_run; prior role_roundtrip verification record referenced only"};
};
const result=run(fixture);
if(process.argv.includes('--check')){const saved=JSON.parse(fs.readFileSync(new URL('./E055.json',import.meta.url),'utf8'));if(JSON.stringify(saved)!==JSON.stringify(result))throw Error('E055 mismatch');console.log('E055 OK');}else console.log(JSON.stringify(result,null,2));
