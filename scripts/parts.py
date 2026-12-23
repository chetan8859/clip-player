# parts.py S OUTFILE : ordered list of every clip, for the player's Next / Previous buttons
import sys,json,runpy;from pathlib import Path
from urllib.parse import parse_qs
S,O=sys.argv[1],sys.argv[2];sys.argv=['build.py',S,S+'/final','https://x/']
b=runpy.run_path(S+'/build.py',run_name='parts');L=[]
for n in sorted(b['R']):
    p=[]
    for r in sorted(b['R'][n],key=lambda r:r['type']!='concept'):
        q=parse_qs(b['play'](r).split('?',1)[1]);x=[r['id'],r['start'],r['end'],r['title'][:90]]
        if 'c' in q:x.append(q['c'][0])
        p.append(x)
    L.append(dict(l=n,n=b['NAME'][n],v=b['vid'][n],p=p))
Path(O).write_text(json.dumps(L,ensure_ascii=False,separators=(',',':')));print(sum(len(x['p']) for x in L),'parts',Path(O).stat().st_size//1024,'KB')
seen={}
for x in L:
    for p in x['p']:seen.setdefault((x['v'],p[1],p[2]),[]).append(p[0])
print('same clip twice:',[v for v in seen.values() if len(v)>1])
