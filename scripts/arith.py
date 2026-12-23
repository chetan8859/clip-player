# run inside the work folder: calculates the sums written in the solutions again
import json,glob,re,math
sup=str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹','0123456789')
def ev(x):
    x=x.strip().strip('.;:');x=re.sub(r'^[^()=]*:\s*','',x)
    x=re.sub(r'[₹$€£¥,]|Rs\.?|crores?|lakhs?|million|years?|units?|shares?|p\.a\.|days|times|\bcr\b','',x)
    x=re.sub(r'([⁰¹²³⁴⁵⁶⁷⁸⁹]+)',lambda m:'**'+m[1].translate(sup),x)
    x=re.sub(r'√\s*\(','math.sqrt(',x);x=re.sub(r'√\s*([\d.]+)',r'math.sqrt(\1)',x)
    x=re.sub(r'([\d.]+)\s*%',r'(\1/100)',x)
    x=x.replace('×','*').replace('÷','/').replace('−','-').replace('–','-').replace('^','**').replace('[','(').replace(']',')').replace('{','(').replace('}',')')
    x=x.strip()
    if not re.fullmatch(r'(?:math\.sqrt|[\d.\s()+\-*/])+',x) or not re.search(r'\d',x):return None
    if re.search(r'\d\s+[\d(]|\)\s*\d',x):return None
    try:return float(eval(x,{'math':math,'__builtins__':{}}))
    except Exception:return None
def run():
    n=0;bad=[]
    for f in sorted(glob.glob('out/[01][0-9].jsonl')):
        for l in open(f):
            if not l.strip():continue
            r=json.loads(l)
            if r['type']!='question':continue
            for s in [x['text'] for x in r['steps']]+[str(a) for a in r['answer']]:
                for part in re.split(r'[;|]|\.\s|, (?=[A-Za-z(])|→|⇒|\band\b|\bso\b',s):
                    q=re.split(r'=|≈',part)
                    for a,b in zip(q,q[1:]):
                        if not re.search(r'[×÷/+*√^⁰-⁹²³]|\d\s*[−-]\s*\d',a):continue
                        va,vb=ev(a),ev(b)
                        if va is None or vb is None:continue
                        n+=1
                        ok=any(abs(va*k-vb)<=max(abs(vb)*.006,.0051) for k in(1,100,.01,1e5,1e-5,1e7,1e-7,1e2,10,.1,1e3,1e-3,1e6,1e-6))
                        if not ok:bad.append((r['id'],a.strip()[-90:],b.strip()[:30],round(va,4),'C' if r.get('check') else ''))
    return n,bad
n,bad=run();print(n,'sums checked;',len(bad),'differ')
for b in bad:print(b)
