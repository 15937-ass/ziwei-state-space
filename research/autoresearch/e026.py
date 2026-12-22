"""Compare frozen cardinality and exact-set guards on deletions and substitutions."""
from e021 import y,closure,Counter,json,Path
def check(i,p):
    return [len(p)==len(y[i]),p==y[i]]
out={}
for op in ['delete','substitute']:
    totals=Counter()
    for i,parents in sorted(y.items()):
        for j in sorted(parents):
            bad=parents-{j}
            if op=='substitute':
                bad.add(next(k for k in sorted(y) if k not in parents and k!=i))
            assert bad!=parents
            count,exact=check(i,bad)
            totals.update(tests=1,count_detected=int(not count),exact_detected=int(not exact))
    out[op]=dict(totals)
out['propagation']={i:sorted(closure(i)-y[i]) for i in y if closure(i)!=y[i]}
assert all(check(i,v)==[True,True] for i,v in y.items())
assert out['substitute']['count_detected']==0
assert out['delete']['exact_detected']==195
Path('E026.json').write_text(json.dumps(out,sort_keys=True,indent=2)+'\n')
print(out)
