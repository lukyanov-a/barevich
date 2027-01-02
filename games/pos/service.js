'use strict';
let shift=null,blocked=false,finished=false,changing=false;
const portraits={};
let paused=false;
const dialog=$('panel');
function guestUrl(name,pose='idle'){
  const key=GuestSprites.key(name,pose);
  return GuestSprites.url(key)
}
let expression;
const phrases=['Можно мне…','Я подожду.','Ну чего там?','Пробивай давай!','До утра ждать?!'];
function seat(name){
  expression=null;
  $('temper').hidden=!shift;
  $('trait').textContent=CashShift.traits[name].label;
  const portrait=portraits.guest;
  $('guest').setAttribute('aria-label','Заказ гостя · '+name);
  $('art').hidden=!!portrait;
  $('art').alt=portrait?'':'Виталя за стойкой';
  $('visitor').hidden=!portrait;
  if(portrait){
    portrait.alt=name;
    $('visitor').replaceChildren(portrait)
  }else $('visitor').replaceChildren()
}
// Лист эмоций нужен только недовольному гостю. При сбое остаётся обычный портрет.
async function react(){
  const ticket=shift.orders[shift.index],level=CashShift.mood(shift);
  const latest=ticket.events[shift.edits.length-1];
  $('phrase').textContent=level||!latest?phrases[level]:latest.kind==='add'?'И ещё…':'Давайте больше!';
  $('temper').dataset.mood=level;
  if(level<2){
    // После прибавки времени гость может успокоиться.
    if($('visitor').querySelector('.expression')){
      $('visitor').hidden=!portraits.guest;
      $('visitor').replaceChildren(...(portraits.guest?[portraits.guest]:[]))
    }
    return
  }
  const name=ticket.guest;
  if(!expression){
    const cache={};
    expression=GameLoader.image(cache,'moods',guestUrl(name,'moods')).then(()=>cache.moods)
  }
  const pending=expression;
  let img;
  try{img=await pending}catch{if(expression===pending)expression=null;return}
  if(shift?.orders[shift.index]!==ticket||finished||CashShift.mood(shift)!==level)return;
  const [x,y,w,h]=GuestSprites.rect(GuestSprites.key(name,'moods'),level-2);
  const frame=document.createElement('div');
  frame.className='expression';
  frame.style.aspectRatio=w+'/'+h;
  frame.style.width='min(100%, '+85*w/h+'cqh)';
  img.alt=name;
  Object.assign(img.style,{width:img.naturalWidth/w*100+'%',left:-x/w*100+'%',top:-y/h*100+'%'});
  frame.append(img);
  $('visitor').replaceChildren(frame);
  $('visitor').hidden=false;
  $('art').alt=''
}
function showChanges(){
  showRequest(CashShift.wanted(shift));
  for(const row of shift.edits){
    const line=$('request').children[row];
    line.classList.add('extra');
    line.setAttribute('aria-label','Изменено: '+request[row].join(' ×'))
  }
}
function hud(expired=false){
  const max=shift.orders.length,current=Math.min(shift.index+(expired?0:1),max);
  GameUI.score({
    player:{...Scoreboard.lives(shift.hearts,3),detail:'Серия '+shift.streak},
    score:shift.score,
    target:{name:'Заказ',icon:'receipt',label:'Заказ',
      value:current,max,detail:current+' / '+max}
  });
  $('clock').hidden=$('gratuity').hidden=finished;
  $('tips').textContent=!finished?'+'+CashShift.tips(shift):''
}
function notice(text,css=''){
  $('status').className=css;$('hint').textContent=text
}
const portraitMode=matchMedia('(orientation: portrait)');
let alarm,sampled=null;
function stopClock(){
  clearTimeout(alarm);
  sampled=null
}
function showTime(){
  const limit=CashShift.limit(shift),left=limit-shift.elapsed;
  $('seconds').textContent=Math.ceil(left/1000)+' с';
  $('clock').classList.toggle('urgent',left<=10000);
  $('patience').setAttribute('aria-valuenow',Math.ceil(100*left/limit));
  $('patience').firstChild.style.transform='scaleX('+left/limit+')'
}
// Отсчёт по монотонным часам. При задержке кадра учитываем весь прошедший интервал.
function syncTime(){
  clearTimeout(alarm);
  if(!shift||changing||finished)return true;
  const now=performance.now();
  if(sampled!==null){
    const mood=CashShift.mood(shift);
    const result=CashShift.advance(shift,now-sampled);
    if(result){
      stopClock();
      if(result==='next')serve();
      else summary(result==='won',true);
      return false
    }
    if(mood!==CashShift.mood(shift)){
      react();
      $('tips').textContent='+'+CashShift.tips(shift)
    }
  }
  showTime();
  if(paused||document.hidden||portraitMode.matches||$('panel').open||!$('gameLoader').hidden){
    sampled=null
  }else{
    sampled=now;
    alarm=setTimeout(syncTime,Math.ceil(1000-shift.elapsed%1000))
  }
  return true
}
document.addEventListener('visibilitychange',syncTime);
portraitMode.addEventListener('change',syncTime);
new MutationObserver(syncTime).observe($('gameLoader'),{attributes:true,attributeFilter:['hidden']});
$('panel').addEventListener('close',syncTime);
// Сначала проверяем срок, чтобы запоздалый клик не попал в новый чек.
$('screen').addEventListener('click',event=>{
  if(paused||changing||finished||!syncTime())event.stopImmediatePropagation()
},true);
function step(name){
  if(!shift||finished||changing)return;
  if(blocked){
    blocked=false;$('pay').disabled=!order.size
  }
  const edit=name&&CashShift.action(shift,order,name);
  if(edit){
    showChanges();
    const [item,n]=request[edit.row];
    react();showTime();
    notice((edit.kind==='add'?'Добавьте ':'Теперь нужно ')+item+' ×'+n+' · +5 с','extra')
  }else if(order.size===request.length&&itemCount(order)>=itemCount(request)){
    notice('Проверь чек и нажми «Оплата»')
  }
  if(order.size>=request.length&&shift.index+1<shift.orders.length){
    const next=shift.orders[shift.index+1].guest;
    GameLoader.prefetch(next==='Виталя'?[]:[guestUrl(next)])
  }
  hud()
}
function panel(title,message){
  stopClock();
  $('dialogTitle').textContent=title;
  $('message').textContent=message;
  GameUI.actions($('choices'),[['Исправить чек',()=>dialog.close(),'resume']]);
  dialog.showModal()
}
function summary(won,expired=false){
  if(finished)return;
  stopClock();
  finished=true;hud(expired);GameLoader.prefetch([]);
  const p=Club.load(),score=shift.score;
  const coins=Club.settle(p,'pos',won,score);
  p.last={id:'pos',win:won,score,coins};
  p.pos=null;
  Club.visit(p);Club.save(p);
  $('dialogTitle').textContent=won?'Смена закрыта!':'Смена окончена';
  $('message').innerHTML=GameUI.result({score,coins,
    stats:[['Обслужено',shift.served+' из 10'],['Ушли',shift.index-shift.served],
      ['Выручка',shift.revenue+' ₽'],['Лучшая серия',shift.longest]],
    note:(expired?'Время вышло. ':'')+'Рекорд за смену — '+p.best.pos});
  GameUI.actions($('choices'),[['Новая смена',newShift,'resume']],'result');
  dialog.showModal()
}
function clearTill(){
  $('panel').close();
  if(!$('drawer').inert)toggleReceipt(false);
  order.clear();selected=null;home(0);refresh()
}
function serve(saved){
  stopClock();
  const ticket=shift.orders[shift.index];
  const apply=()=>{
    changing=false;
    seat(ticket.guest);
    showChanges();react();
    blocked=false;
    clearTill();
    if(saved){
      for(const [name,n] of saved.lines)order.set(name,n);
      ({selected,group,page,homePage,blocked}=saved);
      catalog();refresh();
      if(saved.open)toggleReceipt(true)
    }
    hud();
    if(saved)notice(blocked?'Исправь чек перед оплатой':'Заказ восстановлен');
    else if(shift.index&&!shift.last)notice('Время вышло · −1 ♥ · Новый заказ','late');
    else if(shift.index)notice('+'+shift.last+' очков · Серия '+shift.streak,'good');
    else notice('Выбери товар → Чек → Оплата');
    syncTime()
  };
  if(ticket.guest==='Виталя'){
    delete portraits.guest;apply();return
  }
  changing=true;
  const load=()=>GameLoader.during(
    ()=>GameLoader.bundle(portraits,{guest:guestUrl(ticket.guest)}),apply,load
  );
  return load()
}
function newShift(){
  GameLoader.prefetch([]);
  paused=false;finished=false;
  dialog.classList.remove('has-result');
  $('art').hidden=$('visitor').hidden=true;
  shift=CashShift.create(goods,quick,Club.heroes[Club.load().hero]);
  return serve()
}
$('pay').onclick=()=>{
  if(finished||changing||blocked||!order.size)return;
  const result=CashShift.pay(shift,order,prices);
  if(result==='next')return serve();
  if(result==='won'||result==='lost')return summary(result==='won');
  blocked=true;$('pay').disabled=true;hud();react();
  const extra=[...order.keys()].find(name=>!request.some(([wanted])=>wanted===name));
  const missing=request.find(([name,n])=>order.get(name)!==n);
  const hint=extra?'Лишний товар: '+extra:'Нужно: '+missing[0]+' ×'+missing[1];
  notice('Исправь чек перед оплатой');
  panel('Ошибка в чеке · −1 ♥',hint+'.\nИсправь заказ и пробей снова.')
};
function freeze(){
  if(!shift||paused||changing||finished||!syncTime())return false;
  paused=true;
  stopClock();
  return true
}
function snapshot(){
  syncTime();
  if(!shift||finished)return null;
  const till=changing?null:{lines:[...order],selected,group,page,homePage,blocked,open:!$('drawer').inert};
  return {shift,till}
}
dialog.oncancel=e=>{if(finished)e.preventDefault()};
GameUI.mount({
  id:'pos',dialog,staticPortrait:true,hero:()=>Club.load().hero,traits:()=>Club.perks.pos,
  freeze,resume(){paused=false;syncTime()},
  restart:newShift,change:newShift,snapshot,
  progress:()=>!finished&&!!(shift.index||order.size||shift.mistake)
});
GameLoader.run(GameLoader.decode($('art')),()=>{
  const profile=Club.load(),saved=Club.resume(profile,'pos');
  if(!saved)return newShift();
  shift=saved.shift;
  CashShift.upgrade(shift,Club.heroes[profile.hero]);
  return serve(saved.till)
});
