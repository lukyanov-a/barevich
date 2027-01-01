'use strict';
const by=id=>document.getElementById(id);
const modal=document.querySelector('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const player=Club.load();
let state=player.draft?.hero===player.hero?player.draft:Draft.start(player.hero),ready=false,frame=0;
let sipTimer;
const recordKey=()=> Club.key('barevich.draft.1.')+state.hero+'.'+Number(state.extra);
function record(){
  try{
    const best=Number(localStorage.getItem(recordKey()))||0;
    if(state.over&&state.score>best)localStorage.setItem(recordKey(),state.score);
    return state.over?Math.max(best,state.score):best;
  }catch{return '—'}
}
function popup(title,body,kind){
  by('heading').textContent=title;by('body').innerHTML=body;
  const primary=kind==='result'?['Ещё раз',restart,'resume']:[kind==='pause'?'Продолжить':'Назад',resume,'close'];
  GameUI.actions(by('choices'),[primary],kind);
  if(!modal.open)modal.showModal();
  by('heading').tabIndex=-1;by('heading').focus({preventScroll:true})
}
function resume(){modal.close()}
function showOrder(next){
  if(!ready)return;
  ready=false;
  clearTimeout(sipTimer);
  cancelAnimationFrame(frame);
  modal.close();
  return GameLoader.during(()=>BarArt.loadGuest(next),()=>{
    GameLoader.prefetch([]);
    state=next;ready=true;GameUI.sync();redraw()
  },()=>{ready=true;showOrder(next)})
}
function start(hero,extra=false){return showOrder(Draft.start(hero,extra))}
function restart(){return start(Club.load().hero,state.extra)}
function pause(){
  stop();
  if(state.over)return;
  popup('Пауза',
  '<p>Заказ '+(state.index+1)+' из '+state.orders.length+' · '+state.score+' из '+state.goal+' очков</p>'+
  '<p>'+Draft.heroes[state.hero].name+' · '+Draft.heroes[state.hero].hint+'</p><p>Рекорд этого бармена — '+record()+'</p>','pause')
}
function album(){
  stop();
  if(state.over)return;
  const cards=Album.awards,owned=cards.filter(([id])=>Album.has(id));
  const sorts=Draft.beers.map((b,i)=>Album.has('beer'+i)?'<strong>✓ '+b.name+'</strong>':'○ '+b.name);
  popup('Бирдекели · '+owned.length+' / '+cards.length,
    '<div class="discs">'+cards.map(([id,name,,,mark,color],i)=>
      '<button class="disc" aria-label="'+name+'" style="--dye:'+(Album.has(id)?color:'#372625')+'" data-index="'+i+'">'+(Album.has(id)?mark:'?')+'</button>').join('')+
    '</div><div id="detail"></div><div id="sorts"><b>Hoppd · Домашняя серия для «Знатока»</b>'+
    sorts.slice(0,5).join(' · ')+'<b>Гостевые сорта</b>'+sorts.slice(5).join(' · ')+
    '</div><p>Попади в пределах 8 делений, чтобы отметить сорт.</p>'+
    (Album.complete()?'<button id="special" class="gold">'+(state.extra?'Обычная смена · 8 заказов, 3 жизни':'Сложная смена · 5 заказов, 2 жизни')+'</button>':'<p>Собери пять подставок, чтобы открыть сложные заказы.</p>')+
    (!Album.persistent?'<p>Сохранение недоступно. Находки действуют до выхода.</p>':''),'step');
  const discs=[...document.querySelectorAll('.disc')];
  for(const btn of discs)btn.onclick=()=>{
    const [id,name,task,story]=cards[btn.dataset.index];
    discs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    by('detail').innerHTML='<b>'+name+'</b>'+(Album.has(id)?'Оборот · '+story:task);
  };
  discs[Math.max(0,cards.findIndex(([id])=>!Album.has(id)))].click();
  if(by('special'))by('special').onclick=()=>start(state.hero,!state.extra);
}
by('book').onclick=album;
// Реплики идут в порядке гостей на листах. При неточной подаче учитываем и размер промаха.
const reactions={
  perfect:['В самый раз!','Кружка как по мерке!','Вот это рука!','Без линейки обошлись!','Точно в цель!','Запишу в путеводитель!'],
  under:[
    ['А пиво где?!','Это на пробу?!','И это всё?!','Дно видно!','А остальное?!','Где остальное?!'],
    ['А долить?','Кран сломался?','Долей до метки!','А где мой глоток?','На мне экономим?','Я вижу недолив.'],
    ['Ещё каплю?','Чуток долить бы.','Ещё глоточек?','Чуть не хватило.','Каплю сверху?','Чуть ниже черты.']
  ],
  over:[
    ['Кран заело?!','Куда столько?!','Мне столько не надо!','Второй бокал давай!','Как это нести?!','Перелив на глаз виден!'],
    ['Эй, полегче!','Разошёлся ты!','Уже выше метки!','Стоп, уже выше!','Лишний глоток!','Метка ниже.'],
    ['Щедро!','С горкой, да?','Чуток лишнего.','А это бонус?','С запасом!','Чуть выше черты.']
  ],
  spill:['Утопил всю стойку!','Эй, часы зальёшь!','У меня рукав в пене!','Тряпку сюда!','Пена за бортом!','В блокнот попало!']
};
// Вторая реакция на тот же результат. Порядок гостей совпадает с reactions.
const quips={
  perfect:['Глаз-алмаз. Сдачу-то вижу!','Пена по ГОСТу!','Ты с линейкой спишь?','Ровно. Даже обидно.','Хоть уровень прикладывай!','Придраться не к чему. Обидно.'],
  under:[
    ['Пиво на дне. В розыске.','Это запах на вынос?','А пить что? Чек?','Наливал пипеткой?','Пиво в отпуске?','Пустота с нотами хмеля.'],
    ['И где второй глоток?','Кран на диете?','А сдачу пивом?','Усушка? В кружке?','До метки ещё пешком.','Краткое содержание пива.'],
    ['Каплю за мой счёт.','Дунь в кран.','Ещё на один пузырёк.','Два миллиметра жадности.','Одну каплю зажал?','Не хватает послевкусия.']
  ],
  over:[
    ['Мне лодку и весло.','Я в этом утону!','Я без купальника!','Бассейн с собой?','Полный вперёд!','Вкус вышел за рамки.'],
    ['А поднять поможешь?','Дно запасное есть?','Верх отпить здесь?','Лишнее на чай?','Уровень моря растёт!','Щедрость зашкаливает.'],
    ['Усы сами снимут.','Бонус к пенсии?','Капля за счёт бара?','Округлил в мою пользу!','Тсс. Босс увидит.','Приятная погрешность.']
  ],
  spill:['Бороду хоть отожми!','Пена в кепке!','Я просила без ванны!','Стойка тоже пьёт?','Человек за бортом!','Блокнот теперь с пеной.']
};
const guestReplies=new WeakMap();
function guestLine(r,guest){
  if(guestReplies.has(r))return guestReplies.get(r);
  const lines=reactions[r.reaction];
  const extra=quips[r.reaction];
  const line=pool=>(r.reaction==='under'||r.reaction==='over'?pool[r.rank]:pool)[guest];
  const reply=GameUI.pick(line(extra),line(lines));
  guestReplies.set(r,reply);
  return reply;
}
let source=null,openedAt=0,closedAt=0,fall=0,lever=0;
// Начинаем движение из текущего положения даже при быстром доливе.
function handlePosition(now){
  if(reduced.matches)return Number(state.open);
  return state.open?Math.min(1,lever+(now-openedAt)/180):Math.max(0,lever-(now-closedAt)/160);
}
function advance(now){
  const count=Math.floor((now-openedAt)/Draft.tickMs)-state.ticks;
  Draft.pump(state,count);
  if(state.result){
    source=null;closedAt=now;fall=0;lever=1;
    GameUI.surprise();
    render();BarArt.resize();
  }
}
function autoNext(){
  return !!state.result&&!state.over&&Draft.refillsLeft(state)===0;
}
function paint(){
  clearTimeout(sipTimer);
  const now=performance.now();
  if(state.open){
    advance(now);
    if(state.open)meter();
  }
  const elapsed=now-closedAt;
  const settle=reduced.matches?0:Math.max(0,1-elapsed/280);
  const served=state.result&&!state.result.spill?1-settle*settle:0;
  const reaction=state.result&&!reduced.matches?Math.min(1,elapsed/440):1;
  // Гости пьют по очереди. Между глотками статичная сцена не требует перерисовки.
  const beat=1050;
  const sipping=reduced.matches?0:[0,-1,2,-1,1,-1][Math.floor(now/beat)%6];
  BarArt.draw(state,state.liquid,state.foam+fall*settle*settle,state.open?state.flow:0,
    handlePosition(now),reduced.matches?0:now,served,reaction,sipping);
  if(state.open||settle>0||reaction<1)frame=requestAnimationFrame(paint);
  else if(autoNext()&&!modal.open)submit();
  else if(!reduced.matches&&!state.over&&!modal.open&&!document.hidden)
    sipTimer=setTimeout(()=>{if(ready&&!modal.open&&!document.hidden)paint()},beat-now%beat+1);
}
function redraw(){
  cancelAnimationFrame(frame);
  const now=performance.now();
  lever=state.result?handlePosition(now):0;
  closedAt=state.result?now:0;
  fall=0;
  render();BarArt.resize();paint();
}
function begin(id){
  if(!ready||modal.open)return false;
  const now=performance.now(),from=handlePosition(now);
  if(!Draft.begin(state))return false;
  if(state.pulls===1)BarArt.nextGuest(state);
  source=id;openedAt=now;lever=from;
  cancelAnimationFrame(frame);render();paint();
  return true;
}
function stop(id=source,cancel=false){
  if(source!==id||!state.open)return;
  const now=performance.now();
  if(!cancel)advance(now);
  if(!state.open)return;
  lever=handlePosition(now);
  source=null;closedAt=now;
  const foam=state.foam;
  Draft.release(state);
  fall=foam-state.foam;
  cancelAnimationFrame(frame);render();
  if(state.result)BarArt.resize();
  paint();
}
function comment(message,hit){
  const combo=state.combo;
  const streak=combo>1?' · Серия '+combo+' ×'+Math.min(3,.5+combo*.5).toLocaleString('ru'):'';
  GameUI.prompt(message+streak);
  by('round').classList.toggle('hit',hit);
}
function meter(){
  const s=state,level=Draft.finalLevel(s),delta=s.target-level;
  const hit=Math.abs(delta)<=2;
  const message=!s.liquid?'Зажми кран. Отпусти у метки.':
    hit?(s.open?'Отпускай!':'Точно по метке. Подавай!'):
    delta<0?'Выше метки на '+(-delta)+'%':
    s.open&&s.liquid+s.foam>94?'Осторожно, пена у края!':
    'До метки '+delta+'%';
  comment('К подаче '+level+'% · '+message,hit);
}
function render(){
  const s=state,r=s.result,beer=Draft.beers[s.beer],guest=BarArt.guestId(s);
  GameUI.score({
    player:Scoreboard.lives(s.lives,Draft.maxLives(s.extra)),
    score:s.score,caption:'До '+s.goal,
    target:{name:s.extra?'Сложная':'Заказ',detail:(s.index+1)+' / '+s.orders.length,
      icon:'beer',label:'Заказ',value:s.index+1,max:s.orders.length}
  });
  const name=s.critic?'★ Критик':['Динарыч','Серёжа','Лена','Герман','Виталя'][guest];
  const bubble=by('guest'),msg=r?guestLine(r,guest):'';
  // Не озвучиваем заказ заново при каждом открытии крана.
  if(r||bubble.textContent!==name+beer.name+s.target+'%'){
    if(r)bubble.dataset.reaction=r.reaction;
    else bubble.removeAttribute('data-reaction');
    bubble.textContent=name;
    if(!r)bubble.append(document.createElement('br'),beer.name);
    const mark=document.createElement('strong');
    mark.textContent=r?msg:s.target+'%';bubble.append(mark);
  }
  by('beer').textContent=beer.name;
  by('vessel').textContent=beer.glass;
  BarArt.sample(beer);
  const left=Draft.refillsLeft(s);
  document.querySelector('#scene canvas').setAttribute('aria-label',r?name+' — '+msg:'Зажми кран. Заказ «'+beer.name+'» · '+beer.glass+' · '+s.target+'%');
  by('hint').textContent=beer.hint;
  const serving=!r&&(s.open||s.liquid>0);
  by('serve').hidden=!serving;
  by('serve').disabled=s.open;
  by('next').hidden=serving;
  by('next').disabled=!r||autoNext();
  by('next').textContent=s.over?'Ещё раз':'Следующий';
  const pour=by('pour');
  pour.disabled=!!r;
  pour.setAttribute('aria-pressed',String(s.open));
  by('pourHint').textContent=r?'':s.open?(left?'Отпусти у метки':'Отпусти для подачи'):
    s.liquid?'Долить ещё ×'+left:'Зажми кнопку';
  if(!r){meter();return}
  const verdict=r.spill?'Через край':r.rank===3?'Идеально!':(r.delta<0?'Недолив ':'Перелив ')+Math.abs(r.delta)+'%';
  const reward=r.rank?'+'+r.points+' очков':'−1 жизнь';
  const prizes=[];
  if(r.rank>=2)prizes.push(Album.checkin(s.beer));
  if(s.critic&&r.rank===3)prizes.push(Album.award('critic'));
  comment([verdict,reward,...prizes].filter(Boolean).join(' · '),r.rank===3);
  by('hint').textContent='Заказ '+s.target+'% · '+(r.spill?'Пена вышла за край':'Итог '+r.level+'%');
  if(s.over){
    GameLoader.prefetch([]);
    Club.legacy(s,'draft',s.won,s.score,s.hero);
    by('vessel').textContent='';
    by('beer').textContent=s.won?'Смена закрыта!':s.lives?'Мало очков':'Смена сорвана';
    const best=record();
    by('hint').textContent='Идеально '+s.perfect+' из '+(s.index+1)+' · Счёт '+s.score+' · Рекорд '+best;
    popup(by('beer').textContent,GameUI.result({score:s.score,record:best,
      stats:[['Идеально',s.perfect+' из '+(s.index+1)],['Заказ',s.target+'%']],
      note:verdict+' · '+reward})+
      '<div class="verdict"><canvas width="336" height="270" aria-hidden="true"></canvas>'+
      '<div><b>'+name+'</b><br>'+msg+'</div></div>','result');
    BarArt.portrait(by('body').querySelector('canvas'),s);
  }
}
function submit(){
  if(!ready||modal.open||state.open)return;
  if(state.result){
    if(state.over)start(state.hero,state.extra);
    else{const next={...state};Draft.next(next);showOrder(next)}
  }else if(Draft.serve(state))redraw();
}
for(const area of [by('pour'),document.querySelector('#scene canvas')]){
  area.oncontextmenu=e=>e.preventDefault();
  area.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||state.open||state.result)return;
    if(!begin(e.pointerId))return;
    e.preventDefault();
    area.setPointerCapture(e.pointerId);
  };
  area.onpointerup=e=>stop(e.pointerId);
  area.onpointercancel=area.onlostpointercapture=e=>stop(e.pointerId,true);
}
GameUI.swipe(by('controls'),{
  accept:e=>!e.target.closest('#pour'),
  swipe:(x,y)=>{if(state.result?x<0:y<0)submit()}
});
GameUI.swipe(by('scene'),{
  accept:()=>!!state.result,swipe:x=>{if(x<0)submit()}
});
by('serve').onclick=by('next').onclick=submit;
document.addEventListener('keydown',e=>{
  if(!ready||modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)begin('key');return}
  if(e.repeat)return;
  if(e.key==='Escape'){e.preventDefault();pause();return}
  if(e.key==='Enter'&&(document.activeElement===by('pour')||!document.activeElement.matches('button:focus-visible,a:focus-visible'))){
    e.preventDefault();submit()
  }
});
document.addEventListener('keyup',e=>{if(e.code==='Space')stop('key')});
window.addEventListener('blur',()=>stop(source,true));
window.addEventListener('pagehide',()=>stop(source,true));
function refreshScene(){
  if(!ready||modal.open||state.over||document.hidden)return;
  cancelAnimationFrame(frame);paint()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(source,true);else refreshScene()});
reduced.addEventListener('change',refreshScene);
const inProgress=()=>!state.over&&!!(state.index||state.pulls||state.result);
GameUI.mount({
  snapshot:()=>state.over?null:state,
  id:'draft',dialog:modal,host:document.querySelector('header'),pauseId:'help',
  hero:()=>state.hero,traits:()=>Club.perks.draft,ready:()=>ready,
  helpGoal:()=>state.extra?'Набери '+state.goal+' очков и заверши сложную смену.':null,
  helpTarget:()=>state.goal,freeze:()=>{pause();return !state.over},resume,progress:inProgress,
  restart,change:restart
});
by('gameNav').append(by('book'));
modal.oncancel=e=>{if(state.over)e.preventDefault()};
modal.onclose=()=>{if(autoNext())submit();else refreshScene()};
GameLoader.run(BarArt.load(state),()=>{
  render();
  BarArt.resize();
  new ResizeObserver(()=>{
    // Меняем только кадр. Повторный render() на итогах затронул бы награды.
    if(ready){BarArt.resize();cancelAnimationFrame(frame);paint()}
  }).observe(by('scene'));
  ready=true;GameUI.sync();by('pour').disabled=!!state.result;
  paint();if(location.hash==='#album')album()
});
