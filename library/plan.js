// StudyPlan.make(route, info, set, done, frac): turns a number of days into a day-by-day plan. No page code here, so it can be tested alone.
//   route  data/plan-<id>.js     info  {clip id: {d: seconds, q: is a question}}
//   set    {days, hours, start:'YYYY-MM-DD', off:[weekdays 0-6], speed, rounds:0 (choose) to 3, made: seconds, teacher: true for the 15-day planner}
//   done   {clip id: seconds}    clips finished before the plan was made are left out       frac  {task: part already done, 0 to 1}
// Rules, from the lectures: go through a chapter, then write its questions; second revision takes half the time (15, 7.5, 5 days);
// mock test after the first revision, or after the second when there are three; extra lectures only after a first revision; no chapter is dropped.
var StudyPlan=(()=>{
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)},sum=a=>a.reduce((x,y)=>x+y,0);
const PIECE=.25;
function dates(set){const a=[];for(let i=0;i<set.days;i++)a.push(plus(set.start,i));const on=a.filter(s=>!(set.off||[]).includes(day(s).getDay()));return on.length?on:a}
function make(R,info,set,done={},frac={}){
 const D=dates(set),n=D.length,H=set.hours,sp=set.speed||1,T0=n*H;
 const open=i=>!(done[i]&&done[i]<set.made),v=a=>sum(a.map(i=>info[i].d))/3600/sp,rest=k=>1-(frac[k]||0);
 const start=R.start.filter(open),U=R.units.map(u=>{const all=v(u.c),c=u.c.filter(open);return{...u,c,h:u.h*(u.c.length?(all?v(c)/all:0):rest('B:'+u.id))}}).filter(u=>u.h>0);
 const con=a=>a.filter(i=>!info[i].q),core=sum(U.map(u=>v(u.c))),coreC=sum(U.map(u=>v(con(u.c)))),W=sum(U.map(u=>u.h));
 const X=[0,1,2].map(t=>R.extra.map(x=>({ch:x.ch,n:x.n,c:x.x[t].filter(open)})).filter(x=>x.c.length)),xv=X.map(g=>sum(g.map(x=>v(x.c))));
 // how many rounds fit: the first one keeps three quarters of a full first revision, and never less than the lectures plus some writing
 const need=Math.max(core*1.35,W*.75),share={1:[1],2:[2/3,1/3],3:[15/27.5,7.5/27.5,5/27.5]};
 let k=set.teacher?1:set.rounds||(n>=20&&T0*share[3][0]>=need?3:n>=10&&T0*share[2][0]>=need?2:1);
 const mock=rest('M')<=0?0:set.teacher?5:T0>=24?Math.min(H,5):0;   // a short day still holds it: the page says it takes 3 hours
 let T=T0-mock,light=0;
 // far more time than the work needs: keep the days, lower the hours
 const most=W*1.7/share[k][0]+(k>1?sum(xv):0);if(!set.teacher&&T>most&&most>0){light=(most+mock)/n;T=most}
 const per=light||H,left=[],seq=[];let R1=T*share[k][0],over=0;
 const st=v(start);if(start.length&&st<=R1*.05){seq.push({r:1,id:'start',n:'Start here: how to study this subject',why:'Short guidance from the teacher before the first chapter.',items:start.map(i=>({i,h:v([i])}))});R1-=st}
 let onlyC=false;if(core>R1*.92){onlyC=true;left.push(['the question clips of the chapters',core-coreC])}
 const vid=u=>v(onlyC?con(u.c):u.c),V=onlyC?coreC:core;
 // one round only: the extra lectures come after the chapters, as long as the chapters keep nine tenths of their time
 const ex=[];if(k===1&&!set.teacher)for(let t=0;t<3;t++){const s=sum(ex.map(j=>xv[j]));if(xv[t]&&R1-s-xv[t]>=W*.9&&V+s+xv[t]<=R1*.7)ex.push(t);else break}
 const R1c=R1-sum(ex.map(t=>xv[t]));
 let lo=0,hi=20,sc=1;const tot=s=>sum(U.map(u=>Math.max(vid(u),u.h*s)));
 if(set.teacher)sc=1;else if(tot(0)>=R1c){sc=0;over=tot(0)/R1c}else{for(let i=0;i<50;i++){sc=(lo+hi)/2;tot(sc)<R1c?lo=sc:hi=sc}}
 const pieces=(key,h)=>{const m=Math.max(1,Math.round(h/PIECE));return Array.from({length:m},()=>({t:key,h:h/m}))};
 for(const u of U){const c=onlyC?con(u.c):u.c,vv=v(c),cost=Math.max(vv,u.h*sc)/(over||1);if(!u.c.length){if(u.h*sc>0)seq.push({r:1,...u,items:pieces('B:'+u.id,u.h*sc)});else left.push([u.n,0]);continue}
  if(c.length)seq.push({r:1,...u,items:c.map(i=>({i,h:v([i])*(vv?cost/vv:1)}))})}
 for(const t of ex)for(const x of X[t])seq.push({r:1,id:'x'+t+x.ch,n:x.n+': '+NAME[t],why:WHY[t],items:x.c.map(i=>({i,h:v([i])}))});
 const test=()=>mock&&seq.push({r:'m',id:'mock',n:'Mock test',why:'Three hours without a break, then check your answers. Star what went wrong.',items:[{t:'M',h:mock}]});
 if(k<3)test();
 let used=[...ex];
 for(let r=2;r<=k;r++){const B=T*share[k][r-1];let x=[];
  if(r===2)for(let t=0;t<3;t++){if(xv[t]&&sum(x.map(j=>xv[j]))+xv[t]<=B*.5)x.push(t);else if(xv[t])break}
  used=[...used,...x];const full=R.units,F=sum(full.map(u=>u.h*rest('R'+r+':'+u.id))),b=B-sum(x.map(t=>xv[t])),seen=new Set();
  for(const u of full){const h=F?b*u.h*rest('R'+r+':'+u.id)/F:0,first=u.ch&&!seen.has(u.ch);seen.add(u.ch);
   const e=first?x.flatMap(t=>X[t].filter(y=>y.ch===u.ch).flatMap(y=>y.c)):[];if(h||e.length)seq.push({r,...u,why:'',items:[...(h?pieces('R'+r+':'+u.id,h):[]),...e.map(i=>({i,h:v([i])}))]})}
  const g=x.flatMap(t=>X[t].filter(y=>y.ch==='gen').flatMap(y=>y.c));if(g.length)seq.push({r,id:'xgen'+r,n:'Exam technique and case studies',why:'',items:g.map(i=>({i,h:v([i])}))});
  if(k===3&&r===2)test()}
 [0,1,2].filter(t=>xv[t]&&!used.includes(t)).forEach(t=>left.push([NAME[t][0].toLowerCase()+NAME[t].slice(1)+' from the other lectures',xv[t]]));
 // cut the line of work into days. A cut moves to the end of a chapter when one is near.
 const line=seq.flatMap((u,j)=>u.items.map((x,q)=>({...x,j,end:q===u.items.length-1})));let a=0;for(const x of line){x.a=a;a+=x.h;x.b=a}
 let cuts;if(set.teacher){const q={};R.units.forEach(u=>{if(u.id==='fi'){q[4]=u.h/2;q[5]=u.h/2}else q[u.d]=(q[u.d]||0)+u.h});const f=seq[0]?.id==='start'?st:0;let s=f;cuts=[];for(let i=1;i<=15;i++){s+=q[i];cuts.push(s)}while(cuts.length<n-1)cuts.push(a+1);cuts=cuts.slice(0,n-1)}
 else{const c=a/n;cuts=[];for(let i=1;i<n;i++){const t=c*i,e=line.filter(x=>x.end&&Math.abs(x.b-t)<=c*.15).sort((x,y)=>Math.abs(x.b-t)-Math.abs(y.b-t))[0];cuts.push(e?e.b:t)}}
 const days=D.map((date,i)=>({date,n:i+1,h:0,video:0,parts:[]}));let c=0;
 for(const x of line){const m=(x.a+x.b)/2;while(c<cuts.length&&m>cuts[c]+1e-9)c++;const d=days[c],u=seq[x.j];let p=d.parts.at(-1);if(!p||p.j!==x.j)d.parts.push(p={j:x.j,r:u.r,id:u.id,n:u.n,ch:u.ch||'',why:u.why||'',clips:[],w:0,task:null});
  d.h+=x.h;if(x.i){const y=v([x.i]);p.clips.push(x.i);d.video+=y;p.w+=x.h-y}else{p.task??={k:x.t,h:0};p.task.h+=x.h}}
 // own writing time and split tasks get a name per part, so each can be ticked
 const no={};for(const d of days)for(const p of d.parts){p.tasks=[];if(p.w>=.12){const key='W:'+p.id;p.tasks.push({id:key+':'+(no[key]=(no[key]||0)+1),k:key,h:p.w})}if(p.task){const key=p.task.k;p.tasks.push({id:key+':'+(no[key]=(no[key]||0)+1),k:key,h:p.task.h})}delete p.w;delete p.task;delete p.j}
 while(days.length>1&&!days.at(-1).parts.length)days.pop();
 const range=r=>{const q=days.filter(d=>d.parts.some(p=>p.r===r));return q.length?[q[0].n,q.at(-1).n]:null};
 return{days,study:n,rounds:k,per,over,light:!!light,onlyC,left:left.filter(x=>x[1]===0||x[1]>.02),range:{1:range(1),2:range(2),3:range(3),m:range('m')},video:sum(days.map(d=>d.video)),hours:a,
  // hours a day at which the lectures and the full first revision fit; lectures alone need less
  good:Math.ceil((W+mock)/n*2)/2,least:Math.ceil((core*1.1)/n*2)/2,goodDays:Math.ceil((W+mock)/H*D.length/n),work:W}}
const NAME=['Exam points and May 26 paper','Extra questions and topics','Marathon repeats'],WHY=['Exam points, assumptions, theory and the May 26 paper for this chapter.','Extra practice from RTP, MTP and exam papers.','The same topics once more from the marathon lectures.'];
return{make,plus,iso,day,dates}})();
if(typeof module!=='undefined')module.exports=StudyPlan;
