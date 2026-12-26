// E181: source-bound finance limitation and career scope, no event inference.
import {updater,ledger} from './dependency_update_e180.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,key=x=>JSON.stringify(canon(x)),eq=(a,b)=>key(a)===key(b),uniq=rs=>[...new Map(rs.map(r=>[key(r),r])).values()].sort((a,b)=>key(a).localeCompare(key(b))),mod=x=>(x%12+12)%12;
const atom=(layer,period,name,site)=>({layer,period,name,site}),P=(n,s)=>atom('P','fixed',n,s),D=(n,s)=>atom('D','D1',n,s),Y=(n,s)=>atom('Y','Y1',n,s);
const slot=r=>key([r.chart,r.layer,r.period,r.name,r.site,r.source]),addr=r=>key([r.chart,r.layer,r.period,r.site]);
const good=x=>typeof x==='string'&&x.trim().length>0;
const specs={
 finance:[
 ['natalStructure',[P('太阳',9),P('天梁',9),P('文昌',5),P('禄存',5)],'both'],
 ['decadeJi',[P('文昌',5),D('文昌化忌',5)],'both'],
 ['decadeOpposite',[P('天机',11),P('文昌',5),D('文昌化忌',5)],'both'],
 ['decadeClampedRisk',[P('天机',11),P('文昌',5),D('文昌化忌',5),P('禄存',5),P('擎羊',6),P('陀罗',4)],'both'],
 ['annualQuJi',[P('文曲',9),Y('文曲化忌',9)],'both'],
 ['annualFlow',[P('文曲',9),Y('文曲化忌',9),Y('流昌',9)],'both'],
 ['annualBorrowRisk',[P('太阳',9),P('天梁',9),P('文曲',9),P('空正曜',3),Y('文曲化忌',9),Y('流昌',9)],'both']
 ],
 career:[['natalCareerLu',[P('禄存',5)],'both']]
};
function fixture(raw){const anchors=Object.values(raw.anchors),n=anchors.find(a=>a.layer==='N'),d=anchors.find(a=>a.layer==='D'),y=anchors.find(a=>a.layer==='Y');
 if(raw.chart!=='A'||n.root!==1||n.stem!=='丙'||d.root!==3||d.stem!=='辛'||y.root!==7||y.stem!=='己'||mod(n.root-4)!==9||mod(n.root-8)!==5||mod(d.root-4)!==11||mod(y.root-4)!==3)throw Error('fixed source anchor contract');
 const rows=Object.values(raw.cells).flatMap(c=>c.rows).map(({marks,...r})=>r).concat(raw.overlays.map(cp));
 const empty=raw.cells[3];if(empty.occupancy!=='empty'||!good(empty.occupancySource)||!raw.links.some(x=>x.chart===raw.chart&&x.layer==='Y'&&x.period==='Y1'&&x.role==='finance'&&x.view===3&&x.sourceSite===9&&good(x.source)))throw Error('missing explicit borrow contract');
 rows.push({chart:raw.chart,layer:'P',period:'fixed',name:'空正曜',site:3,value:'T',source:empty.occupancySource});
 for(const [name,site] of [['擎羊',6],['陀罗',4]])rows.push({chart:raw.chart,layer:'P',period:'fixed',name,site,value:'T',source:'初39丙禄巳及前羊后陀；上49原局羊陀夹',basis:'table+explicit text'});
 return {chart:raw.chart,anchors,rows:uniq(rows),question:{layer:'Y',period:'Y1',role:'finance'},permission:'explicit local text + named table derivation'};
}
// Independently transcribed cold clause geometry and receipt audit. No labels/answers or future rows.
function cold(p,role,rows){
 const n=p.anchors.find(a=>a.layer==='N'),d=p.anchors.find(a=>a.layer==='D'),y=p.anchors.find(a=>a.layer==='Y');
 const nf=mod(n.root-4),nc=mod(n.root-8),df=mod(d.root-4),yf=mod(y.root-4),donor=mod(yf+6),op=mod(df+6);
 const A=(l,per,name,site)=>({layer:l,period:per,name,site}),phys=(name,site)=>A('P','fixed',name,site),dm=A('D',d.period,'文昌化忌',op),ym=A('Y',y.period,'文曲化忌',donor),flow=A('Y',y.period,'流昌',donor);
 const cj=[phys('文昌',op),dm],dj=[phys('天机',df),...cj],yj=[phys('文曲',donor),ym];
 const defs=role==='career'?{natalCareerLu:[phys('禄存',nc)]}:{natalStructure:[phys('太阳',nf),phys('天梁',nf),phys('文昌',nc),phys('禄存',nc)],decadeJi:cj,decadeOpposite:dj,decadeClampedRisk:[...dj,phys('禄存',op),phys('擎羊',mod(op+1)),phys('陀罗',mod(op-1))],annualQuJi:yj,annualFlow:[...yj,flow],annualBorrowRisk:[phys('太阳',donor),phys('天梁',donor),phys('文曲',donor),phys('空正曜',yf),ym,flow]};
 return Object.fromEntries(Object.entries(defs).map(([id,ds])=>{
  const atoms=ds.map(atom=>{const rr=uniq(rows.filter(r=>r.chart===p.chart&&r.layer===atom.layer&&r.period===atom.period&&r.name===atom.name&&good(r.source)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&['T','F'].includes(r.value))),pos=rr.filter(r=>r.value==='T'),neg=rr.filter(r=>r.value==='F');
  let state='U';if(pos.length)state=pos.every(r=>r.site===atom.site)&&!neg.some(r=>r.site===atom.site)?'T':'C';else if(neg.some(r=>r.site===atom.site))state='F';return {atom,state,rows:rr};});
  let state='T';for(const q of ['C','F','U'])if(atoms.some(a=>a.state===q)){state=q;break;}
  const proof=state==='T'?uniq(atoms.map(a=>a.rows.find(r=>r.value==='T'&&r.site===a.atom.site))):[];
  return [id,{id,state,atoms,proof,needs:atoms.filter(a=>a.state!=='T').map(a=>({atom:a.atom,route:a.state==='C'?'SOURCE_REVIEW':a.state==='U'?'OBSERVE_OR_TEXT_REVIEW':'EXPLICIT_NEGATIVE',state:a.state})),event:'U',net:'U'}];
 }));
}
const ev=(row,version=1,issuer='fixture-authorized-revision-stream',op='assert')=>({row:cp(row),version,issuer,op});
export function experiment(raw){
 const f=fixture(raw),checks=[],runs=[],first=[],ck=(v,label)=>{checks.push({pass:!!v,label});if(!v)throw Error(label);};
 const p={...f,rows:[]},all=f.rows,auth=all.map(slot),get=(layer,name)=>all.find(r=>r.layer===layer&&r.name===name),mark=get('D','文昌化忌'),annual=get('Y','文曲化忌'),sheep=get('P','擎羊'),lu=get('P','禄存'),empty=get('P','空正曜'),flow=get('Y','流昌');
 const addresses=uniq(Object.values(specs).flat(1).flatMap(s=>s[1].map(a=>({chart:p.chart,layer:a.layer,period:a.period,site:a.site})))).map(addr);
 // Fixed direct source requests only; each opening returns all rows in one authorized physical/time address.
 // Two meaningful orders, not all permutations. Later external corrections are separate paid returns.
 const initialOrder=[addr(lu),addr(get('P','太阳')),addr(get('P','天机')),addr(mark),addr(sheep),addr(get('P','陀罗')),addr(empty),addr(annual)];
 ck(initialOrder.length===new Set(initialOrder).size&&eq([...initialOrder].sort(),[...addresses].sort()),'complete scoped direct addresses');
 const controls=[
 ['same-address D counter',[ev({...mark,value:'F'})]],['wrong-period D counter',[ev({...mark,value:'F',period:'OTHER'},99)]],
 ['untrusted withdraw',[ev(mark,99,'unknown','withdraw')]],['authorized D withdrawal',[ev(mark,2,undefined,'withdraw')]],
 ['restore D',[ev(mark,3)]],['withdraw sheep',[ev(sheep,2,undefined,'withdraw')]],['restore sheep',[ev(sheep,3)]],
 ['same-address Y counter',[ev({...annual,value:'F'})]],['withdraw Y',[ev(annual,2,undefined,'withdraw')]],['restore Y',[ev(annual,3)]],
 ['wrong-chart annual',[ev({...annual,value:'F',chart:'foreign'},99)]],['withdraw empty',[ev(empty,2,undefined,'withdraw')]],['restore empty',[ev(empty,3)]],
 ['withdraw flow',[ev(flow,2,undefined,'withdraw')]],['restore flow',[ev(flow,3)]],
 ['withdraw original Lu',[ev(lu,2,undefined,'withdraw')]],['restore original Lu',[ev(lu,3)]]
 ];
 for(const order of [initialOrder,[...initialOrder].reverse()]){
  const l=ledger(auth),updates=Object.fromEntries(Object.entries(specs).map(([k,s])=>[k,updater({...p,question:{...p.question,role:k}},s)])),trace=[],counts=Object.fromEntries(Object.keys(specs).map(k=>[k,{fields:0,match:0,coldRecomputes:0,localRecomputes:0,miss:0,wrong:0,weakMiss:0,weakWrong:0,weakMisattribution:0,falseStop:0}]));
  let paid=0,seen=new Set(),prev={},clean=null;
  const step=(label,events,cost=1,opened=null)=>{
   if(opened)seen.add(opened);paid+=cost;const accepted=events.map(x=>l.add(x)),rows=l.rows(),answers={},dirty={},direct={},gaps={};
   for(const role of Object.keys(specs)){
    const q={...p,question:{...p.question,role}},r=updates[role].update(q,rows),b=cold(q,role,rows),t=counts[role],ids=Object.keys(b);
    ck(eq(r.answer,b),'cold full bundle '+role+' '+label); for(const v of Object.values(b))if(v.state==='T'){ck(cold(q,role,v.proof)[v.id].state==='T','sufficient proof '+v.id);for(let i=0;i<v.proof.length;i++)ck(cold(q,role,v.proof.filter((_,j)=>j!==i))[v.id].state!=='T','single deletion proof '+v.id);}
    t.fields+=ids.length;t.match+=ids.filter(k=>eq(r.answer[k],b[k])).length;t.coldRecomputes+=ids.length;t.localRecomputes+=r.dirty.length;
    t.miss+=ids.filter(k=>b[k].state==='T'&&r.answer[k].state!=='T').length;t.wrong+=ids.filter(k=>r.answer[k].state==='T'&&b[k].state!=='T').length;
    // Query requirements only from still unresolved clauses and not-yet-opened known addresses.
    const pending=uniq(specs[role].flatMap(s=>b[s[0]].state==='U'?s[1].map(a=>({chart:p.chart,layer:a.layer,period:a.period,site:a.site})):[])).map(addr).filter(a=>!seen.has(a));
    const review=Object.values(b).filter(x=>x.state==='C').map(x=>x.id);
    gaps[role]={pending,review,stop:pending.length?'OBSERVE':review.length?'SOURCE_REVIEW':'STOP_PARTIAL',careerOutcome:'U',financeOutcome:'U',net:'U'};
    const oraclePending=addresses.filter(a=>!seen.has(a)&&Object.values(b).some(v=>v.state==='U'&&v.atoms.some(x=>addr({chart:p.chart,...x.atom})===a))); const oracleReview=Object.values(b).filter(v=>v.atoms.some(a=>a.state==='C')).map(v=>v.id); const falseStop=gaps[role].stop==='STOP_PARTIAL'&&(oraclePending.length>0||oracleReview.length>0);t.falseStop+=Number(falseStop);ck(eq([...pending].sort(),[...oraclePending].sort())&&eq(review,oracleReview)&&!falseStop,'independent pending/review '+role);
    answers[role]=r.answer;direct[role]=b;dirty[role]=r.dirty;
    for(const k of ids)if(prev[role]&&!eq(prev[role][k],b[k]))ck(r.dirty.includes(k),'no missed source invalidation '+k);
   }
   // Strong wrong baseline: correct finance and natal career context, but also copy each supported finance limitation into career.
   const copied=Object.values(direct.finance).filter(x=>['decadeClampedRisk','annualBorrowRisk'].includes(x.id)&&x.state==='T').map(x=>({...x,asRole:'career'}));
   counts.career.weakMisattribution+=copied.length;counts.career.weakWrong+=copied.length;
   // Alternative entire-response withdrawal after any previously supported finance clause is lost.
   const loss=prev.finance&&Object.keys(direct.finance).some(k=>prev.finance[k].state==='T'&&direct.finance[k].state!=='T');
   const erased=loss&&direct.career.natalCareerLu.state==='T'?['natalCareerLu']:[];counts.career.weakMiss+=erased.length;
   if((copied.length||erased.length)&&!first.some(x=>x.order===order[0]))first.push({order:order[0],label,copied,erased,answers});
   ck(Object.values(answers).flatMap(Object.values).every(x=>x.event==='U'&&x.net==='U'),'hard bounds');
   trace.push({label,opened,events,accepted,rows,answers,dirty,gaps,paid,copied,erased});prev=answers;
  };
  step('initial',[],0);
  for(const a of order)step('open '+a,all.filter(r=>addr(r)===a).map(r=>ev(r)),1,a);
  clean=cp(prev);
  ck(Object.values(clean.finance).every(x=>x.state==='T')&&clean.career.natalCareerLu.state==='T','clean all finite reasons');
  for(const c of controls)step(...c);
  const at=(label,role,id)=>trace.find(x=>x.label===label).answers[role][id].state;
  for(const [label,id,w] of [['same-address D counter','decadeClampedRisk','C'],['authorized D withdrawal','decadeClampedRisk','U'],['restore D','decadeClampedRisk','T'],['withdraw sheep','decadeClampedRisk','U'],['withdraw sheep','decadeOpposite','T'],['restore sheep','decadeClampedRisk','T'],['same-address Y counter','annualBorrowRisk','C'],['withdraw empty','annualBorrowRisk','U'],['withdraw empty','annualFlow','T'],['restore empty','annualBorrowRisk','T'],['withdraw flow','annualFlow','U'],['restore flow','annualBorrowRisk','T'],['withdraw original Lu','natalStructure','U'],['withdraw original Lu','decadeClampedRisk','U']])ck(at(label,'finance',id)===w,label+' '+id);
  ck(at('same-address D counter','career','natalCareerLu')==='T'&&at('withdraw original Lu','career','natalCareerLu')==='U','topic retains then genuine shared dependency changes');
  ck(eq(prev,clean),'restored exact clean proof');
  ck(trace.find(x=>x.label==='untrusted withdraw').accepted[0]===false,'untrusted withdrawal');
  ck(eq(trace.find(x=>x.label==='wrong-period D counter').answers,trace.find(x=>x.label==='same-address D counter').answers),'wrong period no new change');
  ck(eq(trace.find(x=>x.label==='wrong-chart annual').answers,trace.find(x=>x.label==='restore Y').answers),'foreign chart isolated');
  ck(trace.every(x=>x.gaps.career.careerOutcome==='U'&&x.gaps.finance.financeOutcome==='U'),'no actual event or safety');
  // E169's exact four states on clean/contradiction (old report expected TTUU, TTTT, CCTT).
  const four=x=>['decadeJi','decadeOpposite','annualQuJi','annualFlow'].map(k=>x.answers.finance[k].state).join('');
  ck(four(trace[order.length])==='TTTT'&&four(trace.find(x=>x.label==='same-address D counter'))==='CCTT','E169 clean and conflict regression');
  const thematicCost=Object.fromEntries(Object.keys(specs).map(role=>{const relevant=new Set(specs[role].flatMap(s=>s[1].map(a=>addr({chart:p.chart,...a}))));return [role,{openingCost:order.filter(a=>relevant.has(a)).length,externalReviewReturns:trace.filter(t=>!t.opened&&t.label!=='initial'&&t.events.some(e=>relevant.has(addr(e.row)))).length}];}));runs.push({order,counts,paid,trace,thematicCost});
 }
 return {summary:{sourceGroups:1,orders:runs.length,prefixes:runs.reduce((n,r)=>n+r.trace.length,0),checks:checks.length,passed:checks.filter(x=>x.pass).length,counts:runs.map(({counts,paid,thematicCost})=>({counts,paid,thematicCost}))},fixture:f,runs,first,checks};
}
export function pack(x){const out={};for(const [i,g] of x.runs.entries()){const pool=[],m=new Map(),put=v=>{const k=key(v);if(!m.has(k)){m.set(k,pool.length);pool.push(v);}return m.get(k);};out['E181_runs_'+i+'.json']={order:g.order,counts:g.counts,paid:g.paid,thematicCost:g.thematicCost,pool,trace:g.trace.map(({rows,answers,copied,...z})=>({...z,rows:put(rows),answers:put(answers),copied:put(copied)}))};}return out;}
