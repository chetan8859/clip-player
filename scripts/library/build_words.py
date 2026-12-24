"""Index of the words said in the lectures, for the search box of the library.
Reads hi.json / en.json (subtitles, stay on this PC) and titles.tsv of each subject; writes site/data/words-<id>.js (English) and words-<id>-hi.js (Hindi letters).
Only word -> times is written, never the sentences.
YouTube's English text stops after about 3 hours and is missing in the marathons. So the script learns which Hindi spelling belongs to an English
word (beta = \u092c\u0940\u091f\u093e: sounds alike and is said at the same moments) and adds the moments that only the Hindi text has.   python3 build_words.py"""
import json,re,os,sys,collections,gzip,bisect,difflib
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');S={'afm':'ca-final-afm-notes','fr':'ca-final-fr-notes'}
EN=set("""a an the is are was were be been being am i you he she it we they me him her us them my your his its our their this that these those here there what which who whom whose when where why how and or but if so then than as of in on at to for from by with into out up down over under again also too very just only not no nor yes ok okay do does did done doing have has had having will would shall should can could may might must let get got go going gone went come came coming say said says see seen look now one ll ve re s t m d don isn didn doesn won aren wasn sir brother about much tell means""".split())
HI=set("""है हैं हो था थी थे तो में के का की ये यह वो वह से नहीं क्या को ने पर पे और भी ही कि जो अब ना न हम आप मैं मेरा मेरे मेरी मुझे तुम इस उस इसका उसका इसको उसको इसमें उसमें एक कर करो करना करते करता करेंगे किया करके रहा रहे रही गया गई गए गा गे गी होगा होगी होंगे होता होती होते हुआ हुई हुए अगर जब तब तक यहां वहां यहाँ वहाँ कैसे क्यों कब कहां कौन कोई कुछ सब बस जी सर हां हाँ ठीक लो ले दो दे देना लेना आपको आपका आपके हमने हमको हमें अपने अपना अपनी वाला वाले वाली जाएगा जाएगी जाता चलो देखो ए ऐसा ऐसे इतना उतना फिर या लिए साथ बाद""".split())
B36='0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n):
    s=''
    while True:
        n,r=divmod(n,36);s=B36[r]+s
        if not n:return s
DV=dict(zip('\u0915\u0916\u0917\u0918\u091a\u091b\u091c\u091d\u091f\u0920\u0921\u0922\u0923\u0924\u0925\u0926\u0927\u0928\u092a\u092b\u092c\u092d\u092e\u092f\u0930\u0932\u0935\u0936\u0937\u0938\u0939\u0902\u0901\u0949\u0911','KKGGCCJJTTDDNTTDDNPFBBMYRLVSSSHNN  '))
def sound(w):
    if w[0]>'z':s=''.join(DV.get(c,'') for c in w)
    else:
        for a,b in(('tion','sn'),('sion','sn'),('ture','cr'),('sch','sk'),('ch','C'),('ck','k'),('ph','f'),('sh','S'),('th','T'),('gh','g'),('wh','v'),('x','ks'),('qu','kv'),('ge','j'),('gi','j'),('dg','j')):w=w.replace(a,b)
        w=re.sub('c(?=[eiy])','s',w);s=''.join({'c':'K','k':'K','q':'K','w':'V','z':'J'}.get(c,c.upper()) for c in w if c not in'aeiou')
        s=re.sub('^Y?H(?=$)','H',s)
    return re.sub(r'(.)\1+',r'\1',s.replace(' ',''))
