# joinsubs.py S SUBS : the files of subs.mjs (one per video) -> S/hi.json and S/en.json, and the line of video lengths for capture.mjs
import json,sys
from pathlib import Path
S,D=Path(sys.argv[1]),Path(sys.argv[2]);ids=[l.split('\t')[0] for l in (S/'titles.tsv').read_text(encoding='utf-8').splitlines() if l.strip()]
miss=[v for v in ids if not (D/f'{v}.json').exists()]
if miss:sys.exit('no subtitles yet for: '+', '.join(miss)+' (run subs.mjs again)')
hi,en,V={},{},{}
for n,v in enumerate(ids,1):
    o=json.loads((D/f'{v}.json').read_text(encoding='utf-8'))
    # a lecture held in English has no Hindi track: its own subtitles stand in both files
    en[v]=o.get('en') or o[o['orig']];hi[v]=o.get('hi') or en[v];V[f'{n:02d}']=[v,o['len']]
(S/'hi.json').write_text(json.dumps(hi,ensure_ascii=False),encoding='utf-8');(S/'en.json').write_text(json.dumps({'en':en},ensure_ascii=False),encoding='utf-8')
print(len(ids),'lectures,',round(sum(x[1] for x in V.values())/3600,1),'hours');print('For the top of capture.mjs:');print('const V = '+json.dumps(V)+';')
