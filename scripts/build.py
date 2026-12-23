# build.py S OUTDIR BASEURL [NN ...] : notes PDFs (one per lecture) + one Excel workbook
import json,sys,re,html,subprocess,shutil
from pathlib import Path
from urllib.parse import urlencode,quote
S=Path(sys.argv[1]);OUT=Path(sys.argv[2]);BASE=sys.argv[3];only=sys.argv[4:]
CH=dict(DER='Derivatives',ACB='Advanced Capital Budgeting',SEC='Security Valuation',MNA='Mergers, Acquisitions & Restructuring',BV='Business Valuation',MF='Mutual Funds',IRR='Interest Rate Risk Management',PM='Portfolio Management',RSK='Risk Management & Security Analysis',FX='Forex',SFP='Financial Policy & Corporate Strategy',SCZ='Securitization',STF='Startup Finance',IFM='International Financial Management',GEN='Exam guidance')
NAME={'01':'Derivatives','02':'Advanced Capital Budgeting','03':'Security Valuation','04':'Mergers, Acquisitions & Restructuring','05':'Business Valuation','06':'Mutual Funds','07':'Interest Rate Risk Management','08':'Portfolio Management','09':'Risk Management & Security Analysis','10':'Forex','11':'All Theory Topics','12':'Assumptions, Rounding Off & Special Points','13':'Additional Questions Part 1','14':'Tough Paper Strategy & May 26 Solutions','15':'Paper Pattern Change','16':'Additional Practical Topics','17':'Additional Questions Part 2','18':'Theory of Practical Chapters'}
vid={f'{i:02d}':l.split('\t')[0] for i,l in enumerate((S/'titles.tsv').read_text().splitlines(),1)}
R={}
for n in vid:
    p=S/'out'/f'{n}.jsonl'
    if p.exists(): R[n]=sorted((json.loads(l) for l in p.read_text().splitlines() if l.strip()),key=lambda r:(r['start'],r['type']))
EZ={}
for n in R:
    p=S/'out'/f'{n}.easy.jsonl'
    if p.exists(): EZ.update({x['key']:x for x in map(json.loads,filter(str.strip,p.read_text().splitlines()))})
C={r['id']:r for n in R for r in R[n] if r['type']=='concept'}
ext=json.loads((S/'extmap.json').read_text()) if (S/'extmap.json').exists() else {}
E=html.escape
def ts(t):return f'{t//3600}:{t//60%60:02d}:{t%60:02d}'
def ln(r):d=r['end']-r['start'];return f'{d//60}m {d%60:02d}s'
def cid(c):return c if c in C else ext.get(c)
def yt(r):return f"https://www.youtube.com/watch?v={vid[r['id'][:2]]}&t={r['start']}s"
def play(r):
    q=[('v',vid[r['id'][:2]]),('s',r['start']),('e',r['end']),('n',r['title'][:90])]
    if r['id'] in EZ: q.append(('k',r['id']))
    if r['type']=='question':
        seen=set();it=[]
        for i,s in enumerate(r['steps'],1):
            for j,c in enumerate(s.get('concepts',[]),1):
                k=cid(c);w=f"{r['id']}.{i}.{j}"
                if k and k not in seen: seen.add(k);x=C[k];it.append(f"{max(s['at'],r['start']+1)},{vid[k[:2]]},{x['start']},{x['end']},{w if w in EZ else ''},{re.sub('[|]','/',x['title'])[:60]}")
        while it:
            u=BASE+'?'+urlencode(q+[('c','|'.join(it))],quote_via=quote)
            if len(u)<1900:return u
            it.pop()
    return BASE+'?'+urlencode(q,quote_via=quote)
