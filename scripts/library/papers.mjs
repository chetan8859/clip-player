// Bring papers live: reads the PDFs in a folder, understands their names, and puts them on the study site.
//   node papers.mjs [folder] [--dry]        --dry only says what would happen
// Names (any order, spaces, dashes or underscores):  subject AFM or FR  +  one of
//   RTP <month> <year>                     AFM RTP Nov 2026.pdf
//   MTP <1 or 2> <month> <year>            FR MTP 2 May 2026.pdf          (no number = series 1)
//   Test <chapter> [test 2] [45 min] [25 marks]     FR Test Ind AS 16.pdf     AFM Test Forex 60 min 30 marks.pdf
// Add the word Answers for the answer file. Only the new scheme (May 2024 and later) is accepted.
// links.txt in the folder:     AFM RTP Nov 2026 = https://...        uses a web page or PDF elsewhere, nothing is copied
// chapters.txt in the folder:  AFM RTP Nov 2026 | Forex = Q3, Q7     shows these questions in the test of that chapter
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{spawnSync}from'node:child_process';import{fileURLToPath}from'node:url';import vm from 'node:vm';
const H=path.dirname(fileURLToPath(import.meta.url)),A=process.argv.slice(2),dry=A.includes('--dry'),opt=k=>{const i=A.indexOf(k);return i<0?null:A.splice(i,2)[1]};
const SITE=opt('--site')||path.join(H,'site'),DIR=A.find(x=>!x.startsWith('--'))||path.join(H,'papers to add'),LIVE='https://chetan8859.github.io/clip-player/library/',FIRST='2024-05',MAX=24.5e6;
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],say=(...a)=>console.log(...a);
const load=(f,n)=>{let v=null;const w={};vm.runInNewContext(fs.readFileSync(f,'utf8'),{window:w,addPlan:d=>v=d});return n?w[n]:v};
const R={afm:load(path.join(SITE,'data/plan-afm.js')),fr:load(path.join(SITE,'data/plan-fr.js'))},PF=path.join(SITE,'data/papers.js'),P=load(PF,'PAPERS');
const norm=s=>s.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
const STOP=new Set(['and','the','of','in','to','as','for','with','from','a','ind','chapter','test','paper','question','questions','answers','answer','afm','fr']);
function chapter(sub,text){const t=norm(text),W=t.split(' '),U=R[sub].units.filter(u=>!['big','pool'].includes(u.id));
 if(sub==='fr'){const m=/(?:ind as|indas|as)\s*(\d+)/.exec(t);if(m){const u=U.find(u=>u.id==='a'+m[1])||(['32','107','109'].includes(m[1])?U.find(u=>u.id==='fi'):null);return u?[u]:[]}}
 const id=U.filter(u=>W.includes(u.id));if(id.length===1)return id;
 const sc=U.map(u=>{const k=norm(u.n).split(' ').filter(w=>!STOP.has(w)&&!/^\d+$/.test(w)),hit=k.filter(w=>W.some(x=>x===w||x.length>3&&(w.startsWith(x)||x.startsWith(w))));return[hit.length,u,hit.length===k.length]}).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]);
 // the same words in several chapters: only a full name decides, otherwise the owner is asked
 const top=sc.filter(x=>x[0]===sc[0][0]),full=top.filter(x=>x[2]);return(full.length===1?full:top).map(x=>x[1])}
