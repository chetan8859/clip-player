// StudyPlan.make(route, info, set, done, frac): turns a number of days into a day-by-day plan. No page code here, so it can be tested alone.
//   route  data/plan-<id>.js     info  {clip id: {d: seconds, q: is a question}}
//   set    {days, hours, start:'YYYY-MM-DD', off:[weekdays 0-6], speed, rounds:0 (choose) to 3, made: seconds, teacher: true for the 15-day planner}
//   done   {clip id: seconds}    clips finished before the plan was made are left out       frac  {task: part already done, 0 to 1}
//          v:2 plans with chapter tests and papers:  tests {chapter: minutes}   papers {rtp:[keys],mtp:[keys]} best first   np how many papers (-1 choose)   weak {chapter: factor}
//          keep: rounds of the plan that is made again   npNow: papers still open of the number that was chosen
//          plans without v:2 come out exactly as in the first version
// Tasks: W own writing, B work from the book, R revision, M mock test (first version), T:<chapter> chapter test, P:<paper> RTP or MTP. T and P are never split and stay done in every later plan.
// When time is short, in this order: fewer papers, chapter tests at half length, lectures only. What is left out is always named.
// Rules, from the lectures: go through a chapter, then write its questions; second revision takes half the time (15, 7.5, 5 days);
// mock test after the first revision, or after the second when there are three; extra lectures only after a first revision; no chapter is dropped.
var StudyPlan=(()=>{
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)},sum=a=>a.reduce((x,y)=>x+y,0);
const PIECE=.25,CHECK=1.25,PAPER=4.5;   // checking a test takes a quarter of its time; a paper is 3 hours and its check
const testable=u=>!['big','pool'].includes(u.id),testMin=u=>Math.round(Math.max(10,Math.min(50,8+2*u.h))*1.8/5)*5;   // 1.8 minutes a mark, marks by the size of the chapter
function dates(set){const a=[];for(let i=0;i<set.days;i++)a.push(plus(set.start,i));const on=a.filter(s=>!(set.off||[]).includes(day(s).getDay()));return on.length?on:a}
// With set.mix the days are not only the lecture in order. Fixed when the plan is made:
//   Q  a question of an earlier day, written again. Every question comes back after BACK study days: 2, then 7, then 20
//   C  recall check: after 5 concepts in a row without a question, three of them are asked from memory
//   X  test in between: half-way through a chapter with 8 or more questions, and a mixed one over earlier chapters every 6th study day
//   every day ends with a question or a test, never with a concept. About an eighth of the day is kept for this; it is less when a chapter lecture would not fit any more; when the days are few, only the last question of the day stays
const BACK=[2,7,20],RUN=5;
function make(R,info,set,done={},frac={}){
 if(!set.mix)return core(R,info,set,done,frac);const P0=core(R,info,set,done,frac);
 // the questions never push a chapter lecture or a revision round out of the plan, only extra lectures: else they get less time
 if(!set.teacher&&!P0.over&&!P0.onlyC)for(const s of[.12,.06]){const P=core(R,info,{...set,hours:set.hours*(1-s),keep:set.keep||P0.rounds},done,frac);if(!P.over&&!P.onlyC&&P.rounds>=P0.rounds)return mixIn(P,R,info,set,done,s)}
 return mixIn(P0,R,info,set,done,0)}
