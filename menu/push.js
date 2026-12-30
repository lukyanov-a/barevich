'use strict';
(()=>{
  // Без настроенного приёмника меню не запрашивает даже состояние разрешения.
  const address=document.querySelector('meta[name="push-receiver"]')?.content.trim();
  if(!address||!window.isSecureContext||location.protocol==='file:')return;
  let receiver;
  try{receiver=new URL(address)}catch{return}
  const local=receiver.hostname==='127.0.0.1'&&receiver.origin===location.origin;
  if((receiver.protocol!=='https:'&&!local)||receiver.username||receiver.password)return;

  // Открытый ключ VAPID. Браузер хранит саму подписку вне профиля игрока.
  const key='BNjRAeT0YcoE-qDm72wXnWWFBee8KHsSWI2vTwh-aHUQPeMCqcO_gcxRHZV3zd_KgUNrbQSfPcmlodqPOEYVSS4';
  const bell=document.getElementById('bell'),panel=document.getElementById('pushPanel');
  const back=document.getElementById('pushBack');
  const status=document.getElementById('pushStatus'),action=document.getElementById('pushAction');
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const installed=navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const supported='serviceWorker' in navigator&&
    'PushManager' in window&&'Notification' in window&&'ServiceWorkerRegistration' in window&&
    'showNotification' in ServiceWorkerRegistration.prototype;
  const choice='barevich.push.choice';
  let busy=false,offer=false,ready=false,registration,answered='',manualPending=false;
  function decision(){
    try{return localStorage.getItem(choice)||answered}catch{return answered}
  }
  function remember(value){
    answered=value;
    try{localStorage.setItem(choice,value)}catch{}
  }
  function sync(subscription){
    // Передаём данные обработчику и сразу возвращаем управление меню.
    registration?.active?.postMessage({type:'subscription',receiver:receiver.href,subscription:subscription?.toJSON()??null})
  }
  function dismiss(){
    if(offer)remember('no');
    offer=false;
    panel.close()
  }
  function question(){
    offer=true;
    back.textContent='Нет, спасибо';
    document.getElementById('pushTitle').textContent='Подписаться на уведомления?';
    panel.showModal()
  }
  function settings(){
    offer=false;
    back.textContent='Назад';
    document.getElementById('pushTitle').textContent='Уведомления'
  }

  function mark(active){
    bell.classList.toggle('subscribed',active);
    bell.title=active?'Уведомления включены':'Уведомления';
    bell.setAttribute('aria-label',bell.title)
  }
  function show(text,label,run){
    status.textContent=text;
    action.hidden=!run;
    action.textContent=label||'';
    action.onclick=run||null
  }
  function blocked(){
    mark(false);
    show(ios?'Разреши уведомления для «Баревича» в настройках iPhone или iPad.':
      'Браузер блокирует уведомления. Разреши их для этого сайта в настройках браузера.')
  }
  function display(manager,subscription){
    if(Notification.permission==='denied')return blocked();
    mark(!!subscription);
    if(subscription){
      show('Подписка на этом устройстве активна. Рассылки ещё не начались.',
        'Отписаться',()=>change(manager,subscription))
    }else{
      show('Узнавай о новых играх и обновлениях «Баревича». Отписаться можно здесь.',
        'Подписаться',()=>change(manager,null))
    }
  }
  async function change(manager,subscription){
    if(busy)return;
    const first=offer;
    settings();
    busy=true;
    show(subscription?'Отключаем уведомления…':'Оформляем подписку…');
    try{
      if(subscription){
        await subscription.unsubscribe();
        const current=await manager.getSubscription();
        if(current)throw Error();
        remember('no');
        sync(null);
        display(manager,null)
      }else{
        // iOS требует вызова прямо при нажатии, без ожидания регистрации обработчика.
        const applicationServerKey=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
        const current=await manager.subscribe({userVisibleOnly:true,applicationServerKey});
        remember('yes');
        sync(current);
        display(manager,current);
        if(first)panel.close()
      }
    }catch(error){
      if(Notification.permission==='denied'){
        remember('no');blocked()
      }
      else if(error.name==='NotAllowedError'&&!subscription){
        remember('no');
        show('Уведомления выключены. Для подписки нужно разрешение.','Подписаться',()=>change(manager,null))
      }
      else show(subscription?'Не удалось отписаться. Проверь подключение.':'Не удалось подписаться. Проверь подключение.',
        'Проверить подписку',()=>check(true))
    }finally{busy=false}
  }
  async function check(manual=false){
    if(!ready)return;
    if(busy){
      if(manual)manualPending=true;
      return
    }
    if(ios&&!installed)return show('Нажми «Поделиться» → «На экран Домой». Открой игру с новой иконки и снова нажми колокольчик.');
    if(!supported)return show('Этот браузер не поддерживает уведомления для игры.');
    const denied=Notification.permission==='denied';
    if(denied)blocked();
    const skip=denied||decision()==='no'&&!manual;
    busy=true;
    if(manual&&!denied)show('Проверяем подписку…');
    try{
      const service=navigator.serviceWorker;
      if(skip){
        // Повторяем неподтверждённую отписку, если обработчик уже установлен.
        registration??=await service.getRegistration();
        mark(false);
        sync(null);
        return
      }
      if(!registration?.active){
        await service.register('push-worker.js',{updateViaCache:'none'});
        registration=await service.ready
      }
      const manager=registration.pushManager;
      const subscription=await manager.getSubscription();
      if(subscription)remember('yes');
      if(subscription||decision()==='yes')sync(subscription);
      display(manager,subscription);
      if(!manual&&!subscription&&!decision()&&!document.hidden&&innerWidth>innerHeight&&
        document.getElementById('gameLoader').hidden&&!document.querySelector('dialog[open]'))question()
    }catch{
      if(!denied)show('Не удалось проверить подписку. Проверь подключение.','Повторить',()=>check(true))
    }finally{
      busy=false;
      if(manualPending){
        manualPending=false;
        if(panel.open)check(true)
      }
    }
  }
  bell.onclick=()=>{
    settings();
    panel.showModal();
    show('Проверяем подписку…');
    check(true)
  };
  back.onclick=dismiss;
  panel.oncancel=e=>{e.preventDefault();dismiss()};
  function refresh(){
    if(ready&&!document.hidden&&!panel.open)check()
  }
  menuReady.then(()=>{
    if(!document.getElementById('gameLoader').hidden)return;
    ready=true;
    bell.hidden=false;
    requestAnimationFrame(refresh)
  });
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('online',()=>{
    if(panel.open&&!offer&&!busy)check(true);
    else refresh()
  });
  matchMedia('(orientation: landscape)').addEventListener('change',e=>{if(e.matches)refresh()})
})();
