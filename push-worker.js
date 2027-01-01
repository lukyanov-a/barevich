'use strict';
// Получаем только текст. Адрес игры и значок задаёт сам сборник.
const home=self.registration.scope;
self.addEventListener('push',event=>{
  let message;
  try{message=event.data?.json()}catch{}
  const text=(value,fallback)=>typeof value==='string'&&value.trim()||fallback;
  event.waitUntil(self.registration.showNotification(text(message?.title,'Баревич'),{
    body:text(message?.body,'В баре есть новости. Загляни в игру!'),
    icon:new URL('assets/icons/192.webp',home).href,
    lang:'ru'
  }))
});

async function openGame(){
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  // Сохраняем текущую партию, если игрок уже открыл сборник.
  for(const client of windows){
    if(client.url.startsWith(home)&&client.frameType!=='nested'){
      try{return await client.focus()}catch{}
    }
  }
  return self.clients.openWindow(home)
}
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(openGame())
});

// Подписка уже хранится в PushManager. В квитанции оставляем только отпечатки.
async function fingerprint(text){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
async function synchronize({receiver,subscription}){
  const target=new URL(receiver);
  if(target.protocol!=='https:'&&!(target.hostname==='127.0.0.1'&&target.origin===self.location.origin))return;
  const key=new URL('push-receipt',home).href;
  const cache=await caches.open('barevich-push-v1');
  const previous=await (await cache.match(key))?.json();
  const active=!!subscription;
  if(!active&&(!previous||previous.receiver!==receiver))return;
  const id=active?await fingerprint(subscription.endpoint):previous.id;
  const body=JSON.stringify(subscription||{inactive:id});
  const digest=await fingerprint(body);
  if(previous?.receiver===receiver&&previous.confirmed===digest)return;

  // Если ответ потеряется, следующий вход повторит операцию с тем же идентификатором.
  const save=confirmed=>cache.put(key,new Response(JSON.stringify({receiver,id,confirmed})));
  await save(null);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(receiver,{method:'POST',headers:{'Content-Type':'application/json'},
      body,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',priority:'low',signal:controller.signal});
    if(!response.ok)return;
    const receipt=await response.json();
    if(receipt.saved===true&&receipt.id===id&&receipt.active===active)await save(digest)
  }finally{clearTimeout(timer)}
}

// Одна очередь для всех вкладок. Запоздалый ответ не перекроет отписку.
let pending=Promise.resolve();
self.addEventListener('message',event=>{
  if(event.data?.type!=='subscription'||!event.source?.url.startsWith(home))return;
  pending=pending.then(()=>synchronize(event.data)).catch(()=>{});
  event.waitUntil(pending)
});

// Один обработчик на всю область приложения. Подписка для работы без сети не нужна.
if(typeof importScripts==='function')importScripts('shared/offline-files.js','shared/offline.js');
// 8f396a8c2f17cab587e5beadb77155e2b35074a915057fa7d66ca2214763eb9b
