import fs from 'node:fs';
import assert from 'node:assert/strict';
function run(F){
 const rules=[
 ["materialEase","material","A",["wg"]],["materialBurden","material","D",["wb"]],
 ["spiritVoid","spirit","D",["lj"]],["apparentStable","surface","A",["ll"]],["actualUnsettled","actual","D",["ll"]],["balancedSupport","actual","A",["bal"]],
 ["spilloverMaterial","material","D",["peach"]],["giantTrouble","dynamic","D",["gj"]],["emotionalTrouble","dynamic_spirit","D",["gj","lb"]],["interestConflict","dynamic_material","D",["gj","wbad"]],
 ["caseChildAdversePath","case_child",null,["child","giant"]],["caseSpiritDeficit","case_spirit",null,["decL"]],["caseSupportPath","case_support",null,["decLu"]]];
 const ids=rules.map(r=>r[0]);const evalFlat=o=>Object.fromEntries(rules.map(([id,axis,d,keys])=>[id,keys.some(k=>o[k]===false)?"F":keys.every(k=>o[k]===true)?"T":"U"]));
 // independently grouped by domain; all evaluated through set membership of known true/false facts
 const evalAxes=o=>{const out={},yes=new Set(Object.keys(o).filter(k=>o[k]===true)),no=new Set(Object.keys(o).filter(k=>o[k]===false));for(const axis of new Set(rules.map(r=>r[1])))for(const [id,a,d,keys] of rules.filter(r=>r[1]===axis)){let n=0,bad=false;for(const k of keys){if(no.has(k))bad=true;if(yes.has(k))n++}out[id]=bad?"F":n===keys.length?"T":"U"}return Object.fromEntries(ids.map(id=>[id,out[id]]))};
 const total=o=>{const e=evalFlat(o);return [...new Set(rules.filter(([id,a,d])=>d&&e[id]==="T").map(r=>r[2]))].sort().join("+")||"U"};
 const rows=[];let eq=0,den=0,unsupported=0,duplicates=0;const base=Object.fromEntries(F.probes.map(p=>[p.id,evalFlat(p.obs)]));
 for(const p of F.probes){const keys=Object.keys(p.obs);for(let m=0;m<2**keys.length;m++){const obs=Object.fromEntries(keys.filter((k,i)=>m&(1<<i)).map(k=>[k,p.obs[k]]));const flat=evalFlat(obs),axes=evalAxes(obs);for(const id of ids){den++;eq+=flat[id]===axes[id];unsupported+=flat[id]==="T"&&base[p.id][id]!=="T"}const dup=Object.fromEntries([...Object.entries(obs),...Object.entries(obs)]);duplicates+=JSON.stringify(flat)===JSON.stringify(evalFlat(dup));rows.push({id:p.id,visible:obs,flat,axes,total:total(obs)})}}
 const checks=[
 ["material","interestConflict","T"],["material","emotionalTrouble","F"],["spirit","emotionalTrouble","T"],["spirit","interestConflict","F"],["mixed","materialEase","T"],["mixed","spiritVoid","T"],["surface","apparentStable","T"],["surface","actualUnsettled","T"],["surface","balancedSupport","F"],["balanced","actualUnsettled","T"],["balanced","balancedSupport","T"],["spillover","spilloverMaterial","T"],["unknown_giant","emotionalTrouble","U"],["blocked_giant","interestConflict","F"],["both_giant","emotionalTrouble","T"],["both_giant","interestConflict","T"],["p56_case","caseChildAdversePath","T"],["p56_author_counter_clause","caseChildAdversePath","F"],["p56_author_counter_clause","caseSupportPath","T"]];
 const manual=checks.map(([id,k,want])=>({id,k,want,actual:base[id][k]}));
 const branches="子丑寅卯辰巳午未申酉戌亥",role=(m,r)=>branches[(branches.indexOf(m)-r+12)%12],P=F.prior;
 const geometry=[
 ["natal_child",role("戌",3),"未"],["decade_child",role("卯",3),"子"],
 ["紫破",P.systemSlots[11].includes("未未"),true],["太阴",P.systemSlots[13].includes("未戌"),true],["巨门",P.systemSlots[15].includes("未子"),true],["武杀",P.systemSlots[18].includes("未卯"),true],
 ["natal巨忌",P.rows[0][3],"巨门"],["decade巨权",P.rows[1][1],"巨门"],["decade贪忌",P.rows[1][3],"贪狼"],["decade破禄",P.rows[1][0],"破军"],["natal羊",branches[P.flowRows[0][3]],"未"],["decade羊",branches[P.flowRows[1][3]],"丑"],["decade陀",branches[P.flowRows[1][4]],"亥"],["破禄会命",(branches.indexOf("未")-branches.indexOf("卯")+12)%12,4],["廉贪会限命",(branches.indexOf("亥")-branches.indexOf("卯")+12)%12,8]].map(([id,actual,want])=>({id,actual,want}));
 const find=(id,keys)=>rows.find(r=>r.id===id&&Object.keys(r.visible).sort().join()===keys.sort().join());
 const x=find("material",Object.keys(F.probes[0].obs)),y=find("spirit",Object.keys(F.probes[1].obs));
 const collision={sameTotal:x.total===y.total,first:x.id,second:y.id,total:x.total,firstClaims:[x.flat.emotionalTrouble,x.flat.interestConflict],secondClaims:[y.flat.emotionalTrouble,y.flat.interestConflict],singleDecoderMaxExact:1,denominator:2};
 const shadows=[["mixed",["wg"],"materialEase","spiritVoid"],["mixed",["lj"],"spiritVoid","materialEase"],["p56_case",["giant","decL","decLu"],"caseSupportPath","caseChildAdversePath"],["p56_case",["child","giant","decL"],"caseChildAdversePath","caseSupportPath"],["both_giant",["gj","lb"],"emotionalTrouble","interestConflict"]].map(([id,ks,keep,unknown])=>{const r=find(id,ks);return{id,visible:ks,keep,unknown,actual:[r.flat[keep],r.flat[unknown]]}});
 return {experiment:F.experiment,input_commit:F.input_commit,stats:{sourceGroups:1,probes:F.probes.length,masks:rows.length,claimStateMatches:eq,claimStateDenominator:den,unsupportedPositivePaths:unsupported,duplicateInvariant:duplicates,manualPass:manual.filter(x=>x.want===x.actual).length,manualTotal:manual.length,geometryPass:geometry.filter(x=>x.want===x.actual).length,geometryTotal:geometry.length,shadowPass:shadows.filter(x=>x.actual.join()==="T,U").length,shadowTotal:shadows.length},rules,manual,geometry,collision,shadows,rows};
}
const F=JSON.parse(fs.readFileSync(new URL('./E129_fixture.json',import.meta.url),'utf8'));
const result=run(F);
if(process.argv.includes('--check')) assert.deepEqual(result,JSON.parse(fs.readFileSync(new URL('./E129.json',import.meta.url),'utf8')));
console.log(JSON.stringify(result.stats,null,2));