def easy(key,x):return BASE+'?'+urlencode([('x',1),('k',key),('v',vid[x['id'][:2]]),('s',x['start']),('e',x['end']),('n',x['title'][:90])],quote_via=quote)
CSS='''@page{size:A4;margin:14mm 13mm 15mm;@bottom-right{content:counter(page);font:9pt Arial;color:#667}@bottom-left{content:"%s";font:9pt Arial;color:#667}}
*{box-sizing:border-box}body{font:10.3pt/1.42 "DejaVu Sans Condensed","DejaVu Sans",Arial,sans-serif;color:#16202e;margin:0}
h1{font-size:24pt;margin:0 0 4px;color:#12305c}h2{font-size:15pt;color:#fff;background:#12305c;padding:6px 10px;margin:22px 0 10px;border-radius:4px;break-after:avoid}
.sub{color:#556;margin:0 0 12px}.c,.q{border:1px solid #cdd6e4;border-radius:6px;padding:9px 12px;margin:0 0 11px}.q{border-color:#e2c48a;background:#fffdf7}
h3{font-size:12pt;margin:0 0 5px;color:#12305c;break-after:avoid}.q h3{color:#7a4a00}h3 small{font-weight:400;color:#667;font-size:8.5pt}
a{color:#0b57d0}.play{display:inline-block;background:#0b57d0;color:#fff;text-decoration:none;font-weight:700;font-size:9pt;padding:3px 9px;border-radius:4px}.q .play{background:#b45f06}
.yt{font-size:8.5pt;margin-left:8px}.lk{margin:0 0 6px;break-after:avoid}ul,ol{margin:4px 0 6px;padding-left:19px}li{margin:2px 0}
.f{background:#eaf1fd;border-radius:4px;padding:5px 9px;margin:5px 0;font-weight:600}.f div{margin:2px 0}.x{background:#fff3d6;border-radius:4px;padding:5px 9px;margin:5px 0}
b.l{display:block;font-size:9pt;color:#556;margin-top:5px}.need{margin:3px 0 4px;padding:4px 8px;background:#e6f4ea;border-radius:4px;font-size:9.3pt}.need a.play{background:#137333;font-size:8.5pt;padding:2px 7px}
.ez{background:#eefaf1;border:1px solid #bfe5cb;border-radius:4px;padding:6px 9px;margin:5px 0}.ez a.play,.need a.w{background:#137333}.ez p{margin:4px 0}.ez b{color:#137333}.need p{margin:3px 0}
.nx{border-top:1px solid #dde3ec;margin-top:7px;padding-top:6px;font-size:9pt;color:#445;break-inside:avoid}.nx a.play,.q .nx a.play{background:#4a3f9e}.t{color:#667;font-size:8.5pt}.ans{background:#e6f4ea;border-radius:4px;padding:5px 9px;margin:5px 0;font-weight:600}.chk{color:#a02020;font-size:9pt}
table{border-collapse:collapse;width:100%%;font-size:9.3pt}td,th{border-bottom:1px solid #dde3ec;padding:3px 5px;text-align:left;vertical-align:top}td.n{white-space:nowrap}tr{break-inside:avoid}.top{break-before:page}'''
ul=lambda a,t='ul':f'<{t}>'+''.join(f'<li>{E(str(x))}</li>' for x in a)+f'</{t}>' if a else ''
def links(r,label):return f'<div class="lk"><a class="play" href="{E(play(r))}">▶ {label} {ts(r["start"])} – {ts(r["end"])}</a><a class="yt" href="{E(yt(r))}">YouTube from this time</a></div>'
def two(z):return f'<p><b>Hinglish:</b> {E(z["hinglish"])}</p><p><b>English:</b> {E(z["en"])}</p>'
def ezbox(r):
    z=EZ.get(r['id']);return f'<div class="ez"><a class="play" href="{E(easy(r["id"],r))}">▶ Easy version: listen in Hindi or English</a>{two(z)}</div>' if z else ''
ORD=[r for n in sorted(R) for r in sorted(R[n],key=lambda r:r['type']!='concept')];NX={a['id']:b for a,b in zip(ORD,ORD[1:])}
def nxt(r):
    x=NX.get(r['id'])
    if not x:return ''
    w='Next part' if x['id'][:2]==r['id'][:2] else 'Next lecture: '+NAME[x['id'][:2]]
    return f'<div class="nx"><a class="play" href="{E(play(x))}">{E(w)} ▶</a> {E(x["title"])}</div>'
