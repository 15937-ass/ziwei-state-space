export function compactPartial(z){return {...z,checks:z.checks.map(({detail,...c})=>c.pass?c:{...c,detail})};}
