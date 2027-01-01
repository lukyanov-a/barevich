'use strict';
const by=id=>document.getElementById(id);
const field=document.querySelector('canvas'),dialog=document.querySelector('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const profile=Club.load(),key=Club.key('barevich.road.best');
let s,record=0,frame=0,last=0,elapsed=0,pointer=null,audio;
try{record=Number(localStorage.getItem(key))||0}catch{}
function sound(f,to,length=.12){
  if(!profile.sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  o.type=f<150?'triangle':'sine';
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+length);
  v.gain.setValueAtTime(.08,t);v.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(v);v.connect(audio.destination);o.start();o.stop(t+length)
}
function write(id,str){
  if(by(id).textContent!==str)by(id).textContent=str
}
function hud(){
  const round=s.mode==='gate'?s.round:s.round+1;
  GameUI.score({
    player:Scoreboard.lives(s.hp,Run.maxHp(s.hero),s.guard),
    score:s.score,
    target:{name:'Банки',detail:s.cans+' / 3',icon:'can',label:'Собрано',value:s.cans,max:3},
    note:'Рейс '+round+' · '+Math.floor(s.z/100)+' м · До фуры '+Math.max(0,Math.ceil((s.finish-s.z)/100))+' м'
  });
  write('speed',s.urge?'Скорость +'+s.urge+'%':'');
  write('hop',s.hop?'Хмель '+s.hop+'%':'');
  const distance=Run.distance(s),ticks=distance/Run.pace(s);
  const cells=Run.near(s).cells,item=cells[Run.position(s)],boss=Run.prompt(s),ready=s.mode==='run';
  const block=Run.blocks[item];
  const attack=Run.attacks[item]||Run.attacks[Run.attackByNPC[item]];
  const hint=attack?(Run.attackByNPC[cells[0]]?attack.name+' · вправо до края →':'← '+attack.name+' · влево до края'):
    block?'← Обойди '+block+' →':{bar:'↑ Прыжок',pipe:'↓ Подкат'}[item];
  let label='',kind='';
  if(ready){
    if(boss&&!s.pint){
      label=s.cans<3?'Нужно три банки!':'Фура · '+Math.ceil(distance/100)+' м';kind='cue'
    }else if(s.stun||s.flash>28&&s.kind==='bad'){label=s.note;kind='bad'}
    else if(hint&&ticks<=(attack?125:block?100:65)&&s.dash<distance){
      label=hint;kind='cue'
    }else if(s.flash){label=s.note;kind=s.kind}
    else if(!s.round&&s.index===0)label='Собери 3 банки'
  }
  write('signal',label);by('signal').className=kind;
  const pint=boss&&!s.pint&&s.cans>=3;
  by('ability').hidden=!ready||(!pint&&(!s.charge||s.dash||Run.truck(s)));
  write('ability',pint?'Открыть пинту':'Рывок');
  write('directionsText','Свайпы · полосы, прыжок, подкат');
}
function modal(tag,title,body,options){
  pointer=null;
  by('tag').textContent=tag;dialog.querySelector('h2').textContent=title;
  by('body').innerHTML=body;
  const kind={end:'result',pause:'pause',gate:'step'}[s.mode];
  GameUI.actions(by('choices'),options.map(([caption,fn])=>[caption,()=>{dialog.close();fn()}]),kind);
  if(!dialog.open)dialog.showModal();
  by('choices').firstChild.focus({preventScroll:true})
}
function stats(){
  return '<p><b>'+Math.floor(s.z/100)+' м</b> · '+s.score+' очк. · Рейсов '+s.round+'</p>'
}
function done(){
  const p=Club.load(),bonus=s.round?(p.wins.junk?6:25):0;
  Club.legacy(s,'junk',s.round>0,s.score,s.hero);
  const meters=Math.floor(s.z/100);
  if(meters>record){
    record=meters;
    try{localStorage.setItem(key,String(record))}catch{}
  }
  sound(s.round?490:125,s.round?1300:38,.3);
  modal(s.round?'Груз сдан':'Рейс сорван',s.reason,
    GameUI.result({score:s.score,coins:bonus,stats:[['Дистанция',meters+' м'],['Рекорд',record+' м'],['Рейсы',s.round]]}),
    [['Ещё раз',restart]])
}
function cash(){
  Run.finish(s,'Доставка принята');done()
}
function pause(){
  if(!s||s.mode!=='run')return;
  s.mode='pause';cancelAnimationFrame(frame);
  modal('Рейс '+(s.round+1),'Пауза',stats()+'<p>Стойку перепрыгни, под трубой проскользни. От Гопника и Вонючки уходи на другой край. Семечки отнимают ¼ жизни, запах — ½.</p>',
    [['Продолжить',play]])
}
function update(now){
  if(s.mode!=='run')return;
  elapsed+=Math.max(0,Math.min(now-last,100));last=now;
  const old=s.index,hp=s.hp,guard=s.guard,cans=s.cans,urge=s.urge,chain=s.chain;
  const row=Run.near(s),hero=Club.heroes[s.hero];
  while(elapsed>=10&&s.mode==='run'){Run.tick(s);elapsed-=10}
  if(s.hp<hp||guard&&!s.guard)GameUI.surprise();
  if(guard&&!s.guard)GameUI.say([hero,'Щит помялся. Меня не задело.']);
  else if(s.hp<hp){
    const obstacle=row.cells[Run.position(s)],lena=hero==='Лена';
    if(obstacle==='pipe')GameUI.say([hero,'А на трубе было «проезд 2 м»!',lena?'Труба. Узнала по звуку.':'Труба. Узнал по звуку.']);
    else if(obstacle==='bar')GameUI.say([hero,'Я к стойке обычно лицом.','Первый раз в баре по колено.']);
    else if(obstacle==='seeds')GameUI.say([hero,lena?'Тьфу! Я ж не просила делиться!':'Тьфу! Я ж не просил делиться!']);
    else if(obstacle==='gopnik')GameUI.say([hero,'Гопник семечками не поделился.']);
    else if(obstacle==='squat')GameUI.say([hero,'Гопник хоть «Жигулёвское» не пролил?']);
    else if(obstacle==='odor')GameUI.say([hero,lena?'Я ж его даже не задела!':'Я ж его даже не задел!']);
    else if(obstacle==='stink')GameUI.say([hero,'Вонючка! Теперь и я так пахну.']);
    else if(obstacle==='lying')GameUI.say([hero,'Вонючка, тут же фуры ездят!']);
    else GameUI.say([hero,lena?'Кег пустой. Я постучала.':'Кег пустой. Я постучал.','У кега преимущество по массе.']);
  }else if(cans<3&&s.cans>=3)GameUI.aside([hero,'Три банки!'],['Баревич','Довези все три. Я тебя знаю.']);
  else if(s.urge>urge)GameUI.aside(['Баревич','Держись, скорость растёт!'],[hero,'А где тут пит-стоп?!']);
  else if(s.index!==old&&row.cells[Run.position(s)]==='meat')GameUI.aside(['Баревич','Джерки — это мясо, которое прошло школу жизни. Как ты.']);
  else if(chain<5&&s.chain===5)GameUI.aside(['Зритель',hero==='Лена'?'Лена, вот это темп!':'Беги, беги, писатель! Ой, бегун!']);
  if(s.index!==old&&s.flash>49){
    if(s.kind==='bad')sound(120,30,.27);
    else sound(580,1060)
  }
  hud();Track.draw(s,reduced.matches);
  if(s.mode==='gate'){
    sound(340,960,.3);
    return showGate()
  }
  if(s.mode==='end')return done();
  frame=requestAnimationFrame(update)
}
function showGate(){
  modal('Рейс '+s.round+' закрыт','Фура пройдена!',stats()+
    '<p>Продолжай на рекорд. В следующем рейсе препятствия ближе. Восстановится одна жизнь. Уже доставленный груз сохранится при поражении.</p>',
    [['Следующий рейс',play],['Сдать груз',cash]])
}
function play(){
  Run.go(s);GameUI.sync();pointer=null;last=performance.now();elapsed=0;update(last)
}
function restart(){
  settleCargo();
  dialog.close();
  prepare();play()
}
function input(a){
  if(!s||dialog.open)return;
  if(s.mode==='ready'){play();return}
  if(s.mode!=='run')return;
  if(a==='use')a=Run.prompt(s)?'pint':'dash';
  if(a==='space')a=Run.prompt(s)?'pint':'jump';
  const prev=[s.jump,s.slide,s.dash,s.pint,s.lane];
  Run.action(s,a);
  if(s.pint!==prev[3])sound(470,1350,.26);
  else if(s.jump>prev[0])sound(180,420);
  else if(s.slide>prev[1]||s.dash>prev[2])sound(250,70);
  else if(s.lane!==prev[4])sound(120,65,.06)
}
by('ability').onclick=()=>input('use');
dialog.oncancel=e=>{if(s.mode!=='ready'){e.preventDefault();if(s.mode==='pause'){dialog.close();play()}}};
document.addEventListener('keydown',e=>{
  if(!s||dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();GameUI.pause();return}
  if(e.code==='Enter'&&s.mode==='ready'&&document.activeElement===document.body){play();return}
  const a={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'slide',KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'slide',Space:'space',ShiftLeft:'dash',ShiftRight:'dash'}[e.code];
  if(a){e.preventDefault();input(a)}
});
field.onpointerdown=e=>{
  if(!s||dialog.open||!e.isPrimary||e.button!==0||s.mode!=='run')return;
  field.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
};
field.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;
  pointer=null;input(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'slide':'jump'))
};
field.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return;
  field.onpointermove(e);
  if(!pointer)return;
  pointer=null;
  input(Run.prompt(s)?'pint':e.clientX<innerWidth*.32?'left':e.clientX>innerWidth*.68?'right':'jump')
};
field.onpointercancel=field.onlostpointercapture=()=>{pointer=null};
function suspend(){if(s?.mode==='run')GameUI.pause()}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
window.addEventListener('pagehide',pause);
function settleCargo(){
  if(s?.round&&s.mode!=='end'){cancelAnimationFrame(frame);cash()}
}
function prepare(saved){
  const p=Club.load();
  s=saved?.hero===p.hero?saved:Run.create(Math.random()*4294967296,p.hero,Club.count(p));
  Track.draw(s,reduced.matches);hud();GameUI.sync()
}
GameUI.mount({
  toggleSound:()=>{const p=Club.load();p.sound=profile.sound=!p.sound;Club.save(p)},
  snapshot:()=>s?.mode==='end'?null:s,
  id:'junk',dialog,ready:()=>!!s,home:()=>s?.mode==='ready',
  hero:()=>s?.hero??profile.hero,traits:()=>Run.traits,
  pauseAction:()=>s.round&&{id:'deliver',label:'Сдать груз',icon:'trophy',run:cash},
  freeze:()=>{pause();return s.mode==='pause'},resume:()=>{dialog.close();play()},
  progress:()=>s.mode==='pause',
  restart,prepareHero:Track.loadHero,change:restart
});
window.addEventListener('resize',()=>{if(s){Track.resize();Track.draw(s,reduced.matches)}});
GameLoader.run(Track.load(),()=>{
  prepare(Club.load().junk);
  if(s.mode==='gate')showGate();
  else play()
});
