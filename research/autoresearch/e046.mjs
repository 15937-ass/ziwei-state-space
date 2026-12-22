// E046, standard JavaScript, no external dependencies.
import {readFileSync} from "node:fs";
function run(){
  // E045's fixed order/offsets, transcribed from e045.py.
  const stars=["紫微","天机","太阳","武曲","天同","廉贞","天府","太阴","贪狼","巨门","天相","天梁","七杀","破军"];
  const branches=[..."子丑寅卯辰巳午未申酉戌亥"];
  const mod=(x,n=12)=>(x%n+n)%n;
  const offsets=[0,-1,-3,-4,-5,-8,0,1,2,3,4,5,6,10];
  const charts=branches.map((_,z)=>offsets.map((d,s)=>mod((s<6?z:4-z)+d)));
  const ids=branches.map((_,z)=>z);
  const require=(condition,msg)=>{if(!condition)throw Error(msg)};
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  // Solver receives only observations. Each observation is [star index, modulus, residue].
  const solve=obs=>ids.filter(z=>obs.every(([s,n,r])=>charts[z][s]%n===r));
  // Independent algebraic inversion of each observation, not chart table lookup.
  const invert=obs=>ids.filter(z=>obs.every(([s,n,r])=>mod(z,n)===mod(s<6?r-offsets[s]:4+offsets[s]-r,n)));
  const check=(obs)=>{const a=solve(obs),b=invert(obs);require(eq(a,b),"inverse disagreement");return a};
  const summary=()=>({n:0,determinate:0,correct_determinate:0,ambiguous:0,forced:0,conflict:0,missed_conflict:0,omitted:0});
  const exact=summary(),coarse=summary(),compatible=summary(),contradictory=summary(),singleShift=summary(),coarsePair=summary();
  const coarseRows=[], exactRows=[];
  function score(out,obs,expected){
    const c=check(obs);out.n++;
    if(expected.length===0){out.conflict++;if(c.length)out.missed_conflict++;}
    else if(expected.length===1){out.determinate++;if(eq(c,expected))out.correct_determinate++;else out.omitted++;}
    else{out.ambiguous++;if(c.length===1)out.forced++;if(!eq(c,expected))out.omitted++;}
    require(eq(c,expected),"candidate mismatch");
    return c;
  }
  for(let z=0;z<12;z++)for(let s=0;s<14;s++){
    const p=charts[z][s];
    const c=score(exact,[[s,12,p]],[z]);
    require(eq(charts[c[0]],charts[z]),"wrong full reconstruction");
    exactRows.push({star:stars[s],branch:branches[p],anchor:branches[z]});
    const moved=mod(p+1);
    const shifted=mod(z+(s<6?1:-1));
    score(singleShift,[[s,12,moved]],[shifted]);
    for(let t=0;t<14;t++)if(t!==s){
      const q=charts[z][t];
      score(compatible,[[s,12,p],[t,12,q]],[z]);
      score(contradictory,[[s,12,p],[t,12,mod(q+1)]],[]);
      const allowed=ids.filter(k=>k%4===z%4);
      score(coarsePair,[[s,4,p%4],[t,4,q%4]],allowed);
    }
  }
  for(let s=0;s<14;s++)for(let r=0;r<4;r++){
    const anchorResidue=mod(s<6?r-offsets[s]:4+offsets[s]-r,4);
    const expected=[anchorResidue,anchorResidue+4,anchorResidue+8];
    const c=score(coarse,[[s,4,r]],expected);
    const domains=stars.map((_,t)=>[...new Set(c.map(z=>charts[z][t]))].sort((a,b)=>a-b));
    require(domains.every(d=>d.length===3&&d.every(p=>p%4===d[0]%4)),"coarse domain mismatch");
    // A single additional exact observation of any star uniquely separates these three layouts.
    for(const z of c)for(let t=0;t<14;t++)require(eq(check([[s,4,r],[t,12,charts[z][t]]] ),[z]),"supplement failed");
    coarseRows.push({star:stars[s],trine:branches.filter((_,p)=>p%4===r),anchors:c.map(z=>branches[z]),exact_fields_unique:domains.filter(d=>d.length===1).length,trine_fields_unique:domains.filter(d=>new Set(d.map(p=>p%4)).size===1).length});
  }
  const unsupported=["身宫","出生时辰","大限顺逆"];
  const unknown={n:0,unsupported:0,forced:0};
  // An explicit whitelist: these fields are outside the finite model, not negative facts.
  const query=(obs,field)=>stars.includes(field)?{status:"within_model",candidates:check(obs)}:{status:"unsupported"};
  for(let z=0;z<12;z++)for(let s=0;s<14;s++)for(const field of unsupported){
    unknown.n++;
    if(query([[s,12,charts[z][s]]],field).status==="unsupported")unknown.unsupported++;else unknown.forced++;
  }
  return {experiment:"E046",input_commit:"7e57db67c2d798eb5d5a824682c027b2f5966f45",scope:"finite major-star geometry; development only",base_layouts:12,half_turn_groups:6,excluded:0,exact,coarse,compatible,contradictory,singleShift,coarsePair,unknown,coarse_supplement_checks:56*3*14,exact_rows:exactRows,coarse_rows:coarseRows,examples:{exact:{star:"天机",branch:"亥",anchor:"子"},coarse:coarseRows[0],contradiction:[["紫微","子"],["天机","子"]],single_shift:[["天机","亥"],["天机","子"]]},lean_status:"not_run"};
}
const output=run();
if(process.argv.includes("--check")){
 const expected=JSON.parse(readFileSync(new URL("./E046.json",import.meta.url),"utf8"));
 if(JSON.stringify(output)!==JSON.stringify(expected))throw Error("E046 mismatch");
 console.log("E046 OK");
}else console.log(JSON.stringify(output,null,2));
