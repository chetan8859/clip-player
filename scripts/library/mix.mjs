// node mix.mjs: decides once and for all after which concept each question comes, and writes that order into site/data/plan-<id>.js.
// Run it after build_plan.py. Running it twice changes nothing. Rules:
//  1 a question never comes before a concept of its chapter that it needs (the list of needed concepts comes from the lecture data)
//  2 at most GAP concepts in a row while a question is waiting; waiting questions are spread over what is left, first come first served
//  3 a chapter that has questions ends with one
import fs from'node:fs';const GAP=3,S=new URL('./site/data/',import.meta.url);
for(const id of['afm','fr']){let D,R;globalThis.addSubject=d=>D=d;globalThis.addPlan=d=>R=d;for(const f of[id+'.js','plan-'+id+'.js'])(0,eval)(fs.readFileSync(new URL(f,S),'utf8'));
 const I={},at={};for(const c of D.ch)for(const a of[c.t,c.m])for(const[,xs]of a)for(const x of xs){I[x[0]]=x;if(!x[0].includes('-Q'))at[[D.v[x[1]],x[2],x[3]].join()]=x[0]}
 const need=q=>(I[q][5]||'').split('|').filter(Boolean).map(c=>at[c.split(',').slice(1,4).join()]).filter(Boolean),old=R.lecture||{};let moved=0;
 for(const u of R.units){const src=old[u.id]||u.c;old[u.id]=src;const con=src.filter(i=>!i.includes('-Q')),seen=new Set,out=[];let wait=src.filter(i=>i.includes('-Q')),run=0;
  // where the teacher explains a question matters too: it does not come before the concept that stood in front of it in the lecture
  const before=Object.fromEntries(wait.map(q=>[q,src.slice(0,src.indexOf(q)).filter(i=>!i.includes('-Q')).length]));
  const ready=k=>wait.filter(q=>before[q]<=k+1&&need(q).every(c=>!con.includes(c)||seen.has(c)));
  if(!con.length)out.push(...wait);else con.forEach((c,k)=>{out.push(c);seen.add(c);run++;const r=ready(k),left=con.length-1-k;if(!left){out.push(...wait);wait=[];return}
   if(!r.length||(run<GAP&&r.length<=Math.ceil(left/GAP)))return;const n=Math.max(1,Math.ceil(r.length/(Math.floor(left/GAP)+1)));for(const q of r.slice(0,n)){out.push(q);wait.splice(wait.indexOf(q),1)}run=0});
  if(out.length!==src.length||new Set(out).size!==src.length)throw Error(u.id);moved+=out.filter((x,i)=>x!==src[i]).length;u.c=out}
 R.lecture=old;fs.writeFileSync(new URL('plan-'+id+'.js',S),'addPlan('+JSON.stringify(R)+');\n');
 let bad=0,runs=[0,0,0,0],qr=0,long=0;for(const u of R.units){let r=0,q=0;u.c.forEach((c,k)=>{if(c.includes('-Q')){for(const n of need(c))if(u.c.indexOf(n)>k)bad++;runs[r?r<=3?1:r<=5?2:3:0]++;r=0;q++;long=Math.max(long,q)}else{r++;q=0}})}
 console.log(id,'places changed',moved,'| question before a needed concept',bad,'| concepts before a question 0/1-3/4-5/more',runs.join('/'),'| most questions in a row',long,'| chapters that end in a concept',R.units.filter(u=>u.c.length&&!u.c.at(-1).includes('-Q')).length)}
