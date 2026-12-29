'use strict';
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const prefsKey=globalThis.Club?.key('barevich.taps.1')??'barevich.taps.1';
let prefs={level:0,sound:true,best:[0,0]};
try{
  const data=JSON.parse(localStorage.getItem(prefsKey));
  if(data&&[0,1].includes(data.level)&&data.best?.length===2)prefs=data;
}catch{}
prefs.sound=Club.load().sound;
function save(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}}
let context;
function fx(type){
  if(!prefs.sound||!window.AudioContext)return;
  context??=new AudioContext();
  if(context.state==='suspended')context.resume().catch(()=>{});
  if(type==='glass'){
    // Короткий удар и отдельные затухающие звоны осколков.
    for(const [hz,delay,peak] of [[175,0,.09],[2310,0,.04],[3530,.008,.025],
        [4920,.024,.016],[2820,.074,.026],[3880,.127,.018],[2035,.19,.012]]){
      const o=context.createOscillator(),g=context.createGain(),t=context.currentTime+delay;
      o.type=hz<200?'triangle':'sine';
      o.frequency.setValueAtTime(hz,t);
      o.frequency.exponentialRampToValueAtTime(hz*(hz<200 ? .31 : .98),t+.09);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.002);
      g.gain.exponentialRampToValueAtTime(.0001,t+.19);
      o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.2);
    }
    return;
  }
  const [a,b,d,v]=({step:[153,49,.065,.044],full:[520,730,.12,.038],hit:[220,42,.35,.08],
    loot:[680,1390,.18,.052],win:[420,1620,.45,.06],select:[400,520,.08,.04],stop:[395,228,.18,.04]})[type];
  const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
  osc.type=type==='hit'?'triangle':'sine';
  osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+d);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(v,t+.006);
  gain.gain.exponentialRampToValueAtTime(.0001,t+d);
  osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+d);
}
function soundUI(){
  $('sound').innerHTML=GameUI.icon(prefs.sound?'sound':'muted');
  $('sound').setAttribute('aria-pressed',String(prefs.sound));
}
$('sound').onclick=()=>{prefs.sound=!prefs.sound;Club.setSound(prefs.sound);soundUI();save();fx('select')};
function fit(){
  const scale=Math.min(innerWidth/1600,(innerHeight-document.getElementById('gameNav').offsetHeight)/940);
  document.documentElement.style.setProperty('--zoom',scale);
}
window.addEventListener('resize',fit);soundUI();
let mode='loading',selected=prefs.level,game,loaded=false,hover=-1,focus=-1;
let chosen=Club.load().hero;
let elapsed=0,previous=0,messageEnd=0,finishAt=0;
const dialog=$('modal'),zones=[...$('zones').children];
function update(){
  const s=game;
  GameUI.score({
    player:Scoreboard.lives(s.lives,Pour.maxLives),score:s.score,
    target:{name:'Бутылки',detail:s.served+' / 20',icon:'bottle',label:'Подано',value:s.served,max:20,segments:10},
    note:(selected?'Режим Б':'Режим А')+' · Темп '+(1+Math.min(12,Math.floor(s.served/6)))+
      ' · Серия '+s.streak+' ×'+Pour.multiplier(s.streak)
  });
  zones.forEach((b,i)=>b.setAttribute('aria-pressed',String(s.station===i)));
}
function status(text,duration=44){
  $('status').textContent=text;messageEnd=game.turn+duration;
}
function broken(p){
  fx('glass');
  GameUI.surprise();
  GameUI.say([Scene.guestNames[p.guest],'У меня ботинок без ручки!','Пиво с собой. В носках.','Можно следующую без стекла?'],
    [Scene.guestNames[game.hero],'Зато без недолива.','За тару верну. По кусочкам.']);
}
function impacts(before,after){
  for(const p of game.taps){
    if(p.phase!=='spill'||p.broken)continue;
    const hit=p.at+Pour.impact(p.id);
    if(before<hit&&after>=hit){p.broken=true;broken(p)}
  }
}
function paint(){
  const t=(game.turn+elapsed/Pour.tickMs)*Pour.tickMs;
  const still=reduced.matches;
  const fraction=elapsed/Pour.tickMs;
  Scene.draw(game,still?0:t,still||game.over?0:fraction,hover,focus,game.over?fraction:0,still);
}
function start(){
  if(!loaded)return;
  dialog.close();document.activeElement?.blur();
  game=Pour.start(Boolean(selected),undefined,chosen);elapsed=0;previous=performance.now();
  mode='play';hover=focus=-1;
  GameUI.sync();fit();$('help').hidden=false;
  status('Выбери кран, где льётся пиво',110);
  update();paint();fx('select');
}
// Сначала гость просит долить. Если нет и половины, он возмущается.
const complaints={
  Вова:[['До метки ещё лить и лить.', 'Я ж вижу, где пена!'],['Это мне на один зуб?', 'А пиво где, мужики?!']],
  Динарыч:[['Сдачу пивом давай.', 'За воздух не плачу.'],['Ты мне пробник продал?!', 'Тут тары больше, чем пива!']],
  Серёжа:[['Ещё чуть-чуть, шеф.', 'Давай до риски.'],['Я на глоток не заказывал!', 'Кран-то хоть открывал?!']],
  Виталя:[['Метка вон там, повыше.', 'Долей, я подожду.'],['У вас кран пересох?!', 'Этим только губы смочить!']],
  Лена:[['Я пену за пиво не считаю.', 'Ну ещё капельку.'],['Мне что, пипетку просить?!', 'Да я больше пролила!']],
  Герман:[['По моим меркам маловато.', 'Сверху ещё место есть.'],['Остальное по почте?!', 'Это с учётом бутылки?!']],
  Толя:[['Долей, пока не осело.', 'А до горлышка слабо?'],['Тут на дне одна пена!', 'А кто уже отпил?!']]
};
const emptyLines={
  Вова:['А пиво ты себе оставил?', 'Тару я и дома найду!'],
  Динарыч:['За воздух счёт принесёшь?', 'Я тару сдаю, а не покупаю.'],
  Серёжа:['Тут даже пены нет!', 'Я заказывал с содержимым!'],
  Виталя:['А кран открыть забыл?', 'Сухо. Хоть спички храни.'],
  Лена:['Я цветы сюда поставлю?', 'Пустая! Ты издеваешься?'],
  Герман:['Ноль литров. Точно по весам.', 'А пиво отдельно идёт?'],
  Толя:['В неё только свистеть!', 'Слышь, тут эхо!']
};
function handle(event){
  if(event.type==='full'){
    if(!game.served&&!game.spills)status('Выбери кран с полной бутылкой!',24);
    fx('full');return;
  }
  const guest=Scene.guestNames[game.taps[event.id].guest];
  const hero=Scene.guestNames[game.hero];
  if(event.type==='serve'&&event.level===0){
    GameUI.say([guest,...emptyLines[guest]]);
    fx('stop');
    status('Пустая бутылка · 0 очков');
  }else if(event.type==='serve'&&event.level<1){
    GameUI.say([guest,...complaints[guest][event.level<.5?1:0]]);
    fx('stop');
    const percent=Math.max(1,Math.min(99,Math.round(event.level*100)));
    status('Недолив · налито '+percent+'% · +'+event.points);
  }else if(event.type==='serve'){
    if(event.heal)GameUI.say([hero,'Двенадцать подряд!'],['Баревич','Ладно. Живи.']);
    else if(event.perfect)GameUI.aside([guest,'Я ещё на букве «н» в «налей»!','Ты с краном в сговоре?','Пена даже вздрогнуть не успела.']);
    else if(game.streak===5||game.streak===10)GameUI.aside([hero,'Кто мне выдал четыре крана?'],['Баревич','У тебя в резюме «многорукий».']);
    else if(game.served===1)GameUI.aside([guest,'Одну мне. Остальные три тоже мне.','А теперь так же, но в рот.']);
    fx(event.heal?'win':'loot');
    if(game.precise===30&&globalThis.BarevichAlbum?.award('taps'))status('Бирдекель «Тридцать»!',62);
    else if(event.heal)status('12 подряд  ·  +1 жизнь');
    else if(game.served===1)status('Готово! К следующему крану',24);
    else if(game.streak===5||game.streak===10)status('Серия! Очки ×'+Pour.multiplier(game.streak));
    else if(game.served%6===0&&game.served<=72)status('Темп растёт',24);
  }else if(event.type==='spill'){
    const p=game.taps[event.id];
    p.broken=reduced.matches;
    if(p.broken)broken(p);
    else fx('hit');
    status(game.lives?'Перелив! Минус жизнь':'Перелив!',26);
  }
  if(game.score>prefs.best[selected]){prefs.best[selected]=game.score;save()}
  update();
}
function advance(t){
  if(mode!=='play')return;
  // Не списываем жизни за сон вкладки или долгий кадр.
  elapsed+=Math.max(0,Math.min(120,t-previous));previous=Math.max(t,previous);
  while(elapsed>=Pour.tickMs&&!game.over){
    elapsed-=Pour.tickMs;
    for(const ev of Pour.tick(game))handle(ev);
    impacts(game.turn-1,game.turn);
    if(game.turn>=messageEnd&&$('status').textContent)$('status').textContent='';
  }
  if(game.over){
    const last=game.taps.find(p=>p.phase==='spill'&&p.at===game.turn);
    mode='finishing';finishAt=Pour.spillDuration(last.id)*Pour.tickMs;elapsed=0;
  }
}
function move(id){
  if(mode!=='play')return;
  advance(performance.now());
  const action=Pour.choose(game,id);
  if(action?.type==='serve')handle(action);
  else if(action?.type==='move'){
    if(!game.served&&!game.spills){
      const phase=game.taps[id].phase;
      if(phase==='idle')status('Нажми ещё раз — отправишь пустую',70);
      else if(phase==='pour')status('Жди метки · ещё раз — недолив',70);
    }
    if(game.grip>Pour.grip)status('Останься у крана до подачи',18);
    fx('step');update();
  }
  paint();
}
function frame(t){
  if(mode==='play'){advance(t);paint()}
  else if(mode==='finishing'){
    const before=elapsed;
    elapsed+=Math.max(0,Math.min(80,t-previous));previous=t;
    impacts(game.turn+before/Pour.tickMs,game.turn+elapsed/Pour.tickMs);
    if(elapsed>=finishAt)results();
    else paint();
  }
  requestAnimationFrame(frame);
}
function show(kind,top,title,html,buttons){
  mode=kind;
  $('eyebrow').textContent=top;$('modalName').textContent=title;
  $('content').innerHTML=html;
  const group=$('buttons');
  GameUI.actions(group,buttons.map(([label,action])=>[label,()=>{fx('select');action()}]),kind);
  if(!dialog.open)dialog.showModal();
  group.firstChild.focus({preventScroll:true});
}
function resume(){
  dialog.close();document.activeElement?.blur();
  previous=performance.now();mode='play';paint();
}
function line(name,value){return '<div class="line"><span>'+name+'</span><b>'+value+'</b></div>'}
function pause(){
  if(!game||game.over)return;
  show('pause',selected?'Режим Б':'Режим А','Пауза',line('Бутылки',game.served)+line('Счёт',game.score),
    [['Продолжить',resume],['Выбрать режим',GameUI.settings]]);
}
function results(){
  const s=game;
  globalThis.Club?.legacy(s,'taps',s.served>=20,s.score,s.hero);
  show('result',Scene.guestNames[s.hero]+' · '+(selected?'Режим Б':'Режим А'),'Смена окончена',
    GameUI.result({score:s.score,record:prefs.best[selected],
      stats:[['Бутылки',s.served],['Точно в срок',s.perfect],['С недоливом',s.underfilled],
        ...(s.empty?[['Пустых вне зачёта',s.empty]]:[]),['Разбито бутылок',s.spills],['Лучшая серия',s.longest]]}),
    [['Ещё раз',start],['Выбрать режим',GameUI.settings]]);
}