def card(r,here):
    if r['type']=='concept':
        rel=[c for c in map(cid,r.get('related',[])) if c]
        return f'<div class="c" id="{r["id"]}"><h3>{E(r["title"])} <small>{r["id"]} · {ln(r)}</small></h3>{links(r,"Play concept")}{ezbox(r)}{ul(r["theory"])}'+('<div class="f">'+''.join(f'<div>{E(x)}</div>' for x in r['formulas'])+'</div>' if r['formulas'] else '')+(f'<div class="x"><b>Exam points</b>{ul(r["exam"])}</div>' if r['exam'] else '')+('<div class="t">Related: '+', '.join((f'<a href="#{c}">{E(C[c]["title"])}</a>' if c in here else E(C[c]['title'])) for c in rel)+'</div>' if rel else '')+nxt(r)+'</div>'
    st=''
    for i,s in enumerate(r['steps'],1):
        nd=''
        for j,c in enumerate(s.get('concepts',[]),1):
            k=cid(c);w=f"{r['id']}.{i}.{j}";z=EZ.get(w) or dict(en=(s.get('why') or {}).get(c,''),hinglish='')
            wt='<p><b>Why here?</b></p>'+(two(z) if z['hinglish'] else f'<p>{E(z["en"])}</p>') if z['en'] else ''
            if k:
                x=C[k];src='' if k in here else f' <span class="t">(from {E(NAME[k[:2]])})</span>'
                notes=f' · <a href="#{k}">read notes</a>' if k in here else ''
                nd+=f'<div class="need">Concept needed here: <b>{E(x["title"])}</b>{src} <a class="play" href="{E(play(x))}">▶ {ln(x)}</a>'+(f' <a class="play" href="{E(easy(w,x))}">▶ Why here? Hindi / English voice</a>' if w in EZ else '')+f'{notes}{wt}</div>'
            else: nd+=f'<div class="need">Concept needed here: <b>{E(c.split("|")[-1])}</b> <span class="t">(no clip found in these lectures)</span>{wt}</div>'
        st+=f'<li><span class="t">[{ts(s["at"])}]</span> {E(s["text"])}{nd}</li>'
    return f'<div class="q" id="{r["id"]}"><h3>{E(r["title"])} <small>{r["id"]} · {ln(r)}</small></h3>{links(r,"Play question")}'+(f'<b class="l">Given</b>{ul(r["given"])}' if r['given'] else '')+(f'<b class="l">Required</b>{ul(r["asked"])}' if r['asked'] else '')+f'<b class="l">Solution, step by step</b><ol>{st}</ol>'+(f'<div class="ans">Answer: {"<br>".join(E(str(x)) for x in r["answer"])}</div>' if r['answer'] else '')+(f'<div class="chk">Accuracy note: {E("; ".join(r["check"]))}</div>' if r.get('check') else '')+nxt(r)+'</div>'
