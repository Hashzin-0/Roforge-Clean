const VERSION="roforge-static-v2";
const ASSETS=["/offline.html","/icon.svg","/pwa/icon-192.png","/pwa/icon-512.png","/apple-touch-icon.png","/favicon.ico"];
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("roforge-static-")&&key!==VERSION).map(key=>caches.delete(key)))),self.clients.claim()]));
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||request.mode!=="navigate")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||/^\/(api|auth|oauth)(\/|$)/.test(url.pathname))return;
 event.respondWith(fetch(request).catch(()=>caches.match("/offline.html")));
});
