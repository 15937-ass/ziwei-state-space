import {ask,prepare} from './reputation_gate_e174.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function revisions(archive){
 const runs=[];let checks=0;const check=(v,s)=>{checks++;if(!v)throw Error(s);};
 for(const [gi,g] of archive.groups.entries())if(g.root===3){
  const {p,n}=prepare(g),cache=new Map();
  const call=(p,n,v,c)=>ask({p,mode:g.mode,topic:'reputation',versions:v,observe:()=>n,cache:c});
  const q=cp(p);q.rows.find(r=>r.name==='太阳'&&r.layer==='P').source='revised physical scoped evidence';
  const missing=cp(q);missing.rows=missing.rows.filter(r=>!(r.name==='太阳'&&r.layer==='P'));
  const foreign=cp(q);foreign.chart='B';for(const a of Object.values(foreign.anchors))a.chart='B';for(const r of foreign.rows)r.chart='B';
  const edits=[
   ['initial',p,n,{P:1,N:1},'T',1],
   ['P version update',q,n,{P:2,N:1},'T',0],
   ['P new version missing',missing,n,{P:3,N:1},'U',0],
   ['P explicit restore',q,n,{P:2,N:1},'T',0],
   ['N version update',q,{...n,source:'revised natal scoped evidence'},{P:2,N:2},'T',1],
   ['N version missing',q,null,{P:2,N:3},'U',1],
   ['N explicit restore',q,n,{P:2,N:1},'T',0],
   ['foreign chart',foreign,{...n,chart:'B'},{P:2,N:1},'T',1],
   ['return original',p,n,{P:1,N:1},'T',0]
  ];
  for(const [label,p0,n0,v,want,paid] of edits){
   const a=call(p0,n0,v,cache),b=call(p0,n0,v,new Map());
   check(a.result.state===want&&a.result.event==='U'&&a.paid.length===paid,'state/paid '+label);
   check(eq(a.result,b.result),'cold/warm '+label);
   if(want==='T'){check(a.result.evidence.some(r=>r.layer==='P'&&r.revision===v.P&&r.source===p0.rows.find(x=>x.name==='太阳'&&x.layer==='P').source),'current P revision');check(a.result.evidence.some(r=>r.layer==='N'&&r.revision===v.N&&r.source===n0.source&&r.chart===p0.chart),'current N revision');}
   runs.push({gi,label,versions:v,want,paid:a.paid.length,coldPaid:b.paid.length,answer:a.result,trace:a.trace});
  }
 }
 return {checks,runs};
}
