'use strict';

const $=id=>document.getElementById(id);
const modal=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,draw,sound,context,coins,lastFrame=0,remainder=0,running=false;
const pressed=new Map();
let tap=0,tapUntil=0;
function play(hz,end,length){
  if(!sound||!window.AudioContext)return;
  context??=new AudioContext();
  if(context.state==='suspended')context.resume().catch(()=>{});
  const t=context.currentTime,o=context.createOscillator(),v=context.createGain();
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length);
  v.gain.setValueAtTime(.08,t);v.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(v);v.connect(context.destination);o.start();o.stop(t+length);
}
function direction(){
  return [...pressed.values()].at(-1)??(state.tick<tapUntil?tap:0);
}
const venueArt=name=>(name==='room'?'../../assets/pub/':'../../assets/tray/')+name;
const halls=Catalog.find(c=>c.id==='tray').modes;
const locations=Object.keys(halls.venues);
const warnings={
  cue:'Бильярдист',shirt:'Гость',crate:'Тяжёлый ящик',fan:'Болельщик',
  pretzel:'Корзина',camera:'Фотограф',accordion:'Аккордеон',flowers:'Букет',
  ski:'Лыжница',board:'Сноубордист',barrel:'Бочонок',pack:'Рюкзак',
  sax:'Саксофонист',dj:'Диджей',dance:'Танцовщица',shaker:'Бармен'
};
function showVenue(){
  const name=Delivery.venues[state.venue].name;
  document.body.style.setProperty('--room','url('+venueArt(state.venue)+'.webp)');
  modal.querySelector('small').textContent='Руки из жопы · '+name;
}
function changeVenue(i){
  const p=Club.load();
  p.trayVenue=locations[i];p.tray=null;Club.save(p);
  modal.close();reset(locations[i])
}
function hud(){
  GameUI.score({
    player:{label:'Осталось пива',detail:state.left+'%',value:state.left,max:100,segments:10},
    score:state.score,
    target:{name:'Шаги',detail:state.step+' / '+Delivery.distance,icon:'tray',label:'Путь к столику',
      value:state.step,max:Delivery.distance,segments:10}
  });
  const next=state.route[state.step]?.push;
  const ahead=state.hero===3&&state.route[state.step+1]?.push;
  const held=direction();
  const bracing=next&&!state.shield&&held===-next;
  const key=next>0?'←':'→';
  const arrow=next>0?'→':'←';
  const notice=$('notice');
  let message='';
  if(!running)message=state.tick?'Проведи вбок, чтобы продолжить':'Сохрани '+Delivery.target+'% · Веди вбок или нажми стрелку';
  else if(next&&!state.shield){
    const guest=Delivery.kind(state.route[state.step]);
    const twice=Delivery.patterns[guest]==='double'?' ×2':'';
    message=warnings[guest]+twice+' '+arrow+'  ·  '+(bracing?'Держи ':'Зажми ')+key;
  }
  else if(state.spill)message=state.roll>0?'Выравнивай  ·  ←':'Выравнивай  ·  →';
  else if(state.braced&&state.tick%Delivery.stride<22)message='Удержал!';
  else if(next&&state.shield)message='Щит  ·  Толчок '+arrow;
  else if(ahead)message='Через шаг толчок '+(ahead>0?'→':'←');
  else if(!state.step)message='В центре отпусти';
  if(state.end)message='';
  if(notice.textContent!==message)notice.textContent=message;
  notice.classList.toggle('warn',!!(next&&!state.shield&&!bracing||state.spill));
  notice.classList.toggle('steady',!!bracing);
  $('left').classList.toggle('down',held===-1);
  $('right').classList.toggle('down',held===1);
}
function reset(venue=state?.venue??preferredVenue(Club.load())){
  const p=Club.load();
  sound=p.sound;
  lastSpeaker=null;
  state=Delivery.start(p.hero,Club.count(p),Club.sample(p)?.[1]||0,Math.random,venue);
  showVenue();GameUI.sync();
  coins=0;stop();render();
}
function save(){
  const p=Club.load();
  if(state.end){
    const win=state.end==='won';
    coins=Club.settle(p,'tray',win,state.score,state.hero);
    p.last={id:'tray',win,score:state.score,coins};
    p.trayBest??={};
    p.trayBest[state.venue]=Math.max(p.trayBest[state.venue]||0,state.score);
    p.tray=null;Club.visit(p);
  }else p.tray=state;
  Club.save(p);
}
function render(){
  const pos=state.tick/Delivery.stride;
  const time=reduced.matches?0:state.tick/Delivery.hz;
  hud();
  draw(state,{step:pos,bob:reduced.matches?0:Math.sin(pos*Math.PI)*7,
    kick:reduced.matches?0:Math.max(-1,Math.min(1,state.speed*.32)),
    spill:reduced.matches?0:state.spill},time);
}
const elbows={
  cue:['Бильярдист','Дуплет в левый бок!','Кий цел? Ну и славно.'],
  crate:['Грузчик','Беру стеклотару на лету!','Ящик прошёл. Ты как?'],
  shirt:['Гость','Рубашка жёлтая. Не заметят.','Я же тебе место уступал!'],
  fan:['Болельщик','Судья, он симулирует!','Локоть был прижат!'],
  pretzel:['Официантка','Ну и кренделя ты выписываешь!','Баранки направо! Ты тоже!'],
  camera:['Фотограф','Замри! Во, теперь страшно.','Сниму на паспорт. Боком.'],
  accordion:['Аккордеонист','Это вступление. Сейчас припев!','Ещё куплет? Держись!'],
  flowers:['Девушка','Подсолнухи к свету. Ты куда?','Букет ловят руками!'],
  ski:['Лыжница','Лыжню! Я без тормозов!','На спуске уступают!'],
  barrel:['Грузчик','Бочка идёт на обгон!','Кто бочку на ручник не поставил?'],
  board:['Сноубордист','Первый раз на доске?','Поднос коротковат для слалома.'],
  pack:['Туристка','Ой. Это ещё палатка не раскрылась.','Карабин отцепи, я дальше!'],
  sax:['Саксофонист','Ты в какой тональности орёшь?','Взял высокую! Теперь ты.'],
  dj:['Диджей','А теперь все руки вверх!','Поднос на вертушку!'],
  dance:['Танцовщица','Бёдрами! Зачем ты пивом?','Раз, два! Теперь с другой ноги!'],
  shaker:['Бармен','Взболтать? Уже вижу.','Лёд сам дойдёт!']
};
let lastSpeaker=null;
function loop(now){
  if(running){
    // Физика работает с постоянным шагом. Долгий пропуск кадра не сжигает всю доставку.
    remainder+=Math.max(0,Math.min(100,now-lastFrame))*Delivery.hz/1000;
    lastFrame=now;
    const prevStep=state.step,wasSpilling=state.spill;
    let hit=false,guest;
    while(remainder>=1&&!state.end){
      const contact=state.route[state.step];
      const event=Delivery.advance(state,direction());
      if(event.hit)guest=Delivery.kind(contact);
      hit||=!!event.hit;
      remainder--;
    }
    if(prevStep!==state.step||state.end)save();
    if(hit||!wasSpilling&&state.spill)GameUI.surprise();
    // У некоторых гостей два толчка за один шаг.
    if(hit&&guest!==lastSpeaker)GameUI.say(elbows[guest]);
    if(hit)lastSpeaker=guest;
    else if(state.step!==prevStep)lastSpeaker=null;
    if(!hit&&!wasSpilling&&state.spill){
      const line=['Борода, лови!','В счёт впишу «полив».','Седьмой стол! Лови отсюда!','Вижу два подноса. Держу средний.'][state.hero]??'Держу поднос!';
      GameUI.aside([Club.heroes[state.hero],line,'Первые капли за счёт заведения.','Стол семь теперь по следу найдёте.']);
    }else if(state.step!==prevStep&&state.route[prevStep].push&&state.braced){
      GameUI.aside([Club.heroes[state.hero],'Запишите меня в кордебалет!','Три бокала. Все мои свидетели.']);
    }
    render();
    if(state.end){
      play(state.end==='won'?450:220,state.end==='won'?1120:35,.4);
      panel();
    }else if(hit)play(177,29,.28);
    else if(!wasSpilling&&state.spill)play(650,86,.23);
    else if(prevStep!==state.step)play(103,46,.13);
  }
  requestAnimationFrame(loop);
}
function stop(){
  running=false;pressed.clear();tapUntil=0;remainder=0;
}
function panel(){
  if(!state||modal.open)return;
  if(running&&!state.end)save();
  stop();hud();
  const end=state.end;
  modal.querySelector('h1').textContent=end==='won'?'Заказ доставлен!':end?'Пиво на полу!':'Пауза';
  if(end){
    $('summary').innerHTML=GameUI.result({score:state.score,coins,
      stats:[['Осталось',state.left,null,'beer'],['Нужно',70,null,'goal'],
        ['Шаги',state.step],['В зелёной зоне',state.clean]]
    })
  }else $('summary').textContent=Club.heroes[state.hero]+' · Хмель '+state.hop+'% · Осталось '+state.left+'%';
  $('resume').textContent=end?'Ещё раз':'Продолжить';
  GameUI.actions($('choices'),[$('resume'),$('audio')],end?'result':'pause');
  $('audio').textContent=sound?'Звук вкл.':'Звук выкл.';
  modal.showModal();$('resume').focus();
}
function restart(venue=state.venue){
  const p=Club.load();p.tray=null;Club.save(p);
  modal.close();reset(venue);
}
$('audio').onclick=()=>{
  const p=Club.load();p.sound=sound=!sound;Club.save(p);
  $('audio').textContent=sound?'Звук вкл.':'Звук выкл.';play(420,260,.1);
};
$('resume').onclick=()=>state.end?restart():modal.close();
modal.oncancel=e=>{if(state.end)e.preventDefault()};
function press(id,dir){
  if(!state||modal.open||state.end)return;
  if(!running){
    lastFrame=performance.now();running=true;play(103,46,.13);
  }
  pressed.set(id,dir);
  // Даже короткое касание между кадрами даёт небольшой импульс.
  tap=dir;tapUntil=state.tick+5;
}
GameUI.swipe(document.querySelector('canvas'),{
  move:(x,y)=>{
    const dir=Math.abs(x)>=12&&Math.abs(x)>Math.abs(y)?Math.sign(x):0;
    if(!dir)pressed.delete('swipe');
    else if(pressed.get('swipe')!==dir)press('swipe',dir)
  },
  end:()=>pressed.delete('swipe')
});
const keys={KeyA:-1,KeyD:1,ArrowLeft:-1,ArrowRight:1};
GameUI.mount({
  settings:{label:'Выбрать зал',current:()=>locations.indexOf(state.venue),prepare:(i,stage)=>loadArt(locations[i],stage),apply:changeVenue,
    options:()=>halls.options()},
  toggleSound:()=>document.getElementById('audio').click(),
  id:'tray',dialog:modal,ready:()=>!!state,
  hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.tray,
  helpNote:()=>'Хмель '+state.hop+'%'+(state.drift?'. Хмель усиливает раскачку.':''),
  freeze:()=>{panel();return modal.open},resume:()=>modal.close(),
  progress:()=>!state.end&&!!(state.tick),restart,change:()=>restart()
});
window.addEventListener('keydown',e=>{
  if(modal.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'){e.preventDefault();$('back').click()}
  if(keys[e.code]){e.preventDefault();press(e.code,keys[e.code])}
});
window.addEventListener('keyup',e=>pressed.delete(e.code));
for(const dir of [-1,1]){
  const button=$(dir===1?'right':'left');
  button.onpointerdown=e=>{
    if(e.button!==0)return;
    button.setPointerCapture(e.pointerId);press(e.pointerId,dir);
  };
  button.onlostpointercapture=e=>pressed.delete(e.pointerId);
  button.onclick=e=>{
    if(e.detail===0){press('click',dir);pressed.delete('click')}
  };
}
window.addEventListener('pagehide',()=>{if(running){stop();save()}});
window.addEventListener('blur',()=>{if(running)GameUI.pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)GameUI.pause()});
const art={};
function preferredVenue(p){
  return locations.includes(p.trayVenue)?p.trayVenue:'room'
}
function loadArt(venue,stage){
  const {left,right}=Delivery.venues[venue];
  const urls={[venue]:venueArt(venue)+'.webp',tray:Characters.url('Руки/Поднос')};
  for(const name of [...left,...right]){
    const sheet=traySprites[name][0];
    if(GameSprites.halves[name])urls[name]=GameSprites.url('tray/'+name);
    else urls[sheet]=Characters.url('Гости/Прохожие/'+sheet)
  }
  return GameLoader.bundle(art,urls,stage)
}
const profile=Club.load();
const picked=GameUI.launchMode('tray');
const initialVenue=locations[picked]??(profile.tray&&!profile.tray.end?profile.tray.venue||'room':preferredVenue(profile));
GameLoader.run(loadArt(initialVenue),()=>{
  draw=makeScene(document.querySelector('canvas'),art);
  const p=Club.load();
  if(picked!=null)changeVenue(picked);
  else if(p.tray&&!p.tray.end){
    sound=p.sound;state=Delivery.restore(Club.resume(p,'tray'));showVenue();GameUI.sync();render();
  }else reset();
  requestAnimationFrame(loop);
});