near=lambda L,x,d:(lambda k:k<len(L) and L[k]<=x+d)(bisect.bisect_left(L,x-d))
def learn(E,H,upto):
    """{hindi word: english word}: same sound, and the English word is there when the Hindi word is said"""
    at=collections.defaultdict(set)
    for w in E:
        for i in E[w]:
            for x in E[w][i]:at[i,x//4].add(w)
    M={};snd={w:sound(w) for w in E}
    for h in H:
        n=0;c=collections.Counter()
        for i in H[h]:
            for x in H[h][i]:
                if x>upto[i]:continue
                n+=1;c.update(set().union(*(at.get((i,x//4+k),()) for k in(-1,0,1))))
                if n>400:break
        if n<3:continue
        s=sound(h);best=None
        for w,k in c.most_common(60):
            p=k/n;z=difflib.SequenceMatcher(None,s,snd[w]).ratio() if s and snd[w] else 0
            if z>=.6 and (z>=.9 or s[0]==snd[w][0]) and p>=(.6 if min(len(s),len(snd[w]))<2 else .45 if z<.75 else .3) and k>=3:
                g=p*z*z
                if best is None or g>best[0]:best=(g,w,round(p,2),round(z,2),n)
        if best:M[h]=best
    return M
FIX={'Irrm (interest Rate Risk Management)':'Interest Rate Risk Management','ALL Theory Topics':'All Theory Topics','ND AS 41':'Ind AS 41','Ind AS 110 - Consolidated Financial Statements (cfs)':'Ind AS 110 - Consolidated Financial Statements','CA Final FR Marathon - Big Topics (ind AS 109, 103, 110, 115, 102)':'CA Final FR Marathon - Big Topics','FR LDR Ques List & 15 Days Planner for':'FR Question List & 15 Days Planner','Ind AS 20 - Govt Grant Quick':'Ind AS 20 - Government Grant','Ind AS 20 - One Solution Revised by Icai':'Ind AS 20 - One Solution Revised by ICAI','Ind AS 116':'Ind AS 116 Leases'}
def title(t):
    x=title0(t);return FIX.get(x,x)
def title0(t):
    t=re.split(r'\s*\|\s*',t)[0];t=re.sub(r'\b(full |complete )?revision\b.*$','',t,flags=re.I).strip(' -–:')
    w=t.split();return ' '.join(x if x in('AFM','FR','IND','AS','CFS','EPS','CSR') or not x.isupper() or len(x)<4 else x.capitalize() for x in w).replace('IND AS','Ind AS')
# YouTube's wrong English spellings, put right before anything is learned from them
SAME={'fr':{'laser':'lessor','dept':'debt','lax':'lakhs'},'afm':{'bita':'beta','dept':'debt','lax':'lakhs'}}
# common study words whose Hindi spelling sounds too different to be learned
HAND={h:w for w,hs in(l.split(' ',1) for l in '''impairment इंपेयरमेंट
impaired इंपेयर
lease लीज
future फ्यूचर
futures फ्यूचर्स
ratio रेशियो रेशो रेश्यो
impact इंपैक्ट
unit यूनिट
units यूनिट्स
borrowing बोरोइंग बोरोइिंग बोरोंग बोरिंग
borrowings बोरिंग्स
cgu सीजीयू
cfs सीएफएस
accrued अक्रू अक्रूड
employee एंप्लई एंप्लॉई
employees एंप्लाइजज़ एंप्लॉयज एंप्लाइजस एंप्लॉयज़ एंप्लाइज़ एंप्लॉइस एंप्लॉइज़
fvtpl एफवीटीपीएल
pnl पीएनएल
pe पीई'''.split('\n')) for h in hs.split()}
# said alike in Hindi letters: 'end'/'and' and 'buy'/'by' count only next to words that make the meaning clear (word before, word after)
SIDE={'एंड':(set('ईयर इयर यर मंथ द दी वीक डे पीरियड क्वार्टर'.split()),set('में पे पर तक को ऑफ ऑफ़ का की के से'.split())),
 'बाय':({'टू'},set('बैक करना करो करोगे करूंगा करेंगे करता करते करने करेगा किया कर सेल और अंडरलाइन'.split()))}
IND=re.compile(r'(?<![a-z\u0900-\u097f])(?:index|indus|india|indies|ind|ins|इंस|इंडस|इंडेस|इंडेक्स|इंडिया|इंड)\s*(?:as|एस|एज|ऐज़?)?\s*(?=\d{1,3}(?![\d.,%]))')
one=lambda s:re.sub(r'\bp\s*/\s*e\b','pe',re.sub(r'\bp\s*(?:&|/)\s*l\b','pnl',s.lower().replace('\u0964',' ')))
for sid,folder in S.items():
    vids=json.loads(re.search(r'\((\{.*\})\)',open(f'{P}/study-library/site/data/{sid}.js',encoding='utf8').read(),re.S)[1])['v']
    T=dict(l.rstrip('\n').split('\t')[:2] for l in open(f'{P}/{folder}/titles.tsv',encoding='utf8') if '\t' in l)
    assert all(v in T for v in vids),'title missing'
    X={};clear={h:set() for h in SIDE};ind=collections.defaultdict(set)
    for lang,rx,stop in(('en',r"[a-z]+|[0-9]+",EN),('hi',r"[\u0900-\u097f]+",HI)):
        D=json.load(open(f'{P}/{folder}/{lang}.json',encoding='utf8'));fill=D.get('fill',{});D=D.get('en',D);I=collections.defaultdict(lambda:collections.defaultdict(set))
        ok=lambda w:not(w in stop or len(w)<2 and not w.isdigit() or w.isdigit() and len(w)>4)
        for i,v in enumerate(vids):
            seq=[]
            for a,_,s in D[v]:
                for w in re.findall(rx,one(s)):
                    w=SAME[sid].get(w,w);seq.append((w,a//1000))
                    if ok(w):I[w][i].add(a//1000)
            if lang=='hi':
                for k,(w,x) in enumerate(seq):
                    if w in SIDE and((k and seq[k-1][0] in SIDE[w][0]) or(k+1<len(seq) and seq[k+1][0] in SIDE[w][1])):clear[w].add((i,x))
            if sid=='fr':
                pos=[];txt='';tm=[]
                for a,_,s in D[v]:pos.append(len(txt));tm.append(a//1000);txt+=s.lower()+' '
                for m in IND.finditer(txt):ind[i].add(tm[bisect.bisect_right(pos,m.start())-1])
        X[lang]=I
        if lang=='en':
            F=fill;upto=[max([a//1000 for a,_,s in D[v] if re.search('[a-z]{3}',s,re.I)] or[0]) if sum(bool(re.search('[a-z]{3}',s,re.I)) for a,_,s in D[v])>len(D[v])/2 else 0 for v in vids]
    E,H=X['en'],X['hi'];M=learn(E,H,upto);add=0;M.update({h:(1,HAND[h],1,1,0) for h in HAND if h in H})
    S0={w:{i:sorted(E[w][i]) for i in E[w]} for w in E}
    for h in M:
        w=M[h][1];S0.setdefault(w,{})
        for i in H[h]:
            for x in H[h][i]:
                if h in SIDE and(i,x) not in clear[h]:continue
                if not near(S0[w].get(i,[]),x,6):E[w][i].add(x);add+=1
    # AFM's last parts also have a rough English text in pieces of about a minute: only words found nowhere near are taken from it
    for i,v in enumerate(vids):
        for a,d,s,*_ in F.get(v,[]):
            for w in {SAME[sid].get(w,w) for w in re.findall(r'[a-z]+|[0-9]+',one(s))}:
                if w not in EN and 1<len(w) and not(w.isdigit() and len(w)>4) and not any(a//1000-6<=x<=(a+d)//1000+6 for x in E[w][i]):E[w][i].add(a//1000);add+=1
    for i in ind:E['ind'][i]|=ind[i]
    print(sid,'Hindi spellings learned',len(M),', moments added',add)
    if '-v' in sys.argv:
        R=collections.defaultdict(list)
        for h in M:R[M[h][1]].append((h,)+M[h][2:])
        for q in sys.argv[sys.argv.index('-v')+1].split(','):print('  ',q,R.get(q))
        import random;random.seed(4);print('  sample',[(h,M[h][1],*M[h][2:]) for h in random.sample(sorted(M),45)])
    for lang in('en','hi'):
        I=X[lang];W={}
        for w in sorted(I):
            o=[]
            for i in sorted(I[w]):
                p=0;q=[]
                for x in sorted(I[w][i]):q.append(b36(x-p));p=x
                if q:o.append(b36(i)+':'+','.join(q))
            if o:W[w]=';'.join(o)
        out='addWords('+json.dumps({'id':sid,'l':lang,'x':sorted(EN if lang=='en' else HI),'t':[title(T[v]) for v in vids],'w':W},ensure_ascii=False,separators=(',',':'))+')\n'
        f=f'{P}/study-library/site/data/words-{sid}{"" if lang=="en" else "-hi"}.js';open(f,'w',encoding='utf8').write(out);b=out.encode()
        print(sid,lang,len(W),'words',round(len(b)/1e6,2),'MB, sent as',round(len(gzip.compress(b))/1e6,2),'MB')
