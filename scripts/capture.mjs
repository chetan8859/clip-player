// Grabs one board still every STEP s from each video through muted tabs of the user's Chrome. Resumable.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.join(process.env.TEMP, 'afm_work', 'frames'), STEP = 45, TABS = 3;
const V = {'06':['EGjBVmKSyHw',8534],'01':['aZSI4deUKWM',14248],'02':['Er7aSVMGzts',14006],'03':['GKSEVl4HhVU',10017],'04':['dOmFyeBhwnM',13031],'05':['e3i3SnVGTpo',12806],'07':['J_YcU2f5UUg',9734],'08':['feE1Kr-eTCM',17385],'09':['aTFViRuQ_0Y',7885],'10':['KWYX1ZkBr1M',17567],'11':['4U7Wu4YNKSU',13491],'12':['r_jfm4wQv9c',7228],'13':['AvT6sYIjYMo',12048],'14':['ywtib39NksI',12076],'15':['9_AIdTA7S4A',1776],'16':['_9YV9KJHrkY',14302],'17':['M1jhIpSmCws',12257],'18':['8Xh8IzNOmRw',15793]};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const queue = Object.keys(V).sort();   // V: lecture number -> [video ID, length in seconds]
async function tab() {
  const t = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', {method: 'PUT'})).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const w = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (w.has(d.id)) { w.get(d.id)(d); w.delete(d.id); } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; const k = setTimeout(() => { w.delete(i); j(new Error('timeout ' + method)); }, 40000); w.set(i, d => { clearTimeout(k); r(d); }); ws.send(JSON.stringify({id: i, method, params})); });
  const ev = async e => { const r = await send('Runtime.evaluate', {expression: e, awaitPromise: true, returnByValue: true}); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'js'); return r.result?.result?.value; };
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', {source: `setInterval(()=>{document.querySelectorAll('video,audio').forEach(v=>v.muted=true)},50)`});
  return {id: t.id, send, ev};
}
async function worker(n) {
  const T = await tab();
  while (queue.length) {
    const k = queue.shift(), [vid, len] = V[k], dir = path.join(ROOT, k); fs.mkdirSync(dir, {recursive: true});
    const want = []; for (let t = 15; t < len - 3; t += STEP) if (!fs.existsSync(path.join(dir, String(t).padStart(5, '0') + '.jpg'))) want.push(t);
    if (!want.length) { console.log(k, 'already done'); continue; }
    let bad = 0, since = 0; const t0 = Date.now();
    const open = async s => { since = 0; await T.send('Page.navigate', {url: `https://www.youtube.com/watch?v=${vid}&t=${s}s`}); await sleep(4000);
      await T.ev(`(async()=>{let p;for(let i=0;i<30&&!((p=document.querySelector('#movie_player'))&&p.playVideo);i++)await new Promise(r=>setTimeout(r,300));p.mute();try{p.setPlaybackQualityRange('hd720','hd720')}catch(e){};for(let i=0;i<30&&p.getPlayerState()!==1;i++){p.mute();p.playVideo();await new Promise(r=>setTimeout(r,400))}await new Promise(r=>setTimeout(r,800));p.pauseVideo()})()`); };
    await open(want[0]);
    const again = []; for (const t of want) {
      try {
        if (since >= 70) await open(t);
        const s0 = Date.now(); since++;
        const d = await T.ev(`(async()=>{const p=document.querySelector('#movie_player'),v=document.querySelector('video');p.mute();v.muted=true;p.seekTo(${t},true);p.pauseVideo();const t0=Date.now();await new Promise(r=>setTimeout(r,250));while(Date.now()-t0<14000&&(v.seeking||v.readyState<2||Math.abs(v.currentTime-${t})>3||v.videoHeight<700&&Date.now()-t0<5000)){if(v.readyState<2&&Date.now()-t0>6000)p.playVideo();await new Promise(r=>setTimeout(r,120))}p.pauseVideo();if(Math.abs(v.currentTime-${t})>3||v.readyState<2)return null;await new Promise(r=>setTimeout(r,150));const c=document.createElement('canvas');c.width=1280;c.height=720;c.getContext('2d').drawImage(v,0,0,1280,720);return c.toDataURL('image/jpeg',.72)})()`);
        if (Date.now() - s0 > 9000) since = 99;   // YouTube is slowing this page: reload it before the next still
        if (!d) { bad++; again.push(t); continue; }
        fs.writeFileSync(path.join(dir, String(t).padStart(5, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64'));
      } catch (e) { bad++; if (bad > 25) break; }
    }
    if (again.length && (V[k][2] = (V[k][2] || 0) + 1) <= 3) queue.unshift(k); else console.log(k, vid, 'frames', fs.readdirSync(dir).length, 'missed', bad, Math.round((Date.now() - t0) / 1000) + 's');
  }
  await fetch('http://127.0.0.1:9222/json/close/' + T.id);
}
await Promise.all(Array.from({length: TABS}, (_, i) => sleep(i * 1500).then(() => worker(i))));
console.log('ALL DONE'); process.exit(0);