export function understand(name){let t=' '+norm(name.replace(/\.pdf$/i,''))+' ';const sub=/ afm /.test(t)?'afm':/ fr /.test(t)?'fr':null;if(!sub)return{no:'the subject is missing: write AFM or FR in the name'};
 // a file with questions and answers together is the question file; the words are then dropped
 const both=/ (?:with|and|plus) (?:suggested )?(?:answers?|ans|solutions?) | (?:questions?|q) (?:and )?(?:a|answers?|ans|solutions?) /.test(t),w=!both&&/ (answers?|ans|solutions?|suggested) /.test(t)?'a':'q',type=/ rtp /.test(t)?'rtp':/ mtp /.test(t)?'mtp':/ test /.test(t)?'test':null;if(!type)return{no:'write RTP, MTP or Test in the name'};
 if(type==='test'){const min=+(/ (\d+) ?min(?:ute)?s? /.exec(t)||[])[1]||0,marks=+(/ (\d+) ?marks? /.exec(t)||[])[1]||0;t=t.replace(/ \d+ ?min(?:ute)?s? /,' ').replace(/ \d+ ?marks? /,' ');const no=+(/ test (\d)(?! ?(?:min|marks)) /.exec(t)||[])[1]||1;t=t.replace(/ test \d /,' ').replace(/ test /g,' ');const c=chapter(sub,t),nums=t.replace(/ ind ?as | as /g,' ').trim().split(' ').filter(x=>/^\d+$/.test(x)&&!(c.length===1&&(c[0].id==='a'+x||c[0].id==='fi'&&['32','107','109'].includes(x))));if(c.length===1&&nums.length)return{no:'this number is not clear: '+nums.join(', ')};
  if(!c.length)return{no:'no chapter of '+sub.toUpperCase()+' has this name'};if(c.length>1)return{no:'more than one chapter fits: '+c.map(u=>u.n).join(' / ')};if(no<1||no>5)return{no:'test numbers go from 1 to 5'};if(min&&(min<5||min>300))return{no:'the time must be 5 to 300 minutes'};
  return{sub,w,key:'test-'+c[0].id+(no>1?'-'+no:''),min,marks,name:`${sub.toUpperCase()} chapter test${no>1?' '+no:''}: ${c[0].n}`}}
 const m=new RegExp(' ('+MON.join('|')+')[a-z]* ?(?:20)?(\\d\\d) ').exec(t);if(!m)return{no:'the month and year are missing, for example May 2026'};const s=`20${m[2]}-${String(MON.indexOf(m[1])+1).padStart(2,'0')}`;
 if(s<FIRST)return{no:'this is from the old scheme (before May 2024), so it is not added'};if(+m[2]>new Date().getFullYear()%100+2)return{no:'check the year'};
 // what is left of the name may hold one number at most: the MTP series. Anything else is refused, never guessed
 const own=sub==='fr'?'1':'2',L=t.replace(m[0],' ').replace(/ paper (\d) /,(x,d)=>d===own?' ':` paper${d} `).trim().split(' ').map(x=>({i:'1',ii:'2',iii:'3',first:'1',second:'2',third:'3','1st':'1','2nd':'2','3rd':'3',s1:'1',s2:'2',mtp1:'1',mtp2:'2'})[x]||x).filter(x=>/\d/.test(x));let n='';
 if(type==='rtp'&&L.length)return{no:'this number is not clear: '+L.join(', ')};
 if(type==='mtp'){if(L.length>1||(L[0]&&!/^[12]$/.test(L[0])))return{no:'the MTP series must be 1 or 2, written like: MTP 2 May 2026'};n=(L[0]||'1')+'-'}
 return{sub,w,key:`${type}-${n}${s}`,s,name:`${sub.toUpperCase()} ${type.toUpperCase()}${n?' series '+n[0]:''} ${m[1][0].toUpperCase()+m[1].slice(1)} 20${m[2]}`}}
