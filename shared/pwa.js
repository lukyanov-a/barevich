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
  let state='loading',progress=0,details=false,version='',status='';
  const checking='Проверяем обновления…';
  let registration,waitingTimer,starting=false;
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
    el('appMessage').textContent=ready?'Все '+Catalog.length+' игр доступны без сети.':
      !online?'Часть файлов ещё не сохранена. Загрузка продолжится при подключении к сети.':
      loading?'Сохраняем игры на устройстве · '+progress+'%. Можно играть, пока идёт загрузка.':
      'Не удалось сохранить все игры. Проверь подключение и свободное место на устройстве.';
    el('appVersion').textContent=['Версия '+releases.length,version&&'Сборка '+version,online&&status].filter(Boolean).join(' · ');
    const retry=el('appRetry');
    retry.hidden=!online||(!ready&&state!=='partial');
    retry.disabled=starting||!!registration?.installing;
    retry.textContent=state==='partial'?'Повторить загрузку':registration?.waiting?'Применить обновление':'Проверить обновления'
  }
  function show(title,message){
    details=!title;
    el('appTitle').textContent=title||'';
    el('appMessage').textContent=message||'';
    el('appVersion').textContent='';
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
    el('appRetry').onclick=()=>start(true);
    el('offline').hidden=false;
    el('offline').onclick=()=>show();
    refresh()
  }
  function applyWaiting(){
    clearTimeout(waitingTimer);
    if(!home||!registration?.waiting)return;
    status='Обновление готово. Выйди из открытых партий в меню.';
    // Даём меню завершить запросы к прежней версии перед переключением.
    function activate(){
      if(!registration.waiting)return;
      registration.waiting.postMessage({type:'apply-update'});
      waitingTimer=setTimeout(activate,5000)
    }
    waitingTimer=setTimeout(activate,1500);
    refresh()
  }
  function watchUpdate(){
    const worker=registration.installing;
    if(!worker)return;
    if(registration.active)status='Загружаем обновление…';
    refresh();
    worker.addEventListener('statechange',()=>{
      if(worker.state==='redundant'){
        if(!registration.active)state='partial';
        else status='Не удалось загрузить обновление. Попробуй ещё раз.'
      }
      if(worker.state==='installed')applyWaiting();
      refresh()
    })
  }
  async function start(manual=false){
    if(starting)return;
    if(!window.isSecureContext||!navigator.serviceWorker){
      state='partial';refresh();return
    }
    const service=navigator.serviceWorker;
    starting=true;
    if(state!=='ready'){state='loading';refresh()}
    try{
      if(!registration||!(registration.active||registration.installing)){
        registration=await service.register(new URL('push-worker.js',root),{updateViaCache:'none'})
          .catch(()=>service.getRegistration());
        if(!registration)throw Error();
        registration.addEventListener('updatefound',watchUpdate);
        watchUpdate()
      }
      const reg=registration;
      if(!reg.active&&!reg.installing)throw Error();
      const prepare=active=>active.postMessage({type:'prepare-offline'});
      if(!reg.active){
        service.ready.then(current=>prepare(current.active)).catch(()=>{});
        return
      }
      prepare(reg.active);
      if(reg.waiting)return applyWaiting();
      if(!navigator.onLine||reg.installing)return;
      status=checking;refresh();
      try{
        // Браузер сверяет обработчик и импортированный список файлов с сервером.
        await reg.update();
        if(reg.waiting)applyWaiting();
        else if(!reg.installing&&status===checking)status=manual?'Установлена последняя версия.':''
      }catch{status='Не удалось проверить обновления. Попробуй ещё раз.'}
    }catch{state='partial';refresh()}
    finally{starting=false;refresh()}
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
    // Если браузер не разрешил обработчику открыть меню заново, обновим его здесь.
    if(home&&navigator.serviceWorker?.controller){
      navigator.serviceWorker.addEventListener('controllerchange',()=>{
        setTimeout(()=>location.reload(),1500)
      },{once:true})
    }
    navigator.serviceWorker?.addEventListener('message',({data,source})=>{
      if(data?.type!=='offline'||source!==navigator.serviceWorker.controller)return;
      version=data.version?.slice(0,8)||'';
      state=data.state;
      progress=Math.floor(100*data.count/data.total);
      refresh()
    });
    window.addEventListener('offline',refresh);
    window.addEventListener('online',()=>{refresh();start()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)start()});
    window.addEventListener('pageshow',event=>{if(event.persisted)start()});
    if(home)setInterval(()=>{if(!document.hidden)start()},5*60*1000);
    start()
  },{once:true})
})();
