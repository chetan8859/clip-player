// A study code opens one person's progress on any device. The progress is locked in the browser with the code before it is sent.
// Merging is three-way: base = what both devices last agreed on, so a tick taken away on one device stays away.
(g=>{
const ABC='23456789ABCDEFGHJKLMNPQRSTUVWXYZ',enc=new TextEncoder,TASK=/^[WBRMQCX]\d?(:|$)/;
const make=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>ABC[b&31]).join('');
const clean=s=>{const c=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return c.length===12&&[...c].every(x=>ABC.includes(x))?c:''},show=c=>c.replace(/(.{4})(?=.)/g,'$1-');
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const eq=(a,b)=>{if(a===b)return true;if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>eq(x,b[i]));if(!obj(a)||!obj(b))return false;const k=Object.keys(a).filter(x=>a[x]!==undefined),l=Object.keys(b).filter(x=>b[x]!==undefined);return k.length===l.length&&k.every(x=>eq(a[x],b[x]))};
const byId=a=>Array.isArray(a)?Object.fromEntries(a.map(x=>[x.id,x])):undefined;
// a plan the student made beats one remade by the automatic catch-up (root = when the student last made it)
const newer=(t,m)=>{const a=x=>x.set?.made||0,r=x=>x.set?.root||a(x);return r(t)!==r(m)?r(t)>r(m):a(t)>a(m)};
const ADD=['log','act','own'];   // seconds studied
let first=false; // no common base: nothing may be taken as removed, and time is not added twice
function deep(b,m,t,p){if(eq(t,b))return m;if(eq(m,b))return t;
 // study time of two devices adds up, even when both studied equally long
 if(eq(m,t)&&!ADD.includes(p[0]))return m;
 if(p.length===2&&(p[0]==='plan'||p[0]==='undo'))return p[0]==='plan'&&m&&t?(newer(t,m)?t:m):m||t;
 if(p[0]==='rem'&&p.length===1)return Object.values(deep(byId(b)||{},byId(m)||{},byId(t)||{},['rem*']));
 if(Array.isArray(m)&&Array.isArray(t)&&p[0]==='res'){const old=new Set((b||[]).map(x=>JSON.stringify(x))),has=new Set(t.map(x=>JSON.stringify(x))),mine=new Set(m.map(x=>JSON.stringify(x)));return[...t.filter(x=>{const j=JSON.stringify(x);return first||!old.has(j)||mine.has(j)}),...m.filter(x=>{const j=JSON.stringify(x);return!old.has(j)&&!has.has(j)})]}
 if(obj(m)&&obj(t)){const o={},B=obj(b)?b:{};for(const k of new Set([...Object.keys(t),...Object.keys(m)])){const v=deep(B[k],m[k],t[k],[...p,k]);if(v!==undefined)o[k]=v}return o}
 if(typeof m==='number'&&typeof t==='number'){if(ADD.includes(p[0]))return first?Math.max(m,t):m+t-(b||0);if(p[0]==='done'||p[0]==='prog')return Math.max(m,t);if(p[0]==='seen')return m|t}
 return m===undefined&&(p[0]==='done'||p[0]==='own')?t:m}
function merge(b,m,t){first=!b;b=b||{};const o=deep(b,m,t,[]);
 // ticks of a plan's own tasks belong to that plan: they come from the device whose plan is used
 for(const s of new Set([...Object.keys(m.plan||{}),...Object.keys(t.plan||{}),...Object.keys(b.plan||{})])){const B=b.plan?.[s],M=m.plan?.[s],T=t.plan?.[s];if(B===undefined&&M===undefined)continue;const key=x=>x?.set?.made;if(key(M)===key(T))continue;
  const from=eq(o.plan?.[s],M)?m:t;for(const f of['done','own']){if(!o[f]?.[s])continue;const d={};for(const k in o[f][s])if(!TASK.test(k))d[k]=o[f][s][k];for(const k in from[f]?.[s]||{})if(TASK.test(k))d[k]=from[f][s][k];o[f]={...o[f],[s]:d}}}
 return o}
const made={};const keys=c=>made[c]??=(async()=>{const k=await crypto.subtle.importKey('raw',enc.encode(c),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('study-code-v1'),iterations:200000},k,384));return{id:[...b.slice(0,16)].map(x=>x.toString(16).padStart(2,'0')).join(''),key:await crypto.subtle.importKey('raw',b.slice(16),'AES-GCM',false,['encrypt','decrypt'])}})().catch(e=>{delete made[c];throw e});
const pipe=async(b,T,f)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T(f))).arrayBuffer());
async function lock(o,key){let b=enc.encode(JSON.stringify(o)),z=0;if(g.CompressionStream){b=await pipe(b,CompressionStream,'gzip');z=1}const iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,b)),r=new Uint8Array(13+x.length);r[0]=z;r.set(iv,1);r.set(x,13);return r}
async function open(r,key){r=new Uint8Array(r);let b=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:r.slice(1,13)},key,r.slice(13)));if(r[0])b=await pipe(b,DecompressionStream,'gzip');return JSON.parse(new TextDecoder().decode(b))}
async function call(base,method,c,rev,body){const k=await keys(c),ac=new AbortController,t=setTimeout(()=>ac.abort(),12000);try{const r=await fetch(`${base}/v1/${k.id}?rev=${rev||0}`,{method,signal:ac.signal,...(body?{body:await lock(body,k.key),headers:{'content-type':'application/octet-stream'}}:{})});
  const o={st:r.status,rev:+r.headers.get('x-rev')||0};if(method==='GET'&&r.status===200)o.data=await open(await r.arrayBuffer(),k.key);return o}finally{clearTimeout(t)}}
// the times of the calls and the address for this device's push messages; nothing about the plan or the person
async function ring(base,c,body){const k=await keys(c),r=await fetch(`${base}/v1/${k.id}/ring`,{method:'PUT',body:JSON.stringify(body),headers:{'content-type':'text/plain'},keepalive:true});return r.status}
g.StudySync={make,clean,show,eq,merge,call,ring};
})(typeof window==='undefined'?globalThis:window);
if(typeof module!=='undefined')module.exports=globalThis.StudySync;
