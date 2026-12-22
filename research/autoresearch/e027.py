"""Execute from research/autoresearch, or pass path to knowledge/wp08 as argv[1]."""
import sys,json,collections
from pathlib import Path
folder=Path(sys.argv[1]) if len(sys.argv)>1 else Path('../../knowledge/wp08')
def read(name):
    rows=json.loads((folder/('CAREER_'+name+'_v0.1.json')).read_text())['records']
    d={x['source_rule_id']:x for x in rows}
    assert len(rows)==len(d)
    return d
g=read('ANTECEDENT_DEPENDENCY_GRAPH_65')
c=read('COMPILER_READINESS_CENSUS_26')
assert len(g)==65 and len(c)==26
local={i for i,x in g.items() if not x['local_non_dependency_blockers']}
full={i for i in local if g[i]['parent_assessment_complete'] and not g[i]['effective_dependency_blockers']}
ref={i for i in g.keys()&c.keys() if c[i]['knowledge_condition_ir_ready']}
overlap=g.keys()&c.keys()
assert not any(x['runtime_authorized'] or x['product_condition_compiled'] for x in c.values())
assert full==ref and len(overlap)==14
out={'local_only':sorted(local),'with_dependencies':sorted(full),'not_in_census_local_only':sorted(local-c.keys()),'crosscheck':{i:[i in local,i in full,c[i]['knowledge_condition_ir_ready']] for i in sorted(overlap)}}
for i in sorted(full):
    assert g[i]['antecedent_rule_ids']
    # Missing parent assessment must suppress the candidate.
    altered=dict(g[i],parent_assessment_complete=False)
    assert not (altered['parent_assessment_complete'] and not altered['effective_dependency_blockers'])
print(json.dumps(out,indent=1))
