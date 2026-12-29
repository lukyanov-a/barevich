'use strict';
const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const D=Dishes;
const buttons=Array.from({length:D.sink},(_,i)=>{
  const b=document.createElement('button');
  b.className='table';b.id='table'+(i+1);b.disabled=true;
  b.append(document.createElement('span'));
  b.onclick=()=>input(D.tables[i]);
  $('places').append(b);
  return b
});
const scene=tavern($('scene'),buttons);
const labels={glass:'Стакан',mug:'Кружка',sauce:'Тарелка с соусом',bone:'Тарелка с косточкой'};
let state,loaded=false,motion,frame,coins,audio,sound;
const greetings=[
  ['Гопник','Куда прёшь, хрустальный?','В очередь, брат!'],
  ['Танцовщица','Тут танцпол!','Обходи в такт!'],
  ['Вонючка','Это сыр. Наверное.','Выдохни!']
];
function clink(){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  for(const [i,tone] of [1240,1850].entries()){
    const o=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime+i*.035;
    o.frequency.value=tone;
    gain.gain.setValueAtTime(.043,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.22);
    o.connect(gain);gain.connect(audio.destination);o.start(now);o.stop(now+.23)
  }
}
function hud(){
  const s=state,n=D.load(s);
  const bonus=s.minimum===null?'—':'+'+D.bonus(s);
  GameUI.score({
    player:Scoreboard.lives(s.hp,D.lives),score:s.score,
    target:{name:'Сдано',detail:s.served+' / '+D.goal,icon:'dishes',label:'Столы',value:s.served,max:D.goal,segments:8},
    note:'Зал '+(s.served<8?1:2)+' / 2 · Шаги '+s.steps+' · За путь '+bonus+
      (n?' · Кухня '+roomBearing(s.pos,D.kitchen):'')
  });
  $('load').textContent=n+' / 4';
  const slots=s.tray.flatMap(scene.dishes);
  document.querySelectorAll('#tray i').forEach((el,i)=>{
    el.className=slots[i]||'';
    el.title=labels[slots[i]]||'Свободно'
  });
  buttons.forEach((b,i)=>{
    const t=s.tables[i];
    b.disabled=!t;
    b.firstChild.hidden=!t;
    b.classList.toggle('blocked',!!t&&!D.can(s,i));
    b.firstChild.textContent=t?'×'+t.length:'';
    b.setAttribute('aria-label','Стол '+(i+1)+'. '+(t?scene.dishes(t).map(key=>labels[key]).join(', '):'Чисто'))
  });
  const must=n&&!buttons.some((_,i)=>D.can(s,i));
  $('hint').textContent=must?(n===D.capacity?'Поднос полон! На кухню':'Отнеси посуду на кухню'):
    buttons.some((_,i)=>D.can(s,i)&&D.adjacent(s.pos,D.tables[i]))?'Смахни к столу, чтобы забрать посуду':
    s.steps<3?'Обходи гостей, стрелки и облако':'Один свайп — один шаг';
  scene.draw(s)
}
function save(){
  const p=Club.load();
  if(state.end){
    const win=state.end==='won',score=state.score;
    coins=Club.settle(p,'dishes',win,score,state.hero);
    p.last={id:'dishes',win,score,coins};p.dishes=null;Club.visit(p)
  }else p.dishes=state;
  Club.save(p)
}
function finish(){
  cancelAnimationFrame(frame);
  const {q,from}=motion;
  motion=null;
  const event=D.step(state,q);
  const delta=scene.point(q).x-scene.point(from).x;
  if(delta&&!event.blocked)state.facing=Math.sign(delta);
  save();hud();
  if(event.gain||event.picked>=0)clink();
  if(state.end){panel();return}
  if(event.refill)GameUI.say(['Официант','За путь +'+event.bonus+'! Теперь ходят оба.']);
  else if(event.guest>=0){
    $('hint').textContent=['Толчок! −1 жизнь · Обойди Гопника','Танцпол занят! Ищи обход','Облако! −1 жизнь · Выйди из него'][event.guest];
    GameUI.say(greetings[event.guest])
  }
  else if(event.gain)GameUI.say(['Официант','Сдал на кухню! +'+event.gain]);
  else if(event.picked>=0&&D.load(state)===4)GameUI.say(['Официант','Ещё салфетку — и всё.','Сверху только счёт!'])
}
function draw(){
  if(!motion)return scene.draw(state);
  const {q,event}=motion;
  const next=event.picked<0&&!event.blocked?q:state.pos;
  const dx=scene.point(q).x-scene.point(state.pos).x;
  scene.draw({...state,pos:next,facing:Math.sign(dx)||state.facing},motion)
}
function animate(now){
  motion.t=Math.min(1,Math.max(0,(now-motion.start)/motion.duration));
  if(motion.t===1)return finish()
  draw();frame=requestAnimationFrame(animate)
}
function available(){
  return loaded&&!dialog.open&&!$('gameSheet').open&&!state.end
}
function input(target,manual=false){
  if(!available())return;
  if(motion)finish();
  if(!available())return;
  const q=manual?state.pos+target:target;
  if(!D.adjacent(state.pos,q)){
    $('hint').textContent='Можно шагнуть только на соседнюю клетку';
    return
  }
  const i=D.tables.indexOf(q);
  if(i>=0&&!D.can(state,i)){
    $('hint').textContent=state.tables[i]?'Не влезет! Сначала на кухню':'Здесь уже чисто';
    return
  }
  if(i<0&&!D.walkable(q))return;
  const guest=i<0?D.encounter(state,q):-1;
  const blocked=guest===0||guest===1;
  motion={from:state.pos,q,tray:state.tray,tables:state.tables,event:{picked:i,blocked,guest},t:0,
    guests:i>=0||blocked?state.guests:D.nextGuests(state),
    start:performance.now(),duration:blocked?190:i>=0?165:98};
  if(reduced.matches)finish();
  else frame=requestAnimationFrame(animate)
}
GameUI.swipe($('room'),{
  accept:available,
  swipe:(x,y)=>input(scene.direction(x,y),true),
  tap:(e,target)=>{
    if(!target.closest('button'))input(scene.cell(e))
  }
});
function panel(){
  if(motion)finish();
  if(dialog.open)return;
  const s=state;
  $('heading').textContent=s.end==='lost'?'Смена сорвана!':s.end?'Зал блестит!':'Пауза';
  if(s.end){
    $('summary').innerHTML=GameUI.result({score:s.score,coins,
      stats:[['Столы',s.served+' / 16'],['Рейсы',s.trips],['Шаги',s.steps],['Полные подносы',s.full],['Бонус за путь','+'+s.routeScore]],
      note:s.end==='lost'?'Жизни кончились. Обходи синие стрелки и облако.':''
    })
  }else{
    const totals='Столы · '+s.served+' / 16    Рейсы · '+s.trips+'\nШаги · '+s.steps+'    Полные подносы · '+s.full;
    const route=s.minimum===null?'Бонус со следующей рассадки':
      'Шаги за рассадку · '+(s.steps-s.waveStart)+'    Ориентир · '+s.minimum+'\nБонус за путь +'+D.bonus(s);
    $('summary').textContent=totals+'\n'+route
  }
  $('resume').textContent=s.end?'Ещё раз':'Продолжить';
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';
  GameUI.actions($('choices'),[$('resume'),$('sound')],s.end?'result':'pause');
  dialog.showModal();$('resume').focus()
}
function resume(){dialog.close()}
function init(fresh=false){
  resume();
  const p=Club.load();
  state=!fresh&&p.dishes?D.restore(Club.resume(p,'dishes')):Dishes.start(p.hero,Math.floor(Math.random()*4294967296));
  sound=p.sound;coins=0;
  if(fresh){p.dishes=state;Club.save(p)}
  GameUI.sync();
  if(loaded)hud()
}
const restart=()=>init(true);
$('resume').onclick=()=>state.end?restart():resume();
$('sound').onclick=()=>{
  const p=Club.load();p.sound=sound=!sound;Club.save(p);
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';clink()
};
$('kitchen').onclick=()=>input(D.kitchen);
dialog.oncancel=e=>{e.preventDefault();if(!state.end)resume()};
window.addEventListener('keydown',e=>{
  if(!loaded||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)panel();return}
  const dir={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],
    ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}[e.code];
  if(dir||e.code==='Space')e.preventDefault();
  if(dir&&!e.repeat)input(scene.direction(...dir),true)
});
new ResizeObserver(()=>{if(loaded){scene.resize();draw()}}).observe($('room'));
function suspend(){if(loaded&&!dialog.open)GameUI.pause()}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
GameUI.mount({
  toggleSound:()=>document.getElementById('sound').click(),
  id:'dishes',dialog,hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.dishes,
  ready:()=>loaded,pause:panel,freeze:()=>{panel();return dialog.open},resume,
  progress:()=>!state.end&&state.turn>0,restart,change:restart
});
init();
GameLoader.run(scene.ready,()=>{loaded=true;scene.resize();hud();GameUI.sync()});
