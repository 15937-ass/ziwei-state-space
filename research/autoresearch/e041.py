import hashlib, json, re, sys
from pathlib import Path
import fitz
cfg = json.loads(Path(__file__).with_name('e041_config.json').read_text())
p = Path(sys.argv[1])
assert hashlib.sha256(p.read_bytes()).hexdigest() == cfg['pdf_sha256']
doc = fitz.open(p)
pages = {i: re.sub(r'\s+', '', doc[i-1].get_text()) for i in (19,20,28,29)}
# Semantic labels, page selection and geometry coordinates are manual inputs, not predictions.
rules = [[g, c, page, a in pages[page]] for g,c,page,a,_ in cfg['rules']]
assert all(r[-1] for r in rules)
z = '子丑寅卯辰巳午未申酉戌亥'
geometry = []
for g,t,s in cfg['geometry']:
    i,j = z.index(t),z.index(s)
    geometry.append([g,t,s,(j-i)%12,z[(j-1)%12],z[(j+1)%12]])
assert all(r[3] == 6 for r in geometry)
examples = [[e['id'],e['page'],[a in pages[e['page']] for a in e['anchors']],e['clip']] for e in cfg['examples']]
assert all(all(e[2]) for e in examples)
# No independent pairs were supplied; do not turn rule statements or example outcomes into labels.
slots = [[g,k,c,None] for g in (1,2) for k in (1,2) for c in ('财荫','刑忌')]
print(json.dumps({'pymupdf':fitz.VersionBind,'pages':list(pages),'rules_anchor_hits':rules,'geometry':geometry,'examples_anchor_hits':examples,'independent_pair_slots':slots,'unfilled_slots':sum(r[-1] is None for r in slots),'training_run':False},ensure_ascii=False,separators=(',',':')))