function main(){
 if(!fs.existsSync(DIR)){say('The folder does not exist: '+DIR);return 1}
 const files=fs.readdirSync(DIR).filter(f=>fs.statSync(path.join(DIR,f)).isFile()),F=structuredClone(P.files),up=[],bad=[],seen={};let news=0;const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
 const put=(u,v)=>{const k=u.sub+'/'+u.key,e=F[k]??={};if(e[u.w]!==v||(u.min&&e.min!==u.min)||(u.marks&&e.marks!==u.marks))news++;e[u.w]=v;if(u.min)e.min=u.min;if(u.marks)e.marks=u.marks;if(u.s&&!P.sessions.includes(u.s)){P.sessions.push(u.s);P.sessions.sort()}};
 for(const f of files){if(/^(links|chapters)\.txt$/i.test(f)||/\.(cmd|txt|ini)$/i.test(f))continue;if(!/\.pdf$/i.test(f)){bad.push([f,'only PDF files']);continue}
  const u=understand(f);if(u.no){bad.push([f,u.no]);continue}const b=fs.readFileSync(path.join(DIR,f));if(b.subarray(0,1024).indexOf('%PDF-')<0){bad.push([f,'this is not a real PDF']);continue}if(b.length>MAX){bad.push([f,`too large (${Math.round(b.length/1e6)} MB, the limit is 24 MB)`]);continue}
  const id=u.sub+'/'+u.key+'/'+u.w;if(seen[id]){bad.push([f,'the same paper as '+seen[id]]);continue}seen[id]=f;const rel=`papers/${u.sub}/${u.key}-${u.w}.pdf`,to=path.join(SITE,rel),same=fs.existsSync(to)&&sha(fs.readFileSync(to))===sha(b);
  say((same?'  already there  ':'  new            ')+f+'  ->  '+u.name+(u.w==='a'?', answers':'')+(u.min?`, ${u.min} min`:''));if(!same)up.push([u.sub,to,b]);put(u,rel)}
 const lines=n=>{const x=files.find(f=>f.toLowerCase()===n);return x?fs.readFileSync(path.join(DIR,x),'utf8').replace(/^\ufeff/,'').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#')):[]};
 for(const l of lines('links.txt')){const i=l.indexOf('='),url=l.slice(i+1).trim();const u=i<0?{no:'write name = https://...'}:understand(l.slice(0,i));if(u.no||!/^https:\/\/\S+$/.test(url)){bad.push([l,u.no||'the address must start with https://']);continue}say('  link           '+u.name+'  ->  '+url);put(u,url)}
 for(const l of lines('chapters.txt')){const m=/^([^|]+)\|([^=]+)=(.+)$/.exec(l),u=m?understand(m[1]):{no:'write paper | chapter = Q3, Q7'};const c=u.no?[]:chapter(u.sub,m[2]);if(u.no||c.length!==1){bad.push([l,u.no||(c.length?'more than one chapter fits':'no chapter has this name')]);continue}const e=F[u.sub+'/'+u.key]??={};e.ch??={};if(e.ch[c[0].id]!==m[3].trim()){e.ch[c[0].id]=m[3].trim();news++}say('  questions      '+u.name+', '+c[0].n+': '+m[3].trim())}
 if(bad.length){say('\nNot added:');for(const[f,w]of bad)say('  '+f+'\n      '+w)}
 if(!up.length&&!news){say('\nNothing new to bring live.');return 3}
 if(dry){say(`\nTest run: ${up.length} files and ${news} entries would go live. Nothing was changed.`);return 0}
 // the copy in the site folder is made only after GitHub has the file, so a run that failed or was closed starts clean the next time
 const BOX=path.join(SITE,'..','papers-outbox'),keep=([,to,b])=>{fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,b)};fs.rmSync(BOX,{recursive:true,force:true});if(A.includes('--no-upload'))up.forEach(keep);
 const head='// Files for chapter tests, RTPs and MTPs. Written by papers.mjs; a new attempt or file is added there, not here.\n',text=head+'window.PAPERS='+JSON.stringify({sessions:P.sessions,files:F})+'\n';
 if(A.includes('--no-upload')){fs.writeFileSync(PF,text);say('\nWritten in the folder, not uploaded.');return 0}
 const send=(d,L)=>{const r=spawnSync(process.execPath,[path.join(H,'ghup2.mjs'),'clip-player',d,...L],{encoding:'utf8',timeout:480000});const o=(r.stdout||'')+(r.stderr||'');say('  '+(o.trim().split('\n').pop()||'no answer'));return o.trim().startsWith('OK')};
 say('\nUploading…');
 // the PDFs first, the list last: the site never points to a file that is not there
 for(const s of['afm','fr']){let L=up.filter(x=>x[0]===s);while(L.length){let n=0,z=0;while(n<L.length&&(n===0||z+L[n][2].length<=38e6))z+=L[n++][2].length;const part=L.slice(0,n),out=part.map(x=>{const f=path.join(BOX,s,path.basename(x[1]));fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,x[2]);return f});
   const ok=send('library/papers/'+s,out);fs.rmSync(BOX,{recursive:true,force:true});if(!ok){say('\nNOT live. Open the desktop shortcut "Chrome (Claude)", check that GitHub is signed in, and run this again.');return 1}part.forEach(keep);L=L.slice(n)}}
 const old=fs.readFileSync(PF,'utf8');fs.writeFileSync(PF,text);if(!send('library/data',[PF])){fs.writeFileSync(PF,old);say('\nNOT live yet: the list was not uploaded. Run this again.');return 1}
 return wait(text)}
async function wait(text){say('Waiting for the site, usually 2 to 5 minutes…');for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,15000));try{const r=await fetch(LIVE+'data/papers.js?x='+Date.now());if((await r.text()).trim()===text.trim()){say('\nLIVE. Refresh the study page after about 10 minutes, then make or refresh your plan.');return 0}}catch{}}say('\nUploaded, but the site has not shown it yet. Look again in a few minutes.');return 0}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{process.exitCode=await main()}catch(e){say('\nStopped: '+(e.code==='EPERM'||e.code==='EBUSY'?'a file is open in another program. Close it and run this again.':e.message));process.exitCode=1}}