function mixIn(P,R,info,set,done,s){
 const sp=set.speed||1,est=q=>Math.max(3,Math.min(20,info[q].d*.8/60/sp))/60,unit={},U={};for(const u of R.units){U[u.id]=u;for(const i of u.c)unit[i]=u.id}
 const isQ=i=>info[i]?.q,pool=new Map,rep=set.rep||{},t0=day(P.days[0].date).getTime()/1000,ago=x=>-Math.max(0,Math.round((t0-x)/86400));
 for(const i in unit)if(isQ(i)&&done[i]&&done[i]<set.made){const r=rep[i];pool.set(i,{last:ago(r?r[1]:done[i]),n:r?r[0]:0})}
 const base=s?P.per*s/(1-s):.2;P.per=P.per/(1-s);P.good=Math.ceil(P.good/(1-s)*2)/2;P.least=Math.ceil(P.least/(1-s)*2)/2;P.mix=1;const got={};let extra=0;
 P.days.forEach((d,di)=>{let L=d.parts.flatMap(p=>[...p.clips.map(i=>({i,p})),...p.tasks.map(t=>({t,p}))]),bud=base,no=0;const today=new Set(L.filter(x=>x.i).map(x=>x.i));
  const T=(k,o,h)=>{extra+=h;d.h+=h;bud-=h;return{t:{id:`${k}:${d.n}:${++no}`,k,h,...o},p:null}},use=q=>{const e=pool.get(q)||{n:0};pool.set(q,{last:di,n:e.n+1});used.add(q)},used=new Set;
  const big=L.some(x=>x.t&&/^[TP]:/.test(x.t.k));
  // a test half-way through a chapter
  let half=false;for(let k=0;k<L.length;k++){const x=L[k],u=x.i&&x.p.r===1&&isQ(x.i)&&U[unit[x.i]];if(!u)continue;const g=got[u.id]??=[];g.push(x.i);const all=u.c.filter(isQ).length;
   if(all>=8&&g.length===Math.ceil(all/2)&&!half&&s>.05){half=true;const w=g.slice(0,-1),qs=[0,1,2].map(j=>w[Math.floor((j+.5)*w.length/3)]).filter((q,j,a)=>q&&a.indexOf(q)===j),h=Math.min(.75,qs.reduce((a,q)=>a+est(q),0));qs.forEach(use);L.splice(++k,0,T('X',{qs,u:u.n,min:Math.max(10,Math.round(h*12)*5)},h))}}
  // recall checks after a long run of concepts
  if(s>.05){let run=[];for(let k=0;k<L.length;k++){const x=L[k];if(!x.i||isQ(x.i)||!unit[x.i]){run=[];continue}run.push(x.i);const y=L[k+1];if(run.length>=RUN&&y&&y.i&&!isQ(y.i)&&L.slice(k+1,k+3).every(z=>z.i&&!isQ(z.i))){const of=[...run].sort((a,b)=>info[b].d-info[a].d).slice(0,3).sort((a,b)=>run.indexOf(a)-run.indexOf(b));L.splice(++k,0,T('C',{of},5/60));run=[]}}}
  const due=()=>[...pool].filter(([q,e])=>!used.has(q)&&!today.has(q)&&e.n<BACK.length&&di-e.last>=BACK[e.n]).sort((a,b)=>(di-b[1].last)/BACK[b[1].n]-(di-a[1].last)/BACK[a[1].n]);
  // the mixed test: four questions of different chapters
  if((di+1)%6===0&&!big&&!half&&s>.05){const by=new Set,qs=[],many=new Set([...pool.keys()].map(x=>unit[x])).size>=4;for(const[q,e]of[...pool].filter(([q,e])=>!today.has(q)&&e.last<di).sort((a,b)=>a[1].n-b[1].n||a[1].last-b[1].last)){if(by.has(unit[q])&&by.size<3&&qs.length<3&&many)continue;qs.push(q);by.add(unit[q]);if(qs.length===4)break}
   if(qs.length>=3){const h=Math.min(.75,qs.reduce((a,q)=>a+est(q),0));qs.forEach(use);L.push(T('X',{qs,min:Math.max(15,Math.round(h*12)*5)},h))}}
  // questions of earlier days: the first opens the day, the others stand between the concepts
  const last=()=>L.at(-1),ends=()=>{const x=last();return!!x&&(x.i?isQ(x.i):x.t.k[0]==='W'?isQ(L.filter(y=>y.i).at(-1)?.i):/^[TPXQM]/.test(x.t.k))},R_=[];let list=due(),spare=ends()?0:.12;
  while(list.length&&bud-spare>est(list[0][0])*.6&&R_.length<8){const q=list.shift()[0];use(q);R_.push(T('Q',{q},est(q)))}
  if(R_.length){const n=L.length,sl=R_.slice(1);L.unshift(R_[0]);sl.forEach((x,j)=>{let k=Math.round((j+1)*n/(sl.length+1))+1+j;while(k<L.length&&L[k-1].t)k++;k<L.length?L.splice(k,0,x):L.splice(Math.max(1,L.length-1),0,x)})}
  // the end of the day
  if(!ends()){const q=due()[0]?.[0]||[...today].filter(isQ).at(-1)||[...pool].filter(([q])=>!used.has(q)).sort((a,b)=>a[1].n-b[1].n||a[1].last-b[1].last)[0]?.[0];
   if(q){use(q);L.push(T('Q',{q,end:1},est(q)))}else{const c=[...today].filter(i=>!isQ(i)&&unit[i]);L.push(c.length?T('C',{of:c.slice(-9).sort((a,b)=>info[b].d-info[a].d).slice(0,3),end:1},5/60):T('C',{of:[],end:1},5/60))}}
  for(const q of today)if(isQ(q)&&unit[q]&&!used.has(q)){const e=pool.get(q);pool.set(q,{last:di,n:e?e.n:0})}
  const out=[];for(const x of L){const b=out.at(-1);let p;if(x.p){p=b&&b.src===x.p?b:null;if(!p||(x.i&&p.tasks.length))out.push(p={...x.p,src:x.p,why:out.some(o=>o.src===x.p)?'':x.p.why,more:out.some(o=>o.src===x.p),clips:[],tasks:[]})}else{p=b&&b.r==='q'?b:null;if(!p)out.push(p={r:'q',id:'q',n:'Questions in between',ch:'',why:'',clips:[],tasks:[]})}x.i?p.clips.push(x.i):p.tasks.push(x.t)}
  for(const p of out)delete p.src;d.parts=out});
 P.hours+=extra;P.asks={q:0,c:0,x:0};for(const d of P.days)for(const p of d.parts)for(const t of p.tasks)if(P.asks[t.k.toLowerCase()]!==undefined)P.asks[t.k.toLowerCase()]++;return P}
