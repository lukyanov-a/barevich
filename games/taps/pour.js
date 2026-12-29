'use strict';
// Один такт двигает все краны. Повторный выбор отправляет бутылку досрочно.
const Pour=(()=>{
  const maxLives=3,tickMs=40, grip=3, flight=15;
  // До пола от верхней стойки дальше. После удара осколки видны ещё полсекунды.
  const impact=id=>id<2?17:11;
  const spillDuration=id=>impact(id)+13;
  function gap(s){
    const rank=Math.min(12,Math.floor(s.served/6));
    return (s.hard?34:43)-Math.round(rank*(s.hard?1.75:2));
  }
  function random(s){
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    return s.seed/4294967296;
  }
  // Номера общих героев совпадают с профилем. За ними идут Лена, Герман и Толя.
  function start(hard=false,seed=Math.floor(Math.random()*4294967296),hero=0){
    const guests=[1,2,4,5,3,6,0].filter(i=>i!==hero);
    const s={hard,seed,hero,guests,turn:0,station:-1,squat:false,since:0,grip,moves:[],lives:maxLives,served:0,streak:0,longest:0,
      score:0,perfect:0,precise:0,underfilled:0,empty:0,spills:0,next:0,previous:-1,lastDue:0,count:0,over:false,
      taps:Array.from({length:4},(_,i)=>({id:i,phase:'idle',last:-1,guest:guests[i],at:0}))};
    fill(s);
    return s;
  }
  function fill(s){
    const open=s.taps.filter(p=>p.phase==='idle'&&p.id!==s.previous);
    const busy=s.taps.filter(p=>p.phase==='pour').length;
    if(!open.length||busy>=(s.hard?4:3))return;
    const g=gap(s);
    // Каждый кран получает заказы, но не по кругу.
    const oldest=open.reduce((a,b)=>a.last<=b.last?a:b);
    const p=s.count-oldest.last>=6?oldest:open[Math.floor(random(s)*open.length)];
    const base=Math.round(g*(s.hard?3.12:2.26));
    const duration=Math.round(base*(.88+.20*random(s)));
    const ready=Math.max(s.lastDue+Math.round(.76*g),s.turn+duration);
    p.phase='pour';p.at=s.turn;p.ready=ready;
    p.until=ready+(s.hero===1?2:0)+Math.round(s.hard?6+g*.32:4+g*.42);
    p.last=++s.count;s.lastDue=ready;s.previous=p.id;
    s.next=s.turn+Math.round(g*(.87+.28*random(s)));
    // Короткая передышка раз в восемь подач меняет порядок кранов.
    if(s.count%8===0)s.next+=Math.round(g*1.15);
  }
  function select(s,id,roll=Math.random){
    if(s.over||!Number.isInteger(id)||id<0||id>3||id===s.station)return false;
    // Два нажатия нужны для диагонали стрелками. Учитываем только серию смен позиции.
    s.moves=s.moves.filter(t=>s.turn-t<=12);
    s.moves.push(s.turn);
    s.grip=s.moves.length>=3?7:s.hero===3?2:grip;
    // Выбираем позу один раз при переходе. Порядок заказов от неё не зависит.
    s.squat=id>=2&&roll()<.5;
    s.station=id;s.since=s.turn;return true;
  }
  function multiplier(streak){return 1+Math.min(2,Math.floor(streak/5))}
  // select задаёт позицию. Только отдельное нажатие считается повторным выбором.
  function choose(s,id){
    if(select(s,id))return {type:'move',id};
    const p=s.taps[id];
    if(s.over||id!==s.station||!p)return null;
    if(p.phase==='idle'||(p.phase==='pour'&&s.turn<p.ready))return serve(s,p);
    return null;
  }
  function serve(s,p){
    // У свободного крана срок готовности может остаться от прошлой бутылки.
    p.level=p.phase==='idle'?0:Math.min(1,(s.turn-p.at)/(p.ready-p.at));
    p.phase='serve';p.at=s.turn;
    if(p.level===0){
      p.points=0;
      s.empty++;s.precise=0;
      return {type:'serve',id:p.id,perfect:false,heal:false,points:0,level:0};
    }
    const perfect=s.turn===p.ready;
    s.moves=[];
    s.served++;
    if(p.level<1)s.underfilled++;
    else s.streak++;
    s.longest=Math.max(s.longest,s.streak);
    if(perfect)s.perfect++;
    s.precise=perfect?s.precise+1:0;
    const base=perfect?(s.hero===2?115:100):Math.max(1,Math.floor(60*p.level));
    p.points=base*multiplier(s.streak);
    s.score+=p.points;
    const heal=p.level===1&&s.streak%12===0&&s.lives<maxLives;
    if(heal)s.lives++;
    return {type:'serve',id:p.id,perfect,heal,points:p.points,level:p.level};
  }
  function tick(s){
    if(s.over)return [];
    s.turn++;
    const events=[];
    for(const p of s.taps){
      if(p.phase==='serve'||p.phase==='spill'){
        const duration=p.phase==='serve'?flight:spillDuration(p.id);
        if(s.turn-p.at>=duration){
          const options=s.guests.filter(n=>!s.taps.some(t=>t.guest===n));
          p.guest=options[Math.floor(random(s)*options.length)];p.phase='idle';p.at=s.turn;
        }
      }else if(p.phase==='pour'){
        // Можно встать у крана в последний такт. До подачи нужно остаться рядом.
        const inPlace=s.station===p.id&&s.since<p.until;
        const steady=inPlace&&s.turn-s.since>=s.grip;
        if(s.turn>=p.ready&&steady){
          events.push(serve(s,p));
        }else if(s.turn>=p.until&&!inPlace){
          p.phase='spill';p.at=s.turn;
          s.streak=0;s.precise=0;s.spills++;s.lives--;
          events.push({type:'spill',id:p.id});
          if(!s.lives){s.over=true;break}
        }else if(s.turn===p.ready)events.push({type:'full',id:p.id});
      }
    }
    if(!s.over&&s.turn>=s.next)fill(s);
    return events;
  }
  return {maxLives,start,tick,select,choose,gap,multiplier,tickMs,flight,grip,impact,spillDuration};
})();
if(typeof module!=='undefined')module.exports=Pour;
