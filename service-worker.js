const VERSION='1.1.0';
const PREFIX='renard-nombres-';
const CACHE=PREFIX+VERSION;
const FILES=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png',
  'style.css','game.js','numeration.js','players.js',...Array.from({length:12},(_,i)=>'avatars/'+i+'.webp'),'speech.js','numbers.js','update.js','fox.svg','prairie.svg',
  'Fredoka600.ttf','Fredoka700.ttf','Nunito800.ttf',
  ...['siwis','tom'].flatMap(name=>['audio/'+name+'.json',...Array.from({length:9},(_,i)=>'audio/'+name+'-'+i+'.bin')])];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  // L'ancienne interface ne savait pas demander l'activation d'une mise à jour.
  if((await caches.keys()).some(k=>k==='nombres-0-100-v3'))await self.skipWaiting();
})()));
self.addEventListener('message',e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k!==CACHE && (k.startsWith(PREFIX)||/^nombres-0-100-v[1-3]$/.test(k))).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(req,{ignoreSearch:true});
    return cached||fetch(req);
  })());
});
