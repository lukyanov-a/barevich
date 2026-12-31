'use strict';
// Подключаем перед разметкой. Считаем готовые изображения, включая декодирование.
const GameLoader=(()=>{
  const home=document.currentScript.hasAttribute('data-home');
  const screen=document.createElement('div');
  screen.id='gameLoader';
  screen.setAttribute('role','status');
  screen.innerHTML='<strong></strong><div><span>Загрузка…</span><b></b></div><progress aria-label="Загружено изображений"></progress>';
  const [title,row,bar]=screen.children;
  title.textContent=home?'Баревич':document.title.split(' · ')[0];
  document.body.append(screen);

  // Портретная ориентация включает квадрат. Доступ открывается только при ширине > высоты.
  const portrait=matchMedia('(orientation: portrait)');
  const notice=document.createElement('div');
  notice.id='rotateDevice';
  const touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
  // В Safari жест масштабирования может начаться независимо от touch-action.
  if(touch)document.addEventListener('gesturestart',event=>event.preventDefault(),{passive:false});
  const message=touch?'Поверните телефон горизонтально':'Расширьте окно по горизонтали';
  // Изолируем системное окно от стилей и обработчиков игровых dialog.
  const shadow=notice.attachShadow({mode:'open'});
  shadow.innerHTML='<dialog part="prompt" aria-label="'+message+'"><slot></slot></dialog>';
  const prompt=shadow.querySelector('dialog');
  prompt.oncancel=e=>e.preventDefault();
  notice.innerHTML='<svg viewBox="0 0 128 128" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    '<path d="M17 53a48 48 0 0 1 74-28m-2-15 4 17-17 3"/>'+
    '<g><rect x="22" y="46" width="84" height="48" rx="8"/><path d="M95 65v10"/></g></svg>'+
    '<strong>'+message+'</strong>';
  document.body.append(notice);
  let started=false,resume;
  // Если во время поворота завершился раунд, подсказка остаётся выше окна итогов.
  const dialogs=new MutationObserver(changes=>{
    if(prompt.open&&changes.some(({target})=>target.matches('dialog[open]'))){
      prompt.close();
      prompt.showModal()
    }
  });
  function orient(){
    if(portrait.matches){
      if(started&&!resume)resume=GameUI.freezeForRotation();
      notice.classList.toggle('paused',!!resume);
      if(!prompt.open)prompt.showModal();
      dialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
    }else{
      dialogs.disconnect();
      prompt.close();
      notice.classList.remove('paused');
      if(resume&&!document.hidden){
        const play=resume;
        resume=null;
        play()
      }
    }
  }
  portrait.addEventListener('change',orient);
  document.addEventListener('visibilitychange',()=>{if(resume&&!document.hidden)orient()});
  orient();
  async function landscape(){
    while(portrait.matches)await new Promise(resolve=>portrait.addEventListener('change',resolve,{once:true}))
  }

  const sources=new Map();
  let reveal=0;
  let done=0,jobs=1; // Первая задача — запуск страницы.
  function update(){
    if(screen.hidden||screen.classList.contains('failed'))return;
    const total=sources.size;
    if(!total)return;
    bar.max=total;
    bar.value=done;
    row.lastChild.textContent=done+' / '+total;
    row.firstChild.textContent=done===total?'Подготовка…':'Загрузка…'
  }
  function track(src,task){
    if(!jobs||sources.has(src))return task;
    if(!reveal)screen.hidden=false;
    const pending=task.finally(()=>{
      // Запоздалый ответ после ошибки не относится к повторной попытке.
      if(sources.get(src)===pending){done++;update()}
    });
    sources.set(src,pending);
    update();
    return pending
  }
  function decode(image){
    return track(image.src,image.decode())
  }
  // Держим только ближайший набор. Два фоновых запроса оставляют место основной сцене.
  const ahead=new Map();
  let active=0;
  function pump(){
    for(const [url,entry] of ahead){
      if(active>=2)break;
      if(entry.pending)continue;
      active++;
      const img=new Image();
      img.fetchPriority='low';
      img.src=url;
      entry.pending=img.decode().then(()=>entry.image=img,()=>null).finally(()=>{
        active--;
        if(!entry.image&&ahead.get(url)===entry)ahead.delete(url);
        pump()
      })
    }
  }
  function prefetch(urls){
    const wanted=new Set(urls.map(src=>new URL(src,document.baseURI).href));
    for(const url of ahead.keys())if(!wanted.has(url))ahead.delete(url);
    for(const url of wanted)if(!ahead.has(url))ahead.set(url,{});
    pump()
  }
  function preload(src){
    const url=new URL(src,document.baseURI).href;
    if(sources.has(url))return sources.get(url);
    const image=new Image();
    image.src=url;
    return decode(image)
  }
  async function image(cache,key,src){
    if(cache[key])return;
    const url=new URL(src,document.baseURI).href;
    const entry=ahead.get(url);
    ahead.delete(url);
    if(entry?.image){cache[key]=entry.image;return}
    if(entry?.pending){
      // Если фоновая попытка не удалась, повторяем её как обычную загрузку.
      const img=await track(url,entry.pending.then(async ready=>{
        if(ready)return ready;
        const retry=new Image();
        retry.src=url;
        await retry.decode();
        return retry
      }));
      cache[key]=img;
      return
    }
    const img=new Image();
    img.src=src;
    await decode(img);
    cache[key]=img
  }
  // Готовим следующий набор отдельно. Общие изображения переходят по ссылке.
  // При запуске публикуем сразу, при смене — вместе с остальными частями сцены.
  async function bundle(cache,files,stage=apply=>apply()){
    const next={};
    await Promise.all(Object.entries(files).map(([key,src])=>{
      if(cache[key]?.src===new URL(src,document.baseURI).href)next[key]=cache[key];
      else return image(next,key,src)
    }));
    stage(()=>{
      for(const key of Object.keys(cache))if(!(key in next))delete cache[key];
      Object.assign(cache,next)
    })
  }
  function releaseCanvas(canvas){
    canvas.width=canvas.height=0
  }
  function clearPanel(root){
    root.querySelectorAll('canvas').forEach(releaseCanvas);
    root.replaceChildren()
  }
  function finish(){
    jobs--;
    if(jobs)return;
    clearTimeout(reveal);reveal=0;
    if(screen.classList.contains('failed'))return;
    screen.hidden=true;
    screen.classList.add('transition');
    sources.clear();
    done=0
  }
  // На коротком переходе внутри партии оставляем последний кадр на экране.
  function during(prepare,apply,retry){
    if(!jobs)reveal=setTimeout(()=>{
      reveal=0;
      if(sources.size){screen.hidden=false;update()}
    },180);
    return transition(prepare,apply,retry)
  }
  async function transition(prepare,apply,retry){
    jobs++;
    try{
      await prepare();
      if(apply)await landscape();
      retry=null;
      if(!screen.classList.contains('failed'))await apply?.()
    }catch(error){failed(error,retry)}
    finally{finish()}
  }
  function change(prepare,i,apply){
    if(!screen.hidden||reveal)return;
    if(!prepare)return apply(i);
    const staged=[];
    return transition(()=>prepare(i,commit=>staged.push(commit)),()=>{
      for(const commit of staged)commit();
      return apply(i)
    },()=>change(prepare,i,apply))
  }
  // Читаем фактические фоны после применения CSS, включая фон для текущего размера экрана.
  function panel(root,selector){
    const urls=new Set();
    function background(node,pseudo){
      const style=getComputedStyle(node,pseudo);
      for(const match of style.backgroundImage.matchAll(/url\("([^"]+)"\)/g))urls.add(match[1])
    }
    background(root);
    if(selector)for(const node of root.querySelectorAll(selector)){
      if(node instanceof HTMLImageElement)urls.add(node.currentSrc||node.src);
      else{
        background(node);
        background(node,'::before');
        background(node,'::after')
      }
    }
    return transition(()=>Promise.all([...urls].map(preload)))
  }
  function block(e){
    if(!portrait.matches&&((screen.hidden&&!reveal)||screen.classList.contains('failed')))return;
    e.stopImmediatePropagation();
    if(e.cancelable)e.preventDefault()
  }
  for(const type of ['keydown','pointerdown','click'])window.addEventListener(type,block,true);
  // Жест мог начаться до смены ориентации.
  for(const type of ['pointermove','pointerup','contextmenu','wheel']){
    window.addEventListener(type,e=>{if(portrait.matches)block(e)},{capture:true,passive:false})
  }
  function failed(error,repeat){
    if(screen.classList.contains('failed'))return;
    screen.hidden=false;
    console.error(error);
    // Открытая пауза делает кнопку повтора недоступной за модальным окном.
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    screen.classList.add('failed');
    screen.textContent=!navigator.onLine?'Нет интернета. Подключись к сети, чтобы загрузить недостающие файлы.':
      home?'Не удалось открыть сборник':'Не удалось загрузить игру';
    const retry=document.createElement('button');
    retry.textContent='Повторить';
    retry.onclick=()=>{
      if(!repeat)return location.reload();
      screen.replaceChildren(title,row,bar);
      screen.classList.remove('failed');
      screen.hidden=true;
      sources.clear();
      done=0;
      repeat()
    };
    screen.append(retry);
    if(!home){
      const back=document.createElement('a');
      back.href='../../index.html';
      back.textContent='В меню';
      screen.append(back)
    }
    retry.focus()
  }
  function scriptError(e){
    if(e.target instanceof HTMLScriptElement)failed('Не загружен скрипт '+e.target.src)
  }
  function metrika(id){
    const src='https://mc.yandex.ru/metrika/tag.js?id='+id;
    if(Array.from(document.scripts).some(script=>script.src===src))return;
    const ym=window.ym=window.ym||function(){(ym.a=ym.a||[]).push(arguments)};
    ym.l=ym.l||Date.now();
    ym(id,'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',
      referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});
    const script=document.createElement('script');
    script.async=true;
    script.fetchPriority='low';
    script.src=src;
    document.head.append(script)
  }
  window.addEventListener('error',scriptError,true);
  async function run(assets,begin){
    try{
      const ui=GameUI.loadInterface();
      const [data]=await Promise.all([assets,ui]);
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(screen.classList.contains('failed'))return;
      await begin?.(data);
      started=true;
      if(portrait.matches)orient();
      const match=document.getElementById('match');
      if(match&&!match.hidden)await panel(match,'.portrait,.lives > *')
    }catch(error){failed(error)}
    finally{
      window.removeEventListener('error',scriptError,true);
      finish()
    }
    // Метрика не входит в загрузку игры. Её блокировка не должна открывать окно повтора.
    const id=Number(document.body.dataset.metrika);
    if(started)window.dispatchEvent(new Event('barevich-ready'));
    if(started&&id&&navigator.onLine){
      const schedule=()=>setTimeout(()=>metrika(id),0);
      if(document.readyState==='complete')schedule();
      else window.addEventListener('load',schedule,{once:true})
    }
  }
  return {home,run,decode,preload,prefetch,image,bundle,change,transition,during,panel,releaseCanvas,clearPanel}
})();
