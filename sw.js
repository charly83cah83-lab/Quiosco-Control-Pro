const CACHE_NAME='quiosco-shell-v8';
const BASE='/Quiosco-Control-Pro/';
const CORE=[BASE,BASE+'manifest.webmanifest',BASE+'icon.svg'];
const CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0';

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(CORE);
  // The app shell must be able to update even when the CDN is temporarily unreachable.
  try{
   const response=await fetch(CDN,{mode:'cors',cache:'reload'});
   if(response.ok)await cache.put(CDN,response);
  }catch(error){console.warn('La biblioteca online no pudo actualizarse durante la instalación.',error)}
  await self.skipWaiting();
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('quiosco-shell-')&&k!==CACHE_NAME).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 // Never intercept Supabase Auth, database, storage, or realtime requests.
 if(url.origin==='https://hpjxadnikwdjifypzdxc.supabase.co')return;

 if(url.mode==='navigate'&&url.origin===self.location.origin){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{
    const response=await fetch(request);
    if(response.ok)await cache.put(BASE,response.clone());
    return response;
   }catch(error){
    const shell=await cache.match(BASE);
    if(shell)return shell;
    throw error;
   }
  })());
  return;
 }

 if(url.href===CDN){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{
    const response=await fetch(request);
    if(response.ok)await cache.put(CDN,response.clone());
    return response;
   }catch(error){
    const cached=await cache.match(CDN);
    if(cached)return cached;
    throw error;
   }
  })());
  return;
 }

 if(url.origin===self.location.origin){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   const cached=await cache.match(request,{ignoreSearch:true});
   if(cached)return cached;
   const response=await fetch(request);
   if(response.ok)await cache.put(request,response.clone());
   return response;
  })());
 }
});
