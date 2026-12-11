/* Health Tracker service worker. App code: network first (so updates arrive), cache when offline. Media: cache first. */
const CACHE='ht-v1.7.6';
const CORE=["./", "index.html", "js/app.js", "js/roster.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
const MEDIA=["js/pdf/pdf.min.js", "js/pdf/pdf.worker.min.js", "a/clear.jpg", "a/dawn.mp4", "a/depth.jpg", "a/exercises.json", "a/fly-lake-back.mp4", "a/fly-lake.mp4", "a/fly-trail-back.mp4", "a/fly-trail.mp4", "a/haze.jpg", "a/home.mp4", "a/j01.jpg", "a/j02.jpg", "a/j03.jpg", "a/j04.jpg", "a/j05.jpg", "a/j06.jpg", "a/j07.jpg", "a/j08.jpg", "a/j09.jpg", "a/j10.jpg", "a/j11.jpg", "a/j12.jpg", "a/j13.jpg", "a/j14.jpg", "a/j15.jpg", "a/j16.jpg", "a/j17.jpg", "a/j18.jpg", "a/j19.jpg", "a/j20.jpg", "a/j21.jpg", "a/j22.jpg", "a/j23.jpg", "a/j24.jpg", "a/j25.jpg", "a/j26.jpg", "a/j27.jpg", "a/j28.jpg", "a/j29.jpg", "a/j30.jpg", "a/j31.jpg", "a/j32.jpg", "a/j33.jpg", "a/j34.jpg", "a/j35.jpg", "a/j36.jpg", "a/lake.jpg", "a/lake.mp4", "a/lakeD.jpg", "a/mid.jpg", "a/night.jpg", "a/trail.jpg", "a/trail.mp4", "a/trailD.jpg"];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(CORE);
  const old=(await caches.keys()).filter(k=>k!==CACHE);
  for(const u of MEDIA){try{if(await c.match(u))continue;let hit=null;for(const k of old){hit=await (await caches.open(k)).match(u);if(hit)break}
    if(hit)await c.put(u,hit);else await c.add(u)}catch(err){}}})());self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);await self.clients.claim()})())});
const isCore=u=>u.pathname.endsWith('/')||/\.(html|js|webmanifest)$/.test(u.pathname);
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin!==location.origin){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res}).catch(()=>m)));return}
  if(r.headers.has('range'))return;
  if(isCore(u)){e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})));return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})))});

self.addEventListener('push',e=>{e.waitUntil(self.registration.showNotification('Danger hour coming up',{body:'Cravings usually hit around now. Tap for a 60 second breathe.',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'nudge'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const cs=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of cs){c.postMessage('sos');if('focus' in c)return c.focus()}return clients.openWindow('./?sos=1')})())});
