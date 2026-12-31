'use strict';
(()=>{
  const {version,files}=self.offlineBundle;
  const root=self.registration.scope,prefix='barevich-offline-',name=prefix+version;
  const urls=new Map(),shell=[],rest=[];
  for(const [path,hash] of Object.entries(files)){
    const url=new URL(path,root);
    const plain=url.href;
    url.searchParams.set('v',hash);
    const entry={path,hash,key:url.href};
    urls.set(plain,entry);
    if(path.endsWith('/index.html')||path==='index.html')urls.set(new URL('.',plain).href,entry);
    const first=!path.startsWith('assets/')||/^assets\/(covers|avatars|icons)\/|^assets\/(pub\/tapBar.webp|characters\/catalog.js|birdeckel.svg)$/.test(path);
    (first?shell:rest).push(entry)
  }
  const all=shell.concat(rest),running=new Map();
  let preparing,complete=false;
  async function report(state,count){
    const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const page of pages)page.postMessage({type:'offline',version,state,count,total:all.length})
  }
  // Имя файла может остаться прежним. Ключ включает контрольную сумму содержимого.
  async function download(cache,entry,reuse){
    let response=reuse&&await caches.match(entry.key);
    if(!response){
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),30000);
      try{
        response=await fetch(entry.key,{integrity:'sha256-'+entry.hash,priority:'low',
          credentials:'omit',redirect:'error',signal:abort.signal});
        if(response.status!==200)throw Error('Не загружен '+entry.path)
      }finally{clearTimeout(timer)}
    }
    await cache.put(entry.key,response)
  }
  function ensure(cache,entry,reuse=false){
    if(!running.has(entry.key)){
      running.set(entry.key,download(cache,entry,reuse).finally(()=>running.delete(entry.key)))
    }
    return running.get(entry.key)
  }
  async function fill(entries,reuse=false){
    const cache=await caches.open(name);
    const saved=new Set((await cache.keys()).map(request=>request.url));
    const queue=entries.filter(item=>!saved.has(item.key));
    let count=entries.length-queue.length,index=0,failed;
    if(entries===all&&queue.length)await report('loading',count);
    async function next(){
      while(!failed&&index<queue.length){
        try{
          await ensure(cache,queue[index++],reuse);
          count++;
          if(entries===all&&count%16===0)await report('loading',count)
        }catch(error){failed=error}
      }
    }
    await Promise.all([next(),next(),next()]);
    if(failed)throw failed;
    if(entries===all)await report('ready',count)
  }
  // Переключаем все окна вместе. Даже свёрнутую партию оставляем на старой версии.
  const isMenu=client=>{
    const url=new URL(client.url);
    url.search='';url.hash='';
    return url.href===root||url.href===root+'index.html'
  };
  let menus=[],applying=false;
  async function applyUpdate(){
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const pages=windows.filter(page=>page.url.startsWith(root));
    if(applying||pages.some(page=>!isMenu(page)))return;
    applying=true;
    menus=pages.map(page=>page.id);
    self.skipWaiting().catch(()=>{applying=false})
  }
  async function install(){
    if(!self.registration.active)return fill(shell);
    await fill(all,true);
    await applyUpdate()
  }
  self.addEventListener('install',event=>event.waitUntil(install()));
  async function prepare(){
    if(complete)return report('ready',all.length);
    if(!preparing){
      preparing=fill(all).then(async()=>{
        complete=true;
        if(self.registration.waiting||self.registration.installing)return;
        for(const key of await caches.keys()){
          if(key!==name&&/^barevich-offline-[a-f0-9]{64}$/.test(key))await caches.delete(key)
        }
      }).catch(()=>report('partial',0)).finally(()=>{preparing=null})
    }
    return preparing
  }
  async function activate(){
    await self.clients.claim();
    // Старое меню ещё не умеет обновляться. Не ждём навигацию внутри activate:
    // её запросы обслужит уже активный обработчик.
    for(const id of menus){
      const page=await self.clients.get(id);
      if(page&&isMenu(page))page.navigate(page.url).catch(()=>{})
    }
  }
  self.addEventListener('activate',event=>event.waitUntil(activate()));
  self.addEventListener('message',event=>{
    if(event.data?.type==='apply-update'&&event.source&&isMenu(event.source)&&
      self.registration.waiting)event.waitUntil(applyUpdate());
    if(event.data?.type==='prepare-offline')event.waitUntil(prepare())
  });

  // Браузер может запросить часть вступления вместо всего файла.
  async function audioRange(response,range){
    const match=/^bytes=(\d+)-(\d*)$/.exec(range);
    if(!match)return response;
    const blob=await response.blob(),start=Number(match[1]);
    const end=Math.min(blob.size-1,match[2]?Number(match[2]):blob.size-1);
    if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
    return new Response(blob.slice(start,end+1),{status:206,headers:{
      'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Accept-Ranges':'bytes',
      'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
    }})
  }
  async function respond(request,entry){
    try{
      const cache=await caches.open(name);
      let response=await cache.match(entry.key);
      if(!response){
        await ensure(cache,entry);
        response=await cache.match(entry.key)
      }
      if(response){
        const range=request.headers.get('Range');
        return range&&entry.path.endsWith('.mp3')?audioRange(response,range):response
      }
    }catch{}
    // При нехватке места оставляем обычную сетевую загрузку.
    try{return await fetch(request)}catch{
      if(request.mode!=='navigate')return Response.error();
      return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+
        '<title>Баревич</title><body style="background:#180b0d;color:#ffedc5;text-align:center;font:18px Arial;padding:12vh 1em">'+
        '<h1>Нет подключения</h1><p>Для загрузки этой игры нужен интернет.</p>'+
        '<button onclick="location.reload()" style="font:inherit;padding:12px">Повторить</button> '+
        '<a style="color:#ffbf42" href="'+root+'">В меню</a></body></html>',
        {status:503,headers:{'Content-Type':'text/html; charset=utf-8'}})
    }
  }
  self.addEventListener('fetch',event=>{
    if(event.request.method!=='GET')return;
    const url=new URL(event.request.url);
    url.search='';url.hash='';
    const entry=urls.get(url.href);
    if(entry)event.respondWith(respond(event.request,entry))
  })
})();
