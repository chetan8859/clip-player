// node player_serve.mjs : serves site/index.html and site/parts.json on http://127.0.0.1:8769/ for 25 minutes; voices come from the live site
import http from 'node:http';import fs from 'node:fs';
http.createServer((q,s)=>{const p=q.url.split('?')[0];if(p.startsWith('/a/')){s.writeHead(302,{location:'https://chetan8859.github.io/clip-player'+p,'access-control-allow-origin':'*'});return s.end()}
const f=p==='/'?'index.html':p.slice(1);if(!['index.html','parts.json'].includes(f)){s.statusCode=404;return s.end()}s.setHeader('content-type',f.endsWith('json')?'application/json':'text/html; charset=utf-8');s.setHeader('cache-control','no-store');s.end(fs.readFileSync(new URL('site/'+f,import.meta.url)))}).listen(8769,'127.0.0.1');setTimeout(()=>process.exit(0),25*60e3);
