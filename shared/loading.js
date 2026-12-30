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
  // Адрес уже запрошен только в рамках текущего перехода. После выгрузки
  // браузер сам решает, взять файл из HTTP-кеша или загрузить заново.
  function decode(image){
    const src=image.src;
    if(!jobs||sources.has(src))return image.decode();
    screen.hidden=false;
    const pending=image.decode().finally(()=>{
      // Запоздалый ответ после ошибки не относится к повторной попытке.
      if(sources.get(src)===pending){done++;update()}
    });
    sources.set(src,pending);
    update();
    return pending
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
    if(jobs||screen.classList.contains('failed'))return;
    screen.hidden=true;
    screen.classList.add('transition');
    sources.clear();
    done=0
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
    if(!screen.hidden)return;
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
    if(!portrait.matches&&(screen.hidden||screen.classList.contains('failed')))return;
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
    screen.textContent=home?'Не удалось открыть сборник':'Не удалось загрузить игру';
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
  }
  return {home,run,decode,preload,image,bundle,change,transition,panel,releaseCanvas,clearPanel}
})();
