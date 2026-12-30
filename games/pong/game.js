'use strict';

const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),scene=makeScene(canvas);
const dialog=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,position,aim,drag,flight,frame,last,coins,sound,audio;
const lobby=$('lobby');
const choosing=()=>!lobby.hidden;
const rival=()=>Club.heroes[state.rival];
const whom=['Вову','Динарыча','Серёжу','Виталю','Лену','Германа','Толю'];
function styleOf(i){
  const {boost,rule}=Pong.rivals[i];
  return boost?boost+'% '+rule:rule
}
function lineup(){
  GameUI.opponents($('opponents'),state.hero,begin,i=>{
    const {level,base}=Pong.rivals[i];
    return {summary:level+' · '+base+'%',detail:'Точность '+base+'%. '+styleOf(i)}
  })
}
function beep(start,end){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  tone.frequency.setValueAtTime(start,now);
  tone.frequency.exponentialRampToValueAtTime(end,now+.14);
  gain.gain.setValueAtTime(.065,now);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.16);
  tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(now+.16)
}
function save(){
  const p=Club.load();
  if(state.end){
    const win=state.end==='won',score=state.score;
    coins=Club.settle(p,'pong',win,score,state.hero);
    p.last={id:'pong',win,score,coins};p.pong=null;Club.visit(p)
  }else p.pong=state;
  Club.save(p)
}
function scoreboard(){
  if(choosing())return;
  const max=Pong.rack.length;
  GameUI.score({
    player:{label:'Твои попадания',value:state.hits[0],max},
    score:state.hits.join(' : '),caption:'До '+max,
    target:{name:rival(),rival:state.rival,label:'Попадания соперника',value:state.hits[1],max}
  });
}
function hint(text){
  GameUI.prompt(text||'Твой ход · Веди вверх');
  canvas.style.cursor=flight?'wait':drag?'grabbing':'grab'
}
function draw(){if(!choosing())scene.draw(state,position,flight,!!(drag||aim))}
function missReason({x,z}){
  if(x>1.44)return 'Ушёл вправо';
  if(x< -1.44)return 'Ушёл влево';
  if(z< -.44)return 'Недолёт';
  if(z>2.44)return 'Перелёт';
  return 'Мимо'
}
function shotTalk(shot){
  const hero=Club.heroes[state.hero],other=rival();
  if(shot.contact){
    const protest=['Из бороды сам достанешь!','За очки доплатишь.','В кепку надо было!','Я похож на стакан?!'][state.rival]??'Эй, стаканы ниже!';
    GameUI.say([other,protest,'Я седьмой стакан, что ли?'],[hero,'Извини, ты самый красный.','А чего ты в створе стоишь?']);
  }else if(shot.side){
    if(shot.hit>=0&&!shot.miss)GameUI.say([other,'Размен. Посуду бьём поровну.','Квитанцию за твой стакан куда?']);
    else if(!shot.miss)GameUI.aside([hero,'Промахивайся потише.','Зато столу досталось.']);
  }else if(shot.hit>=0){
    if(state.streak)GameUI.say([other,'Ты их на ниточке тянешь?'],[hero,'Тише. Вяжу следующий.']);
    else GameUI.aside([hero,'Попал! Запомните, как я стоял.','Видал? Даже не звякнуло.'],[other,'У меня там пиво было!']);
  }else if(Pong.rack.some((cup,i)=>!state.racks[1][i]&&Math.hypot(cup.x-shot.point.x,cup.z-shot.point.z)<.37)){
    GameUI.say([other,'Ты его уже выбил.'],[hero,'Проверял, не вырос ли.']);
  }else if(shot.point.z>2.44)GameUI.aside([other,'За баром тоже что-то упало.','В соседнем баре засчитали!']);
  else if(shot.point.z<-.44)GameUI.aside([other,'Он пешком дойдёт?','Мне стол подвинуть?']);
  else GameUI.aside([other,'Между стаканами дороже?','Ты по воздуху? Тогда в яблочко!']);
}
function animate(now){
  frame=null;
  if(dialog.open||!flight)return;
  const before=flight.t;
  if(flight.still&&flight.t===0)flight.t=1;
  else if(last)flight.t+=Math.min(60,now-last)/680;
  last=now;
  if(before<1&&flight.t>=1){
    const hit=flight.hit>=0;
    if(flight.contact||flight.side&&hit)GameUI.surprise();
    shotTalk(flight);
    hint(flight.side?rival()+(hit?' · попадание':' · промах'):hit?'В точку!':flight.miss);
    if(flight.contact)beep(850,165);
    else if(hit)beep(330,910);else beep(220,70)
  }
  if(flight.t>=(flight.contact&&!flight.still?2.3:1.5)){
    const miss=flight.miss;
    Pong.land(state);save();scoreboard();
    flight=null;
    if(state.pending)return playShot(miss);
    const result=miss||(state.streak>1?'Серия ×'+state.streak:'');
    hint(result?result+' · Твой ход':null);draw();
    if(state.end)panel();
    return
  }
  if(!flight.still||before===0)draw();
  frame=requestAnimationFrame(animate)
}
function playShot(miss){
  const {side,point,release}=state.pending;
  const hit=Pong.target(state,side,point);
  const contact=hit<0?scene.contact(state.rival,side,point):null;
  if(!side&&hit<0)miss=contact?'Попал в '+whom[state.rival]+'!':missReason(point);
  flight={side,point,release,miss,contact,t:0,hit,still:reduced.matches};
  hint(side?'Бросает '+rival():'Твой бросок');
  last=null;frame=requestAnimationFrame(animate)
}
function fire(){
  if(!aim||flight||state.end||dialog.open)return;
  Pong.launch(state,aim,position);position=aim=null;save();beep(180,420);playShot()
}
function pointer(e){
  const box=canvas.getBoundingClientRect();
  return {x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height}
}
function moveHand(pos){
  position=pos;
  if(drag){
    const up=drag.y-pos.y;
    // Небольшое движение назад при отпускании не должно отменять замах.
    const distance=up*canvas.clientHeight;
    const threshold=aim?6:Math.min(16,canvas.clientHeight*.04);
    aim=distance>=threshold?scene.shot(pos,(up-.21)/.095):null;
    if(aim)drag.armed=true;
    hint(aim?'Отпусти для броска':drag.armed?'Отпусти для отмены':'Потяни вверх')
  }
  draw()
}
function cancel(message){
  if(!drag)return;
  drag=position=aim=null;hint(message);draw()
}
canvas.onpointerdown=e=>{
  if(choosing()||e.button||!e.isPrimary||drag||flight||state.end||dialog.open)return;
  canvas.setPointerCapture(e.pointerId);
  const pos=pointer(e);
  aim=null;
  drag={id:e.pointerId,y:pos.y,armed:false};moveHand(pos)
};
canvas.onpointermove=e=>{
  if(flight||state.end||dialog.open||!e.isPrimary)return;
  if(drag&&drag.id!==e.pointerId)return;
  if(!drag&&e.pointerType!=='mouse')return;
  if(!drag&&aim){aim=null;hint()}
  moveHand(pointer(e))
};
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  moveHand(pointer(e));
  if(!aim)return cancel(drag.armed?'Бросок отменён':'Потяни выше и отпусти');
  drag=null;fire()
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId)cancel('Бросок отменён')
};
canvas.onpointerleave=()=>{
  if(!drag&&!aim&&!flight){position=null;draw()}
};
window.addEventListener('keydown',e=>{
  if(dialog.open||state.end||e.altKey||e.ctrlKey||e.metaKey)return;
  if(choosing())return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)panel();return}
  if(flight||drag)return;
  if(e.code==='Space'||e.code==='Enter'){
    e.preventDefault();
    if(!e.repeat){if(aim)fire();else hint('Подними руку стрелками')}
    return
  }
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.code];
  if(!delta)return;
  e.preventDefault();
  const {x,z}=aim||{x:0,z:-1.5};
  aim=Pong.aim(x+delta[0]*.25,z+delta[1]*.25);
  position=scene.keyboardGrip(aim);
  hint('Пробел — бросить');draw()
});
function panel(){
  if(dialog.open)return;
  cancel();cancelAnimationFrame(frame);
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';
  $('heading').textContent=state.end?(state.end==='won'?'Победа!':'Победа · '+rival()):'Пауза';
  if(state.end){
    $('summary').innerHTML=GameUI.result({score:state.score,coins,
      match:['Ты',state.hits,rival()],stats:[['Броски',state.turn],['Лучшая серия',state.best]],
      quote:[state.end==='won'?state.rival:state.hero,GameUI.pick('Требую видеоповтор. И шесть полных.','Я поддавался. Особенно под конец.')]
    })
  }else $('summary').textContent='Ты  '+state.hits.join(' : ')+'  '+rival()+'\nВыбей шесть красных стаканов';
  $('resume').textContent=state.end?'Реванш':'Продолжить';
  const actions=[$('resume'),$('sound')];
  if(state.end)actions.push(['Сменить соперника',restart,'newRival']);
  GameUI.actions($('choices'),actions,state.end?'result':'pause');
  dialog.showModal();$('resume').focus()
}
function resume(){
  dialog.close();
  if(flight){last=null;frame=requestAnimationFrame(animate)}
}
function restart(){init(true)}
function begin(i){init(true,i)}
$('resume').onclick=()=>state.end?begin(state.rival):resume();
$('sound').onclick=()=>{
  const p=Club.load();p.sound=sound=!sound;Club.save(p);
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';beep(360,480)
};
dialog.oncancel=e=>{e.preventDefault();if(!state.end)resume()};
function init(fresh=false,opponent){
  dialog.close();
  cancelAnimationFrame(frame);
  const p=Club.load();
  if(!fresh)opponent=Club.opponent(p,'pong');
  else if(opponent!==undefined)p.opponents={...p.opponents,pong:opponent};
  const saved=!fresh&&Club.resume(p,'pong');
  state=saved||Pong.start(p.hero,opponent);
  // В старых партиях соперник зависел только от героя.
  state.rival??=state.hero===1?0:1;
  lobby.hidden=!!saved||opponent!==undefined;
  sound=p.sound;coins=0;position=aim=drag=flight=null;
  if(choosing())lineup();
  if(fresh){p.pong=choosing()?null:state;Club.save(p)}
  GameUI.sync();scoreboard();hint();scene.resize();draw();
  if(state.pending)playShot()
}
window.addEventListener('resize',()=>{
  if(!state)return;
  cancel();scene.resize();
  if(aim)position=scene.keyboardGrip(aim);
  draw()
});
window.addEventListener('blur',()=>{cancel();if(flight)GameUI.pause()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
GameUI.mount({
  toggleSound:()=>document.getElementById('sound').click(),
  restartLabel:'Сменить соперника',
  id:'pong',dialog,ready:()=>!!state,hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.pong,
  helpNote:()=>choosing()?'Выбери соперника. На карточке указана его точность.':rival()+' · точность '+Pong.accuracy(state)+'%. '+styleOf(state.rival),
  home:choosing,freeze:()=>{panel();return dialog.open},resume,
  prepareHero:(i,stage)=>scene.loadRival(GameUI.rivalFor(state,i),stage),prepareRival:scene.loadRival,
  progress:()=>!state.end&&state.turn>0,restart,change:i=>init(true,GameUI.rivalFor(state,i))
});
function initialRival(){
  const p=Club.load(),saved=Club.resume(p,'pong');
  return saved?saved.rival??(saved.hero===1?0:1):Club.opponent(p,'pong')
}
GameLoader.run(Promise.all([scene.ready,scene.loadRival(initialRival())]),()=>init());
