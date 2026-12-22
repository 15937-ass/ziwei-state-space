"""E003. Audit direct antecedent coverage of literally '前格', without resolving by row order."""
from run import load, Path, json, Counter, split
import sys
rows=load()
byid={r[0]:r for r in rows}
edges,graph=json.loads(Path('edges.json').read_text()).values()
assert graph==edges and len(edges)==65 and sum(map(len,edges.values()))==66
assert all(parent in byid and child!=parent for child,parents in edges.items() for parent in parents)
def ancestors(child,seen=()):
    if child in seen: raise ValueError('cycle')
    res=set()
    for p in edges.get(child,[]):
        res.add(p)
        res.update(ancestors(p,seen+(child,)))
    return res
assert all(ancestors(child) for child in edges)
focus={r[0] for r in rows if r[2]=='前格'}
covered=focus&edges.keys()
across=set()
for _,tr,te in split(rows):
    train={rows[i][0] for i in tr}
    test={rows[i][0] for i in te}
    for i in test:
        if ancestors(i)&train: across.add(i)
    for i in train:
        if ancestors(i)&test: across.add(i)
out={'literal':len(focus),'covered':len(covered),'distinct_modes':dict(Counter(byid[i][3] for i in sorted(focus))),
     'distinct_domains':len({byid[i][4] for i in focus}),'unlinked_in_two_inputs':sorted(focus-covered),
     'linked_ids':sorted(covered),'across_split_children':sorted(across)}
print({k:len(v) if type(v)==list else v for k,v in out.items()})
p=Path('E003.json')
if '--check' in sys.argv: assert json.loads(p.read_text())==out
else: p.write_text(json.dumps(out,indent=2)+'\n')
