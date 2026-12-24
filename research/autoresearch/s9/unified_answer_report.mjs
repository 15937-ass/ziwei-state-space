export function compactUnified(z){return {...z,runs:z.runs.map(({reference,...r})=>r.verified?r:{...r,reference}),checks:z.checks.map(({detail,...c})=>c.pass?c:{...c,detail})};}
