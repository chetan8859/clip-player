# livecheck.py SITE SECONDS : waits until every file in the repo is identical to the local one
import json,urllib.request,time,hashlib,sys
from pathlib import Path
A=Path(sys.argv[1]);end=time.time()+float(sys.argv[2])
def tree():
    r=urllib.request.Request('https://api.github.com/repos/chetan8859/clip-player/git/trees/main?recursive=1',headers={'User-Agent':'check'})
    return {x['path']:x['sha'] for x in json.load(urllib.request.urlopen(r,timeout=30))['tree']}
sha=lambda b:hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
want=[f'a/{i:02d}.{x}' for i in range(1,19) for x in('json','hi.m4a','en.m4a')]+['index.html','parts.json']
while True:
    if all((A/w).exists() for w in want):
        try:
            t=tree();bad=[w for w in want if t.get(w)!=sha((A/w).read_bytes())]
            if not bad:print('ALL',len(want),'FILES LIVE AND IDENTICAL; other files:',sorted(set(t)-set(want)));break
        except Exception as e:bad=[str(e)]
    else:bad=[w for w in want if not (A/w).exists()]
    if time.time()>end:print('TIMEOUT, missing or different:',bad);sys.exit(1)
    time.sleep(90)
