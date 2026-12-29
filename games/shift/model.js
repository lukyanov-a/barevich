'use strict';
const maxLives=5;
const targets=[8,10,12];
const roster=['Динарыч','Серёжа','Вова','Виталя','Лена','Герман','Толя'];
// Профиль задаёт радиусы от основания до ободка. Цвета идут от тени до пены.
const orders={
  'Динарыч':{mugs:3,beer:'Имперский стаут',glass:'Бочонок',height:46,profile:[18,23,25,24,21,18],
    colors:['#120d10','#321515','#602c1a','#cb8552','#ffe0ac'],trim:'bands'},
  'Серёжа':{mugs:4,beer:'Американский IPA',glass:'Пинта с пояском',height:54,profile:[14,16,18,19,23,20],
    colors:['#742603','#dd5d04','#ffb82e','#ffd789','#fff6d8'],trim:'ring'},
  'Виталя':{mugs:2,beer:'Пилснер',glass:'Высокий конус',height:58,profile:[12,13,15,17,19,22],
    colors:['#9f6003','#efb415','#fff184','#ffeaa4','#fffef1'],trim:'foot'},
  'Гостья':{mugs:3,beer:'Малиновый саур',glass:'Тюльпан',height:48,profile:[13,21,23,20,16,19],
    colors:['#720628','#c41146','#ff5381','#ffb5bd','#fff1e5'],trim:'foot'},
  'Байкер':{mugs:5,beer:'Раухбир',glass:'Кружка с обручами',height:50,profile:[23,23,24,24,23,22],
    colors:['#421609','#943005','#eb6618','#f2bf75','#fff3c9'],trim:'bands'},
  'Лена':{mugs:4,beer:'Пшеничное',glass:'Вайцен',height:58,profile:[15,13,14,19,23,21],
    colors:['#b15a08','#f7a523','#ffdc67','#ffe6ab','#fffdf0'],trim:'foam'},
  'Герман':{mugs:3,beer:'Кёльш',glass:'Узкий цилиндр',height:56,profile:[15,15,15,15,15,15],
    colors:['#926204','#e6b710','#ffea71','#fbe59f','#fffde8'],trim:'line'},
  'Толя':{mugs:2,beer:'Медовое',glass:'Кружка с сотами',height:44,profile:[19,22,23,23,22,19],
    colors:['#833505','#d37a04','#ffc945','#ffd591','#fff0c8'],trim:'honey'},
  'Баревич':{mugs:4,beer:'Бельгийский трипель',glass:'Золотая чаша',height:45,profile:[12,22,25,25,24,25],
    colors:['#864007','#e8860b','#ffcf42','#ffe4a3','#fff9de'],trim:'gold'},
  'Вова':{mugs:4,beer:'Портер',glass:'Гранёная кружка',height:51,profile:[17,20,20,20,21,21],
    colors:['#1b0c09','#47140b','#92391c','#dca676','#ffebc1'],trim:'facets'},
  'Гостья в фиолетовом':{mugs:2,beer:'Фландрский красный',glass:'Округлый кубок',height:49,profile:[13,19,24,23,20,17],
    colors:['#370919','#89102a','#dd3643','#efad8d','#ffe9d6'],trim:'foot'}
};
const patrons=Object.keys(orders).filter(name=>name!=='Баревич');
const waveMugs=[24,32,40];
// Часть награды за безошибочную смену выдаём сразу при уходе гостя.
const pointsPerLife=400, pickupPoints=50, visitTip=100, breakCost=100, hitCost=150, missCost=400;
const offenseCost=600, baseOffense=40;
// Чувствительность принадлежит гостю. Смена роли, сорта или бармена её не меняет.
const sensitivity={
  'Динарыч':0.70,'Серёжа':0.90,'Виталя':1.25,'Гостья':1.00,'Байкер':1.20,
  'Лена':0.80,'Герман':1.10,'Толя':1.35,'Баревич':1.50,'Вова':0.65,'Гостья в фиолетовом':0.85
};
function offenseStep(who){return Math.round(baseOffense*sensitivity[who])}
function offense(p){return Math.min(100,p.hits*offenseStep(p.who))}
function lastWarning(p){
  return !!p.who && offense(p)<100 && offense(p)+offenseStep(p.who)>=100;
}
function departureCost(s,offended){
  const cost=offended?offenseCost:missCost;
  return s?.hero==='Динарыч'?cost/2:cost;
}
const closingMax=600, closingRate=50;
const orderSpeedMax=10, waveSpeedMax=300;
// Полная премия до 1 с включительно. С 5 с премии нет.
function speedPoints(ms,max){
  return Math.min(max,Math.max(0,Math.ceil(max*(5000-ms)/4000)));
}
function orderSpeed(s,ms){
  // После ухода из-за обиды кружка может вернуться в запас для новой подачи.
  const left=(waveMugs[s.wave]-1)*orderSpeedMax-s.bill.orderSpeed;
  return Math.min(left,speedPoints(ms,orderSpeedMax));
}
function waveSpeed(s){
  if(s.bill.misses || !s.bill.orders)return 0;
  return speedPoints(s.bill.barMs/s.bill.orders,waveSpeedMax);
}
// Гость с последней пустой кружкой уже закончил. Задержка сбора
// в ручном режиме не должна откладывать начало закрытия.
function guestsLeft(s){
  const finished=s.rows.flat().filter(p=>p.phase==='return' && mugsLeft(p)===1);
  return targets[s.wave]-s.done-finished.length;
}
function closingRateNow(s){
  const left=guestsLeft(s);
  if(s.result || left>3)return 0;
  return left<=1 ? closingRate*2 : closingRate;
}
function closingBonus(s){
  return Math.max(0,closingMax-Math.floor(s.closing.spent/5)*5);
}
function tickClosing(s,ms){
  if(!s.closing.timed || ms<=0)return;
  const rate=closingRateNow(s);
  if(!rate)return;
  s.closing.elapsed+=ms;
  s.closing.spent+=ms*rate/1000;
}
function mugsLeft(p){return p.total-p.finished}
// Сохраняем объём волны. Оставляем запас для следующих гостей и
// распределяем остаток с учётом обычного заказа каждого персонажа.
function allocateMugs(s,who,visits){
  const wanted=Math.round(s.stock/visits+.75*(orders[who].mugs-3));
  const min=Math.max(1,s.stock-5*(visits-1));
  const max=Math.max(1,Math.min(5,s.stock-2*(visits-1)));
  const total=Math.max(min,Math.min(max,wanted));
  s.stock-=total;
  return total;
}
const lanes=5, angryBreak=3;
function bonus(s){return Math.min(3,1+Math.floor(s.streak/4))}
// Каждый пропущенный ход меняет позу гостя с открытым заказом.
const moods=[
  {name:'Спокоен',points:100,color:'#ffcf73'},
  {name:'Недоволен',points:75,color:'#ffb13c'},
  {name:'Злится',points:50,color:'#ff772e'},
  {name:'В ярости',points:25,color:'#ff4941'}
];
// Подача улучшает настроение, но число попаданий сохраняется до конца визита.
function anger(p){
  const hurt=p.upset?offense(p):0;
  const mood=hurt>=75?3:hurt>=50?2:hurt>0?1:0;
  return Math.min(Math.max(p.waited,mood),moods.length-1);
}
function orderPoints(s,p){
  const premium=p.role==='Критик'&&!anger(p)?50:0;
  return moods[anger(p)].points*bonus(s)+premium;
}
function guest(state,offset=0,behind=false) {
  const id=state.next, w=state.wave, limit=[30,29,28][w];
  const seated=state.rows.flat();
  // Сохраняем порядок смены гостей, даже если на очереди сам бармен.
  const start=(id+w)%patrons.length;
  const available=state.patrons.filter(name=>!state.away[name] &&
    !state.departed.includes(name) && !seated.some(p=>p.who===name));
  if(!available.length)return;
  state.next++;
  const who=available.find(name=>patrons.indexOf(name)>=start) ?? available[0];
  const total=allocateMugs(state,who,targets[w]-state.done-seated.length);
  // Второму гостю даём время дождаться первой подачи соседу.
  const role=w?['Критик','','Свой','','Спешит',''][id%6]:'';
  const extra=role==='Свой'?1:role==='Спешит'?-1:0;
  const patience=[6,5,orders[who].mugs>=4?5:4][w]+(behind?2:0)+extra;
  return {id,who,role,total,limit,left:limit-offset,stride:1+w,patience,
    phase:'order',finished:0,waited:0,waitMs:0,upset:false,hits:0,
    sips:Math.min(w===0?5:4,3+(id+w)%3),drunk:0};
}
const hecklers={
  Вонючка:['Чуешь нотки сыра?','Дезик? Вчера кончился!','Носки на дегустацию!'],
  Гопник:['Ты с какого столика?','Семки по карте бара?','Слышь, пена есть?']
};
function planVisits(wave,roll=Math.random,spacing){
  const [min,max]=spacing??[9,15];
  const pick=list=>list[Math.floor(roll()*list.length)];
  const gap=()=>min+Math.floor(roll()*(max-min+1));
  const visits=[];
  // В первой волне знакомим с обоими. Для сравнения баланса можно задать равномерные интервалы.
  const intro=wave===0 && !spacing;
  const first=intro?3+Math.floor(roll()*3):gap();
  // В финале оставляем время успокоить официанта до расчёта премии.
  const last=waveMugs[wave]-(wave===targets.length-1?10:4);
  for(let at=first;at<=last;at+=gap()){
    const who=pick(Object.keys(hecklers).filter(name=>!intro || name!==visits.at(-1)?.who));
    const line=pick(hecklers[who].filter(text=>text!==visits.at(-1)?.line));
    visits.push({at,who,line});
  }
  return visits;
}
function distracted(s){return s.emptied>=s.visits[0]?.at}
function newWave(wave=0,score=0,lives=maxLives,hero='Вова',manualWaiter=false,timed=false,away={}) {
  const s={hero,manualWaiter,stock:waveMugs[wave],lifeBonus:0,wave,score,lives,done:0,turn:0,seat:1,waiter:1,tray:[],streak:0,next:0,rows:[],result:''};
  s.patrons=patrons.filter(name=>name!==hero);
  s.away={...away};
  s.departed=[];
  s.freeUntil=Array(lanes).fill(0);
  s.arrivalSeed=1+Math.floor(Math.random()*2147483646);
  s.emptied=0;
  s.visits=planVisits(wave);
  s.closing={timed,turns:0,elapsed:0,spent:0,award:0};
  s.bill={start:score,serves:0,orders:0,barMs:0,orderSpeed:0,waveSpeed:0,pickups:0,tips:0,misses:0,fines:0,broken:0,breakFines:0,
    hits:0,hitFines:0,offended:0,offenseFines:0,late:0,dropped:0};
  s.notice={tips:0,pickups:0,misses:0,fines:0};
  s.waiterAnger=0;
  s.waiterPoints=0;
  s.cleanServes=0;
  // Разносим сроки первых заказов. Для следующей кружки действует личное терпение.
  s.rows=Array.from({length:lanes},()=>[]);
  const opening=[[0,2],[1,11],[2,16],[3,17],[4,18]];
  if(wave>0)opening.push([2,5],[3,9]);
  let deadline=6-wave+(hero==='Виталя'?1:0);
  for(const [lane,offset] of opening){
    const p=guest(s,offset,s.rows[lane].length>0);
    if(!p)break;
    if(lane===3 && !s.rows[lane].length)p.phase='drink';
    else p.firstDue=deadline++;
    s.rows[lane].push(p);
  }
  // Один гость начинает с пивом. Его первый заказ появится после глотков.
  const drinking=s.rows[3][0];
  if(drinking)drinking.firstDue=deadline-drinking.sips;
  return s;
}
function due(p) {
  return p.phase==='order'?(p.firstDue??p.patience)-p.waited:Infinity;
}
function nextAction(row) {
  let first;
  for(const p of row)if(p.phase==='order' && (!first || due(p)<due(first) ||
    (due(p)===due(first) && p.waited>first.waited)))first=p;
  return first;
}
function barTarget(row){
  return nextAction(row) || row.find(p=>p.phase==='drink');
}
function sip(s,p){
  if(++p.drunk!==p.sips)return;
  p.phase='return';
  s.emptied++;
}
// Разыгрываем паузу один раз, когда уходит последний гость стола.
// Свой генератор позволяет повторить рассадку независимо от отрисовки.
const arrivalDelays=[[1,2,3],[0,1,2],[0,1]];
function vacate(s,lane){
  s.arrivalSeed=s.arrivalSeed*16807%2147483647;
  const delays=arrivalDelays[s.wave];
  s.freeUntil[lane]=s.turn+delays[Math.floor(delays.length*s.arrivalSeed/2147483647)];
}
const waiterMoods=[
  {name:'спокоен',color:'#9adbc8',points:100},
  {name:'недоволен',color:'#ffcb59',points:0},
  {name:'злится',color:'#ff9146',points:-100},
  {name:'в бешенстве',color:'#ff5749',points:-200}
];
function finishShift(s){
  s.result=s.lives?'won':'lost';
  s.lifeBonus=s.lives*pointsPerLife;
  s.score+=s.lifeBonus;
  const points=waiterMoods[s.waiterAnger].points;
  // За сорванную смену нет премии. В чек попадает фактическое списание.
  if(s.lives)s.waiterPoints=points;
  else if(s.score && points<0)s.waiterPoints=Math.max(-s.score,points);
  s.score+=s.waiterPoints;
}
function finish(s){
  if(s.result)return;
  if(!s.lives)return finishShift(s);
  const goal=targets[s.wave];
  let pending=goal-s.done-s.rows.flat().length;
  for(const [i,row] of s.rows.entries()){
    if(!pending)break;
    if(row.length || s.turn<s.freeUntil[i])continue;
    const p=guest(s);
    if(!p)break;
    row.push(p);
    pending--;
  }
  if(s.done===goal){
    s.closing.award=closingBonus(s);
    s.bill.waveSpeed=waveSpeed(s);
    s.score+=s.closing.award+s.bill.waveSpeed;
    if(s.wave===targets.length-1)finishShift(s);
    else s.result='next';
  }
}
// Официант обходит стойки с пустыми кружками, начиная с ближайшей.
function pickupLane(s){
  let lane=-1;
  s.rows.forEach((row,i)=>{
    if(row.some(p=>p.phase==='return') &&
       (lane<0 || Math.abs(i-s.waiter)<Math.abs(lane-s.waiter)))lane=i;
  });
  return lane;
}
// На знакомство с волной и на ручной сбор даём больше времени.
function choiceTime(s){
  return !s.turn || (s.manualWaiter && pickupLane(s)>=0) ? 8000 : 5000;
}
function onlyDrinks(s){
  return !s.result && pickupLane(s)<0 && !s.rows.some(nextAction) && s.rows.some(row=>row.some(p=>p.phase==='drink'));
}
function hasAutomaticAction(s){
  return !s.result && (distracted(s) || s.rows.every(row=>!row.length) ||
    (!s.manualWaiter && pickupLane(s)>=0) || onlyDrinks(s));
}
function automatic(s){
  if(s.result)return;
  if(distracted(s))return chaseOut(s);
  // Если все ушли вместе, закончим анимацию ухода перед новой рассадкой.
  if(s.rows.every(row=>!row.length)){
    s.departed=[];
    // Без гостей нет осмысленного хода. Открываем ближайший по сроку стол.
    const first=s.freeUntil.indexOf(Math.min(...s.freeUntil));
    s.freeUntil[first]=s.turn;
    finish(s);
    return [];
  }
  const lane=s.manualWaiter?-1:pickupLane(s);
  if(lane>=0)return collect(s,lane);
  if(!onlyDrinks(s))return;
  for(const row of s.rows)for(const p of row)if(p.phase==='drink')sip(s,p);
  return [];
}
function finishMug(s,p,late){
  if(++p.finished===p.total){
    s.done++;
    s.departed.push(p.who);
    return false;
  }
  p.phase='order';
  p.drunk=0;
  p.waited=late?1:0;
  p.waitMs=0;
  return true;
}
// Сначала зачисляем подачу, затем списываем штрафы по одному.
// Так результат не зависит от того, чей стол раньше в массиве.
function settle(s,events){
  const bill=s.bill;
  for(const e of events){
    if(e.kind==='serve'){
      if(s.hero==='Серёжа')e.points+=5;
      bill.serves+=e.points;
      bill.orders++;
      bill.orderSpeed+=e.speed;
      s.score+=e.points+e.speed;
    }else if(e.kind==='pickup'){
      bill.pickups+=pickupPoints;
      bill.tips+=e.tip;
      s.notice.tips+=e.tip;
      s.notice.pickups+=pickupPoints;
      s.score+=e.points;
    }else if(e.kind==='late')bill.late++;
  }
  for(const e of events){
    if(e.kind!=='miss' && e.kind!=='break')continue;
    const departure=e.kind==='miss' || e.offended;
    if(departure)s.streak=0;
    const fine=departure?departureCost(s,e.offended):e.id===undefined?breakCost:hitCost;
    const cost=Math.min(s.score,fine);
    e.points=cost?-cost:0;
    s.score-=cost;
    bill.fines+=cost;
    if(e.kind==='break'){
      bill.broken++;
      bill.breakFines+=cost;
      if(e.id!==undefined){
        bill.hits++;
        bill.hitFines+=cost;
        if(e.offended){
          bill.offended++;
          bill.offenseFines+=cost;
        }
      }
      s.notice.broken=e;
    }else{
      bill.misses++;
      s.notice.misses++;
      s.notice.fines+=cost;
    }
  }
  finish(s);
}
// Официант пропускает весь одновременный возврат. Уже собранные кружки в безопасности.
function chaseOut(s){
  const {who,line}=s.visits.shift();
  const events=[];
  s.rows.forEach((row,i)=>{
    s.rows[i]=row.filter(p=>{
      if(p.phase!=='return')return true;
      events.push({kind:'drop',i,id:p.id,who:p.who});
      return finishMug(s,p,false);
    });
    if(row.length && !s.rows[i].length)vacate(s,i);
  });
  s.bill.dropped+=events.length;
  s.bill.broken+=events.length;
  s.notice={...s.notice,distraction:{who,line,count:events.length}};
  updateWaiter(s,events);
  finish(s);
  return events;
}
function collect(s,lane){
  if(s.result || distracted(s) || !s.rows[lane]?.some(p=>p.phase==='return'))return;
  const events=[];
  s.waiter=lane;
  s.rows[lane]=s.rows[lane].filter(p=>{
    if(p.phase!=='return')return true;
    const stays=finishMug(s,p,false);
    const tip=stays||p.upset?0:visitTip;
    events.push({kind:'pickup',i:lane,id:p.id,who:p.who,tip,points:pickupPoints+tip});
    return stays;
  });
  if(!s.rows[lane].length)vacate(s,lane);
  s.tray=events.map(e=>e.who);
  settle(s,events);
  return events;
}
// Действие бармена продвигает весь зал, даже если стойка пуста.
function step(s,lane,id,elapsed=0) {
  if(s.result || distracted(s) || !Number.isInteger(lane) || lane<0 || lane>=lanes)return;
  const row=s.rows[lane];
  const target=id===undefined ? barTarget(row) : row.find(p=>p.id===id);
  // Устаревший заказ и возврат официанту не тратят ход бармена.
  if(!target && (row.length || id!==undefined))return;
  if(target?.phase==='return')return;
  const events=[];
  if(!target)events.push({kind:'break',i:lane});
  else if(target.phase==='drink'){
    const hits=++target.hits;
    events.push({kind:'break',i:lane,id:target.id,who:target.who,hits,offended:offense(target)===100});
  }
  return advanceTurn(s,events,target,elapsed);
}
// Пропуск двигает зал без подачи, даже если выбрана пустая стойка.
function skipTurn(s,elapsed=choiceTime(s)){
  if(s.result || hasAutomaticAction(s))return;
  return advanceTurn(s,[{kind:'idle'}],null,elapsed);
}
function loseGuest(s,p){
  // Остаток заказа получат следующие гости. Уже выпитые кружки не возвращаем.
  s.stock+=mugsLeft(p);
  s.away[p.who]=angryBreak+1;
  s.lives=Math.max(0,s.lives-1);
}
const calmAfter=2;
function updateWaiter(s,events){
  const broken=events.filter(e=>e.kind==='break'||e.kind==='drop').length;
  if(broken){
    s.waiterAnger=Math.min(3,s.waiterAnger+broken);
    s.cleanServes=0;
    s.notice.waiterReply='break';
  }else if(events.some(e=>e.kind==='miss' || e.kind==='idle' || e.kind==='late')){
    s.cleanServes=0;
  }else if(s.waiterAnger && events.some(e=>e.kind==='serve')){
    s.cleanServes++;
    if(s.cleanServes<calmAfter)return;
    s.waiterAnger--;
    s.cleanServes=0;
    s.notice.waiterReply='relief';
  }
}
function advanceTurn(s,events,target,elapsed){
  // Один интервал на весь зал. Успешный сбор официанта сюда не попадает.
  s.bill.barMs+=elapsed;
  const points=target?.phase==='order'?orderPoints(s,target):0;
  const rate=closingRateNow(s);
  if(rate && !s.closing.timed){
    s.closing.turns++;
    s.closing.spent+=rate;
  }
  s.turn++;
  // Сбор посуды после хода не должен скрывать его штраф.
  s.notice={tips:0,pickups:0,misses:0,fines:0,idle:events[0]?.kind==='idle'};
  s.departed=[];
  for(const name of s.patrons)if(s.away[name])s.away[name]--;
  s.rows.forEach((row,i)=>{
    const keep=[];
    for(const p of row){
      if(p.phase==='order')p.waitMs+=elapsed;
      if(p.phase==='return' && s.manualWaiter){
        // На сбор есть время до следующего действия бармена.
        events.push({kind:'late',i,id:p.id});
        if(!finishMug(s,p,true))continue;
      } else if(p.phase==='drink'){
        // При ударе гость ставит свою кружку на стол и пропускает глоток.
        if(p===target && offense(p)===100){
          loseGuest(s,p);
          continue;
        }
        if(p===target)p.upset=true;
        else sip(s,p);
      } else if(p===target){
        p.upset=false;
        p.waited=0;
        p.firstDue=null;
        s.streak++;
        p.phase='drink';
        // Гость отступает с кружкой, не задевая соседа.
        const behind=row[row.indexOf(p)+1];
        const room=behind?Math.max(0,behind.left-p.left-7):3;
        p.left=Math.min(p.limit,p.left+Math.min(room,3));
        events.push({kind:'serve',i,id:p.id,who:p.who,points,speed:orderSpeed(s,p.waitMs)});
      } else if(p.phase==='order'){
        p.waited++;
        const ahead=keep.at(-1);
        p.left=Math.max(ahead?ahead.left+7:1,p.left-p.stride);
        if(due(p)<=0){
          loseGuest(s,p);
          events.push({kind:'miss',i,id:p.id,reason:'Гость не дождался'});
          continue;
        }
      }
      keep.push(p);
    }
    if(row.length && !keep.length)vacate(s,i);
    s.rows[i]=keep;
  });
  updateWaiter(s,events);
  settle(s,events);
  return events;
}
