'use strict';
const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,coins,sound,audio,frame,last,elapsed=0,loaded=false;
const poses={away:0,side:1,caught:2,front:3,turn:4,walk:5,pour:7,polish:8,hit:10,shoulder:11,eyes:12};
const names=Club.coaster.names;
const annoys={peanut:'Арахис',tray:'Рикошет',combo:'Комбо',mug:'Круги',bell:'Звонок'};
const choosing=()=>!$('lobby').hidden;
const sheets=[],files=['Спиной','Боком','Поймал','За-стойкой','У-крана','Шаг-1','Шаг-2','Спиной-к-гостю','Стакан-1','Стакан-2','Попадание','Через-плечо','Взгляд-поверх-стакана'];
async function loadRival(i){
  if(i===undefined)return;
  const separateTurn=i>=3&&i<=6;
  await Promise.all(files.map((file,index)=>{
    if(index===poses.turn&&!separateTurn)return;
    if((index===poses.side||index===poses.away)&&separateTurn)return;
    if(reduced.matches&&(index===poses.walk+1||index===poses.polish+1))return;
    return GameLoader.image(sheets,index,Characters.url('Группы/За-стойкой/'+file))
  }))
}
reduced.addEventListener('change',()=>{
  if(!reduced.matches&&loaded&&!choosing())loadRival(state.rival).catch(console.error)
});
function paint(canvas,i,index,flip=false){
  // У Витали, Лены, Германа и Толи оба поворота на отдельном листе.
  const turn=i>=3&&i<=6&&(index===poses.side||index===poses.away);
  const g=canvas.getContext('2d'),image=sheets[turn?poses.turn:index],w=canvas.width;
  g.clearRect(0,0,w,w);
  if(!image.naturalWidth)return;
  const col=turn?i-3:i%4,row=turn?Number(index===poses.away):Math.floor(i/4);
  const width=image.naturalWidth/4;
  g.save();
  if(flip){g.translate(w,0);g.scale(-1,1)}
  const top=index>=poses.pour?row*445:row&&(turn||index>=poses.walk)?452:row*444;
  const height=top===452?432:turn?445:439;
  g.drawImage(image,Math.round(col*width),top,Math.floor(width),height,0,0,w,w);
  if(flip&&i===3&&turn){
    // Возвращаем надписи на футболке Витали исходное направление.
    g.scale(w/443,w/445);
    g.translate(230,294);g.rotate(-.05);g.scale(-1,1);g.rotate(.05);
    g.drawImage(image,174,278,112,32,-56,-16,112,32)
  }
  g.restore();
  // На шаге вправо читаем принт в исходном направлении.
  if(flip&&index>=poses.walk&&(i===0||i===2)){
    const [cx,cy,width,height]=i===0?[211,278,32,19]:[201,284,45,46];
    g.save();
    g.translate(w-cx,cy);g.rotate(i===0?.12:.07);g.scale(-1,1);g.rotate(i===0?-.12:-.07);
    g.drawImage(canvas,w-cx-width/2,cy-height/2,width,height,-width/2,-height/2,width,height);
    g.restore()
  }
}
function lineup(){
  GameUI.opponents($('opponents'),state.hero,i=>init(true,i),i=>{
    const summary=annoys[Pranks.quirks[i]];
    return {summary,detail:summary+' · +3% злости'}
  })
}
const portrait=document.createElement('canvas');
portrait.width=portrait.height=460;
const scene=counter($('scene'),portrait,reduced);
const beat=340;
let poseKey='',feedback=0;
function draw(){
  if(!loaded||choosing())return;
  const s=state;
  const fraction=elapsed/beat;
  const stride=reduced.matches||!sheets[poses.walk+1]?0:Math.abs(s.x)%2;
  const pose=Pranks.pose(s);
  const index=Pranks.hit(s)?poses.hit:pose==='polish'?poses.polish+(reduced.matches||!sheets[poses.polish+1]?0:s.steps%2):
    Pranks.walking(s)?poses.walk+stride:s.wiping?poses.side:
    pose==='front'&&s.reaction==='caught'?poses.caught:poses[pose];
  const key=[s.rival,index,s.look].join();
  if(poseKey!==key){
    paint(portrait,s.rival,index,s.look==='right');poseKey=key
  }
  scene.draw(s,fraction);
  if(s.active)$('hide').style.setProperty('--progress',100*(s.active.step+fraction)/s.active.total+'%')
}
function hud(){
  const s=state;
  const watching=Pranks.watching(s),alert=Pranks.warning(s);
  const flying=Pranks.inFlight(s);
  const urgent=s.active&&Pranks.risk(s,s.active.id)==='soon';
  GameUI.score({
    player:{label:'Кринж',detail:'Кринж '+s.cringe+'%',value:s.cringe,max:100,segments:10},
    score:Math.max(0,s.limit-s.turn),caption:'Попытки',
    target:{name:names[s.rival],detail:'Злость '+s.rage+'%',rival:s.rival,label:'Злость',value:s.rage,max:100,segments:10}
  });
  const glance=$('suspicion');
  glance.hidden=!s.suspicion;
  if(s.suspicion){
    glance.style.backgroundPosition=(s.rival%2*100)+'% '+(Math.floor(s.rival/2)*100/3)+'%';
    glance.classList.toggle('right',s.x<0);
    const line='Опять? Кринж +'+s.suspicion.cost+'%';
    if(glance.textContent!==line)glance.firstChild.textContent=line
  }
  $('look').dataset.watch=alert?'warning':watching?'front':Pranks.walking(s)?'moving':'busy';
  const check=s.x===0?'Видит всё':s.x<0?'Смотрит слева':'Смотрит справа';
  const mess={mug:['Идёт к следу','Вытирает пиво'],ice:['Идёт за льдом','Собирает лёд'],crackers:['Идёт к сухарикам','Сметает крошки']}[s.mess];
  const route=s.stop==='wipe'?mess[0]:s.dest===0?'Идёт к миске':s.dest<0?'Идёт к кружке':'Идёт к звонку';
  const warn=s.look==='polish'&&s.peekIn>0?'! Поднимает глаза':'! Оборачивается';
  const status=Pranks.hit(s)?'Попадание!':alert?warn:Pranks.glancing(s)?
    (s.look==='pour'?'Смотрит через плечо':'Смотрит на тебя'):watching?check:Pranks.walking(s)?route:
    s.look==='pour'?'Наливает пиво':s.look==='polish'?'Протирает стакан':
    s.wiping?mess[1]:s.rival===4?'Отвернулась':'Отвернулся';
  if($('look').textContent!==status)$('look').textContent=status;
  $('items').hidden=!!s.active;
  $('hide').hidden=!s.active||flying;
  $('flight').hidden=!flying;
  $('hide').classList.toggle('urgent',!!urgent);
  $('hide').firstChild.textContent=urgent?'Скорее убери руку!':'Убрать руку';
  for(const id of Pranks.actions){
    const button=$(id),risk=Pranks.risk(s,id);
    const count=s.stock[id];
    const cost=Pranks.repeatCost(s,id);
    if(cost&&count)button.dataset.repeat='Кринж +'+cost+'%';
    else delete button.dataset.repeat;
    button.disabled=!count;
    button.dataset.stock=count;
    if(!count){
      button.dataset.risk='empty';
      button.firstChild.dataset.gain='—';
      button.setAttribute('aria-label',button.firstChild.textContent+', запас исчерпан');
      continue
    }
    button.dataset.risk=risk;
    button.firstChild.dataset.gain=risk==='seen'?'×':risk==='soon'?'!':'+'+Pranks.value(s,id);
    button.setAttribute('aria-label',button.firstChild.textContent+', осталось '+count+', '+(risk==='seen'?'бармен видит':
      risk==='soon'?'скоро заметит':'злость плюс '+Pranks.value(s,id))+(cost?', повтор после поимки, Кринж плюс '+cost+'%':''))
  }
  draw()
}
function beep(from,to){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const o=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  o.frequency.setValueAtTime(from,now);o.frequency.exponentialRampToValueAtTime(to,now+.18);
  gain.gain.setValueAtTime(.08,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.26);
  o.connect(gain);gain.connect(audio.destination);o.start();o.stop(now+.26)
}
function save(){
  const p=Club.load();
  if(state.end){
    const win=state.end==='won',score=state.score;
    coins=Club.settle(p,'prank',win,score,state.hero);
    p.last={id:'prank',win,score,coins};p.prank=null;Club.visit(p)
  }else p.prank=state;
  Club.save(p)
}
function processEvent(r){
  if(!r)return;
  save();
  const who=names[state.rival];
  feedback=3;
  $('result').classList.toggle('right',state.x<0||state.x===0&&state.mess==='ice');
  if(r.kind==='repeat'){
    beep(255,60)
  }else if(r.kind==='start'){
    $('result').textContent='';
    if(state.suspicion)GameUI.say([who,'Что-то знакомое…']);
    if(Pranks.risk(state,r.id)==='soon')beep(540,230);
    else beep(260,340)
  }else if(r.kind==='hide'){
    $('result').textContent='Пронесло!';
    beep(270,160)
  }else if(r.kind==='caught'){
    $('result').textContent='Попался! Кринж +'+r.penalty+'%';
    beep(255,60);GameUI.say([who,'А руку я вижу.','Ты уже на выходе!'])
  }else{
    const what={mug:'Мокрый след',peanut:'Попадание!',napkin:'Бумажный ком!',ice:'Лёд на стойке',
      crackers:'Крошки повсюду!',coaster:'С подкруткой!',bell:['Дзынь!','В яблочко!','Рикошет!','Запасной!'][r.stage]}[r.id];
    $('result').textContent=what+(r.combo?' Комбо':'')+' +'+r.gain+'%';
    if(r.id==='bell'){
      beep(1250,1190);GameUI.say([who,['Кто звонил?','Да как ты дотянулся?!','Всё. Звонок забираю.','У тебя их два?!'][r.stage]])
    }else if(r.id==='mug'){
      beep(180,100);GameUI.say([who,state.rival===4?'Я же только протёрла!':'Я же только протёр!','Опять круги…'])
    }else{
      const [from,to,line]={
        peanut:[460,160,'Кто запустил орех?!'],napkin:[550,125,'Я тебе не урна!'],
        ice:[910,1450,'Лёд вообще-то в стакан!'],crackers:[320,95,'А теперь по крошке собери!'],
        coaster:[780,105,'Это под кружку, чемпион!']
      }[r.id];
      beep(from,to);GameUI.say([who,line])
    }
  }
  if(state.end){
    hud();
    if(!Pranks.hit(state)||reduced.matches)panel()
  }
}
function input(id){
  if(!loaded||choosing()||state.end||dialog.open||$('gameSheet').open)return;
  const result=state.active?Pranks.hide(state):Pranks.begin(state,id);
  if(!result)return;
  processEvent(result);
  hud()
}
function tick(){
  if(feedback&&!--feedback)$('result').textContent='';
  const suspicious=!!state.suspicion;
  const event=Pranks.step(state);
  processEvent(event);
  if(!event&&(state.active||suspicious))save();
  const warned=$('hide').classList.contains('urgent');
  hud();
  if(!warned&&$('hide').classList.contains('urgent'))beep(540,230)
}
function loop(now){
  if(dialog.open||choosing()||!loaded)return;
  // Не догоняем пропущенные такты после сворачивания окна.
  if(last!==null)elapsed+=Math.min(100,now-last);
  last=now;
  // Перед итогами показываем последний отскок. Награда уже записана.
  if(state.end){
    if(elapsed>=beat){panel();return}
    draw()
  }else if(elapsed>=beat){
    elapsed-=beat;tick()
  }else if(!reduced.matches&&(state.active||state.wiping||Pranks.walking(state)||Pranks.warning(state)||
    Pranks.hit(state)||state.look==='pour'||state.look==='polish'))draw();
  if(!dialog.open)frame=requestAnimationFrame(loop)
}
function run(){
  cancelAnimationFrame(frame);last=null;
  if(loaded&&!choosing()&&!dialog.open&&!state.end)frame=requestAnimationFrame(loop)
}
for(const id of [...Pranks.actions,'hide']){
  const button=$(id);
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();input(id)
  };
  button.onclick=e=>{if(!e.detail)input(id)}
}
function panel(){
  if(dialog.open)return;
  cancelAnimationFrame(frame);
  const s=state;
  $('heading').textContent=({won:'Достал бармена!',caught:'Тебя выставили',closed:'Бар закрылся'})[s.end]||'Пауза';
  if(s.end){
    const line={won:'Всё! Сам себе наливай!',caught:'Вон та дверь. Снаружи.',closed:'Смена кончилась. Моя взяла.'};
    $('summary').innerHTML=GameUI.result({score:s.score,coins,
      stats:[['Злость',s.rage,'flame','rage'],['Кринж',s.cringe,'cringe','cringe'],
        ['Звонки',s.bell,'bell'],['Попытки',s.turn,'target']],
      note:s.end==='caught'&&s.suspicion?'Повтор после поимки дал +'+s.suspicion.cost+'% Кринжа.':'',
      quote:[s.rival,line[s.end]]
    })
  }else $('summary').textContent='Пакости дают злость, поимки — Кринж. Доведи злость до 100%.';
  $('resume').textContent=s.end?'Реванш':'Продолжить';
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';
  const actions=[$('resume'),$('sound')];
  if(s.end)actions.push(['Сменить бармена',restart,'newRival']);
  GameUI.actions($('choices'),actions,s.end?'result':'pause');
  dialog.showModal();$('resume').focus()
}
function resume(){dialog.close();run()}
function restart(){init(true)}
function init(fresh=false,rival){
  dialog.close();cancelAnimationFrame(frame);elapsed=feedback=0;
  const p=Club.load();
  if(!fresh)rival=Club.opponent(p,'prank');
  else if(rival!==undefined)p.opponents={...p.opponents,prank:rival};
  const saved=!fresh&&Club.resume(p,'prank');
  state=saved?Pranks.restore(saved):Pranks.start(p.hero,rival);
  state.rival??=rival;
  sound=p.sound;coins=0;
  $('lobby').hidden=state.rival!==undefined;
  if(fresh){p.prank=choosing()?null:state;Club.save(p)}
  $('result').textContent='';
  GameUI.sync();
  if(choosing())lineup();else{hud();run()}
}
$('resume').onclick=()=>state.end?init(true,state.rival):resume();
$('sound').onclick=()=>{
  const p=Club.load();p.sound=sound=!sound;Club.save(p);
  $('sound').textContent=sound?'Звук вкл.':'Звук выкл.';beep(350,550)
};
dialog.oncancel=e=>{e.preventDefault();if(!state.end)resume()};
window.addEventListener('keydown',e=>{
  if(dialog.open||state.end||e.altKey||e.ctrlKey||e.metaKey)return;
  if(choosing())return;
  const cmd=/^Digit[1-7]$/.test(e.code)?Pranks.actions[Number(e.code[5])-1]:{KeyK:'mug',KeyA:'peanut',Space:'hide',Escape:'pause'}[e.code];
  if(!cmd)return;
  e.preventDefault();if(e.repeat)return;
  if(cmd==='pause')panel();
  else input(cmd)
});
window.addEventListener('resize',()=>{scene.resize();draw()});
function suspend(){
  if(!choosing()&&!state.end&&!dialog.open){
    save();GameUI.pause()
  }
}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
GameUI.mount({
  toggleSound:()=>document.getElementById('sound').click(),
  restartLabel:'Сменить бармена',
  id:'prank',dialog,hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.prank,
  home:choosing,pause:panel,freeze:()=>{panel();return dialog.open},resume,
  prepareHero:i=>loadRival(GameUI.rivalFor(state,i)),prepareRival:loadRival,
  progress:()=>!state.end&&state.turn>0,restart,change:i=>init(true,GameUI.rivalFor(state,i))
});
init();
scene.resize();
GameLoader.run(Promise.all([scene.ready,loadRival(state.rival)]),()=>{
  loaded=true;
  if(!choosing()){hud();run()}
});
