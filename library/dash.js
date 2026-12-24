// The dashboard: opens first in the library, and is a circle in the corner when minimised and in the player.
// Everything a person does is kept in this browser only (localStorage): 'dash' = the people, 'dash-<id>' = one person's plan, progress, timer and reminders.
// Parts: store, data, plan, player link, timer, reminders, screens. The day-by-day plan itself is made in plan.js.
(()=>{
const BASE=new URL('.',document.currentScript.src).href,HOME=!!document.getElementById('app'),QS=new URLSearchParams(location.search),MUTE=QS.get('m')==='1';
const $=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const at=(e,o)=>{for(const k in o)k in e&&k!=='list'?e[k]=o[k]:e.setAttribute(k,o[k]);return e},btn=(c,t,f,o={})=>at($('button',c,t),{type:'button',onclick:f,...o});
const now=()=>Date.now()/1000|0,today=()=>StudyPlan.iso(new Date()),num=(n,w)=>n+' '+w+(n===1?'':'s');
const hm=h=>{const m=Math.round(h*60);return m<60?m+' min':(m/60|0)+' h'+(m%60?' '+m%60+' min':'')},ds=(s,o={weekday:'short',day:'numeric',month:'short'})=>StudyPlan.day(s).toLocaleDateString('en-IN',o);
const pad=n=>String(n).padStart(2,'0'),clock=s=>{s=Math.max(0,Math.round(s));return(s>=3600?(s/3600|0)+':'+pad((s/60|0)%60):(s/60|0))+':'+pad(s%60)};
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],COL=['#12305c','#9c1f2e','#1d5b3a','#6b3a75','#8a4b08','#0b5f6b'];

// ---- store
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{toast('This browser could not save','Its storage is full or blocked, so progress may be lost.')}};
const blank=()=>({sub:'afm',done:{},skip:{},star:{},note:{},plan:{},act:{},log:{},pos:null,last:{},t:null,rem:[],fired:{},opt:{auto:true,nudge:'21:00',nudgeOn:false},prefs:{}});
let S,U;const read=()=>{S=get('dash',{users:[],cur:''});const u=S.users.find(x=>x.id===S.cur)||S.users[0];S.cur=u?u.id:'';U=u?{...blank(),...get('dash-'+u.id,{})}:blank()};read();
// change something: always on the newest stored copy, because the player and the library can be open together
const save=f=>{read();const r=f(U);if(S.cur)put('dash-'+S.cur,U);return r},people=f=>{read();f(S);put('dash',S)};
const PREF=['speed','text','voice','auto','quality','min'];
const prefsOut=()=>{const o={};for(const k of PREF){const v=localStorage.getItem(k);if(v!==null)o[k]=v}return o};
function switchTo(id){if(S.cur){save(u=>{u.prefs=prefsOut()})}people(s=>{s.cur=id});read();for(const k of PREF){const v=(U.prefs||{})[k];v===undefined?localStorage.removeItem(k):localStorage.setItem(k,v)}if(!HOME)return location.reload();tab='today';start()}

// ---- data: the same subject files as the library, plus the route of each subject
const DATA={},ROUTE={},INFO={},UNIT={},jobs={};
const chain=(n,f)=>{const old=window[n];window[n]=d=>{old&&old(d);f(d)}};
function script(src){return jobs[src]??=new Promise((ok,no)=>{const s=$('script');s.src=BASE+src;s.onload=ok;s.onerror=()=>{delete jobs[src];no(new Error(src))};document.head.append(s)})}
let SUBS=typeof SUBJECTS!=='undefined'?SUBJECTS:null;
async function need(sub){
 if(!window.StudyPlan)await script('plan.js');if(!SUBS){await script('data/subjects.js');SUBS=SUBJECTS}
 if(INFO[sub]&&ROUTE[sub])return;chain('addSubject',d=>{DATA[d.id]=d});window.addPlan=d=>{ROUTE[d.id]=d};
 await Promise.all([script('data/'+sub+'.js'),script('data/plan-'+sub+'.js')]);const d=DATA[sub],I={};
 for(const c of d.ch)for(const[a,l]of[[c.t,0],[c.m,1]])for(const[t,xs]of a)for(const x of xs)I[x[0]]={id:x[0],v:d.v[x[1]],s:x[2],e:x[3],d:x[3]-x[2],q:x[0].includes('-Q'),n:x[4],c:x[5]||'',t:l?x[6]||t:t,ch:c.n};
 INFO[sub]=I;const W=UNIT[sub]={};for(const u of ROUTE[sub].units)for(const i of u.c)W[i]=u.id;for(const x of ROUTE[sub].extra)for(const g of x.x)for(const i of g)W[i]='x'+x.ch}
const sname=s=>SUBS.find(x=>x.id===s),playerURL=()=>location.protocol==='file:'?DATA[cur()].player:new URL('../',BASE).href;
const cur=()=>U.sub;
function link(sub,i,o={}){const x=INFO[sub][i],p=new URLSearchParams({v:x.v,s:x.s,e:x.e,n:x.n.slice(0,90)});if(!x.q)p.set('k',i);if(o.easy)p.set('x','1');if(x.c)p.set('c',x.c);if(sub!=='afm')p.set('sub',sub);p.set('pl',o.free?'f':'1');
 const P=U.pos;if(P&&P.sub===sub&&P.id===i&&P.at>x.s+15&&P.at<x.e-20)p.set('at',Math.round(P.at));if(MUTE)p.set('m','1');return playerURL()+'?'+p}
const D=sub=>U.done[sub]||{},isDone=(sub,i)=>!!D(sub)[i];
const mark=(sub,ids,on)=>save(u=>{const d=u.done[sub]??={};for(const i of[].concat(ids)){if(on){d[i]=now();if(u.skip[sub])delete u.skip[sub][i];if(u.pos&&u.pos.sub===sub&&u.pos.id===i)u.pos=null}else delete d[i]}});

// ---- plan
const cache={};
function plan(sub=cur()){const p=U.plan[sub];if(!p||!INFO[sub])return null;const k=S.cur+JSON.stringify(p);if(cache[sub]?.k!==k)cache[sub]={k,p:StudyPlan.make(ROUTE[sub],INFO[sub],p.set,U.done[sub]||{},p.frac)};return cache[sub].p}
const ids=d=>d.parts.flatMap(p=>[...p.clips,...p.tasks.map(t=>t.id)]);
function where(sub=cur()){const P=plan(sub);if(!P)return null;const t=today(),i=P.days.findIndex(d=>d.date>=t),day=i<0?null:P.days[i],sk=U.skip[sub]||{},past=P.days.filter(d=>d.date<t).flatMap(d=>d.parts.flatMap(p=>p.clips)).filter(x=>!isDone(sub,x)&&!sk[x]);
 return{P,day,isToday:!!day&&day.date===t,past,seq:P.days.flatMap(d=>d.parts.flatMap(p=>p.clips))}}
// the next clip of the plan: after this one, else the first one still open
function nextIn(sub,i,back){const w=where(sub);if(!w)return null;const sk=U.skip[sub]||{},q=w.seq,k=i?q.indexOf(i):-1,open=x=>!isDone(sub,x)&&!sk[x]&&x!==i;if(back)return k>0?q[k-1]:null;
 return(k>=0?q.slice(k+1).find(open):null)||q.find(open)||q.find(x=>!isDone(sub,x)&&x!==i)||null}
