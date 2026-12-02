// Habits Tracker service worker: makes the installed app open instantly and work offline.
// Bump CACHE with every release - that's what makes devices fetch the new files (and the app then
// shows "A new version of the app is ready · Reload").
const CACHE='habits-tracker-v51';
const FONT_CACHE='habits-tracker-fonts-v1';
const ASSETS=['./','./index.html','./styles.css','./app.js','./qrcode.js','./manifest.webmanifest',
 './icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-192.png','./icons/icon-maskable-512.png',
 './icons/apple-touch-icon.png','./icons/favicon-32.png'];
// cache:'reload' bypasses the browser's HTTP cache, so a new release never re-caches old files.
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k!==FONT_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return; // sync requests (POST to your backend) always go straight to the network
 const url=new URL(req.url);
 if(url.origin===self.location.origin){
  // The app's own files: from the cache (instant, offline), else the network.
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{
   if(res.ok&&res.type==='basic'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
   return res;
  }).catch(()=>req.mode==='navigate'?caches.match('./index.html'):Response.error())));
  return;
 }
 if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
  // Web font: use the saved copy straight away, refresh it in the background.
  e.respondWith(caches.open(FONT_CACHE).then(c=>c.match(req).then(hit=>{
   const net=fetch(req).then(res=>{if(res.ok||res.type==='opaque')c.put(req,res.clone());return res}).catch(()=>hit||Response.error());
   return hit||net;
  })));
 }
 // Anything else isn't intercepted.
});
