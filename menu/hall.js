'use strict';
const el=id=>document.getElementById(id);
let audio;
function sound(type){
  if(!Club.load().sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  const [a,b,len]=({good:[490,990,.13],bad:[195,48,.23],click:[210,115,.07],win:[330,1320,.31],beat:[147,38,.16]})[type];
  o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len);
  v.gain.setValueAtTime(.055,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(v);v.connect(audio.destination);o.start();o.stop(t+len)
}
function row(name,sub,button=''){
  return '<div class="row"><span>'+name+'<small>'+sub+'</small></span>'+button+'</div>'
}
const paths={
  games:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  heroes:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M3 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2 M18 5q6 3 0 6 M20 14q3 1 3 6',
  store:'M3 10v11h18V10 M2 8l2-5h16l2 5q0 6-5 2-2 4-5 0-3 4-5 0-5 4-5-2Z M9 21v-6h6v6',
  mug:'M4 8v12a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8 M16 10h3q2 0 2 2v3q0 2-2 2h-3 M8 12v5 M12 12v5 M5 9c-5 0-4-7 1-6q4-4 7 0c6-1 6 7 0 6Z',
  cup:'M6 3h12v5a6 7 0 0 1-12 0Z M6 5H2q0 7 6 7 M18 5h4q0 7-6 7 M12 15v5 M7 21h10',
  coin:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M12 7l4 5-4 5-4-5z',
  play:'M6 4v16l13-8Z',down:'M6 9l6 6 6-6',right:'M9 5l7 7-7 7',
  check:'M4 13l5 5L20 6'
};
function icon(name){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
el('brand').innerHTML=icon('mug')+'<span>Баревич</span>';
const releases=JSON.parse(el('releases').textContent);
function releaseNotes(returning){
  const panel=el('releasePanel'),notes=el('releaseNotes'),history=el('releaseHistory');
  const version=releases.length,key='barevich.release';
  function render(all){
    el('releaseTitle').textContent=all?'История изменений':'Что нового';
    history.textContent=all?'К последней версии':'Вся история изменений';
    history.setAttribute('aria-expanded',String(all));
    notes.replaceChildren();
    for(let i=version;i>0;i--){
      const item=document.createElement('article'),title=document.createElement('h3');
      title.textContent='Версия '+i;
      item.append(title,releases[i-1]);
      notes.append(item);
      if(!all)break
    }
    notes.scrollTop=0
  }
  function open(){
    render(false);
    panel.showModal()
  }
  el('brand').onclick=open;
  history.onclick=()=>render(history.getAttribute('aria-expanded')!=='true');
  el('releaseBack').onclick=()=>panel.close();

  // Старые сохранения ещё не содержат номера. Для нового игрока запоминаем стартовую версию.
  function showOnce(){
    if(document.hidden||innerWidth<=innerHeight)return;
    document.removeEventListener('visibilitychange',check);
    landscape.removeEventListener('change',check);
    let seen;
    try{seen=localStorage.getItem(key)}catch{return}
    if(Number(seen)>=version)return;
    if(seen!==null||returning)open();
    try{localStorage.setItem(key,String(version))}catch{}
  }
  // После обновления несколько окон могут закончить загрузку меню одновременно.
  function check(){
    if(document.hidden||innerWidth<=innerHeight)return;
    if(navigator.locks)navigator.locks.request(key,showOnce).catch(showOnce);
    else showOnce()
  }
  const landscape=matchMedia('(orientation: landscape)');
  document.addEventListener('visibilitychange',check);
  landscape.addEventListener('change',check);
  check()
}
let selection=0;
const selectionKey=Club.key('barevich.cover');
try{selection=Math.max(0,Catalog.findIndex(({id})=>id===sessionStorage.getItem(selectionKey)))}catch{}
const previewModes=new Map();
function activeMode(modes,p,options=modes.options()){
  const current=modes.current(p);
  return Number.isInteger(current)&&options[current]?current:0
}
function chooseMode(){
  const {modes,id}=Catalog[selection],options=modes.options();
  const control=el('previewMode');
  GameUI.modePicker(control.title,'',options,Number(control.dataset.index),i=>{
    previewModes.set(id,i);
    control.dataset.index=i;
    control.querySelector('strong').textContent=modes.preview?.(i)??options[i][0];
    el('gameSheet').close()
  })
}
function launch(){
  if(location.protocol!=='file:'&&!navigator.onLine&&!navigator.serviceWorker?.controller){
    if(!el('offline').hidden)el('offline').click();
    return
  }
  const {id,modes}=Catalog[selection],p=Club.load();
  const picked=previewModes.get(id);
  const change=picked!=null&&picked!==activeMode(modes,p);
  let url='games/'+id+'/index.html';
  try{
    sessionStorage.setItem(selectionKey,id);
    const key=Club.key('barevich.launch.'+id);
    if(change)sessionStorage.setItem(key,String(picked));
    else if(modes)sessionStorage.removeItem(key)
  }catch{if(change)url+='#mode='+picked}
  location.href=url
}
function feature(p){
  const {id,name,cover,thumb,genre,pitch:goal,modes}=Catalog[selection];
  let picker='';
  if(modes){
    const options=modes.options(),i=previewModes.get(id)??activeMode(modes,p,options);
    picker='<button id="previewMode" aria-haspopup="dialog" title="Выбрать '+modes.label.toLowerCase()+'" data-index="'+i+'">'+
      '<span>'+modes.label+'</span><strong>'+(modes.preview?.(i)??options[i][0])+'</strong>'+icon('down')+'</button>'
  }
  const [top,...rest]=name.split(' '),bottom=rest.join(' ');
  // Пока загружается новая обложка, под ней видна миниатюра из списка.
  const layers=[cover,thumb].map(src=>'url('+new URL(src,document.baseURI).href+')').join(',');
  return '<div class="artwork '+id+'" style="--cover:'+layers+'"></div>'+
    '<div class="pitch"><div class="genre">'+genre+(p.wins[id]?'<span>Рекорд · '+p.best[id]+'</span>':'')+'</div>'+
    '<h1>'+top+' <strong>'+bottom+'</strong></h1><p>'+goal+'</p>'+picker+
    '<div class="start"><button class="gold" id="launch">'+icon('play')+'Играть</button>'+
    '<button id="rules">'+GameUI.icon('help')+'Как играть</button></div></div>'
}
function updateCharacter(p){
  const hero=p.hero,name=Club.heroes[hero];
  const profile=el('profile');
  profile.innerHTML='<i class="cast-face" aria-hidden="true"></i>';
  profile.title='Сменить героя · '+name;
  profile.firstChild.append(GameUI.coasterPortrait(hero));
  profile.setAttribute('aria-label',profile.title);
}
function selectCover(i,animate=false,focus=false){
  if(i===selection)return;
  // Миниатюры остаются в списке. Предыдущую обложку меняем после декодирования новой.
  return GameLoader.change(index=>GameLoader.preload(Catalog[index].cover),i,index=>{
    selection=index;
    preview.innerHTML=feature(Club.load());
    coverGestures();
    document.querySelectorAll('.cover').forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
    GameUI.revealCover(el('list').querySelector('.covers'),animate);
    if(focus)el('launch').focus({preventScroll:true})
  })
}
function stepCover(delta,focus=false){
  selectCover((selection+delta+Catalog.length)%Catalog.length,true,focus)
}
function listing(p){
  const items=Catalog.map(({id,name,thumb},i)=>
      '<button class="cover '+id+'" data-id="'+id+'" aria-pressed="'+(selection===i)+'"><img draggable="false" alt="" src="'+thumb+'">'+
      '<span>'+name+'</span>'+(p.wins[id]?'<i aria-label="Пройдено">'+icon('check')+'</i>':'')+'</button>').join('');
  return GameUI.shelf('Выбор игры',items)
}
function roster(){
  GameUI.roster({
    gameId:Catalog[selection].id,
    refresh:()=>updateCharacter(Club.load())
  })
}
// Разделы временно не подключены к главному меню.
function shop(p){
  const price=Club.price(p),owned=p.goods[2];
  return '<h2>Лавка Баревича</h2><p>Первая победа в игре приносит 25 монет, повторная даёт 6. За 100 сортов скидка 10%.</p>'+
    row(Club.cap.name,Club.cap.effect,'<button class="gold" data-buy="cap" '+(p.coins<price||owned?'disabled':'')+'>'+(owned?'Куплено':price+' мон.')+'</button>')
}
function hoppd(p){
  const n=Club.size(p),i=p.offer;
  return '<h2>Hoppd · '+n+'/100</h2><h3>'+(n===100?'Хмельной профессор':n>=50?'Крафтовый егерь':n>=10?'Дегустатор':'Пивной нуб')+'</h3>'+
    (i===null?'<p>Жди новый сорт после игры.</p>':row(Club.beers[i],i in p.book?'Знакомый вкус':'Новый сорт','<button class="gold" id="stamp">Чекин +'+(i in p.book?1:10)+'</button>'))+
    (n===100?'<p>Открыт Hoppd-Эликсир · скидка 10%</p>':'<p>Следующая отметка · '+(10*Math.ceil((n+1)/10))+' сортов</p>')+
    '<p>Выбери сорт «На пробу». От него зависит раскачка подноса в игре «Руки из жопы».</p>'+
    Object.keys(p.book).sort((a,b)=>p.book[b]-p.book[a]).map(j=>row(Club.beers[j],'Первый чекин · визит '+p.book[j],'<button data-fav="'+j+'" aria-pressed="'+(p.favorite===+j)+'">'+(p.favorite===+j?'✓ В заказе':'На пробу')+'</button>')).join('')
}
function awards(p){
  const hints=[['Завсегдатай','Выиграй в семи разных играх.'],['Все игры','Выиграй во всех играх сборника.']];
  const last=p.last,game=Catalog.find(g=>g.id===last?.id);
  const completed=Club.count(p);
  return '<h2>Пройдено игр · '+completed+' / '+Catalog.length+'</h2>'+
    (game?row('Последняя игра · '+game.name,last.score+' очк. · +'+last.coins+' мон.'):'')+
    '<h2>Бирдекели</h2>'+Album.awards.map(([id,name,task,story,sign,color])=>
    row(name,Album.has(id)?story:task,'<div class="seal" style="background:'+(Album.has(id)?color:'#28181a')+'">'+(Album.has(id)?sign:'?')+'</div>')).join('')+
    '<h2>Достижения</h2>'+Object.keys(p.badges).map(name=>row('★ '+name,'Получено')).join('')+
    hints.filter(([name])=>!p.badges[name]).map(([name,desc])=>row('☆ '+name,desc)).join('')+
    '<h2>Личные рекорды</h2>'+Catalog.map(({id,name})=>row(name,'Победы '+(p.wins[id]||0)+' / '+(p.attempts[id]||0),p.best[id]||'—')).join('')
}
const intro=el('introMusic');
const introGestures=['pointerup','click','keydown'];
async function playIntro(event){
  if(!el('gameLoader').hidden||!intro.paused||intro.ended)return;
  if(event&&el('audio').contains(event.target))return;
  const p=Club.load();
  if(!p.sound||p.introPlayed)return;
  try{
    await intro.play()
  }catch(error){
    // Браузер может разрешить звук только после действия игрока.
    if(error.name==='NotAllowedError'){
      for(const type of introGestures)window.addEventListener(type,playIntro,true)
    }
    return
  }
  for(const type of introGestures)window.removeEventListener(type,playIntro,true);
  const current=Club.load();
  current.introPlayed=true;
  Club.save(current)
}
function updateAudio(p){
  el('audio').innerHTML=GameUI.icon(p.sound?'sound':'muted');
  el('audio').setAttribute('aria-pressed',String(p.sound));
  el('audio').title=p.sound?'Выключить звук':'Включить звук';
}
el('profile').onclick=roster;
const fullscreen=GameUI.fullscreenButton();
if(fullscreen)el('audio').after(fullscreen);
el('audio').onclick=()=>{
  const p=Club.load();
  p.sound=!p.sound;
  Club.save(p);
  updateAudio(p);
  if(p.sound){playIntro();sound('click')}
  else intro.pause()
};
const preview=el('feature');
GameUI.swipe(preview,{
  accept:e=>!e.target.closest('button'),
  swipe:(x,y)=>{if(x||preview.scrollHeight<=preview.clientHeight)stepCover(-x||-y)}
});
// На очень низком экране оставляем вертикальную прокрутку описания.
function coverGestures(){
  preview.style.touchAction=preview.scrollHeight>preview.clientHeight?'pan-y':'none'
}
new ResizeObserver(coverGestures).observe(preview);
el('hall').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='previewMode')chooseMode();
  if(b.id==='launch')launch();
  if(b.id==='rules')GameUI.help(Catalog[selection],launch);
  if(b.classList.contains('cover'))selectCover(Catalog.findIndex(({id})=>id===b.dataset.id))
});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  const step={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(step){
    e.preventDefault();stepCover(step,true)
  }else if(e.key==='Enter'&&document.activeElement===document.body)launch()
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const player=Club.load();
const returning=player.visits>0;
if(player.offer===null)Club.visit(player);
for(let i=0;i<5;i++)if(Album.has('beer'+i)&&!(i in player.book))Club.stamp(player,i);
Club.save(player);
document.querySelector('#hall .warning').hidden=Club.persistent;
updateCharacter(player);
updateAudio(player);
el('list').insertAdjacentHTML('afterbegin',listing(player));
el('feature').innerHTML=feature(player);
GameUI.bindShelf(el('list').querySelector('.covers'));
const menuReady=GameLoader.run(Promise.all([
  ...Array.from(el('list').querySelectorAll('img'),GameLoader.decode),
  GameLoader.panel(el('feature').querySelector('.artwork'))
]));
menuReady.then(()=>{
  if(el('gameLoader').hidden)releaseNotes(returning);
  playIntro()
});