// ticks on own work are kept as a share of the whole task, so a new plan only plans what is left
function fractions(sub){const P=plan(sub),f={...(U.plan[sub]?.frac||{})};if(!P)return f;const T={},O={};for(const d of P.days)for(const p of d.parts)for(const t of p.tasks){if(t.k[0]==='W')continue;T[t.k]=(T[t.k]||0)+t.h;if(isDone(sub,t.id))O[t.k]=(O[t.k]||0)+t.h}
 for(const k in O)f[k]=1-(1-(f[k]||0))*(1-O[k]/T[k]);return f}
function makePlan(sub,set){const f=fractions(sub);save(u=>{const d=u.done[sub]??={};for(const k in d)if(/^[WBRM]\d?(:|$)/.test(k))delete d[k];u.skip[sub]={};u.plan[sub]={set:{...set,made:now()+1},frac:f}})}
function spread(sub){const P=plan(sub),s=U.plan[sub].set,last=StudyPlan.plus(s.start,s.days-1),t=today(),n=Math.max(1,Math.round((StudyPlan.day(last)-StudyPlan.day(t))/864e5)+1);makePlan(sub,{...s,start:t,days:n,teacher:false});render();toast('Plan made again',`What is left is spread over the ${num(n,'day')} to ${ds(last)}.`)}

// ---- link with the player: it says which clip is on (clipnow), when it ends (clipend); we say what comes next (clipSteer)
let clip=null;
const nowOn=async()=>{const c=window.clipNow;if(!c)return;clip=c;try{await need(c.sub)}catch{return}save(u=>{u.last[c.sub]=c.id;u.sub=c.sub;if(u.pos&&(u.pos.id!==c.id||u.pos.sub!==c.sub))u.pos=null});steer();render()};
function steer(){if(!clip||!window.clipSteer)return;window.clipAuto=U.opt.auto!==false;if(clip.pl==='1'&&plan(clip.sub))window.clipSteer({id:clip.id,next:nextIn(clip.sub,clip.id),prev:nextIn(clip.sub,clip.id,true)})}
addEventListener('clipnow',nowOn);addEventListener('clipend',()=>{if(clip&&S.cur){const was=isDone(clip.sub,clip.id);mark(clip.sub,clip.id,true);steer();render();if(!was)dayDone(clip.sub)}});
function dayDone(sub){const w=where(sub);if(w&&w.isToday&&ids(w.day).every(i=>isDone(sub,i)))toast('Today is finished',`All of ${sname(sub).short} day ${w.day.n} is done.`)}
function count(kind,sec,sub,unit){save(u=>{const d=u.log[today()]??={v:0,p:0};d[kind]+=sec;if(unit){const a=(u.act[sub]??={})[unit]??={v:0,p:0};a[kind]+=sec}})}
let beat=0;setInterval(()=>{if(!clip||!S.cur||!window.clipTime)return;const t=window.clipTime(),on=window.clipPlaying?.();if(!on)return;beat+=5;if(beat<15)return;const sec=beat;beat=0;count('v',sec,clip.sub,UNIT[clip.sub]?.[clip.id]);
 const x=INFO[clip.sub]?.[clip.id];if(t!=null&&x)save(u=>{u.pos={sub:clip.sub,id:clip.id,at:t}});paintDot()},5000);

// ---- timer for own writing, homework, mock tests. The end time is stored, so it goes on when the page changes or closes
const KINDS=['Homework','Self practice','Revision','Mock test'];
const T=()=>U.t,left=t=>t.up?0:t.end?(t.end-Date.now())/1000:t.left,ran=t=>t.up?t.acc+(t.from?(Date.now()-t.from)/1000:0):t.total-Math.max(0,left(t));
function tStart(o){save(u=>{u.t={kind:o.kind||'Self practice',label:o.label||'',sub:cur(),unit:o.unit||'',task:o.task||'',up:!!o.up,total:o.up?0:Math.round(o.min*60),end:o.up?0:Date.now()+o.min*6e4,left:0,acc:0,from:o.up?Date.now():0}});sound(true);render()}
const tRun=t=>t&&(t.up?t.from:t.end);
function tPause(){save(u=>{const t=u.t;if(!t)return;if(tRun(t)){if(t.up){t.acc+=(Date.now()-t.from)/1000;t.from=0}else{t.left=Math.max(0,left(t));t.end=0}}else if(t.up)t.from=Date.now();else t.end=Date.now()+t.left*1000});render()}
function tAdd(m){save(u=>{const t=u.t;if(!t||t.up)return;t.total+=m*60;if(t.end)t.end=Math.max(Date.now(),t.end)+m*6e4;else t.left+=m*60});render()}
function tEnd(keep){const t=T();if(!t)return;const s=Math.round(Math.min(ran(t),12*3600));save(u=>{u.t=null});if(keep&&s>=30&&t.kind!=='Break')count('p',s,t.sub,t.unit);render();return s}
function tDone(){let t=T();if(!t||t.up||!t.end||left(t)>0)return;read();t=T();if(!t||!t.end||left(t)>0)return;const late=-left(t)>90;tEnd(true);if(t.kind!=='Break'||!late)sound();const name=t.kind+(t.label?': '+t.label:'');
 tell(t.kind==='Break'?'Break is over':'Time is up',late?name+' finished while the page was closed. The time is counted.':name,'timer',[t.task&&!isDone(t.sub,t.task)?['Tick it as done',()=>{mark(t.sub,t.task,true);render()}]:null,t.kind!=='Break'?['5 more minutes',()=>tStart({...t,min:5})]:null,t.kind!=='Break'?['10 minute break',()=>tStart({kind:'Break',min:10})]:null])}
let ac=null;function sound(warm){if(MUTE)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(warm)return;for(let i=0;i<3;i++){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.45;o.frequency.value=[660,880,990][i];g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.42)}}catch{}}

// ---- reminders: shown by the browser while a page of this site is open; the calendar file covers the rest
const canTell=()=>'Notification'in window&&location.protocol!=='file:';
async function allow(){if(!canTell())return false;let p=Notification.permission;if(p==='default')p=await Notification.requestPermission();if(p==='granted'&&'serviceWorker'in navigator)try{await navigator.serviceWorker.register(BASE+'sw.js')}catch{}render();return p==='granted'}
async function tell(title,body,tag,acts=[]){toast(title,body,acts.filter(Boolean));if(!canTell()||Notification.permission!=='granted')return;const o={body,tag,renotify:true,icon:BASE+'icon.png',badge:BASE+'icon.png',data:BASE,silent:MUTE};
 try{const r=await navigator.serviceWorker?.getRegistration(BASE);if(r?.active)return await r.showNotification(title,o)}catch{}try{const n=new Notification(title,o);n.onclick=()=>{focus();n.close()}}catch{}}
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
function due(){if(!S.cur)return;const d=new Date(),m=d.getHours()*60+d.getMinutes(),t=today(),fire=[];
 for(const r of U.rem){if(!r.on||!r.days.includes(d.getDay()))continue;const a=mins(r.time)-r.before,k=r.id+t;if(m>=a&&m<Math.max(a+15,mins(r.time)+5)&&!U.fired[k])fire.push([k,r])}
 if(U.opt.nudgeOn){const a=mins(U.opt.nudge),k='nudge'+t;if(m>=a&&m<a+60&&!U.fired[k])fire.push([k,null])}
 if(!fire.length)return;save(u=>{for(const k in u.fired)if(!k.endsWith(t))delete u.fired[k];for(const[k]of fire)u.fired[k]=1});
 for(const[k,r]of fire){if(r&&r.kind==='class')tell(r.name||'Class',m<mins(r.time)?`Starts at ${r.time}, in ${mins(r.time)-m} min.`:`It starts now (${r.time}).`,k);
  else{const w=SUBS&&INFO[cur()]?where():null,o=w?.isToday?ids(w.day).filter(i=>!isDone(cur(),i)).length:0;if(!r){if(o)tell('Today is not finished yet',`${num(o,'thing')} left in ${sname(cur()).short}, day ${w.day.n}.`,k,[['Open today',()=>open_('today')]])}
   else{const n=w&&nextIn(cur());tell(r.name||'Time to study',n?`${sname(cur()).short}: ${INFO[cur()][n].n}`:'Open your dashboard and start.',k,[n?['Play next',()=>{location.href=link(cur(),n)}]:['Open',()=>open_('today')]])}}}}
