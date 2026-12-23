// node ghup.mjs <folder in repo or .> <file> [file...] : one commit through GitHub's own upload page in the signed-in Chrome.
import path from 'node:path';
const [dir, ...files] = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms));
const t = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', {method: 'PUT'})).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const w = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); if (w.has(d.id)) { w.get(d.id)(d); w.delete(d.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const i = ++id; w.set(i, r); ws.send(JSON.stringify({id: i, method, params})); });
const ev = async e => (await send('Runtime.evaluate', {expression: e, awaitPromise: true, returnByValue: true})).result?.result?.value;
const end = async (code, msg) => { console.log(code ? 'FAIL' : 'OK', files.map(f => path.basename(f)).join(' '), msg); await fetch('http://127.0.0.1:9222/json/close/' + t.id); process.exit(code); };
await send('Page.enable');
await send('Page.navigate', {url: 'https://github.com/chetan8859/clip-player/upload/main' + (dir === '.' ? '' : '/' + dir)});
for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('#upload-manifest-files-input') && document.readyState === 'complete'`)); i++) await sleep(500);
await sleep(1500);
const o = (await send('Runtime.evaluate', {expression: `document.querySelector('#upload-manifest-files-input')`})).result?.result?.objectId;
if (!o) await end(1, 'no upload box: ' + await ev('document.title'));
const n = (await send('DOM.describeNode', {objectId: o})).result.node.backendNodeId;
await send('DOM.setFileInputFiles', {backendNodeId: n, files});
let ok = 0;
for (let i = 0; i < 300 && ok < 4; i++) { await sleep(1000); const s = await ev(`[[...document.querySelectorAll('.js-manifest-file-entry')].filter(x => x.innerText.trim()).length, !!document.querySelector('.is-uploading, .is-failed')].join()`); ok = s === files.length + ',false' ? ok + 1 : 0; }
if (ok < 4) await end(1, 'files did not finish uploading');
if (!(await ev(`(() => { const b = [...document.querySelectorAll('main button')].find(b => b.innerText.trim() === 'Commit changes'); if (!b || b.disabled) return false; b.click(); return true; })()`))) await end(1, 'no commit button');
for (let i = 0; i < 120; i++) { await sleep(1000); const s = await ev(`location.pathname + ' | ' + (document.querySelector('main')?.innerText || '').slice(0, 200).replace(/\\s+/g, ' ')`) || ''; if (/Commit failed/.test(s)) await end(1, s); if (!/\/upload/.test(s.split(' | ')[0])) await end(0, 'committed'); }
await end(1, 'no answer from GitHub');
