// E174 regression. Predetermined local source conditions, old implementation only comparator.
import {ask as oldAsk,prepare} from './question_reuse_e168.mjs';
import {ask} from './reputation_gate_e174.mjs';
import {receipt} from './physical_query_e164.mjs';
import {solve} from './question_switch_e162.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const topics=['exam','competition','reputation'],seqs=topics.flatMap(a=>topics.filter(b=>b!==a).map(b=>[a,b,topics.find(c=>c!==a&&c!==b)]));
const hc=[10,9,8,7,6,5,4,3,2,1,0,11];
export function experiment(archive,layout,table){
 let checks=0;const check=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
 const cases=[],clean=[],sequences=[],summary={},cross={},first=[];
 const brief=z=>({state:z.result.state,claims:z.result.claims.map(x=>x.id),scope:z.result.scope,event:z.result.event,paid:z.paid.length});
 const mini=z=>[z.result.state,z.paid.length,z.trace.map(v=>[v.action.type,v.action.site,Number(v.hit),Number(v.accepted)])];
 function call(fn,p,n,mode,topic,h,cache,policy='direct',previous=null,versions={P:1,N:1}){return fn({p,mode,topic,versions,cache,policy,previous,observe:(q,a)=>a.type==='P'?receipt(q,h,a.site):n});}
 function flow(fn,p,n,mode,h,seq,policy){const cache=new Map();let prev=null;return seq.map(topic=>prev=call(fn,p,n,mode,topic,h,policy==='cold'?new Map():cache,policy,prev));}
 const mods=[
  ['base','T',()=>{}],
  ['missing','U',(p,s)=>p.rows=p.rows.filter(r=>r!==s)],
  ['wrong-period','U',(p,s)=>s.period='OTHER'],
  ['no-source','U',(p,s)=>s.source=''],
  ['opposite','C',(p,s)=>p.rows.push({...s,value:'F'})],
  ['restored','T',(p,s)=>{s.period='OTHER';s.period='fixed';}],
  ['double-positive','C',(p,s)=>p.rows.push({...s,site:(s.site+1)%12})],
  ['foreign','U',(p,s)=>s.chart='B'],
  ['whitespace','U',(p,s)=>s.source='   '],
  ['other-negative','T',(p,s)=>p.rows.push({...s,site:(s.site+1)%12,value:'F'})],
  ['explicit-negative','F',(p,s)=>s.value='F'],
  ['wrong-anchor','C',(p,s)=>p.anchors.natal.chart='B'],
  ['wrong-query-period','U',(p,s)=>p.question.period='OTHER'],
  ['bound-period-clash','C',(p,s)=>p.anchors.natal.period=p.question.period],
  ['missing-N','U',(p,s,x)=>x.n=null],
  ['wrong-N-period','U',(p,s,x)=>x.n.period='OTHER'],
  ['foreign-N','U',(p,s,x)=>x.n.chart='B'],
  ['no-N-source','U',(p,s,x)=>x.n.source=' '],
  ['explicit-N-negative','F',(p,s,x)=>x.n.value='F'],
  ['duplicate','T',(p,s)=>p.rows.push({...s})]
 ];
 for(const [gi,g] of archive.groups.entries()){
  const {p,n}=prepare(g),m=g.mode,r=g.root,k=m,t=summary[k]??={sequences:0,steps:0,positive:0,cold:0,direct:0,dynamic:0};
  for(let h=0;h<12;h++)for(const [si,seq] of seqs.entries()){
   t.sequences++;t.steps+=3;
   const out=[gi,h,si];let reference;
   for(const policy of ['cold','direct','dynamic']){
    const old=flow(oldAsk,p,n,m,h,seq,policy),z=flow(ask,p,n,m,h,seq,policy);
    z.forEach((v,j)=>{
     const expected=seq[j]==='reputation'?(r===3?'T':'F'):([r,(r+4)%12,(r+6)%12,(r+8)%12].includes(hc[h])?'T':'F');
     check(v.result.state===expected,'independent clean '+r+g.epoch+seq[j]);
     check(eq(brief(v),brief(old[j])),'clean old state/claims/paid');
     check(eq(v.trace,old[j].trace)&&eq(v.paid,old[j].paid),'clean old action/key');
     if(seq[j]!=='reputation')check(eq(v,old[j]),'unchanged exam/competition');
     else if(expected==='T')check(v.result.evidence.some(x=>x.name==='太阳'&&x.layer==='P')&&v.result.evidence.some(x=>x.name==='太阳化科'&&x.layer==='N'),'both physical and N support');
     t[policy]+=v.paid.length;if(policy==='direct'&&expected==='T')t.positive++;
    });
    out.push(z.map(v=>v.result.state+v.paid.length).join(''));
    if(policy==='cold')reference=z.map(v=>v.result);
    else check(eq(z.map(v=>v.result),reference),'clean cold/warm answer');
   }
   clean.push(out);
  }
  if(r!==3){const z=call(ask,p,n,m,'reputation',0,new Map());check(z.result.state==='F'&&z.result.gate.state==='F'&&z.paid.length===0,'known non-temple not missing');continue;}
  for(const [name,want,edit] of mods){
   const x={p:cp(p),n:cp(n)},s=x.p.rows.find(v=>v.name==='太阳'&&v.layer==='P');edit(x.p,s,x);
   const a=call(oldAsk,x.p,x.n,m,'reputation',0,new Map()),b=call(ask,x.p,x.n,m,'reputation',0,new Map());
   check(b.result.state===want&&b.result.event==='U'&&b.result.claims.length===Number(want==='T'),'control '+name+' '+g.epoch);
   const cache=new Map();call(ask,p,n,m,'reputation',0,cache);
   const vv={P:1,N:['missing-N','wrong-N-period','foreign-N','no-N-source','explicit-N-negative'].includes(name)?2:1};
   const c=call(ask,x.p,x.n,m,'reputation',0,cache,'direct',null,vv),d=call(ask,x.p,x.n,m,'reputation',0,new Map(),'direct',null,vv);
   check(eq(c.result,d.result),'warm current evidence '+name);check(c.paid.length<=d.paid.length,'no redundant observation');
   const restore=call(ask,p,n,m,'reputation',0,cache);
   check(restore.result.state==='T'&&restore.paid.length===0,'restoration no N charge');
   let e=null;
   if(['base','missing','wrong-period','no-source','opposite','restored','double-positive','foreign','whitespace','other-negative'].includes(name)){
    const z=solve({...x.p,rows:[...x.p.rows,x.n]},'reputation',layout,table);
    e={gate:z.gate,temple:z.facts?.temple??null,claims:z.claims.map(c=>c.id)};
    check(e.claims.includes('R177_BASE')===(want==='T'),'E162 claim disagreement '+name);
    const kk=[name,a.result.state,b.result.state,e.gate,e.temple].join('/');cross[kk]=(cross[kk]??0)+1;
   }
   cases.push([gi,name,want,mini(a),mini(b),b.result.gate.state,b.result.mark.state,mini(c),mini(restore),e]);
   if(g.epoch==='D:null'&&m==='observed'&&['missing','wrong-period','no-source','opposite'].includes(name))first.push({gi,name,input:x,old:a,new:b,warm:c,restore:brief(restore),cross:e});
   if(['missing','wrong-period','no-source','opposite','double-positive','foreign','other-negative','restored','wrong-anchor','bound-period-clash'].includes(name)){
    for(const [si,seq] of seqs.entries()){
     const z=flow(ask,x.p,x.n,m,2,seq,'cold'),w=flow(ask,x.p,x.n,m,2,seq,'direct'),v=flow(ask,x.p,x.n,m,2,seq,'dynamic');
     check(eq(z.map(q=>q.result),w.map(q=>q.result))&&eq(z.map(q=>q.result),v.map(q=>q.result)),'mutated topic order');
     check(z[seq.indexOf('reputation')].result.state===want,'mutated reputation state');
     sequences.push([gi,name,si,...[z,w,v].map(q=>q.map(a=>a.result.state+a.paid.length).join(''))]);
    }
   }
  }
 }
 return {checks,summary,cross,clean,cases,sequences,first,topics,seqs};
}
