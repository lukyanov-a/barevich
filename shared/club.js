'use strict';
// У всех игр один игрок. Смена персонажа сохраняет общий прогресс.
const Club=(()=>{
  // Прототип может показать героя без миграции профиля и сброса партии сборника.
  const readOnly=globalThis.document?.currentScript?.dataset?.readonly!=null;
  let persistent=true;
  const memory=new Map();
  function read(k,d){
    try{return JSON.parse(localStorage.getItem(k))??d}
    catch{persistent=false;return memory.get(k)??d}
  }
  function write(k,v){
    if(readOnly)return;
    memory.set(k,v);
    try{localStorage.setItem(k,JSON.stringify(v))}catch{persistent=false}
  }
  // Закрепляем прежнее активное сохранение один раз. Остальные записи остаются в браузере.
  const profile=globalThis.document?.currentScript?.dataset.profile||'';
  const old=read(profile+'barevich.slot',0);
  const savedPrefix=read(profile+'barevich.single.prefix',null);
  const prefix=['','player.1.','player.2.'].includes(savedPrefix)?savedPrefix:
    [1,2].includes(old)?'player.'+old+'.':'';
  if(savedPrefix!==prefix)write(profile+'barevich.single.prefix',prefix);
  const key=k=>profile+prefix+k;
  const id=key('barevich.club.1');
  // Эти номера одинаковы в меню, моделях и сохранениях.
  const heroes=['Вова','Динарыч','Серёжа','Виталя','Лена','Герман','Толя'];
  const coaster={names:heroes,style:[0,1,2,3,3,1,0]};
  const playable=i=>Number.isInteger(i)&&i>=0&&i<heroes.length;
  // Сохранённая партия хранит поле и счёт. Персонажа всегда задаёт сборник.
  function resume(p,id){
    const state=p[id];
    if(!state)return state;
    const replace=state.rival!==undefined&&(!playable(state.rival)||state.rival===p.hero);
    if(state.hero===p.hero&&!replace)return state;
    const next={...state,hero:p.hero};
    if(replace){
      next.rival=playable(state.hero)&&state.hero!==p.hero?state.hero:(p.hero===0?1:0)
    }
    if(id==='tray'&&state.hero!==p.hero)next.shield=p.hero===1&&state.step===0;
    return next
  }
  // Лабиринт и краны хранят выбор и рекорды отдельно от общего профиля.
  function levelPrefs(gameId){
    const maze=gameId==='maze',count=maze?3:2;
    const prefs=read(key('barevich.'+gameId+'.1'),{});
    if(Number.isInteger(prefs.level)&&prefs.level>=0&&prefs.level<count&&
      prefs.best?.length===count&&(!maze||prefs.stars?.length===count))return prefs;
    return {level:0,best:Array(count).fill(0),...(maze?{stars:[0,0,0]}:{})}
  }
  function saveLevelPrefs(gameId,prefs){write(key('barevich.'+gameId+'.1'),prefs)}
  // Настройка соперника живёт дольше партии. Нельзя играть против самого себя.
  function opponent(p,id){
    const i=p.opponents?.[id];
    return playable(i)&&i!==p.hero?i:p.hero===1?0:1
  }
  function setSound(enabled){
    const p=load();p.sound=enabled;save(p)
  }
  function selectHero(i){
    if(!playable(i))return;
    const p=load();p.hero=i;save(p)
  }
  const roadSkills=['Запасная жизнь','Щит от первого удара','На 25% больше очков','Подбирает банки с соседних полос'];
  // В порядке героев профиля. У каждого своя пара допусков для ближних и дальних мест.
  const slideStats=[[100,100,100],[96,112,88],[104,92,108],[98,104,96],
    [94,88,112],[102,108,92],[106,96,104]].map(([power,accuracy,control])=>({power,accuracy,control}));
  const perks={
    pos:heroes.map(()=>'Каждая новая просьба гостя даёт ещё 5 секунд.'),
    stock:['+10 ходов на старте','+2 хода за заказ','+25 очков за заказ','Каждая десятая плитка движется бесплатно',
      'Видит сразу пять заказов','+3 хода за выдачу за 5 ходов или меньше','+100 очков за каждый третий заказ'].map(t=>'Выдача · '+t),
    scan:heroes.map(()=>'Каждый напиток возвращает одну потраченную попытку.'),
    quiz:heroes.map(()=>'Каждая из трёх подсказок доступна один раз за игру.'),
    slide:slideStats.map(h=>'Сила '+h.power+' · Точность '+h.accuracy+' · Контроль '+h.control),
    junk:coaster.style.map(i=>roadSkills[i]),
    maze:['Обычный старт','Щит на 10 ходов','На 10% больше очков за находки и доставку','Бутылка на старте'],
    shift:['Классические правила','Половина штрафа за уход гостя','+5 за подачу','Первый заказ ждёт дольше'],
    taps:['Обычный хват','На два такта больше на новых кранах','+15 за точную подачу','Хват за два такта'],
    draft:['Оставляет треть пены','Меньше пены','Усиленная струя','Точный долив'],
    relics:heroes.map(()=>'Можно отменить последний ход'),
    tray:['Обычный хват','Блокирует первый толчок','+25% очков','Видит толчок на шаг раньше'],
    coaster:coaster.style.map(i=>['Обычная бита','Увеличенная бита','+25% очков','Метка возврата бирдекеля'][i]),
    prank:['Два дополнительных хода','Первая поимка даёт 17% кринжа','+25% очков за пакости','+5% злости за бросок в бармена'],
    dishes:['+10 очков за стакан','+20 очков за рейс со стаканами и тарелками','+20 очков за полный поднос','+10 очков за тарелку'],
    pong:['+25 очков за начало каждой серии','Чуть шире зона попадания','+15% очков','Только два промаха подряд прерывают серию']
  };
  // Если у героя нет особого бонуса, действуют базовые правила.
  for(const [id,traits] of Object.entries(perks)){
    const base={maze:'Обычный старт',shift:'Классические правила',taps:'Обычный хват',draft:'Обычная струя и пена',tray:'Обычный хват',
      dishes:'Обычный счёт',prank:'Обычные правила',pong:'Обычный бросок'};
    while(traits.length<heroes.length)traits.push(base[id])
  }
  const cap={name:'Кепарь',cost:60,effect:'+5 п. п. к шансу нового сорта навсегда'};
  const types=['Лагер','IPA','Стаут','Пшеничное','Кисляк','Пилснер','Трипель','Портер','Гозе','Ламбик','Сезон','Медовое','Кёльш','Красный эль','Ячменное вино','Двойной IPA','Молочный стаут','Келлербир','Копчёное','Фруктовый эль'];
  const beers=Array.from({length:100},(_,i)=>types[i%20]+['',' · малина',' · вишня',' · кориандр',' · перец'][Math.floor(i/20)]);
  const games=Object.keys(perks);
  const fields=[...games,'stockLevels'];
  const roundKey=key('barevich.round');
  let round='{}',exited=false;
  function takeRound(p){
    const active={};
    for(const field of fields)if(Object.hasOwn(p,field)){
      active[field]=p[field];
      delete p[field]
    }
    return active
  }
  // Старые версии записывали поле и уровни в постоянный профиль.
  if(!profile&&!readOnly){
    const player=read(id,{});
    if(Object.keys(takeRound(player)).length)write(id,player);
    // Вкладка хранит партию только для перезагрузки той же страницы.
    try{
      const data=sessionStorage.getItem(roundKey);
      if(data&&performance.getEntriesByType('navigation')[0]?.type==='reload'&&!GameLoader.home){
        round=JSON.stringify(takeRound(JSON.parse(data)))
      }else sessionStorage.removeItem(roundKey)
    }catch{}
  }
  function checkpoint(active){
    if(exited||profile||readOnly)return;
    round=JSON.stringify(active);
    try{
      if(round==='{}')sessionStorage.removeItem(roundKey);
      else sessionStorage.setItem(roundKey,round)
    }catch{}
  }
  function load(){
    const p={coins:0,hero:0,sound:true,best:{},wins:{},attempts:{},badges:{},book:{},goods:[0,0,0],visits:0,offer:null,...read(id,{}),...JSON.parse(round)};
    // В прежних сохранениях номер 7 занимал квестодатель Баревич.
    if(!playable(p.hero))p.hero=0;
    return p
  }
  function save(p){
    if(exited)return;
    const player={...p};
    if(!profile)checkpoint(takeRound(player));
    write(id,player)
  }
  function leaveGame(gameId){
    if(readOnly||!Object.hasOwn(perks,gameId))return;
    // Поздний pagehide уже не должен вернуть партию.
    exited=true;
    const active=JSON.parse(round);
    active[gameId]=null;
    if(gameId==='stock')delete active.stockLevels;
    round=JSON.stringify(active);
    try{sessionStorage.removeItem(roundKey)}catch{}
  }
  const count=p=>games.filter(id=>p.wins[id]>0).length;
  const size=p=>Object.keys(p.book).length;
  function visit(p,random=Math.random){
    const n=size(p),chance=(n<10?1:n<25?.5:n<50?.3:.15)+p.goods[2]*.05;
    const pool=beers.map((_,i)=>i).filter(i=>i in p.book);
    const fresh=beers.map((_,i)=>i).filter(i=>!(i in p.book));
    const list=fresh.length&&random()<chance?fresh:pool;
    p.offer=list[Math.floor(random()*list.length)]??0;
    p.visits++;
  }
  function stamp(p,i){
    if(!Number.isInteger(i)||!beers[i])return 0;
    const money=i in p.book?1:10;
    p.book[i]??=p.visits||1;p.coins+=money;
    if(i===p.offer)p.offer=null;
    if(size(p)%10===0)p.badges['Знаток · '+size(p)]=true;
    return money;
  }
  function sample(p){
    const i=p.favorite;
    if(!(i in p.book))return null;
    const h=[5,15,20,12,10,8,22,18,8,11,13,10,3,14,30,25,10,13,16,12][i%20];
    const u=[13,15,8,10,12,10,20,9,10,10,9,8,12,12,20,18,7,10,11,9][i%20];
    return [beers[i],h,u]
  }
  // Кепарь занимает третью ячейку инвентаря в старых сохранениях.
  const price=p=>Math.ceil(cap.cost*(size(p)>=100?.9:1));
  function buy(p){
    if(p.coins<price(p)||p.goods[2])return false;
    p.coins-=price(p);p.goods[2]=1;return true
  }
  function settle(p,key,win,points,hero=p.hero){
    p.attempts[key]=(p.attempts[key]||0)+1;
    p.best[key]=Math.max(points,p.best[key]||0);
    const bonus=win?(p.wins[key]?6:25):0;
    p.coins+=bonus;
    if(win){
      p.wins[key]=(p.wins[key]||0)+1;
      p.badges['Первая победа']=true;
      const name=heroes[hero];
      if(name)p.badges['Смена • '+name]=true;
      if(count(p)>=7)p.badges['Завсегдатай']=true;
      if(count(p)===games.length)p.badges['Все игры']=true;
    }
    return bonus;
  }
  const paid=new WeakSet();
  function legacy(s,id,win,score,hero){
    if(paid.has(s))return;
    paid.add(s);
    const p=load();
    const coins=settle(p,id,win,score,hero);
    p.last={id,win,score,coins};visit(p);save(p);
  }
  return {load,save,checkpoint,levelPrefs,saveLevelPrefs,leaveGame,setSound,key,heroes,coaster,slideStats,resume,opponent,perks,selectHero,cap,price,buy,beers,count,visit,stamp,settle,sample,legacy,size,
    get persistent(){return persistent}};
})();
globalThis.Club=Club;
if(typeof module!=='undefined')module.exports=Club;
