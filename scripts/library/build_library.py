"""build_library.py : makes site/data/<id>.js for every subjects/<id>/subject.json, and site/data/subjects.js.
To add a subject: make its notes the same way as AFM (NN.jsonl per lecture + parts.json), write subjects/<id>/subject.json (copy afm), run this.
subject.json: id, short, name, course, teacher, color, order, player (address of the clip player), notes (folder with NN.jsonl), parts (parts.json), both seen from this folder,
              chapters {code: name} in the order to show, lectures {NN: name}"""
import json,collections
from pathlib import Path
H=Path(__file__).parent;D=H/'site/data';D.mkdir(parents=True,exist_ok=True);S=[]
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
for f in H.glob('subjects/*/subject.json'):
    s=json.loads(f.read_text(encoding='utf8'));P={};vids=[];n=collections.Counter()
    for l in json.loads((H/s['parts']).read_text(encoding='utf8')):
        vids.append(l['v'])
        for p in l['p']:P[p[0]]=(len(vids)-1,p[1],p[2],p[4] if len(p)>4 else '')
    R=[]
    for g in sorted((H/s['notes']).glob('[0-9][0-9].jsonl')):
        rows=[json.loads(x) for x in g.read_text(encoding='utf8').splitlines() if x.strip()];R+=sorted(rows,key=lambda r:(r['start'],r['type']))
    miss=[r['id'] for r in R if r['id'] not in P];bad={r['chapter'] for r in R}-set(s['chapters'])
    assert not miss and not bad and len(R)==len(P),(miss[:5],bad,len(R),len(P))
    ch=[]
    for code,name in s['chapters'].items():
        rows=[r for r in R if r['chapter']==code]
        if not rows:continue
        main=collections.Counter(r['id'][:2] for r in rows).most_common(1)[0][0];T={};M={}
        for r in rows:
            v,a,b,c=P[r['id']];it=[r['id'],v,a,b,r['title']]
            if r['id'][:2]==main:it+=[c] if c else [];T.setdefault(r['topic'],[]).append(it)
            else:it+=[c,r['topic']];M.setdefault(s['lectures'][r['id'][:2]],[]).append(it)
        q=sum(r['type']=='question' for r in rows);n['c']+=len(rows)-q;n['q']+=q
        ch.append(dict(id=code.lower(),n=name,c=len(rows)-q,q=q,t=[[k,v] for k,v in T.items()],m=[[k,v] for k,v in M.items()]))
    (D/f"{s['id']}.js").write_text('addSubject('+J(dict(id=s['id'],player=s['player'],v=vids,ch=ch))+')',encoding='utf8')
    S.append({k:s[k] for k in('id','short','name','course','teacher','color','order')}|dict(ch=len(ch),c=n['c'],q=n['q']))
    print(s['id'],len(ch),'chapters',sum(len(c['t']) for c in ch),'topics',dict(n),(D/f"{s['id']}.js").stat().st_size//1024,'KB')
(D/'subjects.js').write_text('const SUBJECTS='+J(sorted(S,key=lambda s:s['order'])),encoding='utf8')
