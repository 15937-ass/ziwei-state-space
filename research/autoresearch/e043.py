import hashlib, json, sys
from pathlib import Path
import fitz

cfg = json.loads(Path(__file__).with_name('E043_config.json').read_text())
p = Path(sys.argv[1])
digest = hashlib.sha256(p.read_bytes()).hexdigest()
assert digest == cfg['pdf_sha256']
doc = fitz.open(p)
assert all(1 <= n <= len(doc) for n in cfg['pages'])
cases = {c['id']: c for c in cfg['cases']}
assert len(cases) == len(cfg['cases'])
# All event roles and targets are manually coded from visible prose, not extracted by this script.
parent = {c: c for c in cases}
def root(c):
    while parent[c] != c:
        c = parent[c]
    return c
for c, rec in cases.items():
    if 'compare_to' in rec:
        parent[root(c)] = root(rec['compare_to'])
rows = []
for q in cfg['checkpoints']:
    c = cases[q['case']]
    events = c['events']
    index = {e[0]: i for i, e in enumerate(events)}
    assert len(index) == len(events)
    i, j = index[q['query']], index[q['target']]
    assert events[i][1] == 'chart' and events[j][1] in ('outcome', 'interpretation')
    rows.append({'id': q['id'], 'target_before_query': j < i,
                 'prior_outcome_count': sum(e[1] == 'outcome' for e in events[:i]),
                 'target_role': events[j][1], 'comparison_group': root(c['id']),
                 'selected_for_comparison': c['selected_for_comparison']})
# Narrative order is not historical information availability or author preference.
print(json.dumps({'pdf_sha256': digest, 'pymupdf': fitz.VersionBind,
                  'pdf_pages': len(doc), 'selected_page_text_chars': {str(n): len(doc[n-1].get_text().strip()) for n in cfg['pages']},
                  'case_count': len(cases), 'explicit_comparison_group_count': len({root(c) for c in cases}),
                  'event_count': sum(len(c['events']) for c in cases.values()),
                  'checkpoint_count': len(rows), 'target_before_query_count': sum(r['target_before_query'] for r in rows),
                  'any_prior_outcome_count': sum(r['prior_outcome_count'] > 0 for r in rows),
                  'rows': rows}, ensure_ascii=False, indent=2))
