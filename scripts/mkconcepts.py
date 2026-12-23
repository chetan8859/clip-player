# run inside the work folder: list of all concepts (id, chapter, title) -> concepts.tsv
import json,glob
C=[]
for f in sorted(glob.glob('out/[01][0-9].jsonl')):
    for l in open(f):
        if l.strip():
            r=json.loads(l)
            if r['type']=='concept':C.append((r['id'],r['chapter'],r['title']))
            
open('concepts.tsv','w').write('\n'.join('\t'.join(c) for c in C))
