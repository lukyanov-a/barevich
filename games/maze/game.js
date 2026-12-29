'use strict';
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const prefsKey=globalThis.Club?.key('barevich.maze.1')??'barevich.maze.1';
let prefs={level:0,sound:true,best:[0,0,0],stars:[0,0,0]};
try{
  const data=JSON.parse(localStorage.getItem(prefsKey));
  if(data&&[0,1,2].includes(data.level)&&data.best?.length===3&&data.stars?.length===3)prefs=data;
}catch{}
prefs.sound=Club.load().sound;
function save(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}}
let context;
function fx(type){
  if(!prefs.sound||!window.AudioContext)return;
  context??=new AudioContext();
  if(context.state==='suspended')context.resume().catch(()=>{});
  const [a,b,d,v]=({step:[153,49,.065,.044],wall:[92,46,.13,.07],hit:[220,42,.35,.08],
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
  const scale=Math.min(innerWidth/1500,(innerHeight-document.getElementById('gameNav').offsetHeight)/948);
  document.documentElement.style.setProperty('--zoom',scale);
  Art.resize();
}
new ResizeObserver(()=>{if(loaded){fit();draw(performance.now())}}).observe($('bar'));
soundUI();
let selected=prefs.level,mode='loading',state,dialog=$('modal'),loaded=false;
let message='';
let popup=null,motion=null,route=[],hover=[],buffer=[],pressed=[],aim=-1,lastAction=0;
const keys={ArrowUp:-15,KeyW:-15,ArrowDown:15,KeyS:15,ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
function clear(){
  route=[];hover=[];buffer=[];pressed=[];aim=-1;
}
function close(){
  if(dialog.open)dialog.close();
  document.activeElement?.blur();clear();
}
function start(i){
  if(!loaded)return;
  close();popup=null;selected=i;state=Maze.init(i);
  const player=globalThis.Club?.load();
  state.hero=player?.hero??0;
  if(player)state.driftPeriod=Math.max(5,12-Club.count(player));
  if(state.hero===1)state.shield=10;
  if(state.hero===3)state.stock=1;
  mode='play';motion=null;lastCall=-Infinity;
  prefs.level=i;save();
  GameUI.sync();$('help').hidden=false;Art.prepare(state);
  fit();
  hud('Свайп для шага · Нажми на проход');draw(performance.now());fx('select');
}
function dangerousWait(){return state.shield<=1&&!!Maze.risk(state,state.pos,true)}
function notify(msg){
  message=msg;
  $('status').textContent=msg;
}
function lifeLabel(s){return Scoreboard.amount(Maze.maxLives-s.hits)}
function hud(msg=''){
  const s=state,r=Maze.rooms[s.index];
  GameUI.score({
    player:Scoreboard.lives(Maze.maxLives-s.hits,Maze.maxLives,s.shield>1),
    score:s.points,
    target:{name:'Ходы',detail:s.turn+' / '+r.par,icon:'goal',label:'Норма ходов',value:s.turn,max:r.par,segments:8},
    note:'Зал '+(s.index+1)+' · '+r.name+' · '+(s.cargo?'Вернись ко входу':'Забери «Кислый Гейзер»')+
      ' '+roomBearing(s.pos,s.cargo?r.start:r.goal)+(s.duck?' · ★ Утка':'')
  });
  for(const key of ['hop','urge','fuel']){
    $(key).value=s[key];$(key).parentElement.title=$(key).getAttribute('aria-label')+' '+s[key]+'%';
  }
  $('stock').textContent=s.stock;$('beer').className=s.stock?'ready':'';
  $('run').className=s.boost?'on':s.fuel>=20&&s.urge<100?'ready':'';
  $('run').querySelector('span').textContent='Спринт'+(s.boost?' · '+s.boost:'');
  const warning=Maze.willStartCountdown(s);
  $('beer').style.color=warning?'#ff8b67':'';
  const buffs=[s.confuse?'Наоборот · '+s.confuse:'',s.slow?'Медленно · '+s.slow:'',
    s.patience>0?'Терпение · '+s.patience:s.patience<0?'Кринж '+s.cringe:warning?'После глотка до WC · '+r.patience:'',
    !s.patience&&!warning&&Maze.beats(s)===0?'Бесплатный шаг':''].filter(Boolean);
  $('pace').textContent=(buffs.length?buffs.join('   /   '):'Скорость ×'+Maze.speed(s).toFixed(2).replace('.',','));
  $('pace').style.color=warning||s.confuse||s.urge>=90?'#ff8b67':'';
  const danger=dangerousWait();
  $('wait').classList.toggle('danger',danger);
  $('wait').title=!danger?'Пропустить ход':Maze.smells(s,s.pos)?'Ожидание в облаке стоит ½ жизни':'Патруль идёт сюда!';
  if(danger&&!msg)msg='Не жди! Ищи зелёную точку';
  notify(msg||(s.confuse?'Нажми «Ждать»':s.cargo?'Берегись луж · бутылка разобьётся':
    s.duck?'Забери зелёную бутылку':'Утка даёт звезду · красный лагер опасен'));
}
function show(kind,top,title,body,buttons){
  mode=kind;clear();
  $('eyebrow').textContent=top;$('modalName').textContent=title;
  $('content').innerHTML=body;
  const group=$('buttons');
  GameUI.actions(group,buttons.map(([label,action])=>[label,()=>{fx('select');action()}]),kind);
  if(!dialog.open)dialog.showModal();
  group.firstChild.focus({preventScroll:true});
  for(const c of $('content').querySelectorAll('[data-face]'))Art.icon(c.getContext('2d'),c.dataset.face,56,112,112);
}
function resume(){
  close();mode='play';
  if(motion)motion.start=performance.now()-motion.progress*motion.duration;
}
function pause(){
  if(mode!=='play'||state.end)return;
  fx('stop');
  show('pause','Зал '+(selected+1)+' · '+Maze.rooms[selected].name,'Пауза',
    comment('boss',state.cargo?'Давай ко входу, пока не выдохлось! И смотри под ноги.':Club.heroes[state.hero]+', захвати мне «Кислый Гейзер». Утку на тарелке можешь съесть сам.')+objectives(),
    [['Продолжить',resume],['Выбрать зал',GameUI.settings]]);
}
function objectives(){
  const s=state;
  return line('Заказ у входа',s.end==='won'?'★':'☆')+line('Съесть утку',s.duck?'★':'☆')+
    line('Без урона за '+Maze.rooms[selected].par+' ходов',s.hits||s.turn>Maze.rooms[selected].par?'—':s.end==='won'?'★':'☆');
}
function line(key,value){return '<div class="line"><span>'+key+'</span><b>'+value+'</b></div>'}
$('help').onclick=()=>GameUI.help();
function comment(face,words){
  return '<div class="comment"><canvas width="112" height="112" data-face="'+face+'"></canvas><span>'+words+'</span></div>';
}
function results(){
  const s=state,win=s.end==='won',r=Maze.rooms[s.index];
  globalThis.Club?.legacy(s,'maze',win,s.points,s.hero);
  if(!win){
    fx('hit');
    show('result','Зал '+(selected+1)+' · '+r.name,'Заказ сорван',
      GameUI.result({score:s.points,record:prefs.best[selected]})+comment('sad',s.reason)+objectives(),
      [['Ещё раз',()=>start(selected)],['Выбрать зал',GameUI.settings]]);
    return;
  }
  const stars=Maze.stars(s),best=s.points>prefs.best[selected],n=selected+1;
  prefs.best[selected]=Math.max(s.points,prefs.best[selected]);
  prefs.stars[selected]=Math.max(stars,prefs.stars[selected]);save();fx('win');
  const prize=s.coaster&&globalThis.BarevichAlbum?.award('maze');
  const perfect=prefs.stars.every(k=>k===3)&&stars===3;
  show('result',perfect?'Все 9 звёзд собраны':best?'Новый рекорд · '+r.name:r.name,'Заказ доставлен',
    GameUI.result({score:s.points,record:prefs.best[selected]})+
    '<div class="stars"><em>'+'★'.repeat(stars)+'</em>'+'★'.repeat(3-stars)+'</div>'+
    line('Доставка',s.receipt.delivery)+line('Находки'+(s.duck?' и утка':''),s.receipt.items)+
    line('Темп · '+s.turn+' из '+r.par+' ходов',s.receipt.pace)+line('Осталось жизней · '+lifeLabel(s),s.receipt.clean)+
    (s.cringe?line('Кринж · '+s.cringe,s.receipt.shame):'')+
    (prize?line('В альбом',prize):'')+
    comment('happy',stars===3?['Вот это сервис! Даже утку не забыл.','И пиво цело, и танцпол выжил!','Пена на месте. '+Club.heroes[s.hero]+', ты легенда!'][selected]:!s.duck?'А утка так и осталась на тарелке. За неё отдельная звезда.':'Ещё звезда за маршрут без урона в пределах нормы ходов.'),
    [[n<3?'Следующий зал':'Выбрать зал',n<3?()=>start(n):GameUI.settings],['Ещё раз',()=>start(selected)],...(n<3?[['Выбрать зал',GameUI.settings]]:[])]);
}
function back(){
  if(mode==='play')GameUI.pause();
  else if(mode==='pause')resume();
}
dialog.oncancel=e=>{e.preventDefault();back()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')GameUI.pause()});
window.addEventListener('blur',()=>{pressed=[];buffer=[];if(route.length)route=[]});
function special(k){
  if(mode!=='play'||state.end)return;
  clear();
  const msg=Maze.command(state,k);hud(msg);fx('select');
}
$('beer').onclick=()=>special('drink');$('run').onclick=()=>special('boost');
$('wait').onclick=()=>manual(0);
const guests={
  stink:{
    name:'Вонючка',effect:'−½ жизни за шаг или ожидание в облаке',
    calls:['Сквозняком не тянет?','Дезик? Вчера кончился!','А ну-ка, принюхайся!'],
    hits:[['Чуешь нотки сыра?','Сними носки с дегустации.'],
      ['Я уже привык.','А я ещё жить хочу!'],['Это мой парфюм.','«Пот и слёзы»?']]
  },
  waiter:{
    name:'Официант',effect:'замедляет на 3 хода',
    calls:['Горячее! Локти убрали!','Кто утку заказывал?','С подносом я главнее!'],
    hits:[['Вы заказывали рёбрышки?','Свои бы пересчитать.'],
      ['Счёт принести?','Лучше лёд. На лоб.'],['У нас тут самообслуживание?','Я сам в себя врезался?']]
  },
  dance:{
    name:'Танцовщица',effect:'меняет управление на 2 хода',
    calls:['Кто со мной в отрыв?','Эй, лови ритм!','А теперь бёдрами!'],
    hits:[['Два шага назад!','Я вообще-то вперёд нажал.'],
      ['Я веду!','А куда мы идём?'],['Теперь крутись!','У меня уже весь бар крутится.']]
  },
  gopnik:{
    name:'Гопник',effect:'забирает бутылку из кармана',
    calls:['Слышь, семки есть?','Ты с какого столика?','А ну стой, поговорим!'],
    hits:[['Мелочь есть?','Только крошки от бургера.'],['Чё в карманах?','Руки. Обе мои.']],
    theft:[['Было твоё, стало наше.','А пить опять будешь ты?'],
      ['Бутылку одолжишь?','Ты хоть ответа дождись!']]
  }
};
let lastCall;
function collision(event,speaker){
  if(event.hit==='stink'&&event.from===event.to)return;
  const npc=guests[event.hit];
  const [line,reply]=GameUI.pick(...(event.stolen?npc.theft:npc.hits));
  GameUI.say([npc.name,line],[speaker,reply]);
}
function callNearby(){
  if(state.end||state.turn-lastCall<4)return;
  const actor=Maze.actors(state).find(a=>Maze.legal(state,state.pos,a.pos));
  const npc=actor?guests[actor.type]:guests.stink;
  if(!actor&&!Maze.rooms[state.index].odor.some(p=>Maze.legal(state,state.pos,p)))return;
  GameUI.aside([npc.name,...npc.calls]);
  lastCall=state.turn;
}
function move(dir,auto=false){
  if(mode!=='play'||state.end)return;
  const d=Maze.redirect(state,dir),q=state.pos+d;
  if(auto&&(d!==dir||Maze.blocked(state,q)||Maze.risk(state,q)&&state.shield<=1)){
    clear();fx('stop');notify(d!==dir?'Занос! Иди вручную':Maze.blocked(state,q)?'Ловушка впереди':
      Maze.smells(state,q)?'Впереди облако · −½ жизни':dangerousWait()?'Не жди! Уйди на зелёную точку':'Патруль рядом · жди или смени путь');return;
  }
  const item=d&&state.items[q],urge=state.urge;
  const event=Maze.step(state,d);
  if(!event){clear();notify(state.confuse?'Наоборот! Нажми в другую сторону':'Проход закрыт');fx('wall');return}
  if(event.hit||event.spill||event.pick||event.accident||state.patience===1||state.end){clear()}
  if(event.hit||event.spill||event.accident)GameUI.surprise();
  const speaker=Club.heroes[state.hero];
  if(event.accident)GameUI.say([speaker,'Лужи были до меня. Обе.','Списываем на Гейзер.']);
  else if(event.hit)collision(event,speaker);
  else if(event.spill&&event.hadOrder)GameUI.say([speaker,'Гейзер открылся. Снизу.','Донёс. До пола.']);
  else if(event.pick)GameUI.aside(['Баревич','Гейзер взял?'],[speaker,'Ага. Теперь ищу, где я вошёл.']);
  else if(item==='D')GameUI.aside([speaker,'Утку съел. Свидетелей нет.','Крякнула. Я тоже.']);
  else if(item==='B')GameUI.aside(['Баревич','Жуй, жуй, пока Баревич не отобрал.','Двойной чизбургер — двойное здравомыслие.']);
  else if(item==='W'&&urge)GameUI.say(['Баревич','Смывай — и забудь. До следующей кружки.'],[speaker,'Я и дорогу забыл.']);
  else if(item==='F')GameUI.aside(['Баревич','Горький как жизнь после 30. Но мы пьём!']);
  else callNearby();
  fx(event.hit||event.spill?'hit':event.gain||event.pick?'loot':dir?'step':'select');
  lastAction=performance.now();
  const badge=event.accident?'+25 кринжа':event.hit?'−'+Scoreboard.amount(event.damage):event.spill?'Скользко!':event.pick?'Гейзер!':event.gain?'+'+event.gain:'';
  if(badge&&!reduced.matches)popup={pos:state.pos,label:badge,damage:event.hit&&!event.accident,until:lastAction+900,
    color:event.hit||event.spill?'#ff8b67':event.pick?'#caff77':'#ffce48'};
  motion={event,start:lastAction,progress:0,duration:reduced.matches?55:Math.max(98,182/Math.sqrt(Maze.speed(state)))};
  hud(event.msg+(event.gain?'  +'+event.gain:''));
}
function manual(d){
  if(mode!=='play'||state.end)return;
  route=[];hover=[];aim=-1;
  if(motion){if(buffer.length<3)buffer.push(d)}
  else move(d);
}
function describe(p){
  if(p===Maze.rooms[state.index].stinker||Maze.smells(state,p))return guests.stink.name+' · '+guests.stink.effect;
  if(p===state.pos)return 'Нажми на свою клетку, чтобы ждать';
  const actor=Maze.actors(state).find(a=>a.pos===p);
  if(actor){
    const npc=guests[actor.type];
    return npc.name+' · '+npc.effect;
  }
  const hints={K:'Бирдекель · забери и доставь заказ',G:state.cargo?'Заказ уже у тебя':'Кислый Гейзер · забери заказ',L:'Лагер дня · проигрыш',
    X:state.cargo?'Выход · отдай заказ Баревичу':'Вход · сюда нужно принести заказ',
    b:'Карманное пиво · +40 очков',D:'Утка · звезда и 250 очков',B:'Бургер · топливо +20, хмель −15',
    F:'Крафт №42 · удвоит следующую награду',W:'WC · сброс мочи, топливо −10',
    '~':state.cargo?'Лужа · разобьёшь заказ':'Лужа · замедление на 3 хода'};
  return hints[state.items[p]]||message;
}
function target(p){
  if(mode!=='play'||state.end)return;
  clear();
  if(p===state.pos)return manual(0);
  if(p===Maze.rooms[state.index].stinker){notify(describe(p));return}
  if(!Maze.open(state,p)){notify('Выбери проход между столами');return}
  if(Maze.legal(state,state.pos,p))return manual(p-state.pos);
  if(state.confuse){notify('Управление наоборот · нажми «Ждать»');return}
  route=Maze.path(state,p);
  if(!route.length){notify('Нет безопасного прохода');return}
  if(!motion)move(route.shift()-state.pos,true);
}
GameUI.swipe($('bar'),{
  tap:e=>target(Art.cell(e,state)),swipe:(x,y)=>manual(x+y*15)
});
$('bar').onpointerleave=()=>{aim=-1;hover=[];$('status').textContent=message};
$('bar').onpointermove=e=>{
  if(mode!=='play'||motion||route.length||e.pointerType==='touch')return;
  const p=Art.cell(e,state);
  if(aim===p)return;
  aim=p;hover=Maze.path(state,p);
  $('status').textContent=dangerousWait()?message:describe(p);
};
document.addEventListener('click',e=>{
  if(e.detail&&e.target.closest('button')===document.activeElement)document.activeElement.blur();
});
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back();return}
  if(dialog.open)return;
  if(mode!=='play')return;
  if(e.code==='Space'&&document.activeElement.matches('button:focus-visible'))return;
  const d=keys[e.code]??(e.code==='Space'?0:undefined);
  if(d!==undefined){
    e.preventDefault();if(e.repeat)return;
    document.activeElement?.blur();pressed.push(e.code);manual(d);return;
  }
  if(e.repeat)return;
  if(e.code==='KeyE')special('drink');
  if(e.key==='Shift')special('boost');
  if(e.code==='KeyP')GameUI.pause();
});
window.addEventListener('keyup',e=>{pressed=pressed.filter(c=>c!==e.code)});
function draw(t){
  const progress=motion?.progress??1;
  Art.render(state,motion?.event,reduced.matches?1:progress,reduced.matches?0:t,route.length?route:hover,!route.length,reduced.matches,reduced.matches?null:popup);
}
let lastFrame=0;
function frame(t){
  if(mode==='play'){
    if(popup&&t>=popup.until)popup=null;
    if(motion){
      motion.progress=Math.min(1,Math.max(0,(t-motion.start)/motion.duration));
      if(motion.progress===1){
        motion=null;
        if(state.end){draw(t);results()}
        else if(buffer.length)move(buffer.shift());
        else if(route.length)move(route.shift()-state.pos,true);
      }
    }
    const held=pressed.at(-1);
    if(!motion&&held&&t-lastAction>Math.max(155,215/Math.sqrt(Maze.speed(state))))move(keys[held]??0);
    if(motion||t-lastFrame>32){draw(t);lastFrame=t}
  }
  requestAnimationFrame(frame);
}
const inProgress=()=>mode!=='result'&&!!state?.turn;
GameUI.mount({
  sound:()=>prefs.sound,toggleSound:()=>$('sound').click(),
  id:'maze',dialog,ready:()=>loaded,pauseId:'stop',
  hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.maze,
  settings:{label:'Выбрать зал',current:()=>selected,apply:start,
    options:()=>Maze.rooms.map(({name},i)=>[name,'★'.repeat(prefs.stars[i])+'☆'.repeat(3-prefs.stars[i])+' · Рекорд '+prefs.best[i]])},
  ruleIcon(row,key){
    const canvas=document.createElement('canvas');canvas.width=68;canvas.height=66;
    Art.icon(canvas.getContext('2d'),key,34,60,55);
    row.append(canvas)
  },
  freeze:()=>{pause();return mode==='pause'},resume,progress:inProgress,
  restart:()=>start(selected),prepareHero:Art.loadHero,change:()=>start(selected)
});
GameLoader.run(Art.load(),()=>{
  loaded=true;start(selected);
  requestAnimationFrame(frame)
});
