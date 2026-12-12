/* Health Tracker service worker.
   App code: network first so updates arrive, cached for offline.
   Media: a separate cache that survives app updates. URLs carry a content hash (?v=), so a changed file gets a new URL. */
const VER='1.9.1',CORE_CACHE='ht-core-'+VER,MEDIA_CACHE='ht-media';
const CORE=["./", "index.html", "js/app.js", "js/roster.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
const MEDIA=["a/clear.jpg?v=42747e4f", "a/dawn.mp4?v=37c50ef5", "a/depth.jpg?v=1cac5dcb", "a/exercises.json?v=3f860695", "a/fly-lake-back.mp4?v=93d89392", "a/fly-lake.mp4?v=cae6d476", "a/fly-trail-back.mp4?v=e3c94f98", "a/fly-trail.mp4?v=0dd0e3e2", "a/haze.jpg?v=16cfb2e7", "a/home.mp4?v=f87434e7", "a/j01.jpg?v=f3a0b762", "a/j02.jpg?v=abe17b23", "a/j03.jpg?v=7cf7fbf0", "a/j04.jpg?v=399643e0", "a/j05.jpg?v=814b7cc6", "a/j06.jpg?v=ae6fb8dd", "a/j07.jpg?v=2d34ea2d", "a/j08.jpg?v=7175c4b9", "a/j09.jpg?v=5e9ca7db", "a/j10.jpg?v=e941be2c", "a/j11.jpg?v=74bbe505", "a/j12.jpg?v=97e16d64", "a/j13.jpg?v=86fec365", "a/j14.jpg?v=9f4cef7f", "a/j15.jpg?v=167e396f", "a/j16.jpg?v=03e5bf37", "a/j17.jpg?v=f6a87982", "a/j18.jpg?v=dae135e0", "a/j19.jpg?v=e279cdfb", "a/j20.jpg?v=1012257f", "a/j21.jpg?v=319c0d06", "a/j22.jpg?v=d3ce07e2", "a/j23.jpg?v=d4b68ef7", "a/j24.jpg?v=f425dc14", "a/j25.jpg?v=cb6c74be", "a/j26.jpg?v=bdf1ce0a", "a/j27.jpg?v=8cad8dee", "a/j28.jpg?v=c685b2f8", "a/j29.jpg?v=0f634e5b", "a/j30.jpg?v=7303ff99", "a/j31.jpg?v=2126e111", "a/j32.jpg?v=5ca7f940", "a/j33.jpg?v=8fc65737", "a/j34.jpg?v=b8ea530f", "a/j35.jpg?v=438a331f", "a/j36.jpg?v=98167b64", "a/lake.jpg?v=8130c8fc", "a/lake.mp4?v=7ed54f02", "a/lakeD.jpg?v=845996f5", "a/mid.jpg?v=11c4f3ab", "a/night.jpg?v=5aa1f5d0", "a/trail.jpg?v=4b29071c", "a/trail.mp4?v=c88213c4", "a/trailD.jpg?v=795c717a", "js/pdf/pdf.min.js?v=96de3233", "js/pdf/pdf.worker.min.js?v=a53a71a2"];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(CORE_CACHE);await c.addAll(CORE);
  const m=await caches.open(MEDIA_CACHE),olds=(await caches.keys()).filter(k=>k.startsWith('ht-v'));
  for(const u of MEDIA){try{if(await m.match(u))continue;const base=u.split('?')[0];let hit=null;
    for(const k of olds){const h=await (await caches.open(k)).match(base);if(h){hit=h;break}}
    if(hit&&false)await m.put(u,hit);else await m.add(u)}catch(err){}}})());self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('ht-core-')&&k!==CORE_CACHE)await caches.delete(k);
  const keep=new Set(MEDIA.map(u=>new URL(u,self.registration.scope).href)),m=await caches.open(MEDIA_CACHE),have=new Set();
  for(const r of await m.keys()){if(keep.has(r.url))have.add(r.url);}
  if(have.size===keep.size){for(const r of await m.keys())if(!keep.has(r.url))await m.delete(r);for(const k of await caches.keys())if(k.startsWith('ht-v'))await caches.delete(k)}
  await self.clients.claim()})())});
const isCore=u=>u.pathname.endsWith('/')||/\.(html|webmanifest)$/.test(u.pathname)||/\/js\/(app|roster)\.js$/.test(u.pathname);
async function fromAnyCache(r){const m=await caches.match(r);if(m)return m;return caches.match(r,{ignoreSearch:true})}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.headers.has('range'))return;
  if(isCore(u)){e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CORE_CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})));return}
  e.respondWith((async()=>{const m=await caches.open(MEDIA_CACHE),hit=await m.match(r);if(hit)return hit;
    try{const res=await fetch(r);if(res.ok&&u.search.includes('v=')){await m.put(r,res.clone())}return res}catch(err){const any=await fromAnyCache(r);if(any)return any;throw err}})())});

self.addEventListener('push',e=>{e.waitUntil(self.registration.showNotification('Danger hour coming up',{body:'Cravings usually hit around now. Tap for a 60 second breathe.',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'nudge'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const cs=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of cs){c.postMessage('sos');if('focus' in c)return c.focus()}return clients.openWindow('./?sos=1')})())});
