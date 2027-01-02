'use strict';
// Игра управляет партией и паузой. Общая панель отвечает за переходы и выбор героя.
const GameUI=(()=>{
  const root=new URL('.',document.currentScript.src);
  // Имя, границы фигуры на листе и центр лица для маленького портрета.
  const reactions=new Map();
  function sheetArt(file,frames){
    const image=new Image();
    image.src=Characters.url(file);
    for(const [name,...bounds] of frames)reactions.set(name,{image,bounds});
    return GameLoader.decode(image)
  }
  const heroFrames=[
      ['Вова',8,18,444,418,234,130],['Динарыч',449,14,887,418,664,130],
      ['Серёжа',891,20,1326,418,1106,132],['Виталя',1330,19,1771,418,1537,132],
      ['Лена',6,451,445,853,216,568],['Герман',448,457,887,853,652,573],
      ['Толя',892,452,1326,852,1095,568],['Баревич',1330,458,1773,853,1530,575]
  ];
  const reactionUrl=name=>new URL('../assets/guests/'+name+'/wow.webp',root);
  let heroesReady;
  function loadReactions(){
    return heroesReady??=Promise.allSettled([sheetArt('Группы/Удивление',heroFrames)])
  }
  // Для одной реакции на табло достаточно портрета текущего игрока.
  async function singleReaction(name){
    const bounds=heroFrames.find(row=>row[0]===name);
    if(!bounds)return;
    const [,left,top,right,bottom,x,y]=bounds;
    const image=new Image();
    image.src=reactionUrl(name);
    try{await GameLoader.decode(image)}catch{return}
    return {image,bounds:[0,0,right-left,bottom-top,x-left,y-top]}
  }
  function loadGuestReactions(){
    return Promise.allSettled([sheetArt('Гости/Удивление',[
      ['Гостья',650,13,1235,575,895,170],
      ['Гостья в фиолетовом',20,610,611,1179,305,774],['Байкер',612,610,1261,1179,934,779]
    ])])
  }
  const avatar=i=>new URL('../assets/avatars/'+Club.heroes[i]+'.webp',root);
  function loadInterface(){
    const assets=[portraitImage?GameLoader.decode(portraitImage):GameLoader.preload(avatar(Club.load().hero))];
    if(GameLoader.home||document.querySelector('link[href$="/bar-controls.css"]')){
      const wall=GameLoader.home||document.querySelector('#stage.bar-sides')?'tapBar':'wall';
      assets.push(GameLoader.preload(new URL('../assets/pub/'+wall+'.webp',root)))
    }
    return Promise.all(assets)
  }
  function surprised(name){
    const frame=reactions.get(name);
    if(!frame?.image.naturalWidth)return null;
    if(!frame.sprite){
      const [x,y,right,bottom]=frame.bounds;
      const sprite=document.createElement('canvas');
      sprite.width=right-x;sprite.height=bottom-y;
      sprite.getContext('2d').drawImage(frame.image,x,y,sprite.width,sprite.height,0,0,sprite.width,sprite.height);
      frame.sprite=sprite
    }
    return frame.sprite
  }
  function releaseReactions(){
    for(const [name,frame] of reactions){
      if(frame.sprite)GameLoader.releaseCanvas(frame.sprite);
      frame.sprite=null;
      // Общий лист героев нужен для реакций на табло во время игры.
      if(!Club.heroes.includes(name))reactions.delete(name)
    }
  }
  let reactionTimer;
  const face=document.createElement('i');
  face.className='surprise-face';face.setAttribute('aria-hidden','true');
  async function surprise(i=game.hero(),parent=bar.querySelector('#hero .face')){
    const name=(names||Club.heroes)[i];
    const frame=reactions.get(name)??await singleReaction(name);
    if(!parent?.isConnected||parent.querySelector('.portrait')?.dataset.name!==name)return;
    if(!frame?.image.naturalWidth)return;
    const {image,bounds:[,top,,bottom,cx,cy]}=frame;
    const size=(bottom-top)*.62,w=image.naturalWidth,h=image.naturalHeight;
    face.style.backgroundImage='url("'+image.src+'")';
    face.style.backgroundSize=100*w/size+'% '+100*h/size+'%';
    face.style.backgroundPosition=100*(cx-size/2)/(w-size)+'% '+100*(cy-size/2)/(h-size)+'%';
    parent.prepend(face);
    clearTimeout(reactionTimer);
    reactionTimer=setTimeout(()=>{face.remove();face.style.removeProperty('background-image')},1450)
  }
  const icons={
    trophy:'M6 3h12v5a6 7 0 0 1-12 0Z M6 5H2q0 7 6 7 M18 5h4q0 7-6 7 M12 15v5 M7 21h10',
    medal:'M8 11 4 2h6l3 7 M16 11l4-9h-5l-3 6 M18 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M12 13v4',
    flame:'M11 2c1 6-5 7-3 12-2-1-3-3-3-4C0 24 20 26 20 13c0-4-4-8-9-11z M12 12c-1 3-4 5-2 8m2-8c4 4 4 6 2 8',
    cringe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7 9l2 1-2 1 M17 9l-2 1 2 1 M8 16q4-3 8 0',
    bell:'M3 17h18l-3-4V9a6 6 0 0 0-12 0v4z M12 3V2 M10 20q2 2 4 0',
    target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 1v5 M12 18v5 M1 12h5 M18 12h5 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    home:'M2 11 12 3 22 11 M5 9v12h5v-7h4v7h5V9',
    settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    changeHero:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M4 21a8 7 0 0 1 16 0',
    swap:'M3 7h17l-4-4 M20 7l-4 4 M21 17H4l4 4 M4 17l4-4',
    resume:'M6 4v16l13-8z',
    restart:'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
    undo:'M9 4 3 10 9 16 M4 10H15Q21 10 21 16Q21 21 15 21',
    menu:'M3 5h18 M3 12h18 M3 19h18',
    sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 4q8 8 0 16',
    fullscreen:'M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5',
    windowed:'M4 9h5V4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5',
    muted:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
    help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.2',
    back:'M20 12H4 M11 5l-7 7 7 7',
    down:'M6 9l6 6 6-6',
    check:'M4 13l5 5L20 6'
  };
  const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(id==='resume'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
  const isFullscreen=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  const page=document.documentElement;
  const enterFullscreen=page.requestFullscreen||page.webkitRequestFullscreen;
  const exitFullscreen=document.exitFullscreen||document.webkitExitFullscreen;
  let switching=false;
  async function toggleFullscreen(button){
    if(switching)return;
    switching=true;
    try{
      if(isFullscreen())await exitFullscreen.call(document);
      else await enterFullscreen.call(page,{navigationUI:'hide'})
    }catch{
      if(button)button.title='Браузер не разрешил сменить режим экрана'
    }finally{switching=false}
  }
  function fullscreenButton(){
    if(!enterFullscreen||!exitFullscreen||!(document.fullscreenEnabled??document.webkitFullscreenEnabled))return null;
    const button=document.createElement('button');
    button.type='button';
    button.className='fullscreen';
    button.setAttribute('aria-label','Полноэкранный режим');
    function sync(){
      const active=isFullscreen();
      button.innerHTML=icon(active?'windowed':'fullscreen');
      button.title=active?'Выйти из полноэкранного режима':'На весь экран';
      button.setAttribute('aria-pressed',String(active))
    }
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('webkitfullscreenchange',sync);
    sync();
    button.onclick=()=>toggleFullscreen(button);
    return button
  }
  const bar=document.createElement('div'),sheet=document.createElement('dialog');
  bar.id='gameNav';
  bar.setAttribute('role','navigation');
  bar.setAttribute('aria-label','Меню игры');
  bar.innerHTML='<button id="back" aria-label="Меню и пауза" title="Меню и пауза" aria-haspopup="dialog">'+icon('menu')+'</button>'+
    '<strong></strong>';
  sheet.id='gameSheet';
  sheet.className='game-panel';
  sheet.setAttribute('aria-labelledby','sheetTitle');
  const [back,title]=bar.children;
  let menu,board,portraitImage;
  let game,names,backAction,lineupKey;
  function mountBar({host,status},portrait=coasterPortrait){
    names=Club.heroes;
    if(!host)document.body.classList.add('with-nav');
    (host??document.body).prepend(bar);
    bar.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};
    if(!status)board=Scoreboard.create(portrait);
    bar.replaceChildren(back,status??board.status,title)
  }
  // Без реакций дуэли достаточно одного изображения для загрузчика и табло.
  function staticPortrait(id){
    const image=new Image();
    image.className='portrait';
    image.alt='';
    image.src=avatar(id);
    portraitImage=image;
    return image
  }
  // Для прототипов вне каталога. Пауза и выход остаются у прототипа.
  function mountScoreboard(openMenu){
    const hero=Club.load().hero;
    mountBar({},staticPortrait);
    board.sync({hero:()=>hero});
    back.onclick=openMenu
  }
  function mount(options){
    game=options;
    if(game.snapshot)window.addEventListener('pagehide',()=>{
      const snapshot=game.snapshot();
      if(snapshot!==undefined)Club.checkpoint(snapshot?{[game.id]:snapshot}:{})
    });
    // При возврате по истории браузер может вернуть прежнюю страницу целиком.
    window.addEventListener('pageshow',event=>{
      if(!event.persisted)return;
      Club.leaveGame(game.id);
      location.reload()
    });
    const sound=document.querySelector('#tools #sound');
    if(sound){
      const full=fullscreenButton();
      if(full){full.classList.add('round');sound.after(full)}
    }
    mountBar(game,game.staticPortrait?staticPortrait:coasterPortrait);
    document.body.append(sheet);
    const card=Catalog.find(item=>item.id===game.id);
    document.title=card.name+' · Баревич';
    menu=GameMenu.create(game,card,{choose,settings,restart,help:()=>help(),exit:leave,cancelGesture:()=>cancelGesture()});
    back.onclick=menu.open
    game.dialog.classList.add('game-panel');
    const dialog=game.dialog.closest('dialog');
    dialog.addEventListener('close',()=>{
      if(dialog.open)return;
      for(const canvas of dialog.querySelectorAll('canvas:not([id])'))GameLoader.releaseCanvas(canvas);
      for(const stats of dialog.querySelectorAll('.result-stats'))stats.remove()
    });
    sync()
  }
  // На листе дуэли 1536 × 1024 обычная поза первая, победная пятая.
  const duelImage=i=>'url("'+Characters.url(Club.heroes[i]+'/Дуэль')+'")';
  function coasterPortrait(i){
    const body=document.createElement('i');
    const cheer=[209,279,202,207,213,218,220,210][i];
    body.className='portrait';
    body.dataset.name=Club.heroes[i];
    body.style.setProperty('--duel',duelImage(i));
    body.style.setProperty('--avatar','url("'+avatar(i)+'")');
    body.style.setProperty('--cheer-x',100*(512+cheer-112)/(1536-224)+'%');
    return body
  }
  // Игры передают готовые итоги. Отрисовка не начисляет награду повторно.
  function result({score,coins,record,stats=[],match,quote,note}){
    const text=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const number=value=>typeof value==='number'?value.toLocaleString('ru-RU'):text(value);
    function total(label,value,symbol){
      const art=symbol==='coin'?'<i class="rs-coin" aria-hidden="true"></i>':icon(symbol);
      return '<span class="rs-total">'+art+'<span>'+label+'</span><strong>'+value+'</strong></span>'
    }
    let html='<span class="rs-totals">'+total('Очки',number(score),'trophy');
    if(coins!=null)html+=total('Монеты','+'+number(coins),'coin');
    else if(record!=null)html+=total('Рекорд',number(record),'medal');
    html+='</span>';
    if(match){
      const [left,points,right]=match;
      html+='<span class="rs-match"><span>'+text(left)+'</span><strong>'+text(points.join(' : '))+'</strong><span>'+text(right)+'</span></span>'
    }
    if(stats.length)html+='<span class="rs-stats">'+stats.map(([label,value,symbol,meter])=>{
      const bar=meter?'<span class="rs-track" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,value))+'%"></i></span>':'';
      return '<span class="rs-stat" data-meter="'+(meter||'')+'">'+(symbol?icon(symbol):'')+
        '<span>'+text(label)+'</span><strong>'+number(value)+(meter?'%':'')+'</strong>'+bar+'</span>'
    }).join('')+'</span>';
    if(note)html+='<span class="rs-note">'+text(note)+'</span>';
    if(quote){
      const [speaker,line]=quote;
      html+='<span class="rs-quote">'+coasterPortrait(speaker).outerHTML+'<span><strong>'+
        text(Club.coaster.names[speaker])+'</strong>'+text(line)+'</span></span>'
    }
    return '<span class="result-stats">'+html+'</span>'
  }
  // У реплик свой порядок. Их выбор не расходует случайные числа партии.
  const nextLine=new Map();
  function pick(...lines){
    if(lines.length===1)return lines[0];
    const key=Array.isArray(lines[0])?lines[0][0]:lines[0];
    const i=nextLine.get(key)??0;
    nextLine.set(key,(i+1)%lines.length);
    return lines[i]
  }
  let speechTimer,lastLine='';
  function quiet(){
    clearTimeout(speechTimer);
    speechTimer=null;
    title.classList.remove('speaking');
    title.textContent=''
  }
  // Обычная подача не перебивает разговор. У промаха и гола приоритет.
  function say([name,...lines],answer){
    if(sheet.open||menu?.visible()||game.dialog.closest('dialog')?.open||document.hidden)return;
    const words=pick(...lines);
    if(words===lastLine)return;
    lastLine=words;
    clearTimeout(speechTimer);
    const speaker=document.createElement('b');
    speaker.textContent=name;
    title.classList.add('speaking');
    title.replaceChildren(speaker,' — '+words);
    speechTimer=setTimeout(()=>{
      quiet();
      if(answer)say(answer)
    },Math.max(2400,words.length*75))
  }
  function aside(line,answer){if(!speechTimer)say(line,answer)}
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&speechTimer)quiet()
  });
  function sync(){
    clearTimeout(reactionTimer);
    face.remove();
    face.style.removeProperty('background-image');
    if(rivalGrid&&!game.home()){
      GameLoader.clearPanel(rivalGrid);
      rivalGrid=null
    }
    lastLine='';
    quiet();
    title.setAttribute('aria-live','polite');
    title.setAttribute('aria-atomic','true');
    back.disabled=game.ready?.()===false;
    board?.sync(game)
  }
  function button(label,fn,id){
    const b=document.createElement('button');
    b.textContent=label;b.onclick=fn;
    if(id)b.id=id;
    return b
  }
  function actions(group,items,kind){
    if(game&&speechTimer)quiet();
    cancelGesture();
    const nodes=items.map(item=>Array.isArray(item)?button(...item):item);
    if(kind==='pause'||kind==='result'){
      nodes.splice(1,0,button('Сменить героя',choose,'changeHero'));
      if(kind==='pause')nodes.splice(2,0,button(game.restartLabel||'Заново',restart,'restartGame'))
    }
    if(kind==='pause'||kind==='step'){
      nodes.push(button('В меню',leave,'toCollection'))
    }
    group.classList.add('game-actions');
    group.replaceChildren(...nodes);
    const panel=group.closest('.game-panel');
    if(panel===game?.dialog){
      panel.classList.toggle('has-result',kind==='result');
      if(kind==='result')GameLoader.panel(panel,'.portrait');
      menu.placeTools(kind==='result'?group:undefined)
    }
    panel.scrollTop=0;
    const info=panel.querySelector('.game-info');
    if(info)info.scrollTop=0
  }
  // Отмена возвращает в то окно, из которого открыли выбор.
  function show(heading,description,cancel){
    if(speechTimer)quiet();
    lineupKey=null;
    backAction=cancel;
    sheet.innerHTML='<h2 id="sheetTitle"></h2><p></p><div class="game-actions"></div>';
    if(!sheet.isConnected)document.body.append(sheet);
    sheet.firstChild.textContent=heading;
    sheet.querySelector('p').textContent=description;
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    return sheet.lastChild
  }
  // Общая справка открывается поверх текущего окна. Только вход с поля
  // останавливает партию и затем возвращает управление игре.
  function help(card=Catalog.find(item=>item.id===game.id),launch){
    if(sheet.open)return;
    const fromField=game&&!document.querySelector('dialog[open]')&&!game.home?.();
    if(fromField&&!game.freeze())return;
    const close=()=>{sheet.close();if(fromField)game.resume()};
    const group=show('Как играть','',close);
    const rules=document.createElement('div');
    rules.className='game-info game-rules';rules.tabIndex=0;
    group.previousElementSibling.replaceWith(rules);
    const paragraph=(value,style='')=>{
      const line=document.createElement('p');
      line.className=style;line.textContent=value;rules.append(line)
    };
    paragraph(card.name,'rule-title');
    paragraph(game?.helpGoal?.()??card.goal,'rule-goal');
    const hero=game?game.hero():Club.load().hero;
    const sections=card.guide?.(hero,game)??[card.rules,card.keys];
    for(const section of sections){
      if(typeof section==='string'){paragraph(section);continue}
      const [key,title,text]=section;
      const row=document.createElement('div'),line=document.createElement('span');
      row.className='rule';
      game?.ruleIcon?.(row,key);
      if(text){
        const label=document.createElement('b');
        label.textContent=title;
        line.append(label,' ',text)
      }else line.textContent=title;
      row.append(line);rules.append(row)
    }
    paragraph(Club.heroes[hero]+' · '+Club.perks[card.id][hero],'rule-perk');
    if(game?.helpNote)paragraph(game.helpNote(),'rule-note');
    if(launch){
      group.append(button('Играть',()=>{close();launch()}))
    }
    group.append(button('Назад',close));
    rules.scrollTop=0;rules.focus({preventScroll:true})
  }
  // Одинаковая прокрутка для обложек игр и портретов героев.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function shelf(label,items){
    return '<div class="shelf" role="group" aria-label="'+label+'">'+
      '<button data-step="-1" aria-label="Прокрутить вверх">'+icon('down')+'</button>'+
      '<div class="covers">'+items+'</div>'+
      '<button data-step="1" aria-label="Прокрутить вниз">'+icon('down')+'</button></div>'
  }
  function updateArrows(slider){
    slider.previousElementSibling.disabled=slider.scrollTop<=1;
    slider.nextElementSibling.disabled=slider.scrollHeight-slider.clientHeight-slider.scrollTop<=1
  }
  // На телефоне браузер сам ведёт список за пальцем и сохраняет инерцию.
  function dragScroll(list){
    let top,touch;
    swipe(list,{
      touchAction:'pan-y',threshold:5,
      accept:e=>{
        touch=e.pointerType==='touch';
        top=list.scrollTop;
        return true
      },
      move:(_,dy)=>{if(!touch)list.scrollTop=top-dy},
      // При нативной прокрутке приходит pointercancel. Если браузер не забрал жест, завершаем его сами.
      swipe:(_,y,dx,dy)=>{if(touch&&y&&list.scrollTop===top)list.scrollTop=top-dy}
    })
  }
  function bindShelf(slider){
    function scroll(direction){
      const step=slider.children[1].offsetTop-slider.children[0].offsetTop;
      slider.scrollBy({top:direction*step,behavior:reduced.matches?'instant':'smooth'})
    }
    slider.onscroll=()=>updateArrows(slider);
    slider.previousElementSibling.onclick=()=>scroll(-1);
    slider.nextElementSibling.onclick=()=>scroll(1);
    dragScroll(slider);
    revealCover(slider)
  }
  function revealCover(slider,animate=false){
    const active=slider?.querySelector('[aria-pressed=true]');
    if(!active)return;
    active.scrollIntoView({block:'nearest',behavior:animate&&!reduced.matches?'smooth':'instant'});
    updateArrows(slider)
  }
  // Панель браузера может уменьшить видимую высоту без изменения высоты страницы.
  function fitScreen(){
    const view=window.visualViewport;
    if(view&&view.scale>1.01)return;
    const height=Math.min(window.innerHeight,view?.height??window.innerHeight);
    if(height<=0)return;
    // При обычном изменении окна CSS обновляет высоту раньше события resize.
    const native=height===window.innerHeight&&CSS.supports('height','100dvh');
    document.documentElement.style.setProperty('--visible-height',native?'':height+'px')
  }
  fitScreen();
  window.visualViewport?.addEventListener('resize',fitScreen);
  window.addEventListener('resize',()=>{
    fitScreen();
    for(const slider of document.querySelectorAll('.shelf .covers'))revealCover(slider)
  });
  sheet.onclose=()=>{
    if(sheet.open)return;
    cancelGesture();
    GameLoader.clearPanel(sheet);
    lineupKey=backAction=null
  };
  sheet.oncancel=e=>{e.preventDefault();backAction()};
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&isFullscreen()){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)toggleFullscreen();
      return
    }
    if(sheet.open){
      e.stopImmediatePropagation();
      if(e.key==='Escape'){e.preventDefault();if(!e.repeat)backAction()}
      else lineupKey?.(e)
    }else if(menu&&menu.key(e)){
      e.stopImmediatePropagation()
    }else if(bar.contains(e.target)&&['Space','Enter'].includes(e.code)){
      e.stopImmediatePropagation()
    }else if(rivalGrid&&game.home()&&!document.querySelector('dialog[open]'))moveRival(e)
  },true);
  function confirmAction(heading,description,label,apply,cancel){
    const group=show(heading,description,cancel);
    actions(group,[['Отмена',cancel],[label,()=>{sheet.close();apply()},'confirmGame']]);
    group.firstChild.focus()
  }
  function restart(){
    const label=game.restartLabel||'Заново';
    confirmAction(game.restartLabel?label+'?':'Начать заново?','Текущая партия завершится.',label,()=>{menu?.close();game.restart()},()=>sheet.close())
  }
  // Выбор обложки действует только на первый запуск в этой вкладке.
  function launchMode(id){
    const key=Club.key('barevich.launch.'+id);
    // До успешной загрузки сохраняем выбор для кнопки повтора.
    let value;
    try{value=sessionStorage.getItem(key)}catch{}
    if(value!=null){
      window.addEventListener('barevich-ready',()=>{
        try{sessionStorage.removeItem(key)}catch{}
      },{once:true})
    }else if(/^#mode=\d+$/.test(location.hash)){
      value=location.hash.slice(6);
      window.addEventListener('barevich-ready',()=>history.replaceState(null,'',location.href.split('#')[0]),{once:true})
    }
    const index=Number(value);
    if(value!=null&&Number.isInteger(index)&&Catalog.find(c=>c.id===id).modes.options()[index])return index
  }
  function settings(focus){
    const {label,current,options,apply}=game.settings;
    modePicker(label,'При смене настройки партия начнётся заново.',options(),current(),(i,name)=>{
      const start=()=>{if(sheet.open)sheet.close();menu.close();GameLoader.change(game.settings.prepare,i,apply)};
      if(game.progress())confirmAction(name+'?','Текущая партия завершится.','Начать заново',start,()=>settings(i));
      else start()
    },focus)
  }
  function modePicker(label,note,options,active,select,focus){
    const cancel=()=>sheet.close();
    const group=show(label,note,cancel);
    if(!note)group.previousElementSibling.hidden=true;
    group.classList.add('settings');
    const items=options.map(([name,note],i)=>{
      const option=button(name,()=>i===active?cancel():select(i,name));
      option.setAttribute('aria-pressed',String(i===active));
      const detail=document.createElement('small');
      detail.textContent=note;
      option.append(detail);
      return option
    });
    items.push(button('Назад',cancel));
    group.replaceChildren(...items);
    lineupKey=e=>{
      const step={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[e.key];
      if(!step)return;
      e.preventDefault();
      items[(items.indexOf(document.activeElement)+step+items.length)%items.length].focus()
    };
    items[Number.isInteger(focus)?focus:active].focus()
  }
  function leave(){
    Club.leaveGame(game.id);
    try{sessionStorage.setItem(Club.key('barevich.cover'),game.id)}catch{}
    location.replace(new URL('../index.html',root).href)
  }
  function lineup({active,selected=active,gameId,traits,cancel,select}){
    if(speechTimer)quiet();
    backAction=cancel;
    let current=active;
    const cards=Club.heroes.map((name,i)=>
      '<button class="cast-person" data-hero="'+i+'" aria-pressed="'+(i===active)+'">'+
      '<span class="cast-photo" aria-hidden="true"></span><span class="cast-name">'+name+'</span>'+
      (i===active?'<i aria-label="В игре">'+icon('check')+'</i>':'')+'</button>').join('');
    sheet.innerHTML='<div class="lineup">'+shelf('Выбор героя',cards)+'</div>'+
      '<div class="cast-scene"><div class="cast-art" aria-hidden="true"></div>'+
      '<h2 id="sheetTitle" aria-live="polite"></h2></div>'+
      '<div class="cast-details"><div class="cast-heading">Способности</div>'+
      '<div class="cast-perks" role="region" aria-label="Способности по играм" tabindex="0"></div></div>';
    const [rail,scene,details]=sheet.children;
    const slider=rail.querySelector('.covers'),perks=details.lastChild;
    const back=button('Назад',cancel,'castBack');
    back.insertAdjacentHTML('afterbegin',icon('back'));
    rail.prepend(back);
    const submit=button('',()=>current===active?cancel():select(current),'pickHero');
    details.append(submit);
    // Сначала выбранная игра и новинка, затем остальные в порядке каталога.
    const games=[...new Set([Catalog.find(g=>g.id===gameId),Catalog.at(-1),...Catalog])];
    for(const {thumb,name} of games){
      const line=document.createElement('div');
      line.innerHTML='<img alt="" draggable="false"><div><b></b><span></span></div>';
      line.firstChild.src=new URL('../'+thumb,root).href;
      line.querySelector('b').textContent=name;
      perks.append(line)
    }
    // На обоих листах позы идут в порядке профиля, по четыре в ряд.
    function portrait(node,i){
      node.dataset.name=Club.heroes[i];
      node.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*100+'%'
    }
    function highlight(i,focus=false){
      current=i;
      for(const card of slider.children)card.setAttribute('aria-pressed',String(+card.dataset.hero===i));
      portrait(scene.firstChild,i);
      GameLoader.panel(scene.firstChild);
      scene.lastChild.textContent=Club.heroes[i];
      games.forEach(({id},index)=>{
        perks.children[index].querySelector('span').textContent=(id===gameId?traits:Club.perks[id])[i]
      });
      perks.scrollTop=0;
      submit.textContent=i===active?'Готово':'Выбрать';
      if(focus)slider.children[i].focus({preventScroll:true});
      revealCover(slider,focus)
    }
    for(const card of slider.children){
      const i=+card.dataset.hero;
      portrait(card.firstChild,i);
      card.onclick=()=>highlight(i)
    }
    function step(dir){
      const n=Club.heroes.length;
      highlight((current+dir+n)%n,true)
    }
    swipe(scene,{swipe:(x,y)=>step(-x||-y)});
    lineupKey=e=>{
      if(e.target===perks&&['ArrowUp','ArrowDown'].includes(e.key))return;
      const dir={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[e.key];
      if(dir){e.preventDefault();step(dir)}
    };
    if(!sheet.open)sheet.showModal();
    bindShelf(slider);
    dragScroll(perks);
    highlight(selected,true);
    GameLoader.panel(sheet,'.cast-person,.cast-photo,.cast-scene,.cast-perks img')
  }
  // Шаг по вертикали равен числу карточек в первом ряду.
  let rivalGrid;
  function moveRival(e){
    if(e.altKey||e.ctrlKey||e.metaKey||!e.key.startsWith('Arrow'))return;
    const cards=[...rivalGrid.children],index=cards.indexOf(document.activeElement);
    const columns=cards.filter(b=>b.offsetTop===cards[0].offsetTop).length;
    const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns}[e.key];
    e.preventDefault();
    cards[index<0?0:(index+step+cards.length)%cards.length].focus()
  }
  function prepareRival(i,stage){
    return Promise.all([GameLoader.preload(avatar(i)),game.prepareRival?.(i,stage)])
  }
  function prepareHero(i,stage){
    return Promise.all([GameLoader.preload(avatar(i)),game?.prepareHero?.(i,stage)])
  }
  function opponents(container,hero,begin,describe){
    rivalGrid=container;
    container.replaceChildren();
    Club.heroes.forEach((name,i)=>{
      if(i===hero)return;
      const card=button('',()=>GameLoader.change(prepareRival,i,begin));
      card.dataset.rival=i;
      const pose=document.createElement('span'),label=document.createElement('strong');
      pose.className='pose';pose.setAttribute('aria-hidden','true');
      pose.style.backgroundImage=duelImage(i);
      label.textContent=name;
      card.append(pose,label);
      if(describe){
        const {summary,detail}=describe(i),line=document.createElement('small');
        line.textContent=summary;
        card.title=detail;
        card.setAttribute('aria-description',detail);
        card.append(line)
      }
      container.append(card)
    });
    GameLoader.panel(container.closest('#lobby'),'.pose')
  }
  // При смене героя сохраняем соперника. Если выбран он сам, меняем их местами.
  function rivalFor(state,hero){
    if(game.home())return undefined;
    return state.rival===hero?state.hero:state.rival
  }
  function roster(options){
    if(!sheet.isConnected)document.body.append(sheet);
    lineup({...options,active:Club.load().hero,traits:Club.perks[options.gameId],cancel:()=>sheet.close(),
      select:i=>GameLoader.change(prepareHero,i,()=>{Club.selectHero(i);sheet.close();options.refresh()})})
  }
  function choose(){
    // Выбор с игрового поля ставит партию на паузу до возврата или смены героя.
    const fromField=!document.querySelector('dialog[open]')&&!game.home?.();
    if(fromField&&(game.ready?.()===false||!game.freeze()))return;
    const active=game.hero(),traits=game.traits();
    const cancel=()=>{sheet.close();if(fromField)game.resume()};
    const list=selected=>lineup({
      active,selected,gameId:game.id,traits,cancel,
      select:i=>{
        const apply=()=>{
          if(sheet.open)sheet.close();
          menu?.close();
          GameLoader.change(prepareHero,i,()=>{
            Club.selectHero(i);
            game.change(i,names[i]);
            sync()
          })
        };
        if(!game.progress())return apply();
        confirmAction('Сменить героя?',names[i]+' станет героем всех игр. Текущая партия начнётся заново.','Сменить и начать',apply,()=>list(i))
      }
    });
    list()
  }
  // Возобновляем только партию, которую остановил сам поворот.
  function freezeForRotation(){
    cancelGesture();
    if(!game||game.ready?.()===false||game.home?.()||document.querySelector('dialog[open]'))return;
    if(!game.freeze())return;
    if(game.dialog.classList.contains('has-result')&&game.dialog.closest('dialog')?.open)return;
    return ()=>game.resume()
  }
  // Один жест даёт одну команду. После свайпа браузер может прислать ещё и click.
  let cancelGesture=()=>{};
  function swipe(node,{accept,move,end,tap,swipe,touchAction='none',threshold=18}){
    let start=null,dragged=false;
    node.style.touchAction=touchAction;
    function cancel(){
      if(cancelGesture===cancel)cancelGesture=()=>{};
      if(start){start=null;end?.()}
    }
    node.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      dragged=false;
      if(accept&&!accept(e))return;
      cancelGesture();cancelGesture=cancel;
      start=e;
      e.target.setPointerCapture(e.pointerId)
    });
    function update(e,finish){
      if(!start||start.pointerId!==e.pointerId)return;
      const x=e.clientX-start.clientX,y=e.clientY-start.clientY;
      if(Math.max(Math.abs(x),Math.abs(y))>=threshold)dragged=true;
      if(dragged)move?.(x,y);
      if(!finish)return;
      const target=start.target;
      cancel();
      if(!dragged)return tap?.(e,target);
      const horizontal=Math.abs(x)>Math.abs(y);
      swipe?.(horizontal?Math.sign(x):0,horizontal?0:Math.sign(y),x,y)
    }
    node.addEventListener('pointermove',e=>update(e,false));
    node.addEventListener('pointerup',e=>update(e,true));
    for(const type of ['pointercancel','lostpointercapture'])node.addEventListener(type,e=>{
      if(start?.pointerId===e.pointerId)cancel()
    });
    node.addEventListener('click',e=>{
      if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
    },true)
  }
  window.addEventListener('blur',()=>cancelGesture());
  return {mount,mountScoreboard,modePicker,launchMode,freezeForRotation,choose,icon,fullscreenButton,result,help,score:data=>board.update(data),prompt:message=>board.prompt(message),pause:()=>menu.open(),settings,sync,say,aside,pick,actions,swipe,shelf,bindShelf,revealCover,roster,opponents,rivalFor,coasterPortrait,loadInterface,loadGuestReactions,reactionUrl,releaseReactions,get surpriseReady(){return loadReactions()},surprised,surprise}
})();
