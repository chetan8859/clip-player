"""build_plan.py : makes site/data/plan-<id>.js, the study route of a subject, for the dashboard.
FR: order and hours are the teacher's own 15-day planner (lecture 32, read from the board).
AFM: the teacher shows no planner. The order follows what is said in the lectures about what needs what (see 'why' of each unit);
     the hours are an estimate: the lecture time of the chapter x the FR planner's hours per lecture hour.
A unit: id, n name, ch chapter code, h hours for a first revision, why, c clips in order of the lecture.  A unit without clips is work from the book.
extra: per chapter, clips from the other lectures: 1 exam points, May 26 paper, theory; 2 extra questions and topics; 3 marathon repeats."""
import json
from pathlib import Path
H=Path(__file__).parent;J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
def rows(s):
    c=json.loads((H/f'subjects/{s}/subject.json').read_text(encoding='utf8'));R=[]
    for g in sorted((H/c['notes']).glob('[0-9][0-9].jsonl')):R+=sorted((json.loads(x) for x in g.read_text(encoding='utf8').splitlines() if x.strip()),key=lambda r:(r['start'],r['type']))
    return c,R
AFM=[ # id, name, chapter, lectures, why
('sec','Security Valuation','SEC','03','First, because it has the basics: ratios, time value of money, share and bond values. The teacher sends you back to it from Portfolio, Business Valuation, Derivatives and Interest Rate Risk.'),
('pm','Portfolio Management','PM','08','Builds a portfolio out of the securities you can now value. Return, risk and beta are used in most chapters after this.'),
('rsk','Risk Management and Security Analysis (practical)','RSK','09','Uses the standard deviation from Portfolio Management. The normal distribution table comes back in capital budgeting and in Black-Scholes.'),
('mf','Mutual Funds','MF','06','Uses returns, beta and the Sharpe type ratios you have just done. A short chapter.'),
('bv','Business Valuation','BV','05','Uses the dividend models of Security Valuation and beta from Portfolio Management. Free cash flow is learnt here.'),
('mna','Mergers, Acquisitions and Restructuring','MNA','04','A merger is priced with the values from Business Valuation. Share offer is the most asked part.'),
('der','Derivatives','DER','01','Needs beta and present value. The teacher asks you to finish it before Interest Rate Risk and before real options.'),
('irr','Interest Rate Risk Management','IRR','07','The same forward, future, option and swap, now on interest rates. The teacher says: only after Derivatives, with bonds from Security Valuation.'),
('fx','Forex','FX','10','Forwards, futures and options on currency, so it follows Derivatives.'),
('acb','Advanced Capital Budgeting','ACB','02','The teacher takes it after Business Valuation (cash flows) and uses option pricing from Derivatives in real options.'),
('ifm','International Financial Management','IFM','18','Joins capital budgeting with foreign exchange, so it comes after both.'),
('sfp','Financial Policy and Corporate Strategy','SFP','11','First of the four theory chapters. Theory comes after the practical chapters, as in the lectures.'),
('rskt','Risk Management (theory)','RSK','11','Theory of the chapter whose sums you did earlier.'),
('scz','Securitization','SCZ','11','Theory chapter.'),
('stf','Startup Finance','STF','11','Theory chapter. The teacher says startup financing is asked very often.')]
IND10={'Ind AS 10 basics','Special cases','Scope','Going concern','Events after reporting period','Revenue and events','Events and transactions','Inventory','Adjusting or non-adjusting','Adjusting events','Impairment and events','Examples'}
A8=lambda r:not(r['topic'].startswith('Ind AS 37') or r['topic'] in('Restructuring and discontinued operation','Onerous contracts','Provision, contingent asset and events after year end','Warranty provision','Legislation and obligating event'))
FR=[ # day in the teacher's planner, id, name, chapter, lectures, hours, which clips
(1,'intro','Introduction to Ind AS and Schedule III','INTRO','27',1,None),(1,'a16','Ind AS 16 Property, Plant and Equipment','PPE','13',6,None),(1,'a38','Ind AS 38 Intangible Assets','IAIP','22',3,lambda r:r['start']<SPLIT),
(2,'a40','Ind AS 40 Investment Property','IAIP','22',2.5,lambda r:r['start']>=SPLIT),(2,'a36','Ind AS 36 Impairment','IMP','21',6,None),(2,'a41','Ind AS 41 Agriculture','AGR','23',2.5,None),
(3,'a105','Ind AS 105 Held for Sale','NCA','25',2.5,None),(3,'a2','Ind AS 2 Inventories','INV','09',2,None),(3,'a12','Ind AS 12 Income Taxes','TAX','12',6,None),
(4,'fi','Financial Instruments (Ind AS 32, 109, 107)','FI','01',20,None),
(6,'a102','Ind AS 102 Share Based Payment','SBP','05',7,None),(6,'a20','Ind AS 20 Government Grants','GG','15',2,None),(6,'a1','Ind AS 1 Presentation','PRE','08',1.5,lambda r:r['topic'] not in IND10),
(7,'a103','Ind AS 103 Business Combinations','BC','02',10,None),(8,'a110','Ind AS 110 Consolidation','CFS','03',10,None),
(9,'a111','Ind AS 111 Joint Arrangements','JV','04',2.5,lambda r:not LOSS(r)),(9,'a28','Ind AS 28 Associates and Joint Ventures','JV','04',2.5,lambda r:LOSS(r)),
(9,'big','Big questions of business combinations and consolidation','','',5,'Buffer the teacher keeps for the big questions of Ind AS 103 and 110. Write them out in full.'),
(10,'a116','Ind AS 116 Leases','LEA','07',9,None),(10,'a108','Ind AS 108 Operating Segments','SEG','26',1.5,None),
(11,'a115','Ind AS 115 Revenue','REV','06',9,None),(11,'a34','Ind AS 34 Interim Reporting','IR','20',1.5,None),
(12,'a19','Ind AS 19 Employee Benefits','EB','14',4,None),(12,'a23','Ind AS 23 Borrowing Costs','BOR','17',3,None),(12,'a8','Ind AS 8 Policies, Estimates and Errors','PAE','11',2,A8),(12,'a24','Ind AS 24 Related Parties','RPD','18',1,None),
(13,'a33','Ind AS 33 Earnings per Share','EPS','19',6,None),(13,'a10','Ind AS 10 Events after the Reporting Period','PRE','08',1.5,lambda r:r['topic'] in IND10),(13,'a37','Ind AS 37 Provisions','PAE','11',1.5,lambda r:not A8(r)),(13,'a113','Ind AS 113 Fair Value','FVM','26',1.5,None),
(14,'a7','Ind AS 7 Cash Flows','CF','10',4,None),(14,'a21','Ind AS 21 Foreign Exchange','FXR','16',3,None),(14,'a101','Ind AS 101 First-time Adoption','FTA','24',3.5,None),
(15,'pool','Common pool questions','','',3,'From your book. There is no lecture for it here.'),(15,'afs','Analysis of Financial Statements','','',3,'From your book. The teacher says it has not been asked for long, but prepare it.'),
(15,'eth','Ethics and Technology','ETH','28',3,None),(15,'cf','Conceptual Framework','','',1,'From your book. There is no lecture for it here.')]
LOSS=lambda r:r['topic'].startswith(('Ind AS 28','Equity method','Loss making'))
TIER={'afm':{'12':1,'14':1,'18':1,'15':1,'11':1,'13':2,'16':2,'17':2},'fr':{'29':1,'33':1,'34':1,'35':1,'36':1,'37':1,'28':1,'26':3,'30':3,'31':3}}
START={'afm':'15','fr':'32'}
def main():
    global SPLIT
    cF,F=rows('fr');cA,A=rows('afm');mins=lambda L:sum(r['end']-r['start'] for r in L)/60
    SPLIT=min(r['start'] for r in F if r['id'][:2]=='22' and '40' in r['topic']);out={}
    # FR
    used=set();U=[]
    for d,i,n,ch,lec,h,f in FR:
        L=[] if not ch else [r for r in F if r['chapter']==ch and r['id'][:2]==lec and (f is None or f(r))]
        assert bool(L)==bool(ch),i
        assert not used&{r['id'] for r in L},i
        used|={r['id'] for r in L};U.append(dict(id=i,n=n,ch=ch.lower(),h=h,d=d,why=f if isinstance(f,str) else '',c=[r['id'] for r in L]))
        print(f"FR day {d:2} {n[:45]:46}{h:5} h  lecture {mins(L)/60:4.1f} h  {len(L)} clips")
    withv=[u for u in U if u['c']];k=sum(u['h'] for u in withv)/(mins([r for r in F if r['id'] in used])/60);print(f'FR planner {sum(u["h"] for u in U)} h; hours per lecture hour {k:.2f}')
    out['fr']=(cF,F,U,used)
    used=set();U=[]
    for i,n,ch,lec,why in AFM:
        L=[r for r in A if r['chapter']==ch and r['id'][:2]==lec];assert L and not used&{r['id'] for r in L},i
        used|={r['id'] for r in L};h=max(1.5,round(mins(L)/60*k*2)/2);U.append(dict(id=i,n=n,ch=ch.lower(),h=h,why=why,c=[r['id'] for r in L]));print(f"AFM {n[:45]:46}{h:5} h  lecture {mins(L)/60:4.1f} h  {len(L)} clips")
    print('AFM estimate',sum(u['h'] for u in U),'h');out['afm']=(cA,A,U,used)
    for s,(c,R,U,used) in out.items():
        st=[r['id'] for r in R if r['id'][:2]==START[s]];rest=[r for r in R if r['id'] not in used and r['id'] not in st];X=[]
        order=list(dict.fromkeys(u['ch'] for u in U if u['ch']))+['gen']
        for ch in order:
            L=[r for r in rest if r['chapter'].lower()==ch];g={}
            for r in L:
                t=TIER[s].get(r['id'][:2],1);g.setdefault(t,[]).append(r['id'])
            if L:X.append(dict(ch=ch,n=c['chapters'][ch.upper()],x=[g.get(t,[]) for t in(1,2,3)]))
        ids=st+[i for u in U for i in u['c']]+[i for x in X for g in x['x'] for i in g]
        assert len(ids)==len(set(ids))==len(R) and set(ids)=={r['id'] for r in R},(s,len(ids),len(R))
        d=dict(id=s,start=st,units=U,extra=X);f=H/f'site/data/plan-{s}.js';f.write_text('addPlan('+J(d)+')',encoding='utf8')
        D={r['id']:r for r in R};print(s,'all',len(ids),'clips placed;',[round(mins([D[i] for x in X for i in x['x'][t]])/60,1) for t in range(3)],'h in the extra groups;',f.stat().st_size//1024,'KB')
main()
