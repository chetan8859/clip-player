// node subs.mjs <titles.tsv> <outDir> [ids...] : saves <id>.json = {orig:'hi'|'en', hi|en:[[startMs,lenMs,text]], en:[...]} with the signed-in Chrome (port 9222), muted. Resumable.
import fs from 'node:fs';import path from 'node:path';
const [titles,OUT,...only]=process.argv.slice(2),sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
const ids=(only.length?only:fs.readFileSync(titles,'utf8').trim().split('\n').map(l=>l.split('\t')[0])).filter(v=>!fs.existsSync(path.join(OUT,v+'.json')));
const t=await(await fetch('http://127.0.0.1:9222/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(t.webSocketDebuggerUrl);let id=0;const w=new Map();ws.onmessage=m=>{const d=JSON.parse(m.data);w.get(d.id)?.(d)};await new Promise(r=>ws.onopen=r);
const send=(method,params={})=>new Promise(r=>{const i=++id;w.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async e=>{const r=(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true,userGesture:true})).result;if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description?.slice(0,200));return r.result.value};
await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:`setInterval(()=>document.querySelectorAll('video,audio').forEach(v=>v.muted=true),50);window.__u=[];new PerformanceObserver(l=>{for(const r of l.getEntries())if(r.name.includes('/api/timedtext'))__u.push(r.name)}).observe({type:'resource',buffered:true})`});
await send('Page.bringToFront');
const PAGE=`(async id=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const p=document.querySelector('#movie_player');p.mute();
 if(p.getVideoData().video_id!==id){p.loadVideoById(id);for(let i=0;i<40&&p.getVideoData().video_id!==id;i++)await sleep(300)}
 let tracks=[];for(let i=0;i<40&&!(tracks.length&&p.getPlayerResponse()?.videoDetails?.videoId===id);i++){await sleep(400);tracks=p.getPlayerResponse()?.captions?.playerCaptionsTracklistRenderer?.captionTracks||[]}
 const lang=['hi','en','en-US','en-IN'].find(l=>tracks.some(x=>x.languageCode===l&&x.kind==='asr'))||tracks[0]?.languageCode;if(!lang)return{err:'no captions'};
 const has=()=>__u.map(x=>new URL(x)).filter(u=>u.searchParams.get('v')===id&&u.searchParams.get('pot')&&!u.searchParams.get('tlang')&&u.searchParams.get('lang')===lang).at(-1);
 let u;for(let i=0;i<60&&!(u=has());i++){p.mute();if(i%6===0){p.loadModule('captions');p.setOption('captions','track',{languageCode:lang,kind:'asr'});if(p.getPlayerState()!==1)p.playVideo()}if(i%20===19){p.unloadModule('captions');p.loadModule('captions')}await sleep(500)}
 p.pauseVideo();if(!u)return{err:'no subtitle address ('+lang+')'};
 const get=async(tl)=>{const x=new URL(u);x.searchParams.set('fmt','json3');if(tl)x.searchParams.set('tlang',tl);for(let k=0;k<4;k++){const r=await fetch(x,{cache:'no-store'});if(r.status===200){const j=await r.json();return(j.events||[]).filter(e=>e.segs&&!e.aAppend).map(e=>[e.tStartMs,e.dDurationMs||0,e.segs.map(s=>s.utf8).join('').replace(/\\s+/g,' ').trim()]).filter(e=>e[2])}await sleep(5000*(k+1))}return null};
 const o={orig:lang.slice(0,2),len:+p.getPlayerResponse().videoDetails.lengthSeconds};const a=await get();if(!a?.length)return{err:'empty original'};o[o.orig]=a;
 if(o.orig==='hi'){await sleep(800);o.en=await get('en')||[]}return o})`;
let first=true,bad=0;
for(const v of ids){
 try{if(first){await send('Page.navigate',{url:'https://www.youtube.com/watch?v='+v});await sleep(6000);first=false}
  await send('Page.bringToFront');const o=await ev(PAGE+`(${JSON.stringify(v)})`);
  if(o.err){bad++;console.log(v,'FAIL',o.err);first=true;continue}
  fs.writeFileSync(path.join(OUT,v+'.json'),JSON.stringify(o));const m=a=>a?.length?Math.round(a.at(-1)[0]/1000):0;console.log(v,'ok',o.orig,'hi',o.hi?.length||0,m(o.hi),'en',o.en?.length||0,m(o.en),'of',o.len)}
 catch(e){bad++;console.log(v,'FAIL',e.message.slice(0,150));first=true}
}
await fetch('http://127.0.0.1:9222/json/close/'+t.id);console.log('DONE, failed',bad);process.exit(0)
