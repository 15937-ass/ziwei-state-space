import hashlib, json, re, sys
from pathlib import Path
import fitz
cfg = json.loads(Path(__file__).with_name('E042_config.json').read_text())
p = Path(sys.argv[1])
digest = hashlib.sha256(p.read_bytes()).hexdigest()
assert digest == cfg['pdf_sha256']
doc = fitz.open(p)
raw = doc[cfg['pdf_page']-1].get_text()
# Restrict to left printed page, not the entire two-page spread.
assert '\n142\n' in raw
s = re.sub(r'\s+', '', raw.split('\n142\n',1)[0])
positions = {k:[m.start() for m in re.finditer(re.escape(a),s)] for k,a in cfg['anchors']}
assert all(len(v)==1 for v in positions.values()), positions
seq = [v[0] for v in positions.values()]
assert seq == sorted(seq)
probes = [[i,w,w in cfg['record_conditions'][i]] for i,w in cfg['probes']]
print(json.dumps({'pdf_sha256':digest,'pymupdf':fitz.VersionBind,'pdf_page':cfg['pdf_page'],'printed_page':cfg['printed_page'],'anchor_offsets':positions,'unique_anchors':sum(len(v)==1 for v in positions.values()),'anchor_count':len(positions),'ordered':seq==sorted(seq),'record_literal_probes':probes},ensure_ascii=False,separators=(',',':')))