def pdf(n):
    rs=R[n];here={r['id'] for r in rs};co=[r for r in rs if r['type']=='concept'];qs=[r for r in rs if r['type']=='question']
    main=max(CH,key=lambda c:sum(r['chapter']==c for r in rs)) if n<='10' else None
    more=[r for m in R if m!=n for r in R[m] if r['chapter']==main] if main else []
    def toc(a):return '<table>'+''.join(f'<tr><td class="n">{r["id"]}</td><td><a href="#{r["id"]}">{E(r["title"])}</a></td><td class="n">{ts(r["start"])}</td><td class="n">{ln(r)}</td><td class="n"><a href="{E(play(r))}">▶ Play</a></td></tr>' for r in a)+'</table>'
    b=f'<h1>{E(NAME[n])}</h1><p class="sub">CA Final AFM revision notes · {len(co)} concepts · {len(qs)} questions · from the lecture by CA Ajay Agarwal (<a href="https://www.youtube.com/watch?v={vid[n]}">full video</a>)</p><p>Blue and orange buttons play only that clip and close the tab at the end. In a question, the video pauses at the step that needs a concept, the teacher\'s concept clip plays, then the question continues. Purple buttons, and the Next button on the clip page, play the next part. On the clip page choose Hindi or English voice, and Hinglish or English text. Notes were prepared by AI from the lecture\'s board and subtitles; read any "Accuracy note" before relying on that question.</p>'+(lambda x:f'<p><a class="play" style="background:#4a3f9e" href="{E(play(x))}">Next lecture: {E(NAME[x["id"][:2]])} ▶</a></p>' if x else '')(next((x for x in ORD if x['id'][:2]>n),None))+f'<h2>Concepts</h2>{toc(co)}'+(f'<h2>Questions</h2>{toc(qs)}' if qs else '')
    # group concepts by topic, each topic followed by its questions (order of teaching)
    for part,a in (('Concepts and theory',co),('Questions with solutions',qs)):
        if not a:continue
        b+=f'<div class="top"></div>';last=None
        for r in a:
            if r['topic']!=last:b+=f'<h2>{E(r["topic"])}</h2>';last=r['topic']
            b+=card(r,here)
    if more:
        b+=f'<div class="top"></div><h2>More on {E(CH[main])} in the other lectures</h2><table>'+''.join(f'<tr><td class="n">{r["id"]}</td><td>{E(r["title"])}</td><td>{E(NAME[r["id"][:2]])}</td><td class="n">{"Question" if r["type"]=="question" else "Concept"}</td><td class="n"><a href="{E(play(r))}">▶ {ln(r)}</a></td></tr>' for r in more)+'</table>'
    h=S/'html'/f'{n}.html';h.parent.mkdir(exist_ok=True)
    h.write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>{E(NAME[n])} - CA Final AFM notes</title><style>{CSS%NAME[n]}</style><body>{b}</body></html>')
    f=OUT/'pdf'/f'{n} - {NAME[n]}.pdf';f.parent.mkdir(parents=True,exist_ok=True);tmp=S/'html'/f'{n}.pdf'
    subprocess.run(['google-chrome','--headless=new','--disable-gpu',f'--user-data-dir={S}/hc{n}','--no-pdf-header-footer',f'--print-to-pdf={tmp}',h.as_uri()],check=True,capture_output=True,timeout=110)
    shutil.copy(tmp,f);print(f.name,len(co),len(qs),f'{f.stat().st_size//1024} KB')
