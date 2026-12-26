// E180: exact-source scoped dependency updates; synthetic transport, no new correction authority.
import {evaluate as figure,prefix} from './lu_ma_e175.mjs';
import {evaluate as migration} from './migration_e177.mjs';
import {actual as previous} from './stop_luma_e179.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x,key=x=>JSON.stringify(canon(x)),eq=(a,b)=>key(a)===key(b),unique=rs=>[...new Map(rs.map(r=>[key(r),r])).values()].sort((a,b)=>key(a).localeCompare(key(b)));
const nm=r=>r.kind??r.name,good=s=>typeof s==='string'&&s.trim().length>0,scope=r=>key([r.chart,r.layer,r.period,nm(r)]),slot=r=>key([r.chart,r.layer,r.period,nm(r),r.site,r.source]);
const valid=r=>good(r.source)&&Number.isInteger(r.site)&&r.site>=0&&r.site<12&&['T','F'].includes(r.value);
const atom=(l,p,n,s)=>({layer:l,period:p,name:n,site:s});
const figSpecs=[
 ['limit',[atom('D','D甲寅','流禄',2),atom('P','fixed','天马',2)],'both'],
 ['annual',[atom('Y','Y1980','流禄',8),atom('Y','Y1980','流马',2)],'Y1980'],
 ['activation',[atom('P','fixed','禄存',5),atom('Y','Y1981','流禄',9)],'Y1981'],
 ['solarJi',[atom('P','fixed','太阳',9),atom('D','D甲寅','太阳化忌',9)],'Y1981'],
 ['changJi',[atom('P','fixed','文昌',1),atom('Y','Y1981','文昌化忌',1)],'Y1981'],
 ['limitFlank',[atom('D','D甲寅','流羊',3),atom('D','D甲寅','流陀',1)],'Y1981']
];
const P=(n,s)=>atom('P','fixed',n,s),N=(n,s)=>atom('N','N庚',n,s),D=(n,s)=>atom('D','D戊寅-derived',n,s),Y=(n,s)=>atom('Y','Y甲子',n,s);
const trio=[P('天机',8),P('太阴',8),D('天机化忌',8)];
const migSpecs=[
 ['luMa',[P('禄存',8),P('天马',8)],'both'],
 ['natalSolar',[P('太阳',6),N('太阳化禄',6)],'both'],
 ['annualJi',[P('太阳',6),Y('太阳化忌',6)],'both'],
 ['limitYang',[P('太阳',6),D('流羊',6)],'both'],
 ['directJi',trio,'both'],['borrowJi',[P('空正曜',2),...trio],'both'],['physicalFortune',trio,'both'],
 ['yearFlank',[Y('流羊',3),Y('流陀',1)],'both'],['fire',[P('火星',8)],'both']
];
const period=p=>p.target?.period??p.question.period;
function enabled(p,s){return s[2]==='both'||s[2]===period(p);}
const depkey=(p,a)=>key([p.chart,a.layer,a.period,a.name]);
function localAtom(p,a,rows){const rr=unique(rows.filter(r=>valid(r)&&scope(r)===depkey(p,a))),yes=rr.filter(r=>r.value==='T'),no=rr.filter(r=>r.value==='F');const state=yes.some(r=>r.site!==a.site||no.some(n=>n.site===r.site))?'C':yes.length?'T':no.some(n=>n.site===a.site)?'F':'U';return {atom:a,state,rows:rr};}
function join(xs){return xs.some(a=>a.state==='C')?'C':xs.some(a=>a.state==='F')?'F':xs.every(a=>a.state==='T')?'T':'U';}
function bundle(p,s,atoms,state){return {id:s[0],state,atoms,proof:state==='T'?unique(atoms.map(a=>a.rows.find(r=>r.value==='T'&&r.site===a.atom.site))):[],needs:atoms.filter(a=>a.state!=='T').map(a=>({atom:a.atom,route:a.state==='C'?'SOURCE_REVIEW':a.state==='U'?'OBSERVE_OR_TEXT_REVIEW':'EXPLICIT_NEGATIVE',state:a.state})),event:'U',net:'U'};}
function local(p,s,rows){if(!enabled(p,s))return bundle(p,s,[],'X');const a=s[1].map(x=>localAtom(p,x,rows));return bundle(p,s,a,join(a));}
// Independent cold source evaluator. Evidence/gaps rebuilt by scanning raw rows separately;
// E177 may project a single positive edge, so exact raw receipt bundle is additional audit, not an independent text judgment.
function cold(p,specs,rows){const q={...p,rows:unique(rows)};let v;
 if(p.target){const a=figure(q),b=previous(null,q);v={limit:a.limit.state,annual:a.annual.state,...Object.fromEntries(Object.entries(b).map(([k,z])=>[k,z.state]))};}
 else v=migration(q).states;
 return Object.fromEntries(specs.map(s=>{
 if(!enabled(p,s))return [s[0],bundle(p,s,[],'X')];
 const atoms=s[1].map(a=>{const rs=unique(q.rows.filter(r=>r.chart===p.chart&&r.layer===a.layer&&r.period===a.period&&(r.name??r.kind)===a.name&&valid(r)));let t=rs.filter(r=>r.value==='T'),f=rs.filter(r=>r.value==='F');let state='U';if(t.length)state=t.every(r=>r.site===a.site)&&!f.some(r=>r.site===a.site)?'T':'C';else if(f.some(r=>r.site===a.site))state='F';return {atom:a,state,rows:rs};});
 return [s[0],bundle(p,s,atoms,v[s[0]])];
 }));}
