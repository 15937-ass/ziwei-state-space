import hashlib, json, re, sys
from pathlib import Path
import fitz

cfg = json.loads(Path(__file__).with_name('E044_config.json').read_text())
texts = {}
for (key, meta), path in zip(cfg['pdfs'].items(), sys.argv[1:], strict=True):
    p = Path(path)
    assert hashlib.sha256(p.read_bytes()).hexdigest() == meta['sha256'], key
    with fitz.open(p) as doc:
        texts[key] = re.sub(r'\s+', '', doc[meta['page']-1].get_text())
rows = {}
for name, source, start, end in cfg['windows']:
    s = texts[source]
    assert s.count(start) == 1, (name, 'start')
    i = s.index(start)
    assert end in s[i:], (name, 'end')
    j = s.index(end, i) + len(end)
    w = s[i:j]
    rows[name] = {'quote_hits': [a in w for a in cfg['quote_anchors']],
                  'probes': [a in w for a in cfg['probes']]}
print(json.dumps({'pymupdf': fitz.VersionBind, 'case_text_chars': len(texts['case']),
                  'windows': rows}, ensure_ascii=False, separators=(',', ':')))
