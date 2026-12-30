// StudyAlarm.list(o): when to call and when to remind, for the coming days. No page code here, so it can be tested alone.
//   o  {now, days:[YYYY-MM-DD with open work], from:'09:00', to:'21:30', calls:[{time,days:[0-6]}] more study times, classes:[{time,days,before}],
//       last: when the person last studied, snz: call again at, seed}      all moments in milliseconds
//   -> [{t, k}]  k: call = rings, note = a reminder, class = a class starts
// A call that is not answered comes again after 3, 8 and 15 minutes. Studying stops them: no call for 20 minutes and no reminder for 40 minutes after the last study.
// Reminders come at moments nobody can guess (50 to 110 minutes apart, the same on every device); every third one is a call.
var StudyAlarm=(()=>{
const M=6e4,AGAIN=[0,3,8,15],CLASS=120*M,QUIET=20*M,REST=40*M;
const day=s=>{const[y,m,d]=s.split('-').map(Number);return[y,m-1,d]},at=(s,time,plus=0)=>{const[y,m,d]=day(s),[h,i]=time.split(':').map(Number);return new Date(y,m,d+plus,h,i).getTime()},wd=s=>new Date(...day(s),12).getDay();
// a small fixed random row per person and day
const dice=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}};
function list(o){const out=[],last=o.last||0,all=[...new Set([...o.days,...(o.allDays||[])])].sort();
 for(const s of all){const w=wd(s),cl=(o.classes||[]).filter(c=>c.days.includes(w)).map(c=>({t:at(s,c.time),before:(c.before||0)*M})),busy=t=>cl.some(c=>t>=c.t-10*M&&t<c.t+CLASS);
  for(const c of cl)out.push({t:c.t-c.before,k:'class'});if(!o.days.includes(s))continue;
  const a=at(s,o.from),z=o.to>o.from?at(s,o.to):at(s,o.to,1),calls=[a,...(o.calls||[]).filter(c=>c.days.includes(w)).map(c=>at(s,c.time))];
  for(const c of new Set(calls))for(const g of AGAIN){const t=c+g*M;if(t>last+QUIET&&!busy(t))out.push({t,k:'call'})}
  const r=dice(o.seed+s);let t=a+(35+r()*40)*M,n=0;while(t<z){const x=Math.round(t/M)*M;n++;if(!busy(x)&&!calls.some(c=>x>c-20*M&&x<c+30*M)&&x>last+REST){out.push({t:x,k:n%3?'note':'call'});if(n%3===0)out.push({t:x+3*M,k:'call'})}t+=(50+r()*60)*M}}
 if(o.snz)for(const g of[0,3])out.push({t:o.snz+g*M,k:'call'});
 const seen=new Set();return out.filter(e=>e.t>o.now&&!seen.has(e.t)&&seen.add(e.t)).sort((x,y)=>x.t-y.t)}
return{list}})();
if(typeof module!=='undefined')module.exports=StudyAlarm;
