import fs from 'node:fs';
import assert from 'node:assert/strict';
function run(F){
const rules=[
["F_favored","F",null,{goodF:true}],["F_stable_preferred","F","A",{goodF:true}],
["F_collapse","F","D",{badF:true}],["F_reform_reason","F","D",{badF:true}],
["F_cash_strain","F","A",{badF:true}],["F_no_collapse","F","A",{badF:true}],
["T_dislike","T","D",{}],["T_favored","T","A",{changed:false}],
["T_exception","T","A",{changed:true}],
["M_adapt_escape","M","A",{moonGood:true,moonSha:true}],
["M_initial_block_then_breakthrough","M","D",{moonLu:true}],
["J_drive","J","A",{jiGood:true}],["J_assist","J","D",{jiGood:false,jiAux:true}],
["J_stuck","J","D",{jiJi:true}]];
const all=(x)=>x.includes("F")?"F":x.every(v=>v==="T")?"T":"U";
const atom=(o,k,v)=>Object.hasOwn(o,k)?o[k]===v?"T":"F":"U";
const flat=o=>Object.fromEntries(rules.map(([id,e,n,c])=>[id,all([atom(o,"e",e),...(n===null?[]:[atom(o,"n",n)]),...Object.entries(c).map(([k,v])=>atom(o,k,v))])]));
const factored=o=>{const out={};for(const [id,e,n,c] of rules){let gates=[["e",e],...Object.entries(c)];let bad=gates.some(([k,v])=>Object.hasOwn(o,k)&&o[k]!==v),known=gates.every(([k,v])=>Object.hasOwn(o,k)&&o[k]===v);const ok=bad?"F":known?"T":"U";const nat=n===null?"T":atom(o,"n",n);out[id]=all([ok,nat]);}return out};
const ids=rules.map(r=>r[0]), rows=[],full=Object.fromEntries(F.probes.map(p=>[p.id,flat(p.o)]));let eq=0,den=0,unsupported=0,dup=0,known=0,match=0;
for(const p of F.probes){const ks=Object.keys(p.o);for(let m=0;m<2**ks.length;m++){const o=Object.fromEntries(ks.filter((_,i)=>m&(1<<i)).map(k=>[k,p.o[k]]));const a=flat(o),b=factored(o);for(const k of ids){eq+=a[k]===b[k];den++;unsupported+=a[k]==="T"&&full[p.id][k]!=="T";if(full[p.id][k]!=="U"){known++;match+=a[k]===full[p.id][k]}}const repeat=Object.fromEntries([...Object.entries(o),...Object.entries(o)]);dup+=JSON.stringify(a)===JSON.stringify(flat(repeat));rows.push({id:p.id,visible:o,flat:a,factored:b})}}
const tests=[
["F_good_D","F_favored","T"],["F_good_A","F_stable_preferred","T"],["F_bad_D","F_collapse","T"],["F_bad_D","F_reform_reason","T"],["F_bad_D","F_no_collapse","F"],["F_bad_A","F_cash_strain","T"],["F_bad_A","F_no_collapse","T"],["F_bad_unknown","F_collapse","U"],["F_bad_unknown","F_no_collapse","U"],["triad_D","T_dislike","T"],["triad_A","T_favored","T"],["triad_A_changed","T_favored","F"],["triad_A_changed","T_exception","T"],["triad_A_unknown","T_favored","U"],["moon_A_mixed","M_adapt_escape","T"],["moon_D_mixed","M_initial_block_then_breakthrough","U"],["moon_D_lu","M_initial_block_then_breakthrough","T"],["moon_A_lu","M_adapt_escape","U"],["ji_A_good","J_drive","T"],["ji_D_good","J_assist","F"],["ji_D_aux","J_assist","T"],["ji_A_aux","J_drive","F"],["ji_D_aux_ji","J_assist","T"],["ji_D_aux_ji","J_stuck","T"],["ji_D_aux_unknown","J_assist","U"],["ji_D_aux_unknown","J_stuck","U"],["ji_D_ji","J_stuck","T"],["ji_D_ji","J_assist","U"],["ji_A_ji","J_stuck","F"],["ji_D_noaux","J_assist","F"]];
const checks=tests.map(([id,k,want])=>({id,k,want,actual:full[id][k]}));
const masks=[["F_bad_A",{e:"F",badF:true},"F_cash_strain","U"],["F_good_A",{e:"F",goodF:true},"F_favored","T"],["triad_A",{n:"A",e:"T"},"T_favored","U"],["ji_D_aux_ji",{n:"D",e:"J",jiGood:false,jiAux:true},"J_assist","T"],["ji_D_aux_ji",{n:"D",e:"J",jiGood:false,jiAux:true},"J_stuck","U"],["ji_D_aux_ji",{n:"D",e:"J",jiJi:true},"J_stuck","T"],["ji_D_aux_ji",{n:"D",e:"J",jiJi:true},"J_assist","U"],["moon_D_lu",{n:"D",e:"M",moonGood:true},"M_initial_block_then_breakthrough","U"]].map(([id,o,k,want])=>({id,o,k,want,actual:flat(o)[k]}));
const pos=o=>ids.filter(k=>flat(o)[k]==="T");
const sameEnvPairs=[["F_good_D","F_good_A"],["F_bad_D","F_bad_A"],["triad_D","triad_A"],["moon_D_mixed","moon_A_mixed"],["ji_D_good","ji_A_good"],["ji_D_aux","ji_A_aux"],["ji_D_ji","ji_A_ji"]].map(([a,b])=>{let p=F.probes.find(x=>x.id===a).o,q=F.probes.find(x=>x.id===b).o;const {n:np,...ep}=p,{n:nq,...eq}=q;return{a,b,sameEnvironment:JSON.stringify(ep)===JSON.stringify(eq),aPaths:pos(p),bPaths:pos(q),distinct:JSON.stringify(pos(p))!==JSON.stringify(pos(q))}});
const ordinal={levels:5,feasible:0,additive:0,nonadditive:0,examples:{}}; // scores are artificial ordinal witnesses, NOT fit values.
for(let db=0;db<5;db++)for(let ab=0;ab<5;ab++)for(let dg=0;dg<5;dg++)for(let ag=0;ag<5;ag++)if(ab>db&&ag>dg&&dg>db&&ag>ab){ordinal.feasible++;let delta=(ag-dg)-(ab-db),k=delta===0?"additive":"nonadditive";ordinal[k]++;if(!ordinal.examples[k])ordinal.examples[k]={db,ab,dg,ag,delta};}
const ordIndependent=[];for(let db=0;db<5;db++)for(let ab=0;ab<5;ab++)for(let dg=0;dg<5;dg++)for(let ag=0;ag<5;ag++){let sets=[[db,ab],[dg,ag],[db,dg],[ab,ag]];if(sets.every(([a,b])=>a<b))ordIndependent.push((ag-dg)-(ab-db));}
if(ordIndependent.length!==ordinal.feasible||ordIndependent.filter(d=>d===0).length!==ordinal.additive)throw Error("ordinal recheck");
const missingCross=[{e:"太阴吉化+煞",A:"因应环境改变",D:"未述（化禄细条件不能填整格）"},{e:"太阴化禄",A:"未述单独化禄对应效果",D:"先困后突破"},{e:"天机吉化",A:"原动力",D:"未述"},{e:"天机无吉化且见吉曜",A:"未述",D:"助力"},{e:"天机忌",A:"未述",D:"愈变愈困"}];
return{experiment:F.experiment,input_commit:F.input_commit,stats:{sourceGroups:1,probes:F.probes.length,masks:rows.length,pathMatches:eq,pathDenominator:den,manualPass:checks.filter(x=>x.want===x.actual).length,manualTotal:checks.length,shadowPass:masks.filter(x=>x.want===x.actual).length,shadowTotal:masks.length,duplicateInvariant:dup,unsupportedPositive:unsupported,fullKnownPathStates:known,partialMatch:match,sameEnvPairs:sameEnvPairs.filter(x=>x.sameEnvironment).length,distinctPathPairs:sameEnvPairs.filter(x=>x.distinct).length},rules,checks,masks,sameEnvPairs,ordinal,missingCross,rows};
}
const F=JSON.parse(fs.readFileSync(new URL('./E130_fixture.json',import.meta.url),'utf8'));
const result=run(F);
if(process.argv.includes('--check')) assert.deepEqual(result,JSON.parse(fs.readFileSync(new URL('./E130.json',import.meta.url),'utf8')));
console.log(JSON.stringify({stats:result.stats,ordinal:result.ordinal},null,2));
