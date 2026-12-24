// Deterministic compact evidence record; full nested conditions reproducible from frozen fixture and scoreSupplement.
export function compactSupplement(z){
 const step=t=>({site:t.site,claims:t.answer.claims.map(({conditions,...c})=>c),limits:t.answer.limits.map(({conditions,...c})=>c),paths:t.answer.paths.map(p=>({id:p.id,v:p.v})),scope:t.answer.scope,gap:t.answer.gap,next:t.answer.next,actions:t.answer.actions,stopReason:t.answer.stopReason,globalConclusion:t.answer.globalConclusion});
 const sim=r=>({...r,trace:r.trace.map(step)});
 return {...z,runs:z.runs.map(r=>({...r,adaptive:sim(r.adaptive),fixed:sim(r.fixed),fixedBorrow:sim(r.fixedBorrow)})),extra:z.extra.map(r=>({...r,afterPaths:r.afterPaths.map(p=>({id:p.id,v:p.v}))})),checks:z.checks.map(({detail,...r})=>r.pass?r:{...r,detail})};
}
