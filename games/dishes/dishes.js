'use strict';
const Dishes=(()=>{
  // B — бочка, F — папоротник, S — диван, H — длинный стол.
  const grid=[
    '..F...BKB....F.',
    '....S.....Hh...',
    '.2..s.1..3...5.',
    '..B....F...S...',
    '....4.B..B.s...',
    '.S....Hh.....7.',
    '.s.B.....S.B...',
    '...6..8..s..9..',
    'F.......B.....F'
  ];
  const width=grid[0].length,map=grid.join(''),kitchen=map.indexOf('K');
  const tables=Array.from('123456789',digit=>map.indexOf(digit));
  const goal=16,capacity=4,sink=tables.length;
  const walkable=p=>map[p]==='.'||p===kitchen;
  const adjacent=(p,q)=>Math.abs(p-q)===width||
    (Math.abs(p-q)===1&&Math.floor(p/width)===Math.floor(q/width));
  // Гопник и Танцовщица обходят разные столы. Вонючка сидит на бочке.
  const circuits=[
    [48,63,62,61,60,45,30,15,16,17,18,33],
    [72,57,42,41,40,55,70,85,86,87]
  ];
  const barrel=4*width+6;
  const fumes=[barrel-1,barrel+1,barrel-width,barrel+width].filter(walkable);
  const lives=3,allowance=6,maxBonus=80;
  const initialGuests=pos=>circuits.map(path=>path[0]===pos?path[1]:path[0]);
  function nextGuests(s){
    return s.guests.map((p,i)=>{
      if(s.served<8&&s.steps%2!==i)return p;
      const path=circuits[i];
      return path[(path.indexOf(p)+1)%path.length]
    })
  }
  function encounter(s,q){
    if(fumes.includes(q))return 2;
    const current=s.guests.indexOf(q);
    return current>=0?current:nextGuests(s).indexOf(q)
  }
  // Длины рейсов без облака и подвижных гостей. На кухне один выход.
  // Считаем только расстояния, команды движения остаются у игрока.
  const neighbors=p=>[p-1,p+1,p-width,p+width].filter(q=>adjacent(p,q)&&walkable(q)&&!fumes.includes(q));
  const approaches=tables.map(neighbors);
  const distances=Array.from(map,(_,p)=>{
    if(!walkable(p))return;
    const d=[],queue=[p];d[p]=0;
    for(const a of queue)for(const b of neighbors(a)){
      if(d[b]===undefined){d[b]=d[a]+1;queue.push(b)}
    }
    return d
  });
  const lengths=Array(1<<sink).fill(Infinity);
  function visit(mask,p,steps,count){
    // В каждой рассадке только два одиночных предмета. Четыре стола не влезут.
    if(count===3)return;
    approaches.forEach((cells,i)=>{
      if(mask&(1<<i))return;
      for(const q of cells){
        const next=mask|(1<<i),cost=steps+distances[p][q];
        lengths[next]=Math.min(lengths[next],cost+distances[q][kitchen]);
        visit(next,q,cost,count+1)
      }
    })
  }
  visit(0,kitchen,0,0);
  // Разбиваем грязные столы на рейсы. В первом рейсе смены герой уже вышел из кухни.
  function minimum(items,first){
    const dirty=items.reduce((mask,t,i)=>t?mask|(1<<i):mask,0);
    const best=[0],sizes=[0];
    for(let mask=1;mask<=dirty;mask++){
      if((mask&dirty)!==mask)continue;
      const bit=mask&-mask;
      sizes[mask]=sizes[mask-bit]+items[Math.log2(bit)].length;
      best[mask]=Infinity;
      for(let trip=mask;trip;trip=(trip-1)&mask){
        if((trip&bit)&&sizes[trip]<=capacity)
          best[mask]=Math.min(best[mask],lengths[trip]+best[mask-trip])
      }
    }
    return best[dirty]-Number(first)
  }
  function bonus(s){
    if(s.minimum===null)return 0;
    const extra=Math.max(0,s.steps-s.waveStart-s.minimum-allowance);
    return Math.max(0,maxBonus-3*extra)
  }
  const load=s=>s.tray.reduce((sum,n)=>sum+n.length,0);
  function can(s,i){
    return !s.end&&(i===sink?s.tray.length>0:!!s.tables[i]&&load(s)+s.tables[i].length<=capacity)
  }
  function random(s,n){
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    return Math.floor(s.seed*n/4294967296)
  }
  // Каждая рассадка даёт 16 предметов, в том числе восемь стаканов.
  const sets=['g','p','gp','gp','gg','pp','ggp','gpp'];
  function fill(s,first=false){
    const deck=sets.slice();
    for(let i=deck.length-1;i>0;i--){
      const j=random(s,i+1);
      [deck[i],deck[j]]=[deck[j],deck[i]]
    }
    const empty=tables.map((_,i)=>i);
    if(first){
      for(const [i,items] of [[0,'g'],[3,'gpp']]){
        s.tables[i]=items;
        deck.splice(deck.indexOf(items),1);
        empty.splice(empty.indexOf(i),1)
      }
    }
    const count=Math.min(deck.length,goal-s.served-s.tray.length);
    for(const items of deck.slice(0,count)){
      const [i]=empty.splice(random(s,empty.length),1);
      s.tables[i]=items
    }
  }
  function start(hero,seed){
    const s={hero,seed,tables:Array(sink).fill(null),pos:kitchen+width,turn:0,score:0,served:0,
      tray:[],trips:0,full:0,end:'',guests:initialGuests(kitchen+width),
      hp:lives,steps:0,waveStart:0,routeScore:0};
    fill(s,true);
    s.minimum=minimum(s.tables,true);
    return s
  }
  // В старой версии коды 1, 2, 3 означали стакан, тарелку и пару.
  function restore(old){
    // Если часть столов уже убрана, исходная раскладка старой версии неизвестна.
    old={hp:lives,steps:Math.max(0,old.turn-old.served-old.tray.length),
      minimum:null,waveStart:0,routeScore:0,...old};
    if(old.pos!==undefined)return {...old,guests:old.guests??initialGuests(old.pos)};
    const convert=code=>['','g','p','gp'][code];
    const s={...old,pos:kitchen+width,guests:initialGuests(kitchen+width),
      tables:Array(sink).fill(null),tray:old.tray.map(convert),trips:0};
    let remaining=goal-s.served-s.tray.length;
    old.tables.forEach((t,i)=>{
      if(t&&remaining>0){s.tables[i]=convert(t.size);remaining--}
    });
    if(!s.tables.some(Boolean)&&remaining>0)fill(s);
    return s
  }
  function points(s){
    const items=s.tray.join(''),glasses=items.split('g').length-1,plates=items.length-glasses;
    const full=items.length===capacity;
    const extra=[10*glasses,glasses&&plates?20:0,full?20:0,10*plates][s.hero]??0;
    return s.tray.length*40+(full?40:0)+extra
  }
  function step(s,q){
    if(s.end||!adjacent(s.pos,q))return;
    const i=tables.indexOf(q);
    if(i<0?!walkable(q):!can(s,i))return;
    const event={gain:0,picked:i};
    if(i>=0){
      s.tray.push(s.tables[i]);
      s.tables[i]=null
    }else{
      event.guest=encounter(s,q);
      event.blocked=event.guest===0||event.guest===1;
      if(!event.blocked){
        s.guests=nextGuests(s);
        s.pos=q;s.steps++
      }
      if(event.guest===0||event.guest===2){
        event.hit=true;
        if(--s.hp===0)s.end='lost'
      }
    }
    s.turn++;
    if(q===kitchen&&s.tray.length){
      event.gain=points(s);
      s.score+=event.gain;
      s.full+=Number(load(s)===capacity);
      s.served+=s.tray.length;
      s.trips++;
      s.tray=[];
      if(!s.tables.some(Boolean)){
        event.bonus=bonus(s);
        s.score+=event.bonus;s.routeScore+=event.bonus;
        if(s.served>=goal)s.end='won';
        else{
          fill(s);event.refill=true;
          s.waveStart=s.steps;s.minimum=minimum(s.tables,false)
        }
      }
    }
    return event
  }
  return {goal,capacity,sink,load,can,start,restore,step,grid,map,width,tables,kitchen,walkable,adjacent,
    barrel,fumes,nextGuests,encounter,lives,minimum,bonus,allowance,maxBonus}
})();
if(typeof module!=='undefined')module.exports=Dishes;
