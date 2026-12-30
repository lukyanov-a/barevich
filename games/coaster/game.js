'use strict';

const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),scene=makeScene(canvas);
const dialog=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,audio,sound,paused=false,coins=0,last=0,steps=0,spin=0;
const held=new Map(),historyTail=[],effects=[];
let tap=0,tapFrames=0,goTicks=0;
const countdown=$('countdown'),countTicks=3*Duel.hz;
const playing=()=>state.live||state.countdown>0;
const lobby=$('lobby'),faces=document.querySelectorAll('#match .face');
const choosing=()=>!lobby.hidden;
const cast=Club.coaster;
const player=i=>cast.names[i?state.rival:state.hero];
function lineup(){
  $('mySkill').textContent=player(0)+' · '+Club.perks.coaster[state.hero];
  GameUI.opponents($('opponents'),state.hero,begin)
}
function beep(from,to,length){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(to,now+length);
  gain.gain.setValueAtTime(.07,now);gain.gain.exponentialRampToValueAtTime(.0001,now+length);
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+length);
}
function save(){
  if(choosing()||state.end)return;
  const p=Club.load();
  p.coaster=state;Club.save(p);
}
function score(goals){
  const value=goals.join(' : ');
  if($('score').textContent!==value)$('score').textContent=value;
  document.querySelectorAll('.bar').forEach((bar,i)=>{
    [...bar.children].forEach((pip,n)=>pip.classList.toggle('on',n<goals[i]));
  });
}
function display(){
  let text=state.owner?'Подаёт '+player(1):'Твоя подача';
  if(state.live){
    const pace=(Duel.speed(state)/Duel.baseSpeed).toFixed(2).replace('.',',');
    text='Темп ×'+pace;
    if(state.power)text+=' · Сильный удар +'+Duel.powerPercent+'%';
    else if(state.boost.some(Boolean)){
      const n=state.boost[0]||state.boost[1];
      text+=(state.boost[0]?' · Твоя бита':' · Бита соперника')+' шире на '+(n===1?'1 удар':'2 удара');
    }
    if(Duel.inRange(state))text+=' · Выпад готов';
  }
  if($('prompt').textContent!==text)$('prompt').textContent=text;
  score(state.goals);
}
function draw(){
  if(!choosing())scene.draw(state,historyTail,effects,spin,reduced.matches);
}
function resetMotion(){
  scene.players.reset();
  goTicks=0;countdown.hidden=true;
  gesture=null;held.clear();tapFrames=0;steps=0;last=0;
  historyTail.length=effects.length=0;
}
function portraits(){
  faces.forEach((face,side)=>{
    const hero=side?state.rival:state.hero;
    const portrait=GameUI.coasterPortrait(hero);
    portrait.classList.toggle('mirror',side!==+(hero===1));
    face.replaceChildren(portrait);
  });
}
function init(fresh=false,rival){
  paused=false;dialog.close();
  const p=Club.load(),old=Club.resume(p,'coaster'),chosen=p.hero;
  if(!fresh)rival=Club.opponent(p,'coaster');
  else if(rival!==undefined)p.opponents={...p.opponents,coaster:rival};
  const saved=!fresh&&old;
  sound=p.sound;coins=0;resetMotion();
  lobby.hidden=!!saved||rival!==undefined;
  state=saved?Duel.restore(old):Duel.start(chosen,undefined,rival);
  if(fresh){p.coaster=choosing()?null:state;Club.save(p)}
  $('mySkill').hidden=!choosing();
  $('match').hidden=choosing();
  GameUI.sync();
  if(choosing()){lineup();return}
  $('myName').textContent=player(0);
  $('rivalName').textContent=player(1);
  portraits();
  $('result').hidden=true;display();draw();
  // Старые сохранения могли ждать клика перед подачей соперника.
  if(!state.live&&state.owner&&!state.countdown)state.countdown=countTicks;
  if(state.countdown)showCount();
  if(playing()||state.hero!==chosen)GameUI.pause();
}
function begin(i){init(true,i)}
function showCount(){
  const number=Math.ceil(state.countdown/Duel.hz);
  countdown.hidden=false;
  countdown.classList.toggle('go',!number);
  countdown.textContent=number||'ПОГНАЛИ!';
  if(!reduced.matches)countdown.animate([{scale:'1.22',opacity:.6},{scale:'1',opacity:1}],{duration:170,easing:'ease-out'});
}
function startCount(){
  state.countdown=countTicks;
  showCount();save();
}
function serve(){
  if(gesture){gesture.live=true;gesture.used=true}
  $('result').hidden=true;
  scene.players.hit(state.owner,true);
  Duel.serve(state);save();display();beep(185,65,.13);
}
function fire(){
  if(choosing()||dialog.open||state.end||state.countdown)return;
  if(state.live){
    if(Duel.lunge(state)){display();save()}
  }else if(!state.goals.some(Boolean))startCount();
  else serve();
}
function goalTalk(side){
  const scorer=player(side),keeper=player(1-side);
  const boasts={
    Вова:'С бороды рикошетом!',
    Динарыч:'Плюс один. Без чаевых.',
    Серёжа:'Видел финт? Я тоже нет!',
    Виталя:'Угол падения я в школе списал.',
    Лена:'Я же сказала, от борта!',
    Герман:'Чисто в угол!',
    Толя:'Это я ещё левой.',
    Баревич:'Этот за счёт заведения!'
  };
  const excuses={
    Вова:'Я моргнул. Борода видела.',
    Динарыч:'Я эти ворота вообще-то сдаю.',
    Серёжа:'Я открывал. Думал, свои.',
    Виталя:'Меня ослепила твоя наглость.',
    Лена:'Я за ящиком не видела!',
    Герман:'Бита на чём-то залипла.',
    Толя:'Да я только размялся.',
    Баревич:'Кто стол наклонил?'
  };
  const [line,reply]=GameUI.pick(
    [boasts[scorer],excuses[keeper]],
    keeper==='Лена'?['А чего ворота не закрыла?','Проветривала.']:['А чего ворота не закрыл?','Проветривал.'],
    ['Это был пас. Где приём?','На повторе посмотрю.']
  );
  GameUI.say([scorer,line],[keeper,reply]);
}
function goal(e){
  resetMotion();display();
  scene.players.goal(e.owner);
  if(!state.end)goalTalk(e.owner);
  $('result').textContent=player(e.owner)+' забивает!';
  GameUI.surprise(e.owner?state.hero:state.rival,faces[1-e.owner]);
  $('result').classList.toggle('blue',!!e.owner);$('result').hidden=false;
  if(e.owner)beep(205,54,.25);else beep(350,1040,.29);
  if(!state.end){
    if(state.owner)startCount();
    else save();
    return;
  }
  const p=Club.load(),win=state.end==='won';
  coins=Club.settle(p,'coaster',win,state.score,state.hero);
  p.coaster=null;p.last={id:'coaster',win,coins,score:state.score};
  Club.visit(p);Club.save(p);results();
}
function advance(){
  const dir=[...held.values()].at(-1)??(tapFrames>0?tap:0);
  if(tapFrames)tapFrames--;
  // Общие такты с игрой останавливаются на паузе. До старта можно прицелиться.
  if(state.countdown){
    if(dir)Duel.step(state,dir);
    state.countdown--;
    if(state.countdown%Duel.hz===0){
      showCount();
      if(state.countdown)beep(520,360,.08);
      else{
        goTicks=Duel.hz/2;
        serve();
      }
    }
    return;
  }
  if(goTicks&&--goTicks===0)countdown.hidden=true;
  const available=Duel.inRange(state),power=state.power;
  const e=Duel.step(state,dir);
  if(e?.type==='goal'){goal(e);return}
  if(!state.live)return;
  scene.players.step();
  if(e?.type==='bat')scene.players.hit(state.owner);
  if(e?.type==='crate'&&e.gold)GameUI.aside([player(1-e.owner),'А лопату правила разрешают?'],[player(e.owner),'Это бита. Она распушилась.']);
  else if(e?.type==='bat'&&state.hits===6)GameUI.aside(['Зритель','Чья кружка всё это время на весу?','Верните уже подставку!']);
  if(!reduced.matches){
    spin+=state.ball.dx*.066;
    historyTail.push({...state.ball,owner:state.owner});
    if(historyTail.length>78)historyTail.shift();
    for(const fx of effects)fx.age++;
    while(effects[0]?.age>=38)effects.shift();
    if(e)effects.push({owner:state.owner,...e,age:0});
  }
  if(available!==Duel.inRange(state)||power!==state.power||(e&&e.type!=='wall'))display();
  if(!e)return;
  if(e.type==='wall')beep(790,300,.08);
  else{
    if(state.power)beep(820,90,.18);
    else if(e.type==='bat')beep(250+Math.min(8,state.hits)*30,70,.12);
    else beep(e.gold?1240:460,e.gold?660:80,.18);
    save();
  }
}
function tick(now){
  const active=!paused&&$('gameLoader').hidden;
  if(active&&!state.end&&!state.live&&scene.players.relax(now-(last||now)))draw();
  if(active&&!state.end&&(playing()||held.size||tapFrames)){
    steps+=Math.min(70,now-(last||now))*Duel.hz/1000;
    while(steps>=1){
      steps--;advance();
    }
    draw();
  }
  last=now;requestAnimationFrame(tick);
}
const field=canvas.parentElement;
let gesture;
function aim(y){
  Duel.move(state,0,y);draw();
}
field.onpointerdown=e=>{
  if(e.button!==0||dialog.open||state.end)return;
  if(gesture){
    // Вторым пальцем можно ударить, продолжая вести биту первым.
    if(e.pointerType==='touch'&&!e.isPrimary&&gesture.live&&state.live){
      gesture.used=true;fire();
    }
    return;
  }
  if(!e.isPrimary)return;
  field.setPointerCapture(e.pointerId);
  const strike=e.pointerType==='mouse'&&state.live;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,turnX:e.clientX,turnY:e.clientY,
    pad:state.pads[0],live:state.live,axis:null,used:strike};
  // Подачу подтверждаем отпусканием. В розыгрыше мышь бьёт сразу.
  if(strike)fire();
};
function track(e){
  const g=gesture;
  if(!g||g.id!==e.pointerId||dialog.open||state.end)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=8)g.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  // На телефоне палец может лежать под столом и не закрывать биту.
  if(g.used&&Math.abs(dy)>=8)g.axis='y';
  if(e.pointerType!=='mouse'&&g.axis==='y'){
    const range=Math.max(140,canvas.clientHeight*.3);
    aim(g.pad+dy*Duel.height/range);
  }
  // Считаем рывок вправо от последнего поворота, даже после длинного ведения.
  if(e.pointerType==='mouse'||!g.live||!state.live)return;
  const right=e.clientX-g.turnX,vertical=Math.abs(e.clientY-g.turnY);
  const swipe=right>=18&&right>vertical;
  if(swipe){g.used=true;fire()}
  if(swipe||right<0||vertical>=8&&vertical>right){
    g.turnX=e.clientX;g.turnY=e.clientY;
  }
}
field.onpointermove=e=>{
  if(dialog.open||state.end||!e.isPrimary)return;
  if(e.pointerType==='mouse'&&(!gesture||gesture.id===e.pointerId)){
    const {y}=scene.pointer(e);
    if(state.live||gesture||y>=0&&y<=Duel.height)aim(y);
  }
  track(e);
};
field.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return;
  track(e);
  const {axis,x,live,used}=gesture;
  if(!used&&live===state.live&&(!axis||(!live&&axis==='x'&&e.clientX-x>=18)))fire();
  gesture=null;
};
field.onpointercancel=field.onlostpointercapture=e=>{
  if(gesture?.id===e.pointerId)gesture=null;
};
function press(id,dir){
  if(dialog.open||state.end)return;
  held.set(id,dir);tap=dir;tapFrames=4;
}
function freeze(){
  gesture=null;held.clear();tapFrames=0;save();
  paused=true;
  return true
}
function showSound(){
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';
}
function results(){
  $('heading').textContent=state.end==='won'?'Победа!':'Побеждает '+player(1);
  $('summary').innerHTML=GameUI.result({score:state.score,coins,
    match:[player(0),state.goals,player(1)],stats:[['Отбито',state.saves],['Разбито ящиков',state.blocks]],
    quote:[state.end==='won'?state.rival:state.hero,GameUI.pick('До пяти не считается. Давай до утра.','Можно я хоть подставку заберу?')]
  });
  $('resume').textContent='Реванш';
  GameUI.actions($('choices'),[$('resume'),$('sound'),['Сменить соперника',restart,'newRival']],'result');
  showSound();
  dialog.showModal();$('resume').focus();
}
function restart(){init(true)}
$('resume').onclick=()=>begin(state.rival);
$('sound').onclick=()=>{
  const p=Club.load();p.sound=sound=!sound;Club.save(p);
  showSound();beep(360,480,.09);
};
dialog.oncancel=e=>e.preventDefault();
GameUI.mount({
  id:'coaster',status:$('status'),dialog,ready:()=>!!state,
  hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.coaster,
  home:choosing,
  freeze,resume:()=>{paused=false},
  toggleSound:()=>$('sound').click(),restartLabel:'Сменить соперника',
  helpPower:Duel.powerPercent,
  prepareHero:(i,stage)=>scene.players.load(i,GameUI.rivalFor(state,i),stage),
  prepareRival:(i,stage)=>scene.players.load(state.hero,i,stage),
  progress:()=>!state.end&&(playing()||state.goals.some(Boolean)),restart,change:i=>init(true,GameUI.rivalFor(state,i))
});
window.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(choosing())return;
  const dir={ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1}[e.code];
  if(dir){e.preventDefault();if(!e.repeat)press(e.code,dir)}
  if(e.code==='Space'||state.live&&(e.code==='ArrowRight'||e.code==='KeyD')){e.preventDefault();if(!e.repeat)fire()}
});
window.addEventListener('keyup',e=>held.delete(e.code));
// Отдельный наблюдатель, чтобы чтение matches при отрисовке не подавляло change в Chrome.
matchMedia(reduced.media).addEventListener('change',()=>{
  if(choosing())return;
  GameLoader.change((_,stage)=>scene.players.load(state.hero,state.rival,stage),null,draw)
});
window.addEventListener('pagehide',save);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('blur',()=>{gesture=null;held.clear();tapFrames=0;if(playing())GameUI.pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing())GameUI.pause()});
init();
GameLoader.run(Promise.all([scene.players.load(state.hero,state.rival),GameLoader.preload('../../assets/coaster/Стол.webp')]),()=>{
  draw();requestAnimationFrame(tick)
});
