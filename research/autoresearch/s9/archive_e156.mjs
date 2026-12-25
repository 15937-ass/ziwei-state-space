export function packRuns(records,compactRun){
 const pools={rows:[],anchors:[],empty:[],borrow:[],answers:[],questions:[]},lookup=Object.fromEntries(Object.keys(pools).map(k=>[k,new Map()]));
 const intern=(k,v)=>{const s=JSON.stringify(v),m=lookup[k];if(m.has(s))return m.get(s);const i=pools[k].length;m.set(s,i);pools[k].push(v);return i;};
 const packed=records.map(r=>{const z=compactRun(r),i=z.input;return {id:z.id,permission:z.permission,chart:i.chart,question:intern("questions",i.question),anchors:intern("anchors",i.anchors),rows:i.rows.map(v=>intern("rows",v)),empty:intern("empty",i.empty),borrow:intern("borrow",i.borrow),answer:intern("answers",z.answer),audit:z.audit};});
 return {schema:"E156 dictionary v1; evidence row indices refer to each input's local row list; rows are chart/layer/period/name/site/value/source",pools,records:packed};
}
export function groupRuns(runs){
 const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const sorted=a=>a.map(canon).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const groups=new Map(),bad=[];let noOpPairs=0;
 for(const r of runs){const i=r.input,k=JSON.stringify(canon({permission:r.permission,chart:i.chart,question:i.question,anchors:i.anchors,rows:sorted(i.rows),empty:sorted(i.empty),borrow:sorted(i.borrow)})),a=r.answer,signature=JSON.stringify(canon({gate:a.gate,ids:a.ids,paths:a.paths,methods:a.methods,eitherGate:a.eitherGate,marks:a.marks,hour:a.hour,globalConclusion:a.globalConclusion}));
  if(groups.has(k)){const g=groups.get(k);g.count++;if(signature!==g.signature)bad.push([g.id,r.id,r.permission]);}
  else groups.set(k,{id:r.id,count:1,signature});
 }
 return {runs:runs.length,groups:groups.size,duplicateRecords:runs.length-groups.size,nonSingleton:[...groups.values()].filter(x=>x.count>1).length,disagreements:bad};
}
