// node fromlink.mjs <link of a YouTube playlist or of one video> <titles.tsv> : writes one line per lecture, video ID, a tab, title.
// Uses the Chrome window with remote debugging on port 9222, muted. It never overwrites an existing list.
import fs from 'node:fs';const [link,file]=process.argv.slice(2),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let u;try{u=new URL(link)}catch{}const list=u?.searchParams.get('list'),one=u&&(u.searchParams.get('v')||(u.hostname==='youtu.be'?u.pathname.slice(1):''));
if(!file||!(list||one)){console.log('Use: node fromlink.mjs <playlist or video link> <titles.tsv>');process.exit(1)}
if(fs.existsSync(file)){console.log(file+' is already there. Rename it first if you want a new list.');process.exit(1)}
const t=await(await fetch('http://127.0.0.1:9222/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(t.webSocketDebuggerUrl);let id=0;const w=new Map();ws.onmessage=m=>{const d=JSON.parse(m.data);w.get(d.id)?.(d)};await new Promise(r=>ws.onopen=r);
const send=(method,params={})=>new Promise(r=>{const i=++id;w.set(i,r);ws.send(JSON.stringify({id:i,method,params}))}),ev=async e=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"setInterval(()=>document.querySelectorAll('video,audio').forEach(v=>v.muted=true),50)"});
let rows=[];
if(list){await send('Page.navigate',{url:'https://www.youtube.com/playlist?list='+encodeURIComponent(list)+'&hl=en'});await sleep(4000);
 // a long playlist loads in parts while the page is scrolled: go on until nothing new has come for a while
 // the thumbnail and the title are both links to the video; the thumbnail's text is only its length and "Watched"
 const read="(()=>{const m=new Map;for(const a of document.querySelectorAll('a[href*=\"/watch?v=\"][href*=\"index=\"]')){const v=new URL(a.href).searchParams.get('v'),pic=a.querySelector('img,yt-image,ytd-thumbnail,yt-thumbnail-view-model')||a.id==='thumbnail',n=pic?'':(a.title||a.textContent).trim().replace(/\\s+/g,' ');if(!m.get(v))m.set(v,n)}return [...m]})()";
 for(let still=0,k=0;still<4&&k<80;k++){const r=await ev(read)||[];still=r.length&&r.length===rows.length?still+1:0;rows=r;await ev('scrollTo(0,document.documentElement.scrollHeight)');await sleep(900)}
 console.log('YouTube says:',await ev("(document.body.innerText.match(/[\\d,]+ videos?\\b/)||['no number'])[0]"))}
else{await send('Page.navigate',{url:'https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+one)});await sleep(1500);const j=await ev("(()=>{try{return JSON.parse(document.body.innerText).title}catch{return ''}})()");if(j)rows=[[one,j]]}
await fetch('http://127.0.0.1:9222/json/close/'+t.id);if(!rows.length){console.log('No videos found. Is the playlist private?');process.exit(1)}
if(rows.some(r=>!r[1]))console.log('Some titles could not be read: fill them in by hand.');
fs.writeFileSync(file,rows.map(r=>r.join('\t')).join('\n')+'\n');console.log(rows.length,'lectures written to',file,'(hidden or deleted videos are left out). Delete the lines you do not want; the line number is the lecture number.');process.exit(0)