// one calendar file with the reminders, or with every day of the plan
const esc=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),utf=new TextEncoder(),fold=l=>{let o='',n=0;for(const c of l){const b=utf.encode(c).length;if(n+b>73){o+='\r\n ';n=1}o+=c;n+=b}return o};
function ics(ev){const st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Study dashboard//EN','CALSCALE:GREGORIAN',...ev.flatMap(e=>{const f=e.date.replace(/-/g,'')+'T'+e.time.replace(':','')+'00';return['BEGIN:VEVENT','UID:'+e.id+'@study-dashboard','DTSTAMP:'+st,'DTSTART:'+f,'DURATION:PT'+Math.max(5,Math.round(e.min))+'M',e.days?'RRULE:FREQ=WEEKLY;BYDAY='+e.days.map(x=>['SU','MO','TU','WE','TH','FR','SA'][x]).join(','):null,'SUMMARY:'+esc(e.t),e.note?'DESCRIPTION:'+esc(e.note):null,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc(e.t),'TRIGGER:-PT'+(e.before||0)+'M','END:VALARM','END:VEVENT'].filter(Boolean)}),'END:VCALENDAR',''].map(fold).join('\r\n')}
function file(name,text,type){const a=$('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;root.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}
const remEvents=()=>U.rem.filter(r=>r.on&&r.days.length).map(r=>{let d=today();while(!r.days.includes(StudyPlan.day(d).getDay()))d=StudyPlan.plus(d,1);return{id:r.id,date:d,time:r.time,min:60,days:r.days,t:r.name||(r.kind==='class'?'Class':'Study'),before:r.before}});
const planEvents=(sub,time)=>plan(sub).days.filter(d=>d.date>=today()).map(d=>({id:'plan-'+sub+'-'+d.date,date:d.date,time,min:Math.min(d.h*60,840),t:`${sname(sub).short} day ${d.n}: `+d.parts.map(p=>p.n).slice(0,3).join(', '),note:d.parts.map(p=>ROUND[p.r]+': '+p.n).join('\n'),before:10}));

// ---- screens
const host=$('div'),root=host.attachShadow({mode:'open'}),box=$('div','d');for(const n of['keydown','keyup'])host.addEventListener(n,e=>{if(e.key==='Escape'&&n==='keydown'&&!panel.hidden)mini();e.stopPropagation()});
const css=$('link');css.rel='stylesheet';css.href=BASE+'dash.css';box.hidden=true;css.onload=()=>box.hidden=false;
const dot=btn('dot','',()=>open_()),panel=$('div','panel'),toasts=$('div','toasts');at(toasts,{role:'status'});at(panel,{role:'dialog'});panel.setAttribute('aria-label','Study dashboard');panel.hidden=true;panel.tabIndex=-1;panel.style.outline='none';box.append(dot,panel,toasts);root.append(css,box);
if(HOME)document.body.style.paddingBottom='84px';if(!HOME){dot.classList.add('video');const mn=document.querySelector('main');if(mn)mn.style.paddingBottom='104px';const f=$('style');f.textContent=['ext','latin'].map((n,i)=>`@font-face{font-family:Anek;src:url(${BASE}anek-${n}.woff2) format("woff2");font-weight:400 800;font-stretch:75% 125%;font-display:swap;unicode-range:${i?'U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215':'U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C4'}}`).join('');document.head.append(f)}
let tab='today',setup=null,filter='all',bad='';const ROUND={1:'First study',2:'Second revision',3:'Last revision',m:'Mock test'};
function toast(t,b,acts=[]){const x=btn('x','×',()=>e.remove(),{title:'Close'}),e=$('div','toast',x,$('b','',t),b||'',acts.length?$('div','btns',acts.map(([n,f])=>btn('b s',n,()=>{e.remove();f()}))):null);x.setAttribute('aria-label','Close');if(!acts.length)e.dataset.brief=1;toasts.append(e);while(toasts.children.length>3)toasts.firstChild.remove();if(!acts.length)setTimeout(()=>e.remove(),9000)}
function open_(t){if(t)tab=t;const was=panel.hidden;panel.hidden=false;dot.hidden=true;render();if(was){panel.classList.add('go');setTimeout(()=>panel.classList.remove('go'),400);document.documentElement.style.overflow='hidden';panel.focus({preventScroll:true})}remember('0')}
function mini(){panel.hidden=true;dot.hidden=false;document.documentElement.style.overflow='';paintDot();dot.focus({preventScroll:true});remember('1')}
const remember=v=>{if(HOME)try{sessionStorage.setItem('dash-min',v)}catch{}};
function share(sub=cur()){if(!INFO[sub])return[0,1];const w=where(sub);if(w?.isToday){const a=ids(w.day);return[a.filter(i=>isDone(sub,i)).length,a.length]}const a=Object.keys(INFO[sub]);return[a.filter(i=>isDone(sub,i)).length,a.length]}
function paintDot(){if(dot.hidden)return;const t=T(),[a,b]=share(),f=t&&!t.up?1-Math.max(0,left(t))/t.total:t?1:a/b,C=2*Math.PI*28;const big=t?clock(t.up?ran(t):left(t)):S.cur?Math.round(a/b*100)+'%':'Plan';
 if(!dot.firstElementChild)dot.innerHTML='<svg viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="28"/><circle cx="31" cy="31" r="28"/></svg><span></span>';
 const c=dot.querySelectorAll('circle')[1];c.style.strokeDasharray=C;c.style.strokeDashoffset=C*(1-Math.max(f,.001));c.style.opacity=f>.004?1:0;dot.style.setProperty('--book',sname(cur())?.color||'#12305c');dot.classList.toggle('run',!!t);
 const s=dot.querySelector('span');s.style.fontSize=big.length>5?'14px':'';s.replaceChildren(big,!S.cur?'':$('small','',t?(tRun(t)?'timer':'paused'):where()?.isToday?'today':'plan'));dot.setAttribute('aria-label','Open the dashboard'+(t?', timer '+big:S.cur?', '+big+' done':''))}

const tick=(sub,i,name)=>{const on=isDone(sub,i),b=btn('tick',$('i'),()=>{mark(sub,i,!on);steer();render();if(!on)dayDone(sub)},{role:'checkbox'});b.setAttribute('aria-checked',on);b.setAttribute('aria-label',(name||'')+' done');b.dataset.f='t'+i;return b};
const star=(sub,i)=>{const on=!!(U.star[sub]||{})[i],b=btn('star',on?'★':'☆',()=>{save(u=>{const s=u.star[sub]??={};on?delete s[i]:s[i]=1});render()});b.setAttribute('aria-pressed',on);b.setAttribute('aria-label','Star for revision: '+INFO[sub][i].n);b.title='Star it for revision';b.dataset.f='s'+i;return b};
function row(sub,i,free){const x=INFO[sub][i],a=at($('a','',x.n),{href:link(sub,i,{free})});a.append($('small','',(x.q?'Question, ':'Concept, ')+(x.d<60?x.d+' sec':Math.round(x.d/60)+' min')+((U.skip[sub]||{})[i]?', skipped for now':'')));return $('div','it'+(x.q?' q':'')+(isDone(sub,i)?' done':''),tick(sub,i,x.n),a,star(sub,i))}
const TASK={W:p=>['Write it yourself: '+p.n,'Close the video and solve the questions on paper'],B:p=>[p.n,'Work from your book'],R:p=>['Revise '+p.n,'Read the notes once, then write the starred questions'],M:()=>['Mock test','Sit for 3 hours without a break, then check your answers']};
function task(sub,p,t){const[n,s]=TASK[t.k[0]](p),unit=p.id;return $('div','it'+(isDone(sub,t.id)?' done':''),tick(sub,t.id,n),$('span','t',n,$('small','',hm(t.h)+'. '+s)),btn('b s','Timer',()=>{tab='timer';tStart({min:t.k==='M'?180:Math.max(5,Math.round(t.h*60)),kind:t.k==='M'?'Mock test':t.k[0]==='R'?'Revision':'Self practice',label:p.n,unit,task:t.id})}))}
function page(sub,d,only){const e=$('div','page');for(const p of d.parts){const c=only?p.clips.filter(only):p.clips,k=only?[]:p.tasks;if(!c.length&&!k.length)continue;const a=(U.act[sub]||{})[p.id],nt=(U.note[sub]||{})[p.id];
  e.append($('div','head',$('b','',p.n),$('span','soft',[ROUND[p.r],a&&a.v+a.p>=60?'your time so far '+hm((a.v+a.p)/3600):''].filter(Boolean).join(', ')),p.why?$('p','soft',p.why):null,nt?$('p','','Your remark: '+nt):null,only?null:btn('b s',nt?'Change remark':'Add a remark',ev=>{const h=ev.target.parentNode,i=at($('textarea'),{value:nt||'',rows:2});i.setAttribute('aria-label','Remark for the next revision');ev.target.replaceWith(i,btn('b s','Save remark',()=>{save(u=>{(u.note[sub]??={})[p.id]=i.value.trim()});render()}));i.focus()})));
  if(p.r===1||!p.tasks.length)e.append(...c.map(i=>row(sub,i)),...k.map(t=>task(sub,p,t)));else e.append(...k.map(t=>task(sub,p,t)),...(p.r===2&&k.length?starred(sub,p):[]),...c.map(i=>row(sub,i)))}
 return e}
const starred=(sub,p)=>{const u=ROUTE[sub].units.find(x=>x.id===p.id);return u?u.c.filter(i=>(U.star[sub]||{})[i]).map(i=>{const x=INFO[sub][i];return $('div','it'+(x.q?' q':''),$('span','soft','  ★'),at($('a','','Again: '+x.n),{href:link(sub,i,{free:true})}),$('span'))}):[]};

const SCREEN={
today(){const sub=cur(),w=where(),o=[];
 if(clip&&clip.sub===sub&&INFO[sub][clip.id]){const x=INFO[sub][clip.id];o.push($('h2','','Playing now'),$('div','page',row(sub,clip.id,clip.pl!=='1')),$('div','btns',btn('b','Back to the video',mini)))}
 if(!w)return[...o,...SCREEN.setup()];
 const n=nextIn(sub,clip&&clip.sub===sub?clip.id:null),day=w.day,all=w.P.days.flatMap(ids),dn=all.filter(i=>isDone(sub,i)).length;
 if(!day)o.push($('h1','',n?'The planned days are over':'Your plan is finished'),$('p','soft',`${dn} of ${all.length} done.`),n?$('div','btns',btn('b p','Make a new plan for what is left',()=>{setup=null;tab='plan';SCREEN.edit=true;render()})):$('p','','Star what you want to see again, or make a new plan for one more revision.'));
 else{const a=ids(day),k=a.filter(i=>isDone(sub,i)).length,before=w.P.days[0].date>today();
  o.push($('h1','',w.isToday?`Day ${day.n} of ${w.P.days.length}`:before?`Your plan starts ${ds(day.date)}`:'Today is a day off'),$('p','soft',w.isToday?`${ds(day.date,{weekday:'long',day:'numeric',month:'long'})}. ${k} of ${a.length} done, about ${hm(day.h)} of work.`:`Next is day ${day.n}, ${ds(day.date)}. You can start it now.`));
  const m=at($('div','meter',$('i')),{});m.setAttribute('role','progressbar');m.setAttribute('aria-valuenow',Math.round(k/a.length*100));m.setAttribute('aria-label','Today');m.firstChild.style.width=k/a.length*100+'%';o.push(m)}
 if(n){const x=INFO[sub][n],r=U.pos&&U.pos.sub===sub&&U.pos.id===n&&U.pos.at>x.s+15;o.push($('div','next',$('span','soft','Next in your plan'),$('strong','',x.n),$('span','soft',`${x.ch}, ${Math.max(1,Math.round(x.d/60))} min`),$('div','btns',at($('a','b p',r?'▶ Continue from '+clock(U.pos.at-x.s):'▶ Play next'),{href:link(sub,n)}),x.q?null:at($('a','b g','Easy version first'),{href:link(sub,n,{easy:true})}),btn('b','Mark done',()=>{mark(sub,n,true);steer();render();dayDone(sub)}),btn('b','Skip for now',()=>{save(u=>{(u.skip[sub]??={})[n]=1});steer();render()}))))}
 if(w.past.length)o.push($('h2','',num(w.past.length,'clip')+' left from earlier days'),$('p','','They come first when you press Play next. Or make the plan again, so that they are shared out over the days you still have.'),$('div','btns',btn('b','Share them over the days left',()=>spread(sub))));
 if(day){o.push($('h2','',w.isToday?'Today':`Day ${day.n}`),page(sub,day));const nx=w.P.days[day.n];if(w.isToday&&nx&&ids(day).every(i=>isDone(sub,i)))o.push($('h2','',`Tomorrow's part, if you want to go on`),page(sub,nx))}
 return o},

setup(edit){const sub=cur(),old=U.plan[sub]?.set;setup??={subs:[sub],days:old?.days||30,hours:old?.hours||6,start:today(),off:old?.off||[],speed:old?.speed||+(localStorage.getItem('speed')||1),rounds:old?.rounds||0,exam:''};const f=setup;if(!f.subs.includes(sub))f.subs=[sub];
 const res=$('div','res');res.setAttribute('aria-live','polite');const go=btn('b p','Make this plan',()=>{for(const s of f.subs)makePlan(s,sets(s));SCREEN.edit=false;const both=f.subs.length>1;setup=null;tab='today';render();panel.scrollTop=0;if(both)toast('Both plans are ready','Switch between the subjects at the top.')});
 const sets=s=>({days:f.days,hours:f.subs.length>1?f.hours/2:f.hours,start:f.start,off:f.off,speed:f.speed,rounds:f.rounds});
 const good=()=>f.days>=1&&f.days<=730&&f.hours>=.5&&f.hours<=16&&/^\d{4}-\d\d-\d\d$/.test(f.start);
 const draw=()=>{const wt=f.subs.some(s=>!INFO[s]);go.disabled=wt||!good();if(wt)return res.replaceChildren($('p','','Loading the subject…'));if(!good())return res.replaceChildren($('p','','Fill in 1 to 730 days and half an hour to 16 hours a day.'));res.replaceChildren(...f.subs.map(s=>{const P=StudyPlan.make(ROUTE[s],INFO[s],{...sets(s),made:now()+1},D(s),fractions(s)),H=sets(s).hours,o=[],tb=$('table');
   const line=(a,b)=>tb.append($('tr','',$('td','',a),$('td','',b)));for(const r of[1,'m',2,3]){const g=P.range[r];if(g)line(ROUND[r],g[0]===g[1]?'day '+g[0]:`day ${g[0]} to ${g[1]}`)}line('Lectures to watch',hm(P.video));line('Your own writing and revision',hm(Math.max(0,P.hours-P.video)));line('Last day',ds(P.days.at(-1).date));
   o.push($('b','',`${sname(s).name}: ${num(P.days.length,'study day')}, ${hm(P.over?P.video/P.days.length:P.per)} a day`),tb);
   if(P.over)o.push($('p','warn',`This is tight. The lectures alone need about ${hm(P.video/P.days.length)} a day, with no time to write. For lectures and writing you need about ${P.goodDays} days at ${hm(H)} a day.`));
   else if(P.light)o.push($('p','',`You have more time than the work needs, so the plan asks for ${hm(P.per)} a day and not ${hm(H)}.`));
   else if(P.good>H&&P.good<=14)o.push($('p','warn',`It fits, with less writing practice than the teachers advise. For the full amount study ${hm(P.good)} a day, or take ${P.goodDays} days.`));
   if(P.left.length)o.push($('p','','Left out because the days are few: '+P.left.map(([n,h])=>n+(h?` (${hm(h)})`:'')).join('; ')+'. You can still play them under All clips.'));
   const dt=$('details','',$('summary','bare',$('b','','See every day')));dt.append($('ol','days',P.days.map(d=>at($('li','',$('b','',ds(d.date)+', '+hm(d.h)),' '+[...new Set(d.parts.map(p=>(p.r===2||p.r===3?'Revise ':'')+p.n))].join(', ')),{value:d.n}))));dt.open=!!open1.pre;dt.ontoggle=()=>open1.pre=dt.open;o.push(dt);return $('div','',o)}))};
 const inp=(k,o)=>{const i=at($('input'),{value:f[k],...o});i.oninput=()=>{f[k]=o.type==='number'?+i.value:i.value;if(k==='days'&&ex)ex.value='';draw()};return i};
 const chips=(a,on,set)=>{const c=$('div','chips');const p=()=>c.replaceChildren(...a.map(([v,t])=>{const b=btn('',t,()=>{set(v);p();draw()});b.setAttribute('aria-pressed',on(v));return b}));p();return c},fs=(t,...k)=>$('fieldset','f',$('legend','',t),...k),lb=(t,i)=>$('label','f',$('span','',t),i);
 let ex=null;const days=inp('days',{type:'number',min:1,max:730,inputMode:'numeric',className:'big'});ex=at($('input'),{type:'date',min:today()});ex.oninput=()=>{if(!ex.value)return;f.days=Math.max(1,Math.round((StudyPlan.day(ex.value)-StudyPlan.day(f.start))/864e5));days.value=f.days;draw()};
 const T15=sub==='fr'&&btn('b','Use the teacher’s 15-day FR planner',()=>{makePlan('fr',{days:16,hours:10,start:f.start,off:[],speed:f.speed,rounds:1,teacher:true});SCREEN.edit=false;setup=null;tab='today';render();panel.scrollTop=0});
 draw();return[$('h1','',edit?'Change your plan':'How many days do you have?'),$('p','soft',edit?'What you have finished stays finished. Only the rest is planned again.':'Enter the days and the plan is made for you: chapters in an order where each one builds on the last, then questions, revision and a mock test.'),
  $('div','form',fs('Subjects',chips([...SUBS.map(s=>[s.id,s.short]),['both','Both, half the time each']],v=>v==='both'?f.subs.length>1:f.subs.length===1&&f.subs[0]===v,v=>{const go2=async()=>{f.subs=v==='both'?SUBS.map(s=>s.id):[v];try{for(const s of f.subs)await need(s)}catch{f.subs=[cur()];toast('The subject did not load','Check the internet connection.');return render()}if(v!=='both'&&v!==cur()){save(u=>{u.sub=v});return render()}draw()};go2()})),$('div','two',lb('Number of days',days),lb('Or pick the last date',ex)),
   $('div','two',lb('Hours a day',inp('hours',{type:'number',min:.5,max:16,step:.5,inputMode:'decimal'})),lb('Start on',inp('start',{type:'date'}))),res),
  $('div','btns',go,T15,edit?btn('b','Keep the old plan',()=>{SCREEN.edit=false;setup=null;render()}):btn('b','Study without a plan',()=>{tab='all';render()})),
  $('h2','','Fit it to yourself'),$('div','form',fs('Days off',chips([1,2,3,4,5,6,0].map(d=>[d,WD[d]]),d=>f.off.includes(d),d=>{const a=f.off.includes(d)?f.off.filter(x=>x!==d):[...f.off,d];if(a.length<7)f.off=a})),
   fs('Video speed you watch at',chips([1,1.25,1.5,1.75,2].map(x=>[x,x+'×']),x=>x===f.speed,x=>{f.speed=x})),fs('How many times through',chips([[0,'Choose for me'],[1,'Once'],[2,'Twice'],[3,'Three times']],x=>x===f.rounds,x=>{f.rounds=x})))]},

plan(){const sub=cur(),w=where();if(!w||SCREEN.edit)return SCREEN.setup(!!w);const P=w.P,s=U.plan[sub].set,t=today();
 const o=[$('h1','',`${num(P.days.length,'day')} for ${sname(sub).name}`),$('p','soft',`${ds(P.days[0].date)} to ${ds(P.days.at(-1).date)}, ${hm(P.over?P.video/P.days.length:P.per)} a day at ${s.speed}×.`+(s.teacher?' The order and hours of the teacher’s own planner.':'')),
  $('div','btns',btn('b','Change the plan',()=>{setup=null;SCREEN.edit=true;render();panel.scrollTop=0}),btn('b','Share what is left over the days left',()=>spread(sub)),sure('Delete the plan','Delete it? Ticks stay.',()=>{save(u=>{delete u.plan[sub]});render()}))];
 if(P.left.length)o.push($('p','','Not in this plan, because the days are few: '+P.left.map(x=>x[0]).join('; ')+'.'));
 let r0='';for(const d of P.days){const r=d.parts[0]?.r;if(ROUND[r]&&r!==r0&&r!=='m'){r0=r;o.push($('h2','',ROUND[r]),r===1&&sub==='afm'?$('p','soft','The AFM teacher gives no day-wise planner. This order follows what the lectures say each chapter needs first; the hours are an estimate.'):r===1?$('p','soft','The order and the share of hours come from the teacher’s 15-day planner.'):null)}
  const a=ids(d),k=a.filter(i=>isDone(sub,i)).length,e=$('details',d.date===t?'now':'',$('summary','',$('span','no',String(d.n)),$('b','',[...new Set(d.parts.map(p=>p.n))].join(', ')||'Go on with yesterday’s part'),$('span','r',ds(d.date),$('br'),k===a.length&&a.length?'done':`${hm(d.h)}, ${k}/${a.length}`)));
  e.ontoggle=()=>{if(e.open&&e.children.length<2)e.append(page(sub,d));open1[sub+d.date]=e.open};if(open1[sub+d.date])e.open=true;o.push(e)}
 return o.filter(Boolean)},

all(){const sub=cur(),R=ROUTE[sub],I=INFO[sub],ok=i=>filter==='all'||(filter==='q')===I[i].q,o=[$('h1','','Play anything, without a plan')],l=U.last[sub];
 const every=Object.keys(I).filter(ok),rnd=()=>{const a=every.filter(i=>!isDone(sub,i));return(a.length?a:every)[Math.random()*(a.length||every.length)|0]};
 o.push($('p','soft','What you finish here also counts in your progress and in your plan.'),$('div','btns',l&&I[l]?at($('a','b p','▶ Continue: '+I[l].n.slice(0,60)),{href:link(sub,l,{free:true})}):null,btn('b','Play a random one',()=>{location.href=link(sub,rnd(),{free:true})}),btn('b','Chapters and search',()=>{if(HOME){location.hash='#'+sub;mini()}else location.href=BASE+'#'+sub})));
 const c=$('div','chips');for(const[v,t]of[['all','Everything'],['c','Concepts only'],['q','Questions only']]){const b=btn('',t,()=>{filter=v;render()});b.setAttribute('aria-pressed',filter===v);c.append(b)}o.push(c);
 const G=[{id:'start',n:'Start here: how to study this subject',c:R.start},...R.units,...R.extra.map(x=>({id:'x'+x.ch,n:'More on '+x.n,c:x.x.flat()}))];let h=0;
 for(const u of G){const a=u.c.filter(ok);if(!a.length)continue;if(u.id[0]==='x'&&!h++)o.push($('h2','','From the extra, exam and marathon lectures'));const k=a.filter(i=>isDone(sub,i)).length,n=a.find(i=>!isDone(sub,i))||a[0];
  const e=$('details','',$('summary','',$('span','no',k===a.length?'✓':Math.round(k/a.length*100)+'%'),$('b','',u.n),$('span','r',`${k}/${a.length}`)));e.ontoggle=()=>{if(e.open&&e.children.length<2)e.append($('div','btns',at($('a','b p',k&&k<a.length?'▶ Play next in this chapter':'▶ Play this chapter'),{href:link(sub,n,{free:true})}),btn('b s','Tick all',()=>{mark(sub,a,true);render()})),$('div','page',a.map(i=>row(sub,i,true))));open1[sub+'u'+u.id]=e.open};if(open1[sub+'u'+u.id])e.open=true;o.push(e)}
 return o},

timer(){const t=T(),o=[$('h1','',t?t.kind+(t.label?': '+t.label:''):'Timer for homework and practice')];
 if(t){const c=$('div','clock',clock(t.up?ran(t):left(t)));c.id='clk';at(c,{role:'timer'});o.push(c,$('p','soft',t.up?'Counting up':tRun(t)?'It goes on when you minimise the dashboard or change the page.':'Paused'),$('div','btns',btn('b p',tRun(t)?'Pause':'Go on',tPause),t.up?null:btn('b','5 more minutes',()=>tAdd(5)),btn('b g','Finish and count the time',()=>{const k=t.task,s=tEnd(true);if(k&&!isDone(t.sub,k))toast('Time counted: '+hm(s/3600),t.label,[['Tick it as done',()=>{mark(t.sub,k,true);render()}]])}),btn('b','Cancel',()=>tEnd(false))))}
 else{const f=SCREEN.tf??={kind:'Homework',min:45,label:'',unit:''};const mk=(a,on,set)=>{const c=$('div','chips');for(const[v,n]of a){const b=btn('',n,()=>{set(v);render()});b.setAttribute('aria-pressed',on(v));c.append(b)}return c};
  const m=at($('input','big'),{type:'number',min:1,max:600,value:f.min,inputMode:'numeric'});m.oninput=()=>f.min=+m.value;const n=at($('input'),{value:f.label,placeholder:'For example: Ind AS 16, questions 4 to 9',maxLength:80});n.oninput=()=>f.label=n.value;
  const s=$('select','',at($('option','','No chapter'),{value:''}),ROUTE[cur()].units.map(u=>at($('option','',u.n),{value:u.id})));s.value=f.unit;s.onchange=()=>f.unit=s.value;const name=()=>f.label||ROUTE[cur()].units.find(u=>u.id===f.unit)?.n||'';
  o.push($('div','form',$('fieldset','f',$('legend','','What for'),mk(KINDS.map(k=>[k,k]),k=>k===f.kind,k=>{f.kind=k;if(k==='Mock test')f.min=180})),$('div','two',$('label','f',$('span','','Minutes'),m),$('fieldset','f',$('legend','','Quick choice'),mk([25,45,60,90,180].map(x=>[x,x<120?x+' min':x/60+' hours']),x=>x===+f.min,x=>{f.min=x}))),$('div','two',$('label','f',$('span','','Name (optional)'),n),$('label','f',$('span','','Count the time for'),s))),
   $('div','btns',btn('b p','Start the timer',()=>{if(f.min>0&&f.min<=600)tStart({...f,label:name()})}),btn('b','Stopwatch, count up',()=>tStart({...f,label:name(),up:true})),btn('b','10 minute break',()=>tStart({kind:'Break',min:10}))),$('p','soft','A sound and a notification tell you when the time is up. The time is added to your progress.'))
  if(canTell()&&Notification.permission==='default')o.push($('div','btns',btn('b','Turn on notifications',allow)))}
 const l=U.log[today()];if(l)o.push($('p','',`Today: ${hm(l.v/3600)} of lectures and ${hm(l.p/3600)} of own work.`));return o},

remind(){const o=[$('h1','','Reminders for classes and study')],p=canTell()?Notification.permission:'none';
 o.push(p==='granted'?$('p','','Notifications are on in this browser.'):p==='denied'?$('p','warn','This browser blocks notifications for the site. Open the lock icon next to the address, choose Notifications, then Allow.'):p==='none'?$('p','warn','This browser cannot show notifications here. On an iPhone, use the calendar button below.'):$('div','btns',btn('b p','Turn on notifications',allow)));
 o.push($('p','soft','A web page can remind you only while it is open, even in the background. Use the calendar button for reminders that also come when everything is closed.'));
 const edit=(r,isNew)=>{const f={...r,days:[...r.days]},bx=$('div','res'),dr=()=>{const c=$('div','chips');for(const d of[1,2,3,4,5,6,0]){const b=btn('',WD[d],()=>{f.days=f.days.includes(d)?f.days.filter(x=>x!==d):[...f.days,d];dr()});b.setAttribute('aria-pressed',f.days.includes(d));c.append(b)}
   const n=at($('input'),{value:f.name,maxLength:80,placeholder:f.kind==='class'?'For example: Audit class':'For example: Morning study'});n.oninput=()=>f.name=n.value;const t=at($('input'),{type:'time',value:f.time});t.oninput=()=>f.time=t.value;const b=$('select','',[0,5,10,15,30,60].map(x=>at($('option','',x?x+' min before':'At the time'),{value:x})));b.value=f.before;b.onchange=()=>f.before=+b.value;
   bx.replaceChildren($('div','form',$('label','f',$('span','',f.kind==='class'?'Name of the class':'Name'),n),$('div','two',$('label','f',$('span','','Time'),t),$('label','f',$('span','','Remind me'),b)),$('fieldset','f',$('legend','','Days'),c)),$('div','btns',btn('b p','Save reminder',()=>{if(!/^\d\d:\d\d$/.test(f.time)||!f.days.length)return toast('Not saved yet','Choose a time and at least one day.');save(u=>{const i=u.rem.findIndex(x=>x.id===f.id);i<0?u.rem.push(f):u.rem[i]=f;delete u.fired[f.id+today()]});SCREEN.re=null;if(canTell()&&Notification.permission==='default')allow();render()}),btn('b','Cancel',()=>{SCREEN.re=null;render()}),isNew?null:btn('b','Delete',()=>{save(u=>{u.rem=u.rem.filter(x=>x.id!==f.id)});SCREEN.re=null;render()})))};dr();return bx};
 const add=k=>()=>{SCREEN.re={id:'r'+Date.now().toString(36),kind:k,name:'',time:k==='class'?'18:00':'07:00',days:k==='class'?[1,2,3,4,5]:[0,1,2,3,4,5,6].filter(d=>!(U.plan[cur()]?.set.off||[]).includes(d)),before:k==='class'?15:0,on:true,fresh:1};render()};
 o.push($('div','btns',btn('b','Add a class',add('class')),btn('b','Add a study time',add('study'))));if(SCREEN.re?.fresh){const{fresh,...r}=SCREEN.re;o.push(edit(r,true))}
 const pg=$('div','page');for(const r of[...U.rem].sort((a,b)=>a.time.localeCompare(b.time))){if(SCREEN.re?.id===r.id&&!SCREEN.re.fresh){pg.append(edit(r));continue}const b=btn('tick',$('i'),()=>{save(u=>{const x=u.rem.find(x=>x.id===r.id);x.on=!x.on});render()},{role:'checkbox'});b.setAttribute('aria-checked',r.on);b.setAttribute('aria-label','Reminder on: '+(r.name||r.kind));
  pg.append($('div','it',b,$('span','t',`${r.time} ${r.name||(r.kind==='class'?'Class':'Study')}`,$('small','',`${r.kind==='class'?'Class':'Study'}, ${r.days.length===7?'every day':[1,2,3,4,5,6,0].filter(d=>r.days.includes(d)).map(d=>WD[d]).join(' ')}, ${r.before?r.before+' min before':'at the time'}`)),btn('b s','Change',()=>{SCREEN.re={id:r.id};render()})))}if(pg.children.length)o.push(pg);
 const nb=at($('input'),{type:'checkbox',checked:U.opt.nudgeOn});nb.onchange=()=>{save(u=>{u.opt.nudgeOn=nb.checked});if(nb.checked)allow();render()};const nt=at($('input'),{type:'time',value:U.opt.nudge});nt.style.width='auto';nt.setAttribute('aria-label','Time of the evening reminder');nt.onchange=()=>{if(nt.value)save(u=>{u.opt.nudge=nt.value})};
 o.push($('h2','','In the evening'),$('div','btns',$('label','c',nb,'Remind me if today’s part is not finished by'),nt));
 const st=U.rem.find(r=>r.kind==='study'&&r.on)?.time||'07:00';o.push($('h2','','In your phone or computer calendar'),$('p','','This saves a file. Open it, and your calendar app adds the events with an alarm. They work without this page.'),$('div','btns',btn('b','Add my reminders to the calendar',()=>file('study-reminders.ics',ics(remEvents()),'text/calendar'),{disabled:!remEvents().length}),plan()?btn('b',`Add my ${sname(cur()).short} plan, daily at ${st}`,()=>file(cur()+'-plan.ics',ics(planEvents(cur(),st)),'text/calendar')):null),
  $('div','btns',btn('b s','Send a test reminder',async()=>{await allow();tell('Test reminder','Reminders reach you in this browser.','test')})));return o},

progress(){const sub=cur(),R=ROUTE[sub],I=INFO[sub],a=Object.keys(I),k=a.filter(i=>isDone(sub,i)),o=[],q=a.filter(i=>I[i].q),qd=q.filter(i=>isDone(sub,i)).length;
 o.push($('h1','',`${Math.round(k.length/a.length*100)}% of ${sname(sub).name}`),$('p','soft',`${k.length-qd} of ${a.length-q.length} concepts and ${qd} of ${q.length} questions done.`));const m=$('div','meter',$('i'));m.firstChild.style.width=k.length/a.length*100+'%';o.push(m);
 const D7=Array.from({length:7},(_,i)=>StudyPlan.plus(today(),i-6)),mx=Math.max(3600,...D7.map(d=>(U.log[d]?.v||0)+(U.log[d]?.p||0))),wk=$('div','week');for(const d of D7){const l=U.log[d]||{v:0,p:0},v=$('i'),p=$('i');v.style.height=l.v/mx*100+'px';p.style.height=l.p/mx*100+'px';wk.append($('div','',l.v+l.p>=60?hm((l.v+l.p)/3600).replace(' min','m').replace(' h','h'):'',p,v,ds(d,{weekday:'short'})))}
 o.push($('h2','','The last seven days'),wk,$('p','soft','Dark is lectures, red is your own work with the timer.'),$('h2','','Chapters'));
 const pg=$('div','page');for(const u of R.units){if(!u.c.length)continue;const n=u.c.filter(i=>isDone(sub,i)).length,ac=(U.act[sub]||{})[u.id];const mm=$('div','meter',$('i'));mm.style.margin='4px 0 6px';mm.firstChild.style.width=n/u.c.length*100+'%';pg.append($('div','it',$('span','soft','  '+Math.round(n/u.c.length*100)+'%'),$('span','t',u.n,mm,$('small','',`${n} of ${u.c.length} clips, planned ${hm(u.h)}`+(ac?`, your time ${hm((ac.v+ac.p)/3600)}`:''))),$('span')))}o.push(pg);
 const st=Object.keys(U.star[sub]||{}).filter(i=>I[i]);o.push($('h2','','Starred for revision'),st.length?$('div','page',st.map(i=>row(sub,i,true))):$('p','soft','Press the star next to a clip to keep it here.'));
 o.push($('h2','','Start again'),$('div','btns',sure(`Clear all ${sname(sub).short} ticks`,'Clear them? This cannot be undone.',()=>{save(u=>{u.done[sub]={};u.skip[sub]={};u.act[sub]={};if(u.plan[sub])u.plan[sub].frac={}});render()})));return o},

people(){const o=[$('h1','',S.users.length?'Who is studying?':'Welcome. Who is studying?')],n=at($('input'),{maxLength:30,placeholder:'Your name',autocomplete:'off'});n.setAttribute('aria-label','Name');
 const add=()=>{const v=n.value.trim();if(!v)return n.focus();const id=Date.now().toString(36),first=!S.users.length;if(!first)save(u=>{u.prefs=prefsOut()});people(s=>{s.users.push({id,n:v,c:COL[s.users.length%COL.length]});s.cur=id});const b=blank();if(clip){b.sub=clip.sub;b.last[clip.sub]=clip.id}b.prefs=first?prefsOut():{};put('dash-'+id,b);read();if(!first){for(const k of PREF)localStorage.removeItem(k);if(!HOME)return location.reload()}SCREEN.edit=false;setup=null;tab='today';start()};n.onkeydown=e=>{if(e.key==='Enter')add()};
 if(!S.users.length)return[...o,$('p','','Each person gets an own plan, progress, timer, reminders and settings. Everything stays in this browser.'),$('div','form',n),$('div','btns',btn('b p','Start',add))];
 const pg=$('div','page');for(const u of S.users){const f=$('span','face',u.n[0].toUpperCase());f.style.background=u.c;f.style.color='#fff';f.style.margin='0 auto';const me=u.id===S.cur;pg.append($('div','it',f,$('span','t',u.n,$('small','',me?'Studying now':'')),$('span','btns',me?btn('b s','Rename',()=>{SCREEN.ren=!SCREEN.ren;render()}):btn('b s p','Switch to '+u.n.split(' ')[0],()=>switchTo(u.id)))));
  if(me&&SCREEN.ren){const r=at($('input'),{value:u.n,maxLength:30});r.setAttribute('aria-label','New name');pg.append($('div','head',r,$('div','btns',btn('b s p','Save name',()=>{const v=r.value.trim();if(v)people(s=>{s.users.find(x=>x.id===u.id).n=v});SCREEN.ren=false;read();render()}),S.users.length>1?sure('Delete this person','Delete the plan and progress too?',()=>{const id=u.id;people(s=>{s.users=s.users.filter(x=>x.id!==id);s.cur=s.users[0].id});localStorage.removeItem('dash-'+id);SCREEN.ren=false;read();start()}):null)))}}
 o.push(pg,$('h2','','Add a person'),$('div','form',n),$('div','btns',btn('b','Add',add)));
 const c=at($('input'),{type:'checkbox',checked:U.opt.auto!==false});c.onchange=()=>{save(u=>{u.opt.auto=c.checked});steer()};o.push($('h2','','Settings for '+S.users.find(x=>x.id===S.cur).n),$('label','c',c,'Play the next clip by itself when one ends'),$('p','soft','Speed, quality, text and voice language are chosen in the player and are also kept for each person.'));
 const fi=at($('input'),{type:'file',accept:'.json,application/json'});fi.hidden=true;fi.onchange=async()=>{try{const j=JSON.parse(await fi.files[0].text());if(j.kind!=='study-dashboard'||typeof j.name!=='string'||!j.data||typeof j.data.done!=='object')throw 0;const id=Date.now().toString(36);people(s=>{s.users.push({id,n:j.name.slice(0,30)||'Student',c:COL[s.users.length%COL.length]})});put('dash-'+id,{...blank(),...j.data});read();render();toast('Progress loaded',j.name+' is added as a person here.',[['Switch now',()=>switchTo(id)]])}catch{toast('This file cannot be used','Choose a file saved with Save my progress.')}};
 o.push($('h2','','Another phone or computer'),$('p','','Progress is kept in this browser. To take it along, save it here and load the file on the other device.'),$('div','btns',btn('b','Save my progress',()=>{save(u=>{u.prefs=prefsOut()});file('study-progress.json',JSON.stringify({kind:'study-dashboard',name:S.users.find(x=>x.id===S.cur).n,data:U}),'application/json')}),btn('b','Load progress',()=>fi.click()),fi));return o}};
const open1={};
function sure(t,ask,f){const b=btn('b',t,()=>{if(b.dataset.ok)return f();b.dataset.ok=1;b.textContent=ask+' Press again';setTimeout(()=>{delete b.dataset.ok;b.textContent=t},5000)});return b}

const TABS=[['today','Today'],['plan','Plan'],['all','All clips'],['timer','Timer'],['remind','Reminders'],['progress','Progress']];
function render(){paintDot();if(panel.hidden)return;const sub=cur(),me=S.users.find(x=>x.id===S.cur),y=panel.scrollTop,foc=root.activeElement?.dataset?.f;box.style.setProperty('--book',me&&SUBS&&sname(sub)?.color||'#12305c');
 const h=$('header','cloth'),pick=t=>()=>{tab=t;toasts.querySelectorAll('[data-brief]').forEach(e=>e.remove());SCREEN.edit=false;setup=null;SCREEN.re=null;render();panel.scrollTop=0};
 if(!me)tab='people';const f=$('span','face',me?me.n[0].toUpperCase():'');
 h.append($('div','wrap',$('div','bar',me?at(btn('who',f,pick('people')),{title:'People and settings'}):null,me&&SUBS?$('div','subs',SUBS.map(s=>{const b=btn('',s.short,()=>{save(u=>{u.sub=s.id});setup=null;start()});b.setAttribute('aria-pressed',s.id===sub);return b})):null,btn('','Minimise',mini)),
  me?at($('div','tabs',TABS.map(([k,n])=>{const b=btn('',n,pick(k),{role:'tab'});b.setAttribute('aria-selected',k===tab);b.dataset.f='tab'+k;return b})),{role:'tablist'}):$('div','','\u00a0')));if(me)h.querySelector('.who').append($('b','',me.n));
 const m=$('main','wrap');if(me&&!INFO[sub])m.append($('p','',bad||'Loading…'),bad?btn('b','Try again',start):'');else m.append(...SCREEN[tab]().filter(Boolean));m.append($('div','end'));
 panel.replaceChildren(h,m);panel.scrollTop=y;if(foc)root.querySelector(`[data-f="${CSS.escape(foc)}"]`)?.focus({preventScroll:true});
 // a pressed button is drawn anew: keep the keyboard in the dashboard, not in the player behind it
 if(!root.activeElement)panel.focus({preventScroll:true})}
async function start(){bad='';render();try{await need(cur());if(U.plan[cur()]||true)render();tDone();due();steer()}catch{bad='The subject did not load. Check the internet connection.';render()}}
document.body.append(host);
setInterval(()=>{const t=T();if(t){tDone();const c=root.getElementById('clk');if(c&&T())c.textContent=clock(T().up?ran(T()):left(T()));paintDot()}},1000);setInterval(due,20000);let day0='';setInterval(()=>{if(day0&&day0!==today())render();day0=today()},30000);
addEventListener('storage',e=>{if(e.key==='dash'||e.key==='dash-'+S.cur){read();if(!root.activeElement||!/INPUT|TEXTAREA|SELECT/.test(root.activeElement.tagName))render()}});
if(canTell()&&Notification.permission==='granted'&&'serviceWorker'in navigator)navigator.serviceWorker.register(BASE+'sw.js').catch(()=>{});
(async()=>{let m=HOME?'0':'1';if(HOME)try{m=sessionStorage.getItem('dash-min')||(location.hash.length>1?'1':'0')}catch{}
 try{if(!window.StudyPlan)await script('plan.js');if(!SUBS){await script('data/subjects.js');SUBS=SUBJECTS}}catch{return}
 if(m==='0')open_();else{panel.hidden=true;dot.hidden=false;paintDot()}if(S.cur||m==='0')await start();if(window.clipNow)nowOn()})();
})();