$('help').onclick=()=>GameUI.help();
function back(){
  if(mode==='play')GameUI.pause();
  else if(mode==='pause')resume();
}
dialog.oncancel=e=>{e.preventDefault();back()};
zones.forEach((b,i)=>{
  b.onclick=e=>{if(!e.detail)move(i)};
  b.onpointerenter=()=>hover=i;
  b.onpointerleave=()=>hover=-1;
  b.onfocus=()=>focus=i;b.onblur=()=>focus=-1;
});
GameUI.swipe($('zones'),{
  tap:(_,button)=>move(zones.indexOf(button)),
  swipe:(x,y,dx,dy)=>{
    const pos=Math.max(game.station,0);
    // Диагональ выбирает угол. Прямой свайп меняет только ряд или сторону.
    const col=Math.abs(dx)>.4*Math.abs(dy)?Number(dx>0):pos&1;
    const row=Math.abs(dy)>.4*Math.abs(dx)?Number(dy>0)*2:pos&2;
    move(row+col)
  }
});
const map={KeyQ:0,KeyP:1,KeyA:2,KeyL:3,KeyE:1,KeyD:3};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.code==='Escape'){e.preventDefault();back();return}
  if(dialog.open)return;
  if(mode!=='play')return;
  if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){
    e.preventDefault();GameUI.pause();return;
  }
  const pos=Math.max(game.station,0);
  const arrows={ArrowLeft:pos&2,ArrowRight:pos|1,ArrowUp:pos&1,ArrowDown:pos|2};
  const id=map[e.code]??arrows[e.code];
  if(id!==undefined){e.preventDefault();document.activeElement?.blur();move(id)}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')GameUI.pause()});
window.addEventListener('blur',()=>{if(mode==='play')GameUI.pause()});
const inProgress=()=>mode!=='result'&&!!game?.turn;
GameUI.mount({
  sound:()=>prefs.sound,toggleSound:()=>$('sound').click(),
  id:'taps',dialog,ready:()=>loaded,pauseId:'stop',
  hero:()=>chosen,traits:()=>Club.perks.taps,
  settings:{label:'Выбрать режим',current:()=>selected,
    options:()=>['До трёх кранов','Четыре крана'].map((text,i)=>[i?'Режим Б':'Режим А',text+' · Рекорд '+prefs.best[i]]),
    apply:i=>{selected=prefs.level=i;save();start()}},
  freeze:()=>{pause();return mode==='pause'},resume,progress:inProgress,
  restart:start,prepareHero:Scene.load,change:i=>{chosen=i;start()}
});
GameLoader.run(Scene.load(),()=>{
  loaded=true;start();
  requestAnimationFrame(frame)
});
