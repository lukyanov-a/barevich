'use strict';
const home=$('home'), area=$('game'), main=document.querySelector('main');
const veil=$('veil'), buttons=[...$('lanes').children];
let manualWaiter=false, feedback=null;
let timedClosing=false;
const scoped=k=>globalThis.Club?.key(k)??k;
const recordKey=timed=>scoped('barevich.best.guests.')+(timed?'clock':'turns');
function readBest(timed){
  try{return Number(localStorage.getItem(recordKey(timed)))||0}catch{return 0}
}
let best=0, sound=true, audio, mode='home', returnFocus, returnToPause;
try{
  manualWaiter=localStorage.getItem('barevich.waiter')==='manual';
  timedClosing=localStorage.getItem('barevich.clock')==='on';
  best=readBest(timedClosing);
}catch{}
sound=Club.load().sound;
const format=n=>n.toLocaleString('ru-RU');
const signedPoints=n=>n<0?'−'+format(-n):n>0?'+'+format(n):'0';
const icon=id=>id==='heart'?'<img alt="" src="'+Scoreboard.heart.src+'">':'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
function showBest(){
  $('bestMode').textContent=timedClosing?'секундомер':'ходы';
  $('best').textContent=format(best);
}
showBest();
function effects(type) {
  if(!sound || !window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime;
  function hit(hz,end,span,volume,shape) {
    const tone=audio.createOscillator(),gain=audio.createGain();
    tone.type=shape;
    tone.frequency.setValueAtTime(hz,t);
    tone.frequency.exponentialRampToValueAtTime(end,t+span);
    gain.gain.setValueAtTime(volume,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+span);
    tone.connect(gain);gain.connect(audio.destination);
    tone.start(t);tone.stop(t+span);
  }
  if(type==='serve'){
    for(let i=0;i<6;i++)hit(150+73*i,390+59*i,.17+.05*i,.017,'triangle');
  }
  else if(type==='break'){
    for(const hz of [1280,2120,3270,4560])hit(hz,hz*.92,.28,.035,'triangle');
  }
  else if(type==='miss')hit(236,52,.35,.12,'sawtooth');
  else if(type==='pickup'||type==='next'||type==='won'){
    hit(1460,1450,.31,.08,'sine');hit(3327,3326,.17,.025,'sine');
  }
  else hit(260,112,.11,.08,'triangle');
}
$('tips').innerHTML=GameUI.icon('help');
function sounds() {
  document.querySelectorAll('.sound').forEach(button=>{
    button.innerHTML=GameUI.icon(sound?'sound':'muted');
    button.setAttribute('aria-label',sound?'Выключить звук':'Включить звук');
    button.onclick=()=>{
      sound=!sound;
      Club.setSound(sound);
      sounds();effects('pickup');
    };
  });
}
sounds();
function selectHero(direction) {
  if($('start').disabled)return;
  chosen=(chosen+direction+roster.length)%roster.length;
  cast();GameUI.sync();effects('move');
}
$('prev').onclick=$('side').firstElementChild.onclick=()=>selectHero(-1);
$('next').onclick=$('side').lastElementChild.onclick=()=>selectHero(1);

const returnButtons=stations.map(({left,axis},i)=>{
  const button=document.createElement('button');
  const top=i===0?0:axis-spacing/2;
  const bottom=i===lanes-1?board.height:axis+spacing/2;
  button.style.top=100*top/board.height+'%';
  button.style.height=100*(bottom-top)/board.height+'%';
  button.style.width=100*(left+119)/board.width+'%';
  button.onclick=e=>boardClick(e,i,true);
  $('returns').append(button);
  return button;
});
function waiterSetting(){
  $('manualWaiter').setAttribute('aria-checked',manualWaiter);
  $('manualWaiter').querySelector('strong').textContent=manualWaiter?'Вручную':'Авто';
  $('waiterKeys').textContent=manualWaiter
    ?'Нажмите слева у края стойки. Заберите кружки до хода бармена, иначе потеряете награду.'
    :'Сам собирает пустые кружки. Нажмите, чтобы управлять вручную.';
}
$('manualWaiter').onclick=()=>{
  manualWaiter=game.manualWaiter=!game.manualWaiter;
  try{localStorage.setItem('barevich.waiter',manualWaiter?'manual':'auto')}catch{}
  feedback=null;
  waiterSetting();statusBar();draw();
};
function closingTime(c){
  if(c.timed)return (Math.floor(c.elapsed/100)/10).toFixed(1).replace('.',',')+' с';
  const n=c.turns;
  return n+' '+(n===1?'ход':n>=2 && n<=4?'хода':'ходов');
}
function clockSetting(){
  const button=$('timedClosing');
  button.setAttribute('aria-checked',timedClosing);
  button.querySelector('strong').textContent=timedClosing?'Секундомер':'Ходы';
  const unit=timedClosing?'секунду выбора':'ход бармена';
  const prefix=game.closing.timed===timedClosing?'Бонус за закрытие':'Со следующей смены';
  $('clockHint').textContent=prefix+' +'+closingMax+'. За '+unit+' −'+closingRate+', с последним гостем −'+2*closingRate+'.';
}
$('timedClosing').onclick=()=>{
  timedClosing=!timedClosing;
  try{localStorage.setItem('barevich.clock',timedClosing?'on':'off')}catch{}
  // С первого закрытия фиксируем правила и рекорд на оставшуюся смену.
  if(game.wave===0 && !closingRateNow(game)){
    game.closing.timed=timedClosing;
    best=readBest(timedClosing);
  }
  clockSetting();
};
function closingDisplay(){
  const panel=$('closing');
  panel.hidden=!closingRateNow(game);
  if(panel.hidden)return;
  const left=guestsLeft(game), points=closingBonus(game);
  panel.classList.toggle('last',left<=1);
  $('closingName').textContent=left===0?'Посуда':left===1?'Последний':'Закрытие';
  $('closingValue').textContent=closingTime(game.closing);
  $('closingPoints').textContent='+'+points;
  $('closingFill').style.transform='scaleX('+(points/closingMax)+')';
}
// Считаем время выбора по монотонным часам. Анимации не входят в отсчёт.
const turnClock=$('turnClock');
let clockId=null, lastTick=0, remainingMs=0, limitMs=0;
function resetClock(){
  remainingMs=limitMs=choiceTime(game);
  turnDisplay();
}
function showSpeed(){
  const target=nextAction(game.rows[game.seat]);
  const value=target?'+'+orderSpeed(game,target.waitMs+limitMs-remainingMs):'—';
  if($('orderSpeed').textContent!==value)$('orderSpeed').textContent=value;
}
function turnDisplay(){
  showSpeed();
  const span=turnClock.querySelector('span');
  const text='Пропуск · '+Math.ceil(remainingMs/1000)+' с';
  if(span.textContent!==text)span.textContent=text;
  turnClock.classList.toggle('urgent',remainingMs<=2000);
  turnClock.querySelector('i').style.transform='scaleX('+remainingMs/limitMs+')';
}
function readClock(){
  const now=performance.now();
  const elapsed=Math.min(remainingMs,Math.max(0,now-lastTick));
  remainingMs-=elapsed;
  lastTick=now;
  turnDisplay();
  if(game.closing.timed && closingRateNow(game)){
    tickClosing(game,elapsed);
    closingDisplay();
  }
}
function stopClock(){
  if(clockId===null)return;
  clearInterval(clockId);
  clockId=null;
  readClock();
}
function startClock(){
  if(clockId!==null || !game || game.result || mode!=='game' || busy ||
     document.hidden || !document.hasFocus())return;
  turnDisplay();
  lastTick=performance.now();
  clockId=setInterval(()=>{
    if(document.hidden || !document.hasFocus())return stopClock();
    readClock();
    if(remainingMs===0)playTurn();
  },100);
}
window.addEventListener('blur',stopClock);
window.addEventListener('focus',startClock);
document.addEventListener('visibilitychange',()=>document.hidden?stopClock():startClock());
function priorityOrder(s){
  return s.rows.map((row,i)=>({i,p:nextAction(row)}))
    .filter(({p})=>p).sort((a,b)=>due(a.p)-due(b.p)||b.p.waited-a.p.waited)[0];
}
function visitScore(s,chasing=false){
  const {misses,fines,tips,pickups,broken,idle,distraction}=s.notice;
  const panel=$('visitScore');
  panel.hidden=!misses && !tips && !broken && !idle && !distraction;
  panel.classList.toggle('manual',s.manualWaiter);
  const key=[misses,fines,tips,pickups,broken?.points,broken?.id,broken?.who,broken?.hits,idle,distraction?.who,distraction?.count,chasing].join('/');
  if(panel.dataset.notice===key)return;
  panel.dataset.notice=key;
  const loss=misses?'<span class="fine">'+(fines?'Штраф −'+format(fines):'Уход · −'+misses+' '+icon('heart'))+'</span>':'';
  const reward=tips?'<span>Чаевые +'+format(tips)+'</span>':'';
  let cause=idle?'<span>Ход пропущен</span>':'';
  if(broken){
    const cost=broken.points?'−'+Math.abs(broken.points):'0';
    let message=(broken.who?'Лишняя кружка':'Кружка разбита')+' · '+cost;
    if(broken.offended)message='Уход из-за обиды · −1 '+icon('heart')+' · '+cost;
    else if(broken.who){
      const progress='Обида '+offense(broken)+'%';
      message=lastWarning(broken)?cost+' · '+progress+' · Ещё удар — уйдёт':message+' · '+progress;
    }
    cause='<span class="fine">'+message+'</span>';
  }
  const collected=(broken || idle || misses) && pickups?'<span>Сбор +'+format(pickups)+'</span>':'';
  const result=chasing?'Официант отвлёкся':'Разбито кружек '+distraction?.count+' · Сбор 0';
  const dropped=distraction?'<span class="fine">'+distraction.who+' · '+result+'</span>':'';
  panel.innerHTML=cause+loss+dropped+collected+reward;
}
const mobile=$('nightScore');
const pads=buttons.map((_,i)=>{
  const b=document.createElement('button');
  b.dataset.lane=i+1;
  b.onclick=()=>{
    if(game.manualWaiter&&game.rows[i].some(p=>p.phase==='return'))waiterAction(i,true);
    else action(i)
  };
  $('nightLanes').append(b);return b
});
function statusBar(events=[]) {
  const s=game;
  showSpeed();
  $('waveSpeed').textContent=s.bill.misses?'+0':s.bill.orders?'+'+waveSpeed(s):'—';
  $('waveSpeed').classList.toggle('lost',!!s.bill.misses);
  closingDisplay();
  GameUI.score({
    player:Scoreboard.lives(s.lives,maxLives),score:format(s.score),
    target:{name:'Гости',detail:s.done+' / '+targets[s.wave],icon:'beer',label:'Обслужено',value:s.done,max:targets[s.wave]}
  });
  visitScore(s,events[0]?.kind==='drop');
  $('returns').hidden=!s.manualWaiter;
  mobile.querySelector('span').textContent='Волна '+(s.wave+1)+' · '+s.score+' · Жизни '+s.lives+' / '+maxLives;
  buttons.forEach((b,i)=>{
    const row=s.rows[i];
    const empties=row.filter(p=>p.phase==='return').length;
    const target=nextAction(row);
    const drinking=row.find(p=>p.phase==='drink');
    const cleanup=s.manualWaiter && empties && !distracted(s);
    const risk=!cleanup && !target && drinking && lastWarning(drinking);
    const info=document.createElement('span');
    info.textContent=cleanup?'Убрать':target?'Ходы '+due(target):
      !row.length?'Пусто −'+breakCost:drinking?'Пьёт':'Сбор';
    if(!cleanup && (target || drinking)){
      const detail=document.createElement('small');
      detail.textContent=target?orders[target.who].beer:risk?'Уйдёт! −'+departureCost(s,true):'Повтор −'+hitCost;
      info.append(detail);
    }
    pads[i].replaceChildren(info);
    pads[i].setAttribute('aria-label','Кран '+(i+1)+'. '+[...info.childNodes].map(n=>n.textContent).join('. '));
    pads[i].setAttribute('aria-pressed',i===s.seat);
    pads[i].classList.toggle('urgent',!!risk || !!target&&due(target)<=3);
    returnButtons[i].setAttribute('aria-label','Официант, стол '+(i+1)+'. Пустых кружек '+empties);
    returnButtons[i].setAttribute('aria-pressed',i===s.waiter);
    b.setAttribute('aria-pressed',i===s.seat);
    const description=row.map(p=>{
      if(p.phase==='order')return p.who+(p.role?' · '+p.role:'')+' ждёт '+orders[p.who].beer+'. '+moods[anger(p)].name+'. За подачу '+orderPoints(s,p)+' очков. Осталось кружек '+mugsLeft(p)+', ходов '+due(p);
      if(p.phase==='drink')return p.who+' пьёт '+orders[p.who].beer+'. Осталось глотков '+(p.sips-p.drunk)+'. Обида '+offense(p)+'%. За удар +'+offenseStep(p.who)+'%'+
        (lastWarning(p)?'. Ещё удар — уход, потеря жизни и штраф до '+departureCost(s,true):'. Повторная подача — штраф до '+hitCost);
      return p.who+' отправляет пустую кружку официанту';
    }).join('. ');
    b.setAttribute('aria-label','Стойка '+(i+1)+'. '+(description||'Свободна. Кружка разобьётся, штраф до '+breakCost+' очков'));
  });
  const losses=events.filter(e=>e.kind==='miss');
  const order=priorityOrder(s);
  const pickup=pickupLane(s);
  const row=s.rows[s.seat], target=nextAction(row);
  const hit=s.notice.broken?.who && s.rows[s.notice.broken.i].find(p=>p.id===s.notice.broken.id);
  let text;
  if(s.notice.distraction)text='Официант выгнал '+(s.notice.distraction.who==='Вонючка'?'Вонючку':'Гопника')+' и не успел забрать посуду.';
  else if(s.notice.broken?.offended)text=s.notice.broken.who+' · Уход из-за обиды. Серия сброшена. Осталось жизней — '+s.lives;
  else if(losses.length)text='Не дождались заказа — '+losses.length+'. Штраф '+format(s.notice.fines)+'. Осталось жизней — '+s.lives;
  else if(hit?.phase==='drink')text=hit.who+' · Обида '+offense(hit)+'%. '+(lastWarning(hit)?'Ещё удар — уход и потеря жизни.':mugsLeft(hit)===1?'Чаевых не будет.':'Следующая подача улучшит настроение.');
  else if(feedback)text=feedback.text+(order && !feedback.waiter?' · Заказ у стойки '+(order.i+1):'');
  else if(s.manualWaiter && pickup>=0)text='Пустые кружки у стойки '+(pickup+1)+' · Нажми слева';
  else if(s.manualWaiter && !s.turn)text='Нажми слева для сбора кружек или на гостя для подачи';
  else if(!s.turn && target)text='Выбери стойку свайпом вверх или вниз. Смахни влево для подачи или нажми на гостя.';
  else if(order && due(order.p)<=2)text='Стойка '+(order.i+1)+'! Терпение на исходе.';
  else if(events.some(e=>e.kind==='pickup'))text='Официант принял посуду. Всего +'+format(events.reduce((sum,e)=>sum+e.points,0))+' очков';
  else if(target)text=(target.role?target.role+' · ':'')+target.who+' · '+orders[target.who].beer+' · '+moods[anger(target)].name+' · За подачу +'+orderPoints(s,target)+' · Нажми на гостя';
  else if(onlyDrinks(s))text='Гости допивают пиво…';
  else text=(row.some(p=>p.phase==='drink')?'Гость ещё пьёт. ':'')+(order?'Ждут у стойки '+(order.i+1):'Официант забирает посуду.');
  $('hint').textContent=s.result?'':text;
}
// Показываем назначенные заказы. Порция закреплена на весь визит.
function renderPortions(){
  const list=$('copy');
  list.replaceChildren();
  $('portionNote').textContent='Под бокалом — сколько кружек осталось из заказанных. Всего кружек в волне — '+waveMugs[game.wave]+'. Сорт и бокал выбираются автоматически.';
  for(const p of game.rows.flat()){
    const card=document.createElement('div');
    card.className='portion';
    card.innerHTML='<canvas width="150" height="133" aria-hidden="true"></canvas><span class="name"></span><strong></strong>';
    const order=orders[p.who],name=card.querySelector('.name');
    name.textContent=p.who;
    for(const text of [order.beer,order.glass,'Обида '+offense(p)+'% · +'+offenseStep(p.who)+'% за удар']){
      const line=document.createElement('small');
      line.textContent=text;
      name.append(line);
    }
    const glass=document.createElement('canvas');
    glass.className='glass';
    glass.width=136;glass.height=154;
    glass.setAttribute('aria-hidden','true');
    orderIcon(glass.getContext('2d'),60,141,p.who,2);
    name.after(glass);
    card.querySelector('canvas').getContext('2d').drawImage(guestFrame(p),0,0,150,133);
    card.querySelector('strong').textContent=(mugsLeft(p)-(p.phase==='return'?1:0))+' / '+p.total;
    list.append(card);
  }
}
$('openPortions').onclick=()=>showPanel('portions');
function waveBill(s){
  const {start,serves,pickups,tips,misses,fines,late}=s.bill;
  const items=[];
  if(s.wave)items.push(['До волны',format(start)]);
  items.push(['Подачи','+'+format(serves)],
    ['Скорость заказов','+'+format(s.bill.orderSpeed)],
    ['Сбор кружек'+(late?' · пропущено '+late:''),'+'+format(pickups)],
    ['Чаевые · '+tips/visitTip,'+'+format(tips)]);
  const {broken,breakFines,hits,hitFines,offended,offenseFines}=s.bill;
  const empty=broken-hits-s.bill.dropped;
  if(empty)items.push(['Пустой стол · '+empty,breakFines>hitFines?'−'+format(breakFines-hitFines):'0','fine']);
  if(s.bill.dropped)items.push(['Разбито без официанта · '+s.bill.dropped,'0','fine']);
  if(hits>offended)items.push(['Лишние кружки · '+(hits-offended),hitFines>offenseFines?'−'+format(hitFines-offenseFines):'0','fine']);
  if(offended)items.push(['Ушли из-за обиды · '+offended,offenseFines?'−'+format(offenseFines):'0','fine']);
  if(misses)items.push(['Не дождались · '+misses,fines>breakFines?'−'+format(fines-breakFines):'0','fine']);
  if(misses)items.push(['Скорость волны · гость не дождался','0','fine']);
  else if(s.result!=='lost')items.push(['Скорость волны','+'+s.bill.waveSpeed]);
  if(s.result!=='lost')items.push(['Закрытие · '+closingTime(s.closing),'+'+format(s.closing.award)]);
  if(s.lifeBonus)items.push(['Жизни · '+s.lives,'+'+format(s.lifeBonus)]);
  if(s.result==='won'||s.result==='lost'){
    items.push(['Официант · '+waiterMoods[s.waiterAnger].name,signedPoints(s.waiterPoints),s.waiterPoints<0?'fine':'']);
  }
  return '<div class="bill">'+items.map(([name,amount,style=''])=>
    '<span>'+name+'</span><b class="'+style+'">'+amount+'</b>').join('')+'</div>';
}
const waveFullscreen=GameUI.fullscreenButton();
function showPanel(kind) {
  if(busy && game.result)return;
  stopClock();
  if(busy || stride!==null){stopMotion(true);draw();visitScore(game)}
  if(veil.hidden)returnFocus=document.activeElement.matches(':focus-visible')?document.activeElement:null;
  clearResult();
  mode=kind;
  syncQueue();
  const pause=kind==='pause';
  const next=kind==='next', win=kind==='won';
  const portions=kind==='portions';
  veil.classList.toggle('portions',portions);
  $('waiterMode').hidden=$('clockMode').hidden=$('openPortions').hidden=!pause;
  if(pause){waiterSetting();clockSetting()}
  $('portionNote').hidden=!portions;
  const soundButton=$('shiftActions').querySelector('.sound');
  soundButton.hidden=portions||pause;
  const titles={portions:'Заказы гостей',pause:'Настройки смены',next:'Волна пройдена',lost:'Смена сорвана',won:'Смена закрыта!'};
  $('heading').textContent=titles[kind];
  $('resultHero').hidden=pause||portions;
  $('rules').hidden=!pause;
  $('resume').textContent=portions||pause?'Назад':next?'Следующая волна':'Ещё раз';
  $('copy').hidden=pause;
  if(portions)renderPortions();
  else if(!pause){
    GameLoader.transition(()=>resultPortrait(game.hero,kind));
    const phrase=win?'Баревич тобой гордится. Редко, но метко.':next?(game.wave?'Горький как жизнь после 30. Но мы пьём!':'IPA — это не пиво, это крик души хмеля.'):'Ты что, на березовом соке? Бегом пересдавать, мешок с дрожжами!';
    const prize=win&&game.lives===maxLives&&globalThis.BarevichAlbum?.award('shift');
    if(prize)$('heading').textContent=prize;
    $('copy').innerHTML=GameUI.result({score:game.score,record:best})+'<p>«'+phrase+'»</p>'+waveBill(game);
  }
  const buttons=[$('resume'),soundButton];
  if(next&&waveFullscreen)buttons.push(waveFullscreen);
  GameUI.actions($('shiftActions'),buttons,next?'step':win||kind==='lost'?'result':'');
  veil.hidden=false;
  if(!veil.open)veil.showModal();
  home.inert=area.inert=true;
  $('resume').focus({preventScroll:true});
}
function hidePanel() {
  clearResult();
  veil.close();veil.hidden=true;
  home.inert=area.inert=false;
  mode=game?'game':'home';
  syncQueue();
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  if(game && (queue.length || hasAutomaticAction(game)))continuePlay();
  else startClock();
}
function begin(next=false,saved) {
  stopClock();
  stopMotion();
  feedback=null;
  const restore=saved?.game.hero===roster[chosen];
  if(restore){
    game=saved.game;
    queue=saved.queue;
    best=readBest(game.closing.timed);
  }else if(next){
    const {wave,score,lives,hero}=game;
    game=newWave(wave+1,score,lives,hero,manualWaiter,game.closing.timed,game.away);
  }else{
    game=newWave(0,0,maxLives,roster[chosen],manualWaiter,timedClosing);
    best=readBest(timedClosing);
  }
  barRow=game.seat;
  resetClock();
  if(restore)remainingMs=saved.remainingMs;
  hidePanel();
  home.hidden=true;area.hidden=false;
  main.classList.add('playing');GameUI.sync();
  statusBar();draw();
  if(game.result==='next')showPanel('next');
  if(navigator.userActivation?.isActive)effects('move');
}
function selectLane(lane){
  if(mode!=='game' || game.result)return;
  feedback=null;
  game.seat=lane;
  statusBar();
  if(!busy)walkTo(lane);
}
function snapshot(){
  return {...game,bill:{...game.bill},rows:game.rows.map(row=>row.map(p=>({...p})))};
}
function advanceAutomatic(){
  feedback=null;
  const before=snapshot();
  playEvents(before,automatic(game));
}
function syncQueue(){
  const n=queue.length;
  $('cancelQueue').hidden=!n || mode!=='game' || !!game?.result;
  $('pauseQueue').hidden=!n || mode!=='pause';
  $('cancelQueue').textContent='✕ Очередь · '+n;
  $('cancelQueue').setAttribute('aria-label','Отменить очередь команд, осталось '+n);
  $('pauseQueue').textContent='Отменить очередь · '+n;
}
function cancelQueue(){
  if(!queue.length || (mode!=='game' && mode!=='pause'))return;
  queue=[];
  syncQueue();
  if(!busy)draw();
  if(mode==='pause')$('resume').focus({preventScroll:true});
}
$('cancelQueue').onclick=$('pauseQueue').onclick=cancelQueue;
function continuePlay(){
  // Сначала разыгрываем отвлечение или автосбор, затем выполняем очередь бармена.
  if(distracted(game) || (!game.manualWaiter && pickupLane(game)>=0))return advanceAutomatic();
  while(queue.length){
    const {lane,id,phase,finished}=queue.shift();
    syncQueue();
    const row=game.rows[lane];
    if(phase==='empty'){
      if(!row.length)return playTurn(lane);
      continue;
    }
    const target=row.find(p=>p.id===id);
    if(target?.phase===phase && target.finished===finished){
      return playTurn(lane,target);
    }
  }
  if(hasAutomaticAction(game))return advanceAutomatic();
  walkTo(game.seat);
  startClock();
}
function requestAction(lane,p){
  if(!busy)return playTurn(lane,p);
  if(!p){
    queue.push({lane,phase:'empty'});
    return syncQueue();
  }
  // Пока первая кружка в пути, повторный клик ещё не означает вторую подачу.
  if(p.phase==='drink' && (visibleGuests.get(p.id)?.pose.phase!=='drink' ||
     game.notice.broken?.id===p.id || onlyDrinks(game)))return;
  if(!queue.some(q=>q.id===p.id && q.phase===p.phase && q.finished===p.finished)){
    const command={lane,id:p.id,phase:p.phase,finished:p.finished};
    // Официант успевает забрать посуду до ещё не начатого хода бармена.
    if(p.phase==='return'){
      const bar=queue.findIndex(q=>q.phase!=='return');
      queue.splice(bar<0?queue.length:bar,0,command);
    }else queue.push(command);
    syncQueue();
  }
}
function action(lane,guest) {
  if(mode!=='game' || game.result)return;
  // Пока гость уходит, повторное нажатие не должно попасть в пустой стол или в соседа.
  if(busy && game.notice.broken?.offended && game.notice.broken.i===lane && !guest)return;
  game.seat=lane;
  feedback=null;
  if(busy)statusBar();
  const row=game.rows[lane];
  if(!row.length)return requestAction(lane);
  const target=guest || barTarget(row);
  if(target && target.phase!=='return')return requestAction(lane,target);
  const text=game.manualWaiter?'Заберите кружку слева':'Официант уже идёт';
  feedback={lane,text};
  statusBar();
  if(!busy)walkTo(lane);
}
function waiterAction(lane,take){
  if(mode!=='game' || game.result || !game.manualWaiter || distracted(game) || (busy && game.notice.distraction))return;
  feedback=null;
  const empty=game.rows[lane].find(p=>p.phase==='return');
  if(take && empty && !busy)return requestAction(lane,empty);
  game.waiter=lane;
  if(take && empty)requestAction(lane,empty);
  if(take && !empty)feedback={lane,text:'Пустых кружек нет',waiter:true};
  statusBar();
  if(!busy)draw();
}
function playTurn(lane,target){
  stopClock();
  feedback=null;
  const before=snapshot();
  let events;
  const elapsed=limitMs-remainingMs;
  if(lane===undefined)events=skipTurn(game,elapsed);
  else if(target?.phase==='return')events=collect(game,lane);
  else events=step(game,lane,target?.id,elapsed);
  if(!events)return continuePlay();
  const late=events.find(e=>e.kind==='late');
  if(late)feedback={lane:late.i,text:'Опоздали · +0',waiter:true};
  playEvents(before,events);
}
function playEvents(before,events){
  resetClock();
  statusBar(events);
  if(game.result==='won'||game.result==='lost')globalThis.Club?.legacy(game,'shift',game.result==='won',game.score,Club.heroes.indexOf(game.hero));
  if(game.result==='won' && game.score>best) {
    best=game.score;
    try{localStorage.setItem(recordKey(game.closing.timed),best)}catch{}
  }
  const command=events.find(e=>e.kind==='serve'||e.kind==='break');
  busy=true;
  walkTo(command?.i??route?.lane??barRow,before,()=>animate(before,events));
}
function closeSubpanel(){
  if(mode==='portions'){
    showPanel('pause');
    $('openPortions').focus()
  }else if(mode==='pause')returnToPause()
}
$('resume').onclick=()=>{
  if(mode==='portions'||mode==='pause')closeSubpanel();
  else begin(mode==='next');
};
$('tips').onclick=$('help').onclick=$('rules').onclick=()=>GameUI.help();
$('start').onclick=()=>{
  Club.selectHero(Club.heroes.indexOf(roster[chosen]));
  begin()
};
veil.oncancel=e=>{e.preventDefault();closeSubpanel()};
const inProgress=()=>!!game&&(!game.result||game.result==='next')&&!!(game.wave||game.turn||queue.length||busy);
GameUI.mount({
  sound:()=>sound,toggleSound:()=>document.querySelector('.sound').click(),
  snapshot(){
    if(!game)return;
    return !game.result||game.result==='next'?{game,queue,remainingMs}:null
  },
  id:'shift',dialog:veil.querySelector('.box'),home:()=>!game,ready:()=>!$('start').disabled,
  hero:()=>Club.heroes.indexOf(game?.hero??roster[chosen]),
  traits:()=>Club.perks.shift,
  ruleIcon:(row,key)=>row.insertAdjacentHTML('beforeend',icon(key)),
  helpCosts:()=>[departureCost(game,true),departureCost(game,false)],
  pauseLabel:'Настройки смены',
  openSettings(back){
    returnToPause=back;
    $('manualWaiter').focus({preventScroll:true})
  },
  freeze:()=>{showPanel('pause');return mode==='pause'},resume:hidePanel,
  progress:inProgress,restart:()=>begin(),
  prepareHero:(i,stage)=>loadBartender(i,stage),change:(_,name)=>{chosen=roster.indexOf(name);if(game)begin()}
});
// Отмечаем принятый клик сразу, даже пока бармен заканчивает предыдущую подачу.
function clickMark(x,y,waiter){
  const ring=$('clickMark');
  ring.style.left=100*x/board.width+'%';
  ring.style.top=100*y/board.height+'%';
  ring.style.color=waiter?'#8effee':'#ffce70';
  const scale=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1.55;
  ring.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale('+scale+')'}],200);
}
// Головы гостей выступают над стойками. Щелчок по фигуре выбирает её очередь.
function boardClick(e,fallback,waiterSide=false) {
  if(mode!=='game' || game.result)return;
  if(!e.detail)return waiterSide?waiterAction(fallback,true):action(fallback);
  const bounds=board.getBoundingClientRect();
  const x=(e.clientX-bounds.left)*board.width/bounds.width;
  const y=(e.clientY-bounds.top)*board.height/bounds.height;
  if(y<firstAxis-150)return;
  function choose(i,customer,waiter=false){
    const wasBusy=busy, pending=queue.length;
    if(waiter)waiterAction(i,true);
    else action(i,customer);
    if(!wasBusy || queue.length>pending)clickMark(x,y,waiter);
  }
  // Гость за ближней стойкой может закрыть дно пустой кружки за соседним столом.
  if(game.manualWaiter){
    for(const [i,{axis}] of stations.entries()){
      if(y<axis-61 || y>axis+2)continue;
      if(game.rows[i].some(p=>p.phase==='return' && Math.abs(x-glassX(p,i,game))<=24))
        return choose(i,null,true);
    }
  }
  let nearGuest;
  for(let i=lanes-1;i>=0;i--){
    const r=game.rows[i], {axis,tap,guestScale,left}=stations[i];
    if(x>tap-88 && x<tap-30 && y>axis-135 && y<axis-12)return choose(i);
    if(x>tap-30 && x<tap+13 && y>axis-143 && y<axis-32)return choose(i);
    if(Math.abs(x-tap)<32 && y>=axis-32 && y<axis+25)return choose(i);
    // Счётчики рисуются поверх фигур за этим столом.
    for(const p of r){
      const center=busy?visibleGuests.get(p.id)?.x:at(p,i);
      if(p.phase!=='order' || center===undefined)continue;
      const dx=Math.abs(x-center-94*guestScale);
      if(p.role && dx<=35 && Math.abs(y-axis+130)<=13)return choose(i,p);
      if(dx<=23 && y>=axis-128 && y<=axis-87)return choose(i,p);
      if(dx>19)continue;
      if((mugsLeft(p)>1 && Math.abs(y-axis+74)<=15) ||
         (due(p)<=2 && Math.abs(y-axis+41)<=15))return choose(i,p);
    }
    for(const customer of r){
      const shown=busy?visibleGuests.get(customer.id):null;
      if(busy && !shown)continue;
      const center=shown?.x??at(customer,i);
      const u=Math.floor(2*((x-center)/guestScale+anchorX));
      const v=Math.floor(2*((y-axis+10)/guestScale+anchorY));
      if(u<0 || v<0 || u>=anchorX*4 || v>=440)continue;
      const frame=shown?guestFrame(shown.pose,shown.sipping,shown.level):guestFrame(customer);
      if(hitAt(frame,u,v))return choose(i,customer);
      // Сначала проверяем прямое попадание во всех рядах.
      if(!nearGuest && y<axis-depth/2 && nearHit(frame,u,v))nearGuest={i,customer};
    }
    if(game.manualWaiter && x>=left-50 && x<=left+119 && y>=axis-30 && y<=axis+51)
      return choose(i,null,true);
  }
  if(nearGuest)return choose(nearGuest.i,nearGuest.customer);
  // Фон и верхняя панель не принимают ход. Границы совпадают с проекцией столешницы.
  for(const [i,{axis}] of stations.entries()){
    if(y<axis-depth/2 || y>axis-depth/2+tableHeight)continue;
    const edge=Math.min(y,axis+depth/2);
    if(x>=project(farRow.left,edge) && x<=project(farRow.end,edge))return choose(i);
  }
}
GameUI.swipe($('field'),{
  swipe:(x,y)=>{
    if(mode!=='game'||game.result)return;
    if(y)selectLane((game.seat+y+lanes)%lanes);
    else if(x<0)action(game.seat);
    else if(x>0)waiterAction(game.seat,true)
  }
});
GameUI.swipe(home,{accept:e=>!e.target.closest('button,a'),swipe:x=>{if(x)selectHero(-x)}});
buttons.forEach((button,i)=>button.onclick=e=>boardClick(e,i));
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.repeat){if(e.code==='Space')e.preventDefault();return;}
  if(e.code==='Backspace' && queue.length && (mode==='game'||mode==='pause')){
    e.preventDefault();cancelQueue();return;
  }
  if(e.key==='Escape') {
    e.preventDefault();
    if(mode==='game')GameUI.pause();
    else closeSubpanel();
    return;
  }
  if(mode==='home') {
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')selectHero(e.key==='ArrowLeft'?-1:1);
    else if(e.key==='Enter'&&document.activeElement===document.body)$('start').click();
    return;
  }
  if(mode!=='game')return;
  const k=e.code, seat=game.seat;
  if(e.target.matches('.pause,#tips,#cancelQueue,#nightLanes button')){
    if(k==='Space')return;
    if(/^Arrow(Up|Down)$|^Key[WSF]$/.test(k) || /^[1-5]$/.test(e.key))e.target.blur();
  }
  if(game.manualWaiter && (k==='KeyW'||k==='KeyS'||k==='KeyF')){
    const delta=k==='KeyW'?-1:k==='KeyS'?1:0;
    waiterAction((game.waiter+lanes+delta)%lanes,k==='KeyF');
  }
  else if(k==='ArrowUp'||k==='KeyW')selectLane((seat+lanes-1)%lanes);
  else if(k==='ArrowDown'||k==='KeyS')selectLane((seat+1)%lanes);
  else if(k==='Space')action(seat);
  else if(/^[1-5]$/.test(e.key))selectLane(Number(e.key)-1);
  else return;
  e.preventDefault();
});