function core(R,info,set,done={},frac={}){
 const D=dates(set),n=D.length,H=set.hours,sp=set.speed||1,T0=n*H;
 const open=i=>!(done[i]&&done[i]<set.made),v=a=>sum(a.map(i=>info[i].d))/3600/sp,rest=k=>1-(frac[k]||0);
 const v2=set.v===2,tests=v2&&set.tests||{};let half=1;const has=u=>!!tests[u.id]&&!done['T:'+u.id],tt=u=>has(u)?tests[u.id]/60*CHECK*half:0;
 const start=R.start.filter(open),U=R.units.map(u=>{const all=v(u.c),c=u.c.filter(open);return{...u,c,h:u.h*(u.c.length?(all?v(c)/all:0):rest('B:'+u.id))}}).filter(u=>u.h>0||has(u));
 const con=a=>a.filter(i=>!info[i].q),core=sum(U.map(u=>v(u.c))),coreC=sum(U.map(u=>v(con(u.c)))),W=sum(U.map(u=>u.h));
 const X=[0,1,2].map(t=>R.extra.map(x=>({ch:x.ch,n:x.n,c:x.x[t].filter(open)})).filter(x=>x.c.length)),xv=X.map(g=>sum(g.map(x=>v(x.c))));
 // how many rounds fit: the first one keeps three quarters of a full first revision, and never less than the lectures plus some writing
 const need=Math.max(core*1.35,W*.75),share={1:[1],2:[2/3,1/3],3:[15/27.5,7.5/27.5,5/27.5]};
 // version 2 shares the time by the work that is really left in each round, so a plan made again late keeps its revision
 const all=sum(R.units.map(u=>u.h)),w2=r=>sum(R.units.map(u=>u.h*rest('R'+r+':'+u.id)))*(r===2?1/2:1/3),q=all?W/all:0,wt=sum(U.map(tt)),rv=k=>(k>1?w2(2):0)+(k>2?w2(3):0);
 const first=(T,k)=>{const r=rv(k);return k<2||r<=0?T:Math.max(T*W/(W+r),Math.min(T*.85,(core+wt)*1.1))};
 const auto=()=>n>=20*Math.max(q,.6)&&T0*W/(W+rv(3)||1)>=need?3:n>=10*Math.max(q,.2)&&T0*W/(W+rv(2)||1)>=need?2:1;
 let k=set.teacher?1:v2?set.rounds||set.keep||auto():set.rounds||(n>=20&&T0*share[3][0]>=need?3:n>=10&&T0*share[2][0]>=need?2:1);
 // papers: about an eighth of the time, RTP and MTP in turn, at least one from 24 hours on
 const pc=Math.min(H,PAPER),av=t=>v2?((set.papers||{})[t]||[]).filter(i=>!done['P:'+i]):[],am=av('mtp'),ar=av('rtp');
 const wish=set.npNow??set.np;let np=!v2?0:wish>=0?Math.min(wish,Math.floor(T0*.6/pc)):T0>=24&&!set.teacher?Math.max(1,Math.min(10,Math.round(T0*.13/pc))):T0>=24?1:0;np=Math.min(np,am.length+ar.length);
 const paper=n=>{const m=Math.min(am.length,Math.max(Math.ceil(n/2),n-ar.length));return{mtp:am.slice(0,m),rtp:ar.slice(0,n-m)}};
 const tight=()=>{const w=sum(U.map(tt));return core+w>first(T0-np*pc,k)*.92};
 if(v2&&!set.teacher){while(np>1&&!(wish>=0)&&tight())np--;if(tight())half=.5}
 const PP=paper(np),mock=v2?np*pc:rest('M')<=0?0:set.teacher?5:T0>=24?Math.min(H,5):0;   // a short day still holds it: the page says it takes 3 hours
 let T=T0-mock,light=0;
 // far more time than the work needs: keep the days, lower the hours
 const most=v2?Math.max(W*1.7,(core+wt*half)*1.1)+1.7*rv(k)+(k>1?sum(xv):0):W*1.7/share[k][0]+(k>1?sum(xv):0);if(!set.teacher&&T>most&&most>0){light=(most+mock)/n;T=most}
 const per=light||H,left=[],seq=[];let R1=v2?first(T,k):T*share[k][0],over=0;const later=T-R1;
 const st=v(start);if(start.length&&st<=R1*.05){seq.push({r:1,id:'start',n:'Start here: how to study this subject',why:'Short guidance from the teacher before the first chapter.',items:start.map(i=>({i,h:v([i])}))});R1-=st}
 let onlyC=false;if(core+sum(U.map(tt))>R1*.92){onlyC=true;left.push(['the question clips of the chapters',core-coreC])}
 const vid=u=>v(onlyC?con(u.c):u.c)+tt(u),V=(onlyC?coreC:core)+sum(U.map(tt));
 // one round only: the extra lectures come after the chapters, as long as the chapters keep nine tenths of their time
 const ex=[];if(k===1&&!set.teacher)for(let t=0;t<3;t++){const s=sum(ex.map(j=>xv[j]));if(xv[t]&&R1-s-xv[t]>=W*.9&&V+s+xv[t]<=R1*.7)ex.push(t);else break}
 const R1c=R1-sum(ex.map(t=>xv[t]));
 let lo=0,hi=20,sc=1;const tot=s=>sum(U.map(u=>Math.max(vid(u),u.h*s)));
 if(set.teacher)sc=1;else if(tot(0)>=R1c){sc=0;over=tot(0)/R1c}else{for(let i=0;i<50;i++){sc=(lo+hi)/2;tot(sc)<R1c?lo=sc:hi=sc}}
 const pieces=(key,h)=>{const m=Math.max(1,Math.round(h/PIECE));return Array.from({length:m},()=>({t:key,h:h/m}))};
 for(const u of U){const c=onlyC?con(u.c):u.c,vv=v(c),w=tt(u)/(over||1),cost=Math.max(vv+tt(u),u.h*sc)/(over||1)-w,end=w?[{t:'T:'+u.id,h:w}]:[];if(!u.c.length){if(cost>1e-9||w)seq.push({r:1,...u,items:[...(cost>1e-9?pieces('B:'+u.id,cost):[]),...end]});else if(u.h>0)left.push([u.n,0]);continue}
  if(c.length||w)seq.push({r:1,...u,items:[...c.map(i=>({i,h:v([i])*(vv?cost/vv:1)})),...end]})}
 for(const t of ex)for(const x of X[t])seq.push({r:1,id:'x'+t+x.ch,n:x.n+': '+NAME[t],why:WHY[t],items:x.c.map(i=>({i,h:v([i])}))});
 const papers=(a,r='p')=>a.length&&seq.push({r,id:'papers',n:a[0].startsWith('mtp')?'Mock test papers':'Revision test papers',why:'',items:a.map(i=>({t:'P:'+i,h:pc}))});
 const test=()=>!v2&&mock&&seq.push({r:'m',id:'mock',n:'Mock test',why:'Three hours without a break, then check your answers. Star what went wrong.',items:[{t:'M',h:mock}]});
 if(k<3)test();
 // RTPs right after the first study; mock tests at the end of the last round but one, and one more at the very end
 const early=k===2?PP.mtp.slice(0,PP.mtp.length>>1):[],late=k===2?PP.mtp.slice(PP.mtp.length>>1):PP.mtp;papers(PP.rtp);papers(early);if(k===1)papers(late);
 let used=[...ex];
 for(let r=2;r<=k;r++){const B=v2?(rv(k)?later*w2(r)/rv(k):0):T*share[k][r-1];let x=[];
  if(r===2)for(let t=0;t<3;t++){if(xv[t]&&sum(x.map(j=>xv[j]))+xv[t]<=B*.5)x.push(t);else if(xv[t])break}
  used=[...used,...x];const wk=u=>(v2&&set.weak?.[u.id])||1,full=R.units,F=sum(full.map(u=>wk(u)*u.h*rest('R'+r+':'+u.id))),b=B-sum(x.map(t=>xv[t])),seen=new Set();
  for(const u of full){const h=F?b*wk(u)*u.h*rest('R'+r+':'+u.id)/F:0,first=u.ch&&!seen.has(u.ch);seen.add(u.ch);
   const e=first?x.flatMap(t=>X[t].filter(y=>y.ch===u.ch).flatMap(y=>y.c)):[];if(h||e.length)seq.push({r,...u,why:'',items:[...(h?pieces('R'+r+':'+u.id,h):[]),...e.map(i=>({i,h:v([i])}))]})}
  const g=x.flatMap(t=>X[t].filter(y=>y.ch==='gen').flatMap(y=>y.c));if(g.length)seq.push({r,id:'xgen'+r,n:'Exam technique and case studies',why:'',items:g.map(i=>({i,h:v([i])}))});
  if(k===3&&r===2)test();if(k>1&&r===2)papers(late)}
 [0,1,2].filter(t=>xv[t]&&!used.includes(t)).forEach(t=>left.push([NAME[t][0].toLowerCase()+NAME[t].slice(1)+' from the other lectures',xv[t]]));
 // cut the line of work into days. A cut moves to the end of a chapter when one is near.
 const line=seq.flatMap((u,j)=>u.items.map((x,q)=>({...x,j,end:q===u.items.length-1})));
 // a test or a paper cannot be split: on short days it fills one day of its own, and the days beside it keep their work
 const whole=x=>v2&&/^[TP]:/.test(x.t||''),wd=(x,c)=>!whole(x)?x.h:x.t[0]==='P'&&x.h>c*.6?c:Math.min(x.h,c);let cw=sum(line.map(x=>x.h))/n;if(!set.teacher)for(let i=0;i<40;i++)cw=Math.max(.05,sum(line.map(x=>wd(x,cw)))/n);
 let a=0;for(const x of line){x.a=a;a+=set.teacher?x.h:wd(x,cw);x.b=a}
 let cuts;if(set.teacher&&!v2){const q={};R.units.forEach(u=>{if(u.id==='fi'){q[4]=u.h/2;q[5]=u.h/2}else q[u.d]=(q[u.d]||0)+u.h});let s=seq[0]?.id==='start'?st:0;cuts=[];for(let i=1;i<=15;i++){s+=q[i];cuts.push(s)}while(cuts.length<n-1)cuts.push(a+1);cuts=cuts.slice(0,n-1)}
 else if(set.teacher){cuts=[];const last=d=>Math.max(0,...line.filter(x=>seq[x.j].d<=d).map(x=>x.b)),fi=line.filter(x=>seq[x.j].id==='fi');for(let i=1;i<=15;i++)cuts.push(i===4&&fi.length?(fi[0].a+fi.at(-1).b)/2:Math.max(cuts.at(-1)||0,last(i)));while(cuts.length<n-1)cuts.push(a+1);cuts=cuts.slice(0,n-1)}
 else{const c=a/n;cuts=[];for(let i=1;i<n;i++){const t=c*i,e=line.filter(x=>x.end&&Math.abs(x.b-t)<=c*.15).sort((x,y)=>Math.abs(x.b-t)-Math.abs(y.b-t))[0];cuts.push(e?e.b:set.mix?line.filter(x=>x.i&&info[x.i].q&&Math.abs(x.b-t)<=c*.2).sort((x,y)=>Math.abs(x.b-t)-Math.abs(y.b-t))[0]?.b??t:t)}}
 const days=D.map((date,i)=>({date,n:i+1,h:0,video:0,parts:[]}));let c=0;
 for(const x of line){const m=(x.a+x.b)/2;while(c<cuts.length&&m>cuts[c]+1e-9)c++;const d=days[c],u=seq[x.j];let p=d.parts.at(-1);if(!p||p.j!==x.j)d.parts.push(p={j:x.j,r:u.r,id:u.id,n:u.n,ch:u.ch||'',why:u.why||'',clips:[],w:0,task:{}});
  d.h+=x.h;if(x.i){const y=v([x.i]);p.clips.push(x.i);d.video+=y;p.w+=x.h-y}else{p.task[x.t]=(p.task[x.t]||0)+x.h}}
 // own writing time and split tasks get a name per part, so each can be ticked
 const no={};for(const d of days)for(const p of d.parts){p.tasks=[];if(p.w>=.12){const key='W:'+p.id;p.tasks.push({id:key+':'+(no[key]=(no[key]||0)+1),k:key,h:p.w})}for(const key in p.task)p.tasks.push(/^[TP]:/.test(key)?{id:key,k:key,h:p.task[key],...(key[0]==='T'?{min:Math.round(tests[key.slice(2)]*half/5)*5}:{})}:{id:key+':'+(no[key]=(no[key]||0)+1),k:key,h:p.task[key]});delete p.w;delete p.task;delete p.j}
 while(days.length>1&&!days.at(-1).parts.length)days.pop();
 const range=r=>{const q=days.filter(d=>d.parts.some(p=>p.r===r));return q.length?[q[0].n,q.at(-1).n]:null};
 return{days,v:set.v||1,papers:np,tests:U.filter(has).length,half:half<1&&U.some(has),study:n,rounds:k,per,over,light:!!light,onlyC,left:left.filter(x=>x[1]===0||x[1]>.02),range:{1:range(1),2:range(2),3:range(3),m:range('m'),p:range('p')},video:sum(days.map(d=>d.video)),hours:a,
  // hours a day at which the lectures and the full first revision fit; lectures alone need less
  good:Math.ceil((W+mock)/n*2)/2,least:Math.ceil((core*1.1)/n*2)/2,goodDays:Math.ceil((W+mock)/H*D.length/n),work:W}}
const NAME=['Exam points and May 26 paper','Extra questions and topics','Marathon repeats'],WHY=['Exam points, assumptions, theory and the May 26 paper for this chapter.','Extra practice from RTP, MTP and exam papers.','The same topics once more from the marathon lectures.'];
return{make,plus,iso,day,dates,testable,testMin}})();
if(typeof module!=='undefined')module.exports=StudyPlan;
