'use strict';

const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),scene=makeSlideScene(canvas);
const dialog=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,motion,drag,frame,last,preparing=false,paused=false,coins=0,force=0,side=0,audio;
function sound(from,to,duration){
  if(!Club.load().sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  tone.frequency.setValueAtTime(from,now);tone.frequency.exponentialRampToValueAtTime(to,now+duration);
  gain.gain.setValueAtTime(.055,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(now+duration)
}
function save(){
  const p=Club.load();
  if(state.end){
    const win=state.end==='won',score=state.score;
    const extra=Slide.cleanBonus(state);
    coins=Club.settle(p,'slide',win,score,state.hero)+extra;
    p.coins+=extra;
    p.last={id:'slide',win,score,coins};p.slide=null;Club.visit(p)
  }else p.slide=state;
  Club.save(p)
}
function meter(value){
  force=value;
  $('fill').style.height=$('tip').style.bottom=force+'%';
  $('power').querySelector('output').textContent=force?Math.round(force)+'%':''
}
function hud(){
  const count=state.empties.flat().length;
  $('count').textContent=count;
  $('call').disabled=!count||!!motion||!!state.pending||!!state.end;
  $('call').setAttribute('aria-label','Позвать официанта. Пустых стаканов '+count);
  const {center,radius}=Slide.band(state);
  $('zone').style.bottom=center-radius+'%';$('zone').style.height=radius*2+'%';
  $('edge').style.bottom=Slide.edgeForce(state)+'%';
  $('previous').hidden=!state.previous;$('previous').style.bottom=(state.previous||0)+'%';
  const n=Slide.stock-state.misses;
  GameUI.score({
    player:{label:'Запас промахов',value:n,max:Slide.stock,detail:n+' / '+Slide.stock},
    score:state.score,target:{name:'Заказы',icon:'beer',label:'Подано',value:state.served,
      max:Slide.goal,detail:state.served+' / '+Slide.goal}
  })
}
function hint(){
  const {id,waited}=state.guests[state.target];
  const warning=waited===Slide.patience-1?'Последняя попытка':'';
  const action=!state.turn&&state.queue.length?'Коснись заказа для смены':'Веди вверх и отпусти';
  const route=state.empties[state.target].length?'Правее или позови официанта':'';
  GameUI.prompt(Slide.beers[id]+' · '+(warning||route||state.feedback||action))
}
function chooseOrder(i){
  if(!Slide.select(state,i))return;
  side=0;
  state.feedback='';
  meter(0);hud();hint();draw();save();scene.aim(state,reduced.matches)
}
function draw(){
  if(preparing||motion?.instant)return;
  scene.draw(state,motion,drag?.pull||0,side)
}
function panel(){
  $('heading').textContent=state.end==='won'?'Все заказы поданы!':'Смена окончена';
  const bonus=Slide.cleanBonus(state);
  const notes=[];
  if(bonus)notes.push('Без разбитых стаканов · +'+bonus+' монеты');
  if(state.offended||state.unserved)notes.push('Не дождались '+state.unserved+' · Из-за ударов '+state.offended+' · Штраф '+state.fines);
  $('summary').innerHTML=GameUI.result({score:state.score,coins,
    stats:[['Заказы',state.served+' / '+Slide.goal],['В центр',state.perfect],['Разбито',state.broken],['Гости ушли',state.visits]],
    note:notes.join(' · ')});
  GameUI.actions($('choices'),[$('resume')],'result');dialog.showModal();$('resume').focus()
}
function finish(){
  motion=null;side=0;meter(0);hud();draw();
  scene.aim(state,reduced.matches);
  if(state.end)panel();else hint()
}
// Пока догружается редкая поза, время броска и смены гостей стоит.
function prepareScene(begin){
  preparing=true;
  return GameLoader.during(()=>scene.prepare(state,motion??undefined),()=>{
    preparing=false;
    last=null;
    begin()
  },()=>prepareScene(begin))
}
function startAnimation(){
  if(state.pending&&!motion.instant){
    // Определяем следующую рассадку один раз. До конца броска рисуем прежнюю.
    motion.next=structuredClone(state);
    motion.arrivals=Slide.settle(motion.next);
    scene.upcoming(motion.next,motion.arrivals)
  }
  if(!paused)frame=requestAnimationFrame(animate)
}
function animate(now){
  if(paused||!motion)return;
  const dt=last?Math.min(65,now-last):0;
  last=now;
  const shot=state.pending;
  if(shot){
    const before=motion.t;
    motion.t+=dt/(before<1?motion.duration:900);
    if(motion.instant)motion.t=3;
    if(before<1&&motion.t>=1){
      const hit=shot.kind==='hit',broken=shot.kind==='break';
      const collision=shot.kind==='collision';
      const penalty=(shot.waitPenalty||0)+(shot.penalty||0);
      state.feedback=shot.waitPenalty!=null?(shot.leaves?'Ушли двое':'Заказ отменён')+(penalty?' · −'+penalty:''):
        collision?(shot.leaves?'Гость ушёл'+(shot.penalty?' · −'+shot.penalty:''):
          shot.slot===-1?'Разбит бокал гостя · 1 из 2':'Разбит стакан · 1 из 2'):
        broken?'Вдребезги!':hit?(shot.dodge?'Точный обход!':shot.perfect?'В центр!':'Подано')+' +'+shot.points:
        shot.short?'Недолёт':'Перелёт';
      GameUI.prompt(state.feedback);
      if(broken||collision){
        for(const f of [850,1480,2340,3170])sound(f,f*.62,.36)
      }else if(hit)sound(530,1060,.19);else sound(245,105,.25)
    }
    const limit=shot.waitPenalty!=null?2.85:shot.kind==='hit'?1.85:shot.kind==='break'?2.22:2.5;
    if(motion.t>=limit){
      const absent=state.waiterAway>0;
      const changes=motion.arrivals??Slide.settle(state);
      if(motion.next){
        motion.next.feedback=state.feedback;
        state=motion.next
      }
      state.previous=shot.force;
      // При промахе официант уже вернулся за стаканом в ходе подачи.
      const trip=!absent&&state.waiterAway?'out':absent&&!state.waiterAway&&shot.kind==='hit'?'in':null;
      save();
      if((!changes.length&&!trip)||motion.instant)return prepareScene(finish);
      motion={changes,trip,t:0,duration:changes.length?960:460};hud();
      return prepareScene(startAnimation)
    }
  }else{
    motion.t+=dt/(motion.duration||960);
    if(motion.t>=1){
      motion=null;
      return prepareScene(finish)
    }
  }
  draw();frame=requestAnimationFrame(animate)
}
function play(){
  const shot=state.pending;
  $('call').disabled=true;
  motion={t:0,instant:reduced.matches,duration:390+Math.sqrt(shot.distance)*47};
  meter(shot.force);GameUI.prompt('Стакан скользит…');
  return prepareScene(startAnimation)
}
function launch(){
  if(!Slide.launch(state,force,side))return;
  save();sound(140,365,.14);play()
}
function cancel(){
  drag=null;side=0;meter(0);if(!motion&&state&&!state.end){hint();draw()}
}
function locked(){return !state||preparing||paused||motion||state.end||dialog.open}
function callWaiter(){
  if(locked()||drag)return;
  const calledBack=state.waiterAway>0;
  const rows=Slide.collect(state);
  if(!rows)return;
  cancelAnimationFrame(frame);
  side=0;meter(0);
  const route=rows.map((row,i)=>i).filter(i=>rows[i].length);
  state.feedback='Стойка чиста';
  save();sound(1320,1310,.5);
  if(reduced.matches)return prepareScene(finish);
  motion={rows,route,calledBack,t:0,duration:760+route.length*690};
  hud();GameUI.prompt('Официант собирает стаканы');
  prepareScene(startAnimation)
}
$('call').onclick=callWaiter;
function showPush(value){
  meter(value);
  if(force)scene.aim(state,reduced.matches,force,side);
  const {center,radius}=Slide.band(state);
  const action=!value?'Толкни вверх':value<center-radius?'Сильнее':
    value>center+radius?'Слабее':'Отпускай!';
  GameUI.prompt(action+' · '+Math.ceil(center-radius)+'–'+Math.floor(center+radius)+'%')
}
// После остановки пальца скоростная часть силы убывает и без новых событий.
function settleMeter(){
  if(!drag)return;
  const {samples}=drag,point=samples.at(-1),now=performance.now();
  const current=Slide.stroke([...samples],point.y,now);
  if(current!==force)showPush(current);
  if(now-point.time<Slide.settled)frame=requestAnimationFrame(settleMeter)
}
function measure(e){
  cancelAnimationFrame(frame);
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>9)drag.tap=false;
  const y=e.clientY/canvas.clientHeight;
  const value=Slide.stroke(drag.samples,y,e.timeStamp);
  // Выбираем путь до толчка. При движении вверх меняется только сила.
  if(!value){
    const dx=e.clientX-drag.x;
    const shift=Math.abs(dx)>9?dx*1672/canvas.clientWidth:0;
    side=Slide.handSide(Slide.handAt(drag.side,state.target).x+shift,state.target)
  }
  drag.pull=Math.max(0,Math.min(20,(y-drag.start)*180));
  showPush(value);
  if(value&&e.type==='pointermove')frame=requestAnimationFrame(settleMeter);
  draw()
}
const field=document.querySelector('main');
field.onpointerdown=e=>{
  if(locked()||drag||e.button||!e.isPrimary)return;
  if(e.target!==canvas&&e.target!==$('service'))return;
  field.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,tap:e.target===canvas,side,start:e.clientY/canvas.clientHeight,samples:[]};measure(e)
};
field.onpointermove=e=>{if(drag?.id===e.pointerId)measure(e)};
field.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  measure(e);
  const order=drag.tap?scene.orderAt(state,drag.x,drag.y):undefined;
  if(order!=null)side=drag.side;
  drag=null;
  if(order!=null)chooseOrder(order);
  else if(force)launch();
  else{hint();draw()}
};
field.onpointercancel=field.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId)cancel()
};
window.addEventListener('keydown',e=>{
  if(locked()||drag||e.altKey||e.ctrlKey||e.metaKey)return;
  if(/^[1-4]$/.test(e.key)){chooseOrder(Number(e.key)-1);return}
  if(e.code==='KeyW'){e.preventDefault();if(!e.repeat)callWaiter();return}
  if(e.code==='Space'||e.code==='Enter'){
    if(e.target===$('call')&&!force)return;
    e.preventDefault();if(!e.repeat&&force)launch();return
  }
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();
    side=Math.max(-1,Math.min(1,side+(e.code==='ArrowLeft'?-.25:.25)));
    draw();return
  }
  if(!['ArrowUp','ArrowDown'].includes(e.code))return;
  e.preventDefault();
  meter(Math.min(100,Math.max(0,force+(e.code==='ArrowUp'?2:-2))));
  scene.aim(state,reduced.matches,force,side);
  GameUI.prompt('Пробел — подать');draw()
});
function init(next){
  cancelAnimationFrame(frame);dialog.close();paused=preparing=false;drag=motion=null;coins=0;side=0;
  state=next;
  save();scene.resize();GameUI.sync();hud();meter(0);hint();
  if(state.pending)return play();
  draw();scene.aim(state,reduced.matches)
}
let prepared;
async function prepareHero(hero,stage){
  const next=Slide.start(hero);
  await scene.prepare(next,{instant:true},stage);
  stage(()=>{prepared=next})
}
function restart(){
  dialog.close();
  return GameLoader.change(prepareHero,Club.load().hero,()=>init(prepared))
}
$('resume').onclick=restart;
dialog.oncancel=e=>e.preventDefault();
window.addEventListener('resize',()=>{if(state){if(drag)cancel();scene.resize();draw()}});
window.addEventListener('blur',()=>{if(drag)cancel();if(motion)GameUI.pause()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
GameUI.mount({
  id:'slide',dialog,ready:()=>!!state,hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.slide,
  freeze:()=>{paused=true;if(drag)cancel();cancelAnimationFrame(frame);return true},
  resume:()=>{paused=false;if(motion&&!preparing){last=null;startAnimation()}},
  progress:()=>!state.end&&(!!motion||state.turn>0),restart,prepareHero,change:()=>init(prepared)
});
const initial=Slide.resume(Club.load());
GameLoader.run(Promise.all([scene.ready,scene.prepare(initial,{instant:reduced.matches})]),()=>init(initial));
