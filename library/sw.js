// Shows reminders and opens the dashboard when one is tapped. It stores nothing and does not touch page loading.
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{e.notification.close();const to=e.notification.data||self.registration.scope;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(c=>c.url.startsWith(self.registration.scope))||l[0];return w?w.focus():self.clients.openWindow(to)}))});
