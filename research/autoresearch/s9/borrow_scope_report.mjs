// Keep all per-case projections and query traces; omit redundant successful check details.
export function compactBorrow(z){return {...z,checks:z.checks.map(({detail,...c})=>c.pass?c:{...c,detail})};}
