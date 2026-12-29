'use strict';
// Клетки нумеруются слева направо. Ход симуляции не зависит от кадров.
const Maze=(()=>{
const maxLives=3,width=15,height=9,dirs=[1,width,-1,-width];
const rooms=[
  {
    name:'Первый заказ',par:48,patience:12,
    grid:[
      'b...O..L....G.K',
      '.##...###.#.##.',
      '.....b..O.#..b.',
      'S.###.#...##.#.',
      '.D....#.~....#.',
      '.##.O...##.O...',
      '..b...#..b..##.',
      '.##.#..O.##..W.',
      'FC...B.X....b..'
    ],
    paths:[['waiter',1,2,2,7,2],['waiter',2,9,4,12,4],['dance',2,1,6,5,6],
      ['gopnik',7,7,6,11,6]]
  },{
    name:'Танцпол',par:49,patience:10,
    grid:[
      'K...G..S.L..b..',
      '.##.#.##.#..##.',
      'b.O.#...b..~...',
      '#...##.#.##.O.#',
      '.D#....#...b..W',
      '.##.~O.##.#.##.',
      '..b....B..#...b',
      '.#.##.#.#.##.C.',
      '.CF...#..b...X.'
    ],
    paths:[['waiter',2,5,2,11,2],['dance',1,3,4,6,4],['waiter',4,1,6,8,6],['dance',3,11,6,14,6],
      ['gopnik',2,11,0,14,0]]
  },{
    name:'Последний тост',par:56,patience:8,
    grid:[
      '..L..b..~...G.K',
      'b##.O..##.##.#.',
      'W....b..#.b..#F',
      '#.#.##.O#.##.S.',
      '.D..b.#....~..b',
      '.###..#.##.#.#.',
      '....O...b..#.B.',
      '....#.##.#...##',
      '.X#...b..O.b...'
    ],
    paths:[['waiter',2,1,2,6,2],['dance',2,7,4,12,4],['waiter',4,5,6,10,6],
      ['dance',1,10,0,13,0],['waiter',2,0,6,3,6],['gopnik',4,10,8,13,8]]
  }
];
function line(x,y,u,v){
  const a=[y*width+x];
  while(x!==u||y!==v){x+=Math.sign(u-x);y+=Math.sign(v-y);a.push(y*width+x)}
  return a.concat(a.slice(1,-1).reverse());
}
for(const [index,room] of rooms.entries()){
  const map=room.grid.join('');
  room.map=map;room.start=map.indexOf('X');room.goal=map.indexOf('G');
  room.stinker=map.indexOf('S');
  room.odor=dirs.map(d=>room.stinker+d).filter(p=>legal({index},room.stinker,p));
  room.routes=room.paths.map(([type,offset,...points])=>({type,offset,loop:line(...points)}));
}
function init(index=0){
  const r=rooms[index];
  const items=r.map.split('');
  return {index,pos:r.start,face:1,items,coaster:false,patience:0,cringe:0,cargo:false,duck:false,hits:0,turn:0,
    steps:0,charge:0,patrol:0,points:0,stock:0,hop:0,urge:0,fuel:20,boost:0,
    confuse:0,slow:0,shield:0,double:false,end:'',reason:'',receipt:null};
}
function open(s,p){return p>=0&&p<width*height&&!'#OCS'.includes(rooms[s.index].map[p])}
function smells(s,p){return rooms[s.index].odor.includes(p)}
function legal(s,p,q){return open(s,q)&&(Math.abs(p-q)===width||Math.abs(p-q)===1&&Math.floor(p/width)===Math.floor(q/width))}
function actors(s,t=s.patrol){
  return rooms[s.index].routes.map(({type,offset,loop})=>{
    const i=(t+offset)%loop.length;
    return {type,pos:loop[i],next:loop[(i+1)%loop.length]};
  });
}
function speed(s){return (1+s.urge/100)*(s.boost?1.2:1)*(s.slow?.65:1)}
// Доля такта сохраняется. Быстрый шаг иногда опережает патруль.
function beats(s,wait=false){
  return wait?1:Math.floor(s.charge+1/speed(s)+1e-8);
}
function risk(s,q,wait=false){
  if(smells(s,q))return 'stink';
  const n=beats(s,wait);
  for(let i=0;i<Math.max(n,1);i++){
    for(const a of actors(s,s.patrol+i)){
      if((!n&&a.pos===q)||(n&&(a.next===q||(!i&&a.pos===q&&a.next===s.pos))))return a.type;
    }
  }
  return '';
}
function blocked(s,p){return ['~','L'].includes(s.items[p])}
// Не ведём через ловушки, даже если путь без них длиннее.
function path(s,target){
  if(!open(s,target)||s.pos===target)return [];
  const prev=new Map([[s.pos,null]]),todo=[s.pos];
  for(let i=0;i<todo.length;i++){
    const p=todo[i];
    for(const d of dirs){
      const q=p+d;
      if(!legal(s,p,q)||prev.has(q)||((blocked(s,q)||smells(s,q))&&q!==target))continue;
      prev.set(q,p);
      if(q===target){
        const result=[];
        for(let v=q;v!==s.pos;v=prev.get(v))result.unshift(v);
        return result;
      }
      todo.push(q);
    }
  }
  return [];
}
function stars(s){
  if(s.end!=='won')return 0;
  return 1+Number(s.duck)+Number(!s.hits&&s.turn<=rooms[s.index].par);
}
function award(s,n){
  const pts=Math.round(n*(s.hero===2?1.1:1))*(s.double?2:1);
  s.points+=pts;s.double=false;return pts;
}
function drink(s,craft){
  s.hop=Math.min(100,s.hop+(craft?40:10));
  s.urge=Math.min(100,s.urge+(craft?20:10)*(s.hop>80?2:s.hop>50?1.5:1));
  if(s.urge>=90&&!s.patience)s.patience=rooms[s.index].patience;
  if(s.urge===100)s.boost=0;
  if(s.hop===100){s.hop=50;s.slow=4;s.boost=0;return 'Перебор! Замедление на 4 шага'}
  if(s.urge===100)return 'Срочно в WC! Спринт недоступен';
  return craft?'Крафт №42 · следующая награда ×2':'Скорость ×'+speed(s).toFixed(2);
}
function willStartCountdown(s){
  if(!s.stock||s.patience)return false;
  const preview={...s};
  drink(preview,false);
  return preview.patience>0;
}
function command(s,key){
  if(s.end)return;
  if(key==='drink'){
    if(!s.stock)return 'Сначала подбери бутылку';
    s.stock--;return drink(s,false);
  }
  if(key==='boost'){
    if(s.boost)return 'Спринт уже включён';
    if(s.urge>=100)return 'Сначала зайди в WC';
    if(s.fuel<20)return 'Нужна еда для спринта';
    s.fuel-=20;s.boost=5;return 'Спринт · 5 шагов';
  }
}
function lose(s,reason){s.end='lost';s.reason=reason}
function finish(s){
  const par=rooms[s.index].par;
  const delivery=award(s,500),pace=Math.max(0,par+8-s.turn)*15,clean=(maxLives-s.hits)*100;
  const shame=-s.cringe*4;
  s.receipt={items:s.points-delivery,delivery,pace,clean,shame};
  s.points+=pace+clean+shame;s.end='won';
}
function take(s,ev){
  const q=s.pos,k=s.items[q];
  if('bBDFK'.includes(k))s.items[q]='.';
  switch(k){
    case 'K':s.coaster=true;ev.msg='Бирдекель! Доставь заказ для альбома';break;
    case 'b':s.stock++;ev.msg='Пиво в кармане · E выпить';ev.gain=award(s,40);break;
    case 'D':case 'B':{
      const duck=k==='D';
      if(duck)s.duck=true;
      s.fuel=Math.min(100,s.fuel+(duck?15:20));s.hop=Math.max(0,s.hop-(duck?10:15));
      ev.gain=award(s,duck?250:60);ev.msg=duck?'Утка · звезда!':'Бургер · топливо +20';break;
    }
    case 'F':s.double=true;ev.msg=drink(s,true);break;
    case 'W':
      if(s.urge){s.urge=0;s.patience=0;s.fuel=Math.max(0,s.fuel-10);s.boost=0;s.slow=2;ev.msg='WC · облегчение на 2 шага'}
      break;
    case 'G':
      if(!s.cargo){s.cargo=true;ev.msg='Гейзер взят! Вернись ко входу';ev.pick=true}
      break;
    case 'L':lose(s,'Ты взял «Лагер дня». Баревич ждал «Кислый Гейзер»!');break;
    case '~':
      ev.msg=s.cargo?'Бутылка разбилась! Снова к стойке':'Скользко! Замедление';
      s.cargo=false;s.slow=3;ev.spill=true;break;
    case 'X':if(s.cargo)finish(s);break;
  }
}
// Смена направления предсказуема и видна до хода.
function redirect(s,d){
  if(!d)return 0;
  if(s.confuse)return -d;
  const period=s.driftPeriod??5;
  if((s.urge===100&&s.steps%3===2)||(s.hop>80&&s.steps%period===period-1)){
    const turn=dirs[(dirs.indexOf(d)+(s.steps%2?1:3))%4];
    if(legal(s,s.pos,s.pos+turn))return turn;
  }
  return d;
}
function step(s,d){
  if(s.end||d!==0&&!dirs.includes(d))return null;
  const wait=!d,from=s.pos,q=from+d;
  if(!wait&&!legal(s,from,q))return null;
  const n=beats(s,wait),hit=risk(s,q,wait);
  const ev={from,to:q,msg:'',gain:0,n,patrol:s.patrol,hit:'',hadOrder:s.cargo};
  if(!wait){s.charge=Math.max(0,s.charge+1/speed(s)-n);s.face=d;s.steps++}
  s.pos=q;s.patrol+=n;s.turn+=n;
  for(const key of ['slow','confuse','shield','boost'])if(s[key]&&(key!=='boost'||!wait))s[key]--;
  // Последний шаг в WC безопасен. Питьё из кармана и включение спринта не тратят шаг.
  if(s.patience>0&&(wait||s.items[q]!=='W')&&--s.patience===0){
    s.patience=-1;
    s.cringe+=25;
    ev.accident=true;
  }
  if(!wait)take(s,ev);
  if(ev.accident)ev.msg='Не дотерпел! +25 кринжа · −100 при доставке';
  if(!s.end&&hit&&!s.shield){
    // Запах действует один раз за действие, независимо от числа тактов патруля.
    ev.hit=hit;
    ev.damage=Math.min(maxLives-s.hits,hit==='stink'?0.5:1);
    s.hits+=ev.damage;
    if(hit!=='stink')s.shield=3;
    if(hit==='stink')ev.msg='Вонючка! −½ жизни · Выйди из облака';
    else if(hit==='dance'){s.confuse=2;ev.msg='Танец! Управление наоборот · 2 хода'}
    else if(hit==='gopnik'){
      ev.stolen=s.stock>0;
      if(ev.stolen)s.stock--;
      ev.msg=ev.stolen?'Гопник забрал бутылку из кармана':'Гопник толкнул · '+(ev.damage===.5?'−½ жизни':'−1 жизнь');
    }
    else{s.slow=3;ev.msg='Официант! Замедление · 3 хода'}
    if(s.hits>=maxLives)lose(s,hit==='stink'?'Задохнулся в облаке Вонючки.':'Жизни кончились. Баревич забрал пропуск.');
  }
  return ev;
}
return {maxLives,rooms,width,height,dirs,init,open,legal,actors,speed,beats,risk,path,stars,willStartCountdown,command,redirect,step,blocked,smells};
})();
if(typeof module!=='undefined')module.exports=Maze;
