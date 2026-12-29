import {base,sourceCatalog} from './source_catalog.mjs';
import {makeView,cold} from './cold.mjs';
import {layoutResolution} from './constraints.mjs';
// Fixed-case authority: no new source manifest accepted from a strategy.
// New sources require an independently reviewed, versioned catalog.
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const signature=x=>JSON.stringify(canonical(x));
const pinned=new Map(sourceCatalog.map(r=>[r.token,signature(r)]));
const {chart:fixedChart,decade:fixedDecade,A,B}=base;
const visible=(r,p)=>r.chart===fixedChart&&(r.layer==='P'&&r.period==='fixed'||r.layer==='D'&&r.period===fixedDecade||r.layer==='Y'&&(r.period===p||p===B&&r.period===A&&r.kind==='anchor'));
export function fixedView({chart,decade,period,rows,registry}){
 if(chart!==fixedChart||decade!==fixedDecade||![A,B].includes(period))throw Error('E190 outside fixed 58->59 domain');
 const observed=rows.filter(r=>visible(r,period)),groups=new Map();
 for(const r of registry.filter(r=>visible(r,period))){
  if(!groups.has(r.token))groups.set(r.token,[]);
  groups.get(r.token).push(r);
 }
 const approved=[],denied=[];
 for(const [token,rs] of groups){
  if(!pinned.has(token)||rs.some(r=>signature(r)!==pinned.get(token)))denied.push(token);
  else approved.push(rs[0]);
 }
 const view=makeView({chart,decade,period,rows:observed,registry:approved});
 return {...view,authority:{denied:denied.sort()}};
}
export function fixedCold(input,slots){
 const v=fixedView(input);
 return {...cold(v.strategy,slots,layoutResolution),audit:v.audit,authority:v.authority};
}
