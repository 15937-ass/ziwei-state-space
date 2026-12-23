function run(old,grade,source,six){
 const R=[12,60,12,12,2],fields=["z","y","month","hour","sex"],names=old.names,mod=x=>(x%12+12)%12,req=(x,m)=>{if(!x)throw Error(m)},pop=x=>{let n=0;for(;x;x&=x-1)n++;return n};
 const lists={"太阳":source.source.sun.emitters,"太阴":source.source.moon.emitters},table=six.stats.year_lookup.map(r=>r.positions),out={},witness={},tot={classes:0,weighted:0,checks:0,unsound:0,recovered_any:0,recovered_false:0,exact_count:0,exact_set:0,count_known_set_unknown:0,count_holes:0,sex_pair_oracle:0};
 function place(x){let [z,y,m,h,s]=x,b=y===null?null:y%12,M=m===null||h===null?null:mod(2+m-h),f=b===null||s===null?null:b%2===s;return [b===null?null:[2,11,8,5][b%4],b===null||h===null?null:mod([2,3,1,9][b%4]+h),b===null||h===null?null:mod([10,10,3,10][b%4]+h),M===null||f===null?null:mod(M-(f?7:5)),M===null||f===null?null:mod(M-(f?5:7)),...(b===null?[null,null,null,null]:table[b])]}
 const labels=bits=>names.filter((_,i)=>bits>>i&1);
 function stat(){return {classes:0,weighted:0,local_any:{true:0,false:0,unknown:0},local_any_weighted:{true:0,false:0,unknown:0},exact_any:{true:0,false:0,unknown:0},recovered_any:0,recovered_false:0,exact_count:0,local_count:0,recovered_count:0,exact_set:0,local_set:0,recovered_set:0,count_known_set_unknown:0,member_recovered:0,member_unknown_local:0,member_unknown_exact:0,interval_tightened:0,count_holes:0,min_query_any:[0,0],min_query_count:[0,0],min_query_set:[0,0],distinct_set_hist:{},count_option_hist:Array(11).fill(0)}}
 for(const [star,list] of Object.entries(lists)){out[star]={};const idx=grade.stars.indexOf(star),mask=list.reduce((a,n)=>a|(1<<names.indexOf(n)),0);
 for(const [relation,offsets] of Object.entries({same:[0],four:[0,4,6,8]})){const stats={},fullHist=Array(10).fill(0);out[star][relation]=stats;
 function center(z){return z===null?null:mod(idx<6?z+grade.geometry.zi_offsets[idx]:grade.geometry.fu_anchor_constant-z+grade.geometry.fu_offsets[idx-6])}
 function bits(x){const p=center(x[0]),v=place(x);let yes=0,unk=0;for(let i=0;i<names.length;i++){if(!(mask>>i&1))continue;if(p===null||v[i]===null)unk|=1<<i;else if(offsets.includes(mod(v[i]-p)))yes|=1<<i}return [yes,unk]}
 for(let hide=0;hide<R.length;hide++){
 const t=stat(),n=R[hide];stats[fields[hide]]=t;const x=Array(5).fill(null);
 function visit(k){if(k<5){if(k===hide){x[k]=null;visit(k+1)}else for(let j=0;j<R[k];j++){x[k]=j;visit(k+1)}return}
 const [yes,unk]=bits(x),lo=pop(yes),hi=lo+pop(unk),localAny=yes?true:unk?null:false,sets=new Set(),counts=new Set();let all=mask,union=0;const first={};
 for(let j=0;j<n;j++){x[hide]=j;const [b,u]=bits(x);req(u===0,"full unknown");sets.add(b);counts.add(pop(b));all&=b;union|=b;first[b]??=j;if(hide===4)fullHist[pop(b)]++;tot.checks++}x[hide]=null;
 const any=union===0?false:counts.has(0)?null:true,exactCount=counts.size===1,exactSet=sets.size===1,localKnown=unk===0,exactUnknown=union^all,cm=Math.min(...counts),cx=Math.max(...counts);
 req((yes&all)===yes&&(union&~(yes|unk))===0&&cm>=lo&&cx<=hi&&(localAny===null||localAny===any),"unsound");
 if(hide===4){const M=mod(2+x[2]-x[3]),allowed=offsets.map(d=>mod(center(x[0])+d)),pairHits=[mod(M-5),mod(M-7)].filter(q=>allowed.includes(q)).length;req(exactCount&&any!==null&&cm===lo+pairHits&&exactSet===(pairHits!==1),"sex pair oracle");tot.sex_pair_oracle++}
 const key=v=>v===null?"unknown":String(v);
 t.classes++;t.weighted+=n;t.local_any[key(localAny)]++;t.local_any_weighted[key(localAny)]+=n;t.exact_any[key(any)]++;t.recovered_any+=+(localAny===null&&any!==null);t.recovered_false+=+(localAny===null&&any===false);
 t.exact_count+=+exactCount;t.local_count+=+localKnown;t.recovered_count+=+(exactCount&&!localKnown);t.exact_set+=+exactSet;t.local_set+=+localKnown;t.recovered_set+=+(exactSet&&!localKnown);t.count_known_set_unknown+=+(exactCount&&!exactSet);
 t.member_unknown_local+=pop(unk);t.member_unknown_exact+=pop(exactUnknown);t.member_recovered+=pop(unk)-pop(exactUnknown);
 t.interval_tightened+=+(cm>lo||cx<hi);t.count_holes+=+(counts.size<cx-cm+1);
 t.min_query_any[+(any===null)]++;t.min_query_count[+(!exactCount)]++;t.min_query_set[+(!exactSet)]++;
 t.count_option_hist[counts.size]++;t.distinct_set_hist[sets.size]=(t.distinct_set_hist[sets.size]??0)+1;
 function save(label){const id=star+"/"+relation+"/"+fields[hide]+"/"+label;if(!witness[id])witness[id]={visible:Object.fromEntries(fields.map((f,i)=>[f,x[i]])),local:{known_present:labels(yes),unknown:labels(unk),count_interval:[lo,hi],any:localAny},exact:{certain_present:labels(all),possibly_present:labels(union),counts:[...counts].sort((a,b)=>a-b),any,sets:sets.size},completions:[...sets].slice(0,3).map(b=>({value:first[b],present:labels(b)}))}}
 if(exactCount&&!exactSet)save("count_not_set");if(localAny===null&&any===false)save("recover_false");if(localAny===null&&any===true)save("recover_true");if(counts.size<cx-cm+1)save("count_hole");
 }
 visit(0);req(t.weighted===old.domain.charts,"weighted");req(JSON.stringify(t.local_any_weighted)===JSON.stringify(old.by[star][relation].missing[fields[hide]]),"E090 masked baseline");for(const k of ["classes","weighted","recovered_any","recovered_false","exact_count","exact_set","count_known_set_unknown","count_holes"])tot[k]+=t[k];
 }
 req(JSON.stringify(fullHist)===JSON.stringify(old.by[star][relation].hist),"E090 full hist");
 }}
 return {domain:{raw_fields:fields,range:R,one_field_missing:true,year_token:"paired stem branch; no birth feasibility",relation_views:old.domain.relation_views},tot,by:out,witness};
}
import fs from 'node:fs';
import crypto from 'node:crypto';
const refs={"E090.json":"fbda7d13d8e12ece12506b9ec89ecc4931f4d4dd","E053_fixture.json":"3a92c45935eeb1593de708238cc4b2b3277b4ede","E086.json":"b7a0f978360ba80a74f9acc308ba4372b8bdbee6","E089.json":"123e379c538f931168cff3cf8c8b1e8afe7c56d0"};
const input=Object.entries(refs).map(([p,h])=>{const b=fs.readFileSync(new URL(p,import.meta.url));if(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==h)throw Error('input mismatch '+p);return JSON.parse(b.toString('utf8'));});
const actual=run(...input),expected=JSON.parse(fs.readFileSync(new URL('E091.json',import.meta.url),'utf8'));
if(process.argv.includes('--check')){for(const [k,v] of Object.entries(actual))if(JSON.stringify(v)!==JSON.stringify(expected[k]))throw Error('E091 mismatch '+k);console.log('E091 OK');}else console.log(JSON.stringify(actual,null,2));
