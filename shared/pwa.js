'use strict';
(()=>{
  const home=GameLoader.home,root=new URL('../',document.currentScript.src);
  const el=id=>document.getElementById(id);
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  let prompt,installed=navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const web=location.protocol!=='file:';
  function installButton(){
    if(el('install'))el('install').hidden=!!installed||!(prompt||ios)
  }
  if(web&&home){
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();prompt=event;installButton()
    });
    window.addEventListener('appinstalled',()=>{
      installed=true;prompt=null;installButton()
    })
  }
  let state='loading',progress=0,waiting=false,details=false;
  function refresh(){
    if(!home)return;
    const button=el('offline'),online=navigator.onLine;
    const ready=state==='ready',loading=state==='loading'&&online;
    button.classList.toggle('loading',loading);
    button.classList.toggle('ready',ready);
    button.classList.toggle('disconnected',!online||state==='partial');
    button.querySelector('span').textContent=progress+'%';
    button.title=!online?'Нет интернета':ready?'Можно играть без интернета':
      loading?'Сохранение игр · '+progress+'%':'Не все игры сохранены';
    button.setAttribute('aria-label',button.title);
    if(!details)return;
    el('appTitle').textContent=online?'Игра без интернета':'Нет интернета';
    el('appMessage').textContent=ready?'Все 12 игр доступны без сети.'+
      (waiting?' Обновление готово. Закрой все окна игры и открой её снова.':''):
      !online?'Часть файлов ещё не сохранена. Загрузка продолжится при подключении к сети.':
      loading?'Сохраняем игры на устройстве · '+progress+'%. Можно играть, пока идёт загрузка.':
      'Не удалось сохранить все игры. Проверь подключение и свободное место на устройстве.';
    el('appRetry').hidden=!online||state!=='partial'
  }
  function show(title,message){
    details=!title;
    el('appTitle').textContent=title||'';
    el('appMessage').textContent=message||'';
    el('appRetry').hidden=true;
    refresh();
    el('appPanel').showModal()
  }
  function menu(){
    installButton();
    el('install').onclick=async()=>{
      if(!prompt){
        show('Установить игру','Нажми «Поделиться» → «На экран Домой». Выбери «Открыть как веб-приложение» и нажми «Добавить».');
        return
      }
      const event=prompt;
      prompt=null;installButton();
      try{await event.prompt()}catch{show('Установить игру','Открой меню браузера и выбери установку приложения.')}
    };
    el('appBack').onclick=()=>el('appPanel').close();
    el('appRetry').onclick=()=>start();
    el('offline').hidden=false;
    el('offline').onclick=()=>show();
    refresh()
  }
  let starting=false;
  async function start(){
    if(starting)return;
    if(!window.isSecureContext||!navigator.serviceWorker){
      state='partial';refresh();return
    }
    const service=navigator.serviceWorker;
    starting=true;
    if(state!=='ready'){state='loading';refresh()}
    try{
      const reg=await service.register(new URL('push-worker.js',root),{updateViaCache:'none'})
        .catch(()=>service.getRegistration());
      if(!reg)throw Error();
      const worker=reg.active||reg.installing;
      if(!worker)throw Error();
      if(!reg.active){
        worker.addEventListener('statechange',()=>{
          if(worker.state==='redundant'&&!reg.active){state='partial';refresh()}
        })
      }
      function update(){
        waiting=!!reg.waiting;
        refresh()
      }
      update();
      reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',update));
      if(reg.installing)reg.installing.addEventListener('statechange',update);
      const prepare=active=>active.postMessage({type:'prepare-offline'});
      if(reg.active)prepare(reg.active);
      else service.ready.then(current=>prepare(current.active)).catch(()=>{})
    }catch{state='partial';refresh()}
    finally{starting=false}
  }

  // Держим экран включённым только во время видимой партии.
  function watchScreen(){
    if(!navigator.wakeLock)return;
    let lock,pending=false,visible=true;
    const landscape=matchMedia('(orientation: landscape)');
    const playing=()=>visible&&!document.hidden&&landscape.matches&&!document.querySelector('dialog[open]');
    async function sync(){
      if(!playing()){
        if(lock){lock.release().catch(()=>{});lock=null}
        return
      }
      if(lock||pending)return;
      pending=true;
      try{
        const next=await navigator.wakeLock.request('screen');
        if(!playing())await next.release();
        else{
          lock=next;
          next.addEventListener('release',()=>{if(lock===next)lock=null},{once:true})
        }
      }catch{}finally{pending=false}
    }
    new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
    document.addEventListener('visibilitychange',sync);
    landscape.addEventListener('change',sync);
    window.addEventListener('pagehide',()=>{visible=false;sync()});
    window.addEventListener('pageshow',()=>{visible=true;sync()});
    sync()
  }
  window.addEventListener('barevich-ready',()=>{
    if(!home)watchScreen();
    if(!web)return;
    if(home)menu();
    navigator.serviceWorker?.addEventListener('message',({data})=>{
      if(data?.type!=='offline')return;
      state=data.state;
      progress=Math.floor(100*data.count/data.total);
      refresh()
    });
    window.addEventListener('offline',refresh);
    window.addEventListener('online',()=>{refresh();start()});
    start()
  },{once:true})
})();
