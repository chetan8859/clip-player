// Keeps one encrypted parcel per study code. The code never comes here: the browser sends an id made from it (PBKDF2)
// and a parcel locked with a key made from it (AES-GCM), so nothing here can be read by the owner of the account.
//   GET /v1/<id>?rev=n   200 parcel + rev header, 204 nothing newer than n, 404 nothing there
//   PUT /v1/<id>?rev=n   saved only if n is still the newest (0 = new), else 409
//   DELETE /v1/<id>
const MAX=256*1024,KEEP=400*864e5;
export class Box{
 constructor(state){this.s=state.storage}
 async fetch(q){
  const rev=await this.s.get('rev')||0,n=+(new URL(q.url).searchParams.get('rev')||0);
  if(q.method==='GET'){if(!rev)return new Response(null,{status:404});if(n===rev)return new Response(null,{status:204,headers:{'x-rev':String(rev)}});return new Response(await this.s.get('body'),{headers:{'x-rev':String(rev),'content-type':'application/octet-stream'}})}
  if(q.method==='DELETE'){await this.s.deleteAlarm();await this.s.deleteAll();return new Response(null,{status:204})}
  const b=await q.arrayBuffer();if(b.byteLength<29||b.byteLength>MAX)return new Response(null,{status:413});
  // read again: another device may have saved while this parcel was arriving
  const cur=await this.s.get('rev')||0;if(cur!==n)return new Response(null,{status:409,headers:{'x-rev':String(cur)}});
  await this.s.put({rev:cur+1,body:b});await this.s.setAlarm(Date.now()+KEEP);return new Response(null,{status:204,headers:{'x-rev':String(cur+1)}})}
 async alarm(){await this.s.deleteAll()} // not changed for 400 days
}
export default{async fetch(q,env){
 const o=q.headers.get('origin')||'',ok=(env.ORIGINS||'').split(',').includes(o),h={'access-control-allow-origin':ok?o:'null','vary':'origin','access-control-expose-headers':'x-rev','cache-control':'no-store'};
 const out=(r)=>{const x=new Headers(r.headers);for(const k in h)x.set(k,h[k]);return new Response(r.body,{status:r.status,headers:x})};
 if(!ok)return out(new Response('This address only serves the study site.',{status:403}));
 if(q.method==='OPTIONS')return out(new Response(null,{status:204,headers:{'access-control-allow-methods':'GET, PUT, DELETE','access-control-allow-headers':'content-type','access-control-max-age':'86400'}}));
 const m=/^\/v1\/([0-9a-f]{32})$/.exec(new URL(q.url).pathname);if(!m||!['GET','PUT','DELETE'].includes(q.method))return out(new Response(null,{status:400}));
 // one address (for IPv6 its /64 network): many requests are fine, many new parcels are not
 const ip=q.headers.get('cf-connecting-ip')||'x',key=ip.includes(':')?ip.split(':').slice(0,4).join(':'):ip,fresh=q.method==='PUT'&&!+(new URL(q.url).searchParams.get('rev')||0);
 if(env.LIMIT&&!(await env.LIMIT.limit({key})).success||fresh&&env.NEW&&!(await env.NEW.limit({key})).success)return out(new Response(null,{status:429}));
 if(+(q.headers.get('content-length')||0)>MAX)return out(new Response(null,{status:413}));
 return out(await env.BOX.get(env.BOX.idFromName(m[1])).fetch(q))}};
