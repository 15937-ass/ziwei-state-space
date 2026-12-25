// E174: check current visible physical evidence even on an N-cache hit.
import {ask as oldAsk,prepare} from './question_reuse_e168.mjs';
const cp=x=>JSON.parse(JSON.stringify(x)),good=x=>typeof x==='string'&&x.trim().length>0;
const R=Array.from({length:12},(_,i)=>i),S='甲乙丙丁戊己庚辛壬癸',B='子丑寅卯辰巳午未申酉戌亥';
const uniq=rs=>[...new Map(rs.map(r=>[JSON.stringify(r),r])).values()];
export function physicalGate(p){
 const n=p.anchors?.natal,q=p.question??{},a=p.anchors?.[q.layer==='D'?'decade':'annual'];
 const out=(state,reason,evidence=[],rejected=[])=>({state,reason,evidence:uniq(evidence),rejected:uniq(rejected)});
 if(!n||!a||!['D','Y'].includes(q.layer)||a.period!==q.period||!good(n.period)||!good(n.source)||!good(a.source))return out('U','missing or unbound epoch');
 if(n.chart!==p.chart||n.layer!=='N'||!R.includes(n.root)||!Number.isInteger(n.cycle)||n.cycle<0||n.cycle>=60||n.stem!==S[n.cycle%10]||n.branch!==B[n.cycle%12]||a.chart!==p.chart||a.layer!==q.layer||new Set(Object.values(p.anchors).map(x=>x.period)).size!==Object.keys(p.anchors).length)return out('C','conflicting epoch');
 const all=(p.rows??[]).filter(r=>r.name==='太阳'&&r.layer==='P'),valid=all.filter(r=>r.chart===p.chart&&r.period==='fixed'&&good(r.source)&&R.includes(r.site)&&['T','F'].includes(r.value)),rejected=all.filter(r=>!valid.includes(r));
 const pos=valid.filter(r=>r.value==='T'),neg=valid.filter(r=>r.value==='F'),sites=[...new Set(pos.map(r=>r.site))];
 if(sites.length>1||sites.some(s=>neg.some(r=>r.site===s)))return out('C','inconsistent physical solar position',valid,rejected);
 if(sites.length===0)return neg.some(r=>r.site===n.root)?out('F','explicit native-site counterproof',neg.filter(r=>r.site===n.root),rejected):out('U','physical Sun not observed',[],rejected);
 if(sites[0]!==n.root)return out('F','Sun observed elsewhere',pos,rejected);
 if(![3,6].includes(n.root))return out('F','native Sun not in specified temple',pos,rejected);
 if(n.stem!=='戊')return out('F','natal stem excludes solar Ke in frozen table',pos,rejected);
 return out('T','physical native temple confirmed',pos,rejected);
}
export function ask(args){
 if(args.topic!=='reputation')return oldAsk(args);
 const {p,mode,versions,observe,cache}=args,n=p.anchors?.natal,gate=physicalGate(p),scope=[p.chart,'N',n?.period??null,'life'],trace=[],paid=[],used=[],internal={lookups:0,inspections:0,certificate:0};
 let state=gate.state,mark={state:'X',reason:'physical gate not passed',evidence:[]};
 if(state==='T'){
  const a={type:'N',site:n.root,layer:'N',period:n.period,rev:versions.N},k=JSON.stringify([p.chart,a.type,a.site,a.layer,a.period,a.rev,'life','N',n.period]);
  internal.lookups++;let v=cache.get(k),hit=!!v;
  if(!hit){v={key:k,rev:a.rev,payload:observe(p,a)};cache.set(k,v);paid.push(k);}
  const accepted=v.key===k&&v.rev===a.rev;trace.push({action:a,hit,accepted,key:v.key});if(accepted)used.push(k);
  const r=accepted?v.payload:null,ok=r&&r.chart===p.chart&&r.layer==='N'&&r.period===n.period&&r.site===n.root&&r.name==='太阳化科'&&good(r.source)&&['T','F'].includes(r.value);
  state=ok?r.value:'U';mark={state,reason:ok?'scoped natal Ke receipt':'missing or unbound natal Ke receipt',evidence:ok?[{...r,revision:a.rev}]:[]};
 }
 const evidence=uniq([...gate.evidence.map(r=>({...r,revision:versions.P})),...mark.evidence]);
 const result={state,claims:state==='T'?[{id:'R177_BASE',source:'上177',scope,evidence}]:[],event:'U',evidence,scope,gate,mark};
 return {result,trace,paid,used,internal,history:[],scope,mode,versions:cp(versions)};
}
export {prepare};
