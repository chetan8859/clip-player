// the same worker on this PC, for tests: node local.mjs 8772 ; stops by itself after 40 min
import http from 'node:http';import W,{Box}from'./worker.js';const boxes=new Map();
const mem=()=>{const m=new Map();return{get:async k=>m.get(k),put:async o=>{for(const k in o)m.set(k,o[k])},deleteAll:async()=>m.clear(),setAlarm:async()=>{},deleteAlarm:async()=>{},m}};
const env={ORIGINS:'http://127.0.0.1:8771',BOX:{idFromName:n=>n,get:n=>{if(!boxes.has(n))boxes.set(n,new Box({storage:mem()}));return boxes.get(n)}}};
http.createServer(async(q,s)=>{const c=[];for await(const x of q)c.push(x);const b=Buffer.concat(c);const r=await W.fetch(new Request('http://x'+q.url,{method:q.method,headers:q.headers,...(b.length?{body:b}:{})}),env);s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()))}).listen(+process.argv[2]||8772,'127.0.0.1');setTimeout(()=>process.exit(0),40*60e3);