// E170 contract only: one explicitly authorized synthetic issuer per known exact slot.
// Untrusted version is null and cannot retire any other receipt. Withdrawal must be authorized,
// have an exact source/slot, and be strictly newer than already accepted trusted slot revisions.
// No new real-world correction permission. A withdrawal is absence of an active receipt, NOT F.
function admit(history,e,auth){const r=e.row;if(!valid(r)||!['assert','withdraw'].includes(e.op))return null;
 const trusted=e.issuer==='fixture-authorized-revision-stream'&&auth.includes(slot(r))&&Number.isSafeInteger(e.version)&&e.version>=0;
 if(e.op==='withdraw'&&(!trusted||!history.some(x=>slot(x.row)===slot(r)&&x.v!==null&&x.op==='assert')||history.some(x=>slot(x.row)===slot(r)&&x.v!==null&&x.v>=e.version)))return null;
 return {row:cp(r),op:e.op,v:trusted?e.version:null};
}
function batch(history){const h=unique(history);return unique(h.filter(x=>x.op==='assert'&&!h.some(y=>slot(x.row)===slot(y.row)&&x.v!==null&&y.v!==null&&y.v>x.v)).map(x=>x.row));}
export function ledger(auth){const groups=new Map(),hist=[];return {add(e){const a=admit(hist,e,auth);if(!a)return false;hist.push(a);const s=slot(a.row),g=groups.get(s)??[];g.push(a);groups.set(s,g);return true;},rows(){return unique([...groups.values()].flatMap(g=>{const vs=g.filter(x=>x.v!==null).map(x=>x.v),max=vs.length?Math.max(...vs):null;return g.filter(x=>x.op==='assert'&&(x.v===null||x.v===max)).map(x=>x.row);}));},history:()=>cp(hist)};}
export function updater(p,specs,rows=[]){let last=p,old=unique(rows),ans=Object.fromEntries(specs.map(s=>[s[0],local(p,s,old)]));return {update(q,next){next=unique(next);const a=new Set(old.map(key)),b=new Set(next.map(key)),changed=new Set([...old.filter(r=>!b.has(key(r))),...next.filter(r=>!a.has(key(r)))].map(scope));const dirty=specs.filter(s=>enabled(last,s)!==enabled(q,s)||s[1].some(d=>changed.has(depkey(q,d))&&enabled(q,s)));for(const s of dirty)ans[s[0]]=local(q,s,next);old=next;last=q;return {answer:cp(ans),dirty:dirty.map(s=>s[0])};},answer:()=>cp(ans)};}
const assertEvent=(r,v=1,issuer='fixture-authorized-revision-stream')=>({op:'assert',row:cp(r),version:v,issuer});
const withdraw=(r,v,issuer='fixture-authorized-revision-stream')=>({...assertEvent(r,v,issuer),op:'withdraw'});
const negative=r=>({...r,value:'F'});
export function experiment(f,old){const checks=[],traces=[],first=[],consensus=[],stats=[];const ck=(b,m)=>{checks.push({pass:!!b,label:m});if(!b)throw Error(m);};
 const f0=prefix(f,2),f1=prefix(f,3),extra=old[0].rows,rowsF=unique([...f.rows,...extra]),m={...old[1].input,rows:old[1].rows};
 const fr=(l,n,s,per)=>rowsF.find(r=>r.layer===l&&nm(r)===n&&r.site===s&&(!per||r.period===per));
 const mr=(l,n)=>m.rows.find(r=>r.layer===l&&nm(r)===n);
 const fp=fr('P','太阳',9),fd=fr('D','太阳化忌',9),fa=fr('Y','流禄',8,'Y1980'),fl=fr('P','禄存',5);
 const ms=mr('P','太阳'),mj=mr('Y','太阳化忌'),me=mr('P','空正曜'),mi=mr('D','天机化忌');
 const fx=[
 ['reveal original and decade',rowsF.filter(r=>r.layer!=='Y'&&r!==fp&&r!==fd&&r.kind!=='文昌'&&r.kind!=='流羊'&&r.kind!=='流陀').map(r=>assertEvent(r))],
 ['reveal old year',rowsF.filter(r=>r.period==='Y1980').map(r=>assertEvent(r))],
 ['new year',[],1],
 ['reveal current annual lu',[assertEvent(fr('Y','流禄',9,'Y1981'))]],
 ['reveal solar carrier and limit ji',[assertEvent(fp),assertEvent(fd)]],
 ['remaining limits',rowsF.filter(r=>['文昌','文昌化忌','流羊','流陀'].includes(nm(r))).map(r=>assertEvent(r))],
 ['late old-year withdrawal',[withdraw(fa,2)]],['late old-year restoration',[assertEvent(fa,3)]],
 ['same-source same-version conflict',[assertEvent(negative(fd),1)]],
 ['untrusted withdrawal rejected',[withdraw(fd,99,'unknown')]],
 ['trusted source withdraw',[withdraw(fd,2)]],['late superseded receipt',[assertEvent(fd,1)]],
 ['restore known source',[assertEvent(fd,3)]],
 ['foreign same-name',[assertEvent({...negative(fd),chart:'other-chart'},999)]],
 ['independent conflicting observation',[assertEvent({...negative(fd),source:'synthetic other source'},99)]],
 ['source cannot erase other source',[assertEvent(fd,4)]],
 ['unknown source cannot withdraw',[withdraw({...fd,source:'synthetic other source'},100)]],
 ['original lu withdrawal',[withdraw(fl,2)]],['original lu restoration',[assertEvent(fl,3)]],
 ['duplicate current receipt',[assertEvent(fl,3)]]
 ];
 const mx=[
 ['reveal lu-ma',[assertEvent(mr('P','禄存')),assertEvent(mr('P','天马'))]],
 ['reveal natal solar',[assertEvent(ms),assertEvent(mr('N','太阳化禄'))]],
 ['annual counter',[assertEvent(mj)]],['limit yang',[assertEvent(mr('D','流羊'))]],
 ['fortune physical',trio.map(a=>assertEvent(m.rows.find(r=>r.layer===a.layer&&nm(r)===a.name)))],
 ['empty donor',[assertEvent(me)]],
 ['rest',m.rows.filter(r=>['火星','流陀'].includes(nm(r))||r.layer==='Y'&&nm(r)==='流羊').map(r=>assertEvent(r))],
 ['same-address conflict',[assertEvent(negative(ms),1)]],['untrusted withdrawal rejected',[withdraw(ms,99,'unknown')]],
 ['legal carrier withdraw',[withdraw(ms,2)]],['late old carrier',[assertEvent(ms,1)]],['restore carrier',[assertEvent(ms,3)]],
 ['wrong-chart solar',[assertEvent({...negative(ms),chart:'other-chart'},99)]],
 ['wrong-period solar',[assertEvent({...negative(mj),period:'OTHER'},99)]],
 ['withdraw empty donor',[withdraw(me,2)]],['restore empty donor',[assertEvent(me,3)]],
 ['withdraw shared ji',[withdraw(mi,2)]],['restore shared ji',[assertEvent(mi,3)]],
 ['untrusted opposite',[assertEvent(negative(mj),99,'unknown')]],['same-source higher version does not clear untrusted',[assertEvent(mj,2)]],
 ['new same-name other source',[assertEvent({...ms,source:'synthetic other source'},1)]],
 ['withdraw original carrier with alternate receipt',[withdraw(ms,4)]],['restore carrier',[assertEvent(ms,5)]],
 ['duplicate',[assertEvent(ms,5)]]
 ];
 const configs=[{p:f0,p1:f1,specs:figSpecs,rows:rowsF,steps:fx},{p:m,p1:m,specs:migSpecs,rows:m.rows,steps:mx}];
 for(const g of configs){let p={...g.p,rows:[]},u=updater(p,g.specs),l=ledger(g.rows.map(slot)),h=[],prev=u.answer(),trace=[],z={chart:p.chart,prefixes:0,fields:0,exact:0,cold:0,local:0,changed:0,kept:0,falseWithdrawal:0,weakExact:0,rejected:0,receipts:0,sourceOnly:0};
 const run=(label,events,year)=>{if(year)p={...g.p1,rows:[]};const accepted=[];for(const e of events){const a=admit(h,e,g.rows.map(slot)),b=l.add(e);ck(!!a===b,'ledger acceptance '+label);if(a)h.push(a);else z.rejected++;accepted.push(b);z.receipts++;}
 const rows=l.rows(),refRows=batch(h);ck(eq(rows,refRows),'ledger cold replay '+label);
 const r=u.update(p,rows),ref=cold(p,g.specs,refRows),ids=g.specs.map(s=>s[0]);ck(eq(r.answer,ref),p.chart+' '+label+' exact claim/proof/gaps');
 const changed=ids.filter(k=>!eq(prev[k],ref[k])),kept=ids.filter(k=>eq(prev[k],ref[k])),lost=ids.filter(k=>prev[k].state==='T'&&ref[k].state!=='T'),keepT=kept.filter(k=>ref[k].state==='T');
 ck(changed.every(k=>r.dirty.includes(k)),'no missed invalidation '+label);
 const weak=cp(ref);if(lost.length)for(const k of keepT)weak[k]={...weak[k],state:'U',proof:[]};
 const falseWithdrawal=keepT.filter(k=>weak[k].state!=='T');
 if(!eq(weak,ref)&&!first.some(x=>x.chart===p.chart))first.push({chart:p.chart,label,events,previous:prev,reference:ref,weak,changed,kept,dirty:r.dirty});
 z.prefixes++;z.fields+=ids.length;z.exact+=ids.filter(k=>eq(r.answer[k],ref[k])).length;z.cold+=ids.length;z.local+=r.dirty.length;z.changed+=changed.length;z.kept+=kept.length;z.falseWithdrawal+=falseWithdrawal.length;z.weakExact+=ids.filter(k=>eq(weak[k],ref[k])).length;z.sourceOnly+=changed.filter(k=>prev[k].state===ref[k].state).length;
 ck(Object.values(ref).every(x=>x.event==='U'&&x.net==='U'&&(x.state!=='T'||x.proof.length>0)),'hard gates '+label);
 // Every positive proof is sufficient on its exact rows; deleting one selected atomic premise defeats it.
 for(const s of g.specs){const a=ref[s[0]];if(a.state==='T'){ck(local(p,s,a.proof).state==='T'&&cold(p,g.specs,a.proof)[s[0]].state==='T','proof replay through old solver '+s[0]);for(let j=0;j<a.proof.length;j++){const sub=a.proof.filter((_,i)=>i!==j);ck(local(p,s,sub).state!=='T'&&cold(p,g.specs,sub)[s[0]].state!=='T','single deletion through old solver '+s[0]);}}}
 trace.push({label,period:period(p),events,accepted,dirty:r.dirty,changed,kept,lost,falseWithdrawal,answer:r.answer,active:rows});prev=ref;
 };
 run('initial',[]);for(const s of g.steps)run(...s);
 ck(z.exact===z.fields&&z.falseWithdrawal>0&&z.local<z.cold,'strict local gain '+p.chart);
 // E173 exact raw common sufficient evidence: compare two explicitly conditional receipts.
 const s=g.specs.find(s=>s[0]===(p.target?'activation':'natalSolar')),base=s[1].map(a=>g.rows.find(r=>scope(r)===depkey(p,a)&&r.site===a.site)),alt=base.map((r,i)=>i===0?{...r,source:'synthetic alternate receipt'}:r);
 for(const [id,b] of [['same-receipt',base],['different-source',alt]]){const shared=base.filter(r=>b.some(q=>eq(r,q))),a=local(p,s,base),d=local(p,s,b),c=local(p,s,shared),ind=cold(p,g.specs,shared)[s[0]];ck(a.state==='T'&&d.state==='T'&&c.state===ind.state&&((id==='same-receipt')===(c.state==='T')),'common sufficient '+id);
 consensus.push({chart:p.chart,id,claim:s[0],branches:[base,b],shared,common:true,sharedSufficient:c.state==='T',actualAdopted:false,event:'U'});}
 stats.push(z);traces.push({chart:p.chart,steps:trace});
 }
 // Targeted independent known state/unchanged checks, not just agreement between methods.
 const lookup=(i,l)=>traces[i].steps.find(s=>s.label===l).answer;
 const states=(i,l,ids)=>ids.map(k=>lookup(i,l)[k].state).join('');
 ck(states(0,'reveal old year',['limit','annual','activation'])==='TTX','old year expected');
 ck(states(0,'new year',['limit','annual','activation'])==='TXU','year rollover');
 ck(states(0,'reveal solar carrier and limit ji',['limit','activation','solarJi'])==='TTT','new year support');
 ck(states(0,'same-source same-version conflict',['activation','solarJi'])==='TC','limit conflict retains activation');
 ck(states(0,'trusted source withdraw',['activation','solarJi'])==='TU','withdraw not negative');
 ck(states(0,'restore known source',['activation','solarJi'])==='TT','restore');
 ck(states(0,'source cannot erase other source',['activation','solarJi'])==='TC','other source persists');
 ck(states(1,'same-address conflict',['luMa','natalSolar','annualJi','limitYang'])==='TCCC','shared carrier conflict');
 ck(states(1,'legal carrier withdraw',['luMa','natalSolar','annualJi','limitYang'])==='TUUU','shared carrier withdrawal');
 ck(states(1,'restore carrier',['luMa','natalSolar','annualJi','limitYang'])==='TTTT','shared carrier restore');
 ck(states(1,'withdraw empty donor',['directJi','borrowJi','physicalFortune'])==='TUT','borrow is not physical deletion');
 ck(states(1,'withdraw shared ji',['directJi','borrowJi','physicalFortune'])==='UUU','shared physical dependency');
 ck(states(1,'withdraw original carrier with alternate receipt',['natalSolar','annualJi','limitYang'])==='TCT','alternate still supports carrier, other conflict remains');
 return {summary:{sourceGroups:2,checks:checks.length,passed:checks.filter(x=>x.pass).length,stats},traces,first,consensus,checks};
}

 // Lossless prefix archive with exact rows and full clause bundles interned independently.
export function pack(x){const files={};for(const [i,g] of x.traces.entries()){const raw=[],clauses=[],rm=new Map(),cm=new Map(),intern=(v,a,m)=>{const k=key(v);if(!m.has(k)){m.set(k,a.length);a.push(v);}return m.get(k);};const steps=g.steps.map(({active,answer,...s})=>({...s,active:active.map(r=>intern(r,raw,rm)),answer:Object.fromEntries(Object.entries(answer).map(([k,v])=>[k,intern(v,clauses,cm)]))}));files['E180_runs_'+i+'.json']={chart:g.chart,raw,clauses,steps};}return files;}