def excel():
    import xlsxwriter
    f=OUT/'CA Final AFM - concepts and questions.xlsx';f.parent.mkdir(parents=True,exist_ok=True)
    wb=xlsxwriter.Workbook(str(f),{'strings_to_formulas':False,'strings_to_urls':False,'strings_to_numbers':False})
    HF=wb.add_format(dict(bold=1,font_color='white',bg_color='#12305C',text_wrap=1,valign='vcenter',border=1));TX=wb.add_format(dict(text_wrap=1,valign='top'));EZF=wb.add_format(dict(text_wrap=1,valign='top',bg_color='#EEFAF1'))
    LK=wb.add_format(dict(font_color='#0B57D0',underline=1,valign='top',text_wrap=1));LB=wb.add_format(dict(bold=1,align='right'));DD=wb.add_format(dict(bold=1,bg_color='#FFF3D6',border=2,align='center'))
    ILL=re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]');J=lambda a:'\n'.join('• '+str(x) for x in a);count={}
    # cols: (header,width); an Easy cell is ('EZ',hinglish,english) and follows the dropdown in C1; its two texts sit in hidden columns
    def sheet(name,cols,rows,dd):
        s=wb.add_worksheet(name);h=1 if dd else 0;n=len(cols);count[name]=len(rows)
        if dd:
            s.write(0,0,'',TX);s.merge_range(0,0,0,1,'Language of the easy text:',LB);s.write(0,2,'Hinglish',DD);s.data_validation(0,2,0,2,{'validate':'list','source':['Hinglish','English'],'input_title':'Language','input_message':'Choose Hinglish or English'})
        for i,(c,w) in enumerate(cols):s.write(h,i,c,HF);s.set_column(i,i,w)
        if dd:s.write(h,n,'Hinglish text',HF);s.write(h,n+1,'English text',HF);s.set_column(n,n+1,40,None,{'hidden':1})
        L=xlsxwriter.utility.xl_col_to_name
        for k,row in enumerate(rows,h+1):
            hi=1
            for i,v in enumerate(row):
                w=cols[i][1]
                if isinstance(v,tuple) and v[0]=='URL':
                    if v[1]:s.write_url(k,i,v[1],LK,v[2],'Opens the clip')
                    else:s.write(k,i,v[2],TX)
                    continue
                if isinstance(v,tuple):
                    s.write_string(k,n,v[1]);s.write_string(k,n+1,v[2]);s.write_formula(k,i,f'=IF($C$1="English",${L(n+1)}{k+1},${L(n)}{k+1})',EZF,v[1]);v=max(v[1:],key=len)
                elif isinstance(v,(int,float)):s.write_number(k,i,v,TX);continue
                else:v=ILL.sub('',v)[:32000];s.write_string(k,i,v,TX)
                hi=max(hi,sum(1+int(len(x)*1.08/w) for x in v.split('\n')))
            s.set_row(k,min(409,hi*15+4))
        s.freeze_panes(h+1,0);s.autofilter(h,0,h+max(1,len(rows)),n-1)
    ez=lambda k,alt='':('EZ',EZ[k]['hinglish'],EZ[k]['en']) if k in EZ else ('EZ',alt,alt)
    lec=[];con=[];que=[];st=[]
    for n in R:
        rs=R[n];lec.append([int(n),NAME[n],sum(r['type']=='concept' for r in rs),sum(r['type']=='question' for r in rs),('URL',f'https://www.youtube.com/watch?v={vid[n]}','Open video')])
        for r in rs:
            h=[r['id'],CH[r['chapter']],NAME[n],r['topic'],r['title']];tm=[ts(r['start']),ts(r['end']),ln(r)]
            if r['type']=='concept':
                con.append(h+[('URL',play(r),'▶ Play clip'),('URL',easy(r['id'],r) if r['id'] in EZ else '','▶ Hindi / English voice' if r['id'] in EZ else ''),ez(r['id']),J(r['theory']),J(r['formulas']),J(r['exam'])]+tm+[('URL',yt(r),'YouTube')]);continue
            que.append(h+[('URL',play(r),'▶ Play question'),J(r['given']),J(r['asked']),'\n'.join(f'{i}. {s["text"]}' for i,s in enumerate(r['steps'],1)),J(r['answer']),J(r.get('check',[]))]+tm+[('URL',yt(r),'YouTube')])
            for i,s in enumerate(r['steps'],1):
                for m,x in enumerate(s.get('concepts',[]) or [None],1):
                    k=cid(x) if x else None;w=f"{r['id']}.{i}.{m}"
                    st.append([r['id'],r['title'],i,ts(s['at']),s['text'] if m==1 else '',C[k]['title'] if k else (x.split('|')[-1] if x else ''),('URL',play(C[k]) if k else '','▶ Play concept' if k else ('no clip found' if x else '')),('URL',easy(w,C[k]) if k and w in EZ else '','▶ Why here? voice' if k and w in EZ else ''),ez(w,(s.get('why') or {}).get(x,'') if x else ''),NAME[k[:2]] if k else ''])
    T=[('Starts',9),('Ends',9),('Length',10),('YouTube',11)];H=[('ID',10),('Chapter',20),('Lecture',20),('Topic',20)]
    sheet('Lectures',[('No.',7),('Lecture',46),('Concepts',11),('Questions',11),('Full video',16)],lec,False)
    sheet('Concepts',H+[('Concept',30),('Play clip',14),('Easy version (voice)',18),('Easy version (text)',62),('Theory',72),('Formulas',44),('Exam points',44)]+T,con,True)
    sheet('Questions',H+[('Question',32),('Play with concepts',17),('Given',56),('Required',38),('Solution',80),('Answer',38),('Accuracy note',36)]+T,que,False)
    sheet('Question steps',[('Question ID',12),('Question',30),('Step',9),('Time in video',11),('What is done',66),('Concept needed here',34),('Play concept',15),('Why here? (voice)',17),('Why this concept here?',56),('Concept from',24)],st,True)
    wb.close();print(f.name,count)
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as x:list(x.map(pdf,only or list(R)))
    excel()
    un=sorted({c for n in R for r in R[n] if r['type']=='question' for s in r['steps'] for c in s.get('concepts',[]) if not cid(c)});print('unlinked',len(un))
