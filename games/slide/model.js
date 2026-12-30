'use strict';

const Slide=(()=>{
  const club=typeof module==='undefined'?Club:require('../../shared/club.js');
  const names=[...club.heroes,'Гостья','Гостья в фиолетовом','Байкер'];
  const beers=['Портер','Имперский стаут','Американский IPA','Пилснер','Пшеничное','Кёльш','Медовое','Малиновый саур','Фландрский красный','Раухбир'];
  // Поправка к усилию для каждого стакана в порядке списка сортов.
  const resistance=[6,8,-2,-7,-4,-6,5,-8.5,1,8.5];
  const seats=[22,41,60,79], edge=90, goal=8, stock=6;
  const cleanBonus=s=>s.end==='won'&&s.broken===0?3:0;
  const grace=40,settled=150;
  const fine=150,waitFine=100,patience=3;
  const calmAfter=2,restAfter=3;
  const angerAfterBreak=s=>Math.min(3,s.waiterAnger+1);
  // Координаты на фоне 1672 × 941. У каждого места есть бирдекель и свой стакан.
  const places=[[161,726,425,493],[407,559,314,645],[585,466,246,778],[713,407,195,878]];
  const end={x:952,y:359,h:87},home={x:330,y:912,h:332};
  const handRange=330,leftEdge=145;
  const handCenter=target=>target?mark(target).x:home.x;
  // Первые два шага влево сохраняют точность у заказа. За два следующих
  // рука доходит до края перед первым гостем с любого места.
  function handAt(side,target){
    const center=handCenter(target),mid=center-handRange/2;
    const x=side>=-.5?center+side*handRange:leftEdge+(side+1)*2*(mid-leftEdge);
    return {...home,x}
  }
  function handSide(x,target){
    const center=handCenter(target),mid=center-handRange/2;
    const side=x>=mid?(x-center)/handRange:(x-leftEdge)/(2*(mid-leftEdge))-1;
    return Math.max(-1,Math.min(1,side))
  }
  function mark(i,count=0){
    const [,y,h,x]=places[i];
    // По мере накопления посуды гость перехватывает подачу чуть правее.
    const shift=count>=3 ? .41 : count*.13;
    return {x:x+h*shift,y:y-12,h:h*.52}
  }
  function drinkAt(i){
    const [x,y,h]=places[i];
    return {x:x+.37*h,y:y+8,h:h*.38}
  }
  // Между заказами минимум два глотка. За 13 подач на одном месте
  // успевают допить до четырёх стаканов. Все донышки в левой половине.
  // Третье число задаёт сдвиг у дальнего, самого узкого места.
  const slots=[[.16,.13],[.70,-.035,.75],[.69,.095,.765],[.50,.125]];
  function emptyAt(i,slot){
    const [x,y,h]=places[i], [dx,dy,far=dx]=slots[slot];
    const offset=i===3?far:dx;
    return {x:x+h*offset,y:y+h*dy,h:h*.30}
  }
  function cleanRow(){return seats.map(()=>[])}
  function wakeWaiter(s){
    s.waiterAway=0;
    s.waiterIdle=0;
    s.waiterPose=null
  }
  function collect(s){
    if(s.pending||s.end||!s.empties.some(row=>row.length))return;
    const rows=s.empties;
    wakeWaiter(s);
    s.empties=cleanRow();
    return rows
  }
  function between(a,b,t){
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,h:a.h+(b.h-a.h)*t}
  }
  const pick=(list,rng)=>list[Math.floor(rng()*list.length)];
  // В руке всегда один сорт. Остальные заказы ждут своей очереди.
  function orders(s,rng){
    const free=seats.map((_,i)=>i).filter(i=>!s.guests[i].sips);
    s.queue=s.queue.filter(i=>i!==s.target&&free.includes(i));
    if(!free.includes(s.target))s.target=s.queue.shift()??pick(free,rng);
    const available=free.filter(i=>i!==s.target&&!s.queue.includes(i));
    const extra=Math.min(goal-s.served-1,rng()<.35?2:1);
    while(available.length&&s.queue.length<extra){
      s.queue.push(available.splice(Math.floor(rng()*available.length),1)[0])
    }
  }
  function select(s,i){
    if(s.pending||s.end||!s.queue.includes(i))return false;
    s.queue.splice(s.queue.indexOf(i),1);
    s.queue.unshift(s.target);
    s.target=i;
    return true
  }
  function guest(s,rng,departed=[]){
    const pool=names.map((_,i)=>i).filter(i=>i!==s.hero&&!s.guests.some(g=>g.id===i)&&
      (s.away[i]??-1)<s.turn&&!departed.some(g=>g.id===i));
    return {id:pick(pool,rng),left:1+Math.floor(rng()*3),sips:0,hits:0,waited:0}
  }
  function start(hero,rng=Math.random){
    const s={hero,guests:[],empties:cleanRow(),target:pick(seats.map((_,i)=>i),rng),turn:0,served:0,misses:0,
      score:0,streak:0,perfect:0,broken:0,waiterAnger:0,visits:0,offended:0,fines:0,
      waiterIdle:0,waiterPose:null,waiterAway:0,queue:[],unserved:0,away:{},pending:null,end:null};
    while(s.guests.length<seats.length)s.guests.push(guest(s,rng));
    orders(s,rng);
    return s
  }
  function resume(profile,rng=Math.random){
    const saved=club.resume(profile,'slide');
    if(!saved)return start(profile.hero,rng);
    const s={offended:0,fines:0,unserved:0,waiterAnger:0,waiterIdle:0,waiterPose:null,waiterAway:0,
      ...saved,away:{...saved.away},queue:[...(saved.queue??[])],
      guests:saved.guests.map(g=>({hits:0,waited:0,...g})),
      empties:saved.empties?.map(row=>[...row])??cleanRow()};
    // При смене героя из сборника меняется только его место за стойкой.
    const seat=s.guests.find(g=>g.id===s.hero);
    if(seat)seat.id=profile.slide.hero;
    if(!saved.queue)orders(s,rng);
    // В старом сохранении подача пьющему гостю ещё могла уйти без удара.
    if(s.pending?.kind==='busy'){
      const {force,origin}=s.pending;
      s.pending=null;
      launch(s,force,origin?handSide(origin.x,s.target):0)
    }
    return s
  }
  // Длина хода в долях высоты поля. Скорость берём за последние 110 мс
  // с интерполяцией границы, чтобы частота событий не меняла результат.
  function stroke(samples,y,time){
    if(!samples.length||y>samples[0].y)samples.length=0;
    // На отпускании координата часто повторяется. Сохраняем скорость
    // последнего движения, затем плавно оставляем только вклад длины.
    const last=samples.at(-1);
    if(!last||Math.abs(last.y-y)>.000001)samples.push({y,time});
    else y=last.y;
    const moved=samples.at(-1).time;
    const t=Math.max(0,Math.min(1,(time-moved-grace)/(settled-grace)));
    const retained=1-t*t*(3-2*t);
    const travel=samples[0].y-y;
    if(travel<.035)return 0;
    const cut=moved-110;
    let i=samples.length-1;
    while(i>0&&samples[i].time>cut)i--;
    const a=samples[i],b=samples[i+1];
    if(i>1)samples.splice(1,i-1);
    const from=a.time<cut?a.y+(b.y-a.y)*(cut-a.time)/(b.time-a.time):a.y;
    const velocity=Math.max(0,from-y)*1000/Math.max(55,Math.min(110,moved-a.time));
    return Math.min(100,travel*125+velocity*18*retained)
  }
  // Все места и край сдвигаются вместе для стакана в руке.
  function effort(s){
    return resistance[s.guests[s.target].id]+(100-club.slideStats[s.hero].power)*.25
  }
  const edgeForce=s=>edge+effort(s);
  // Сила меняет дальность, точность — допуск у первых мест,
  // контроль — у дальних. Результат броска не зависит от случайности.
  function band(s,i=s.target){
    const {accuracy,control}=club.slideStats[s.hero];
    const t=i/3;
    const radius=6.9+((1-t)*accuracy+t*control-100)*.085+(s.served<2?1.5:0);
    return {center:seats[i]+effort(s),radius}
  }
  const distances=[0,...seats,edge];
  function stop({distance,seat},rows,start=home){
    if(distance>=edge)return end;
    const position=i=>i<0?start:i===seats.length?end:mark(i,rows?.[i].length);
    if(seat>=0)return position(seat);
    const n=distances.findIndex(d=>d>=distance);
    return between(position(n-2),position(n-1),(distance-distances[n-1])/(distances[n]-distances[n-1]))
  }
  // Ищем первое касание на всём пути. Учитываем перспективу стойки
  // и уменьшение радиуса движущегося стакана вдали от бармена.
  function contact(from,to,glass){
    const dx=to.x-from.x,dy=(to.y-from.y)/.39;
    const x=from.x-glass.x,y=(from.y-glass.y)/.39;
    const r=(from.h+glass.h)*.3,dr=(to.h-from.h)*.3;
    // |(x,y) + t (dx,dy)|² = (r + t dr)²
    const a=dx*dx+dy*dy-dr*dr,b=x*dx+y*dy-r*dr,c=x*x+y*y-r*r;
    const disc=b*b-a*c;
    if(disc<0||b>=0)return Infinity;
    const t=c/(Math.sqrt(disc)-b);
    return t<=1?t:Infinity
  }
  function aim(s,force,side=0){
    side=Math.max(-1,Math.min(1,side));
    const origin=handAt(side,s.target);
    const shift=effort(s);
    const distance=force<seats[0]+shift?force*seats[0]/(seats[0]+shift):force-shift;
    const seat=seats.findIndex((_,i)=>{
      const {center,radius}=band(s,i);
      return Math.abs(force-center)<=radius
    });
    // Недолёт остаётся на линии выбранного заказа. Сдвиг влево позволяет
    // направить стакан к посуде у ближних гостей.
    const start=handAt(0,s.target);
    const point=stop({distance,seat},null,start);
    const towardGuests=Math.min(1,Math.max(0,-side*2));
    const x=point.x+Math.max(0,start.x-point.x)*(1-towardGuests);
    const drift=(origin.x-start.x)*(point.h/home.h);
    // У пьющего гостя целимся в его бокал. Посуда по пути может принять удар раньше.
    const landing=s.guests[seat]?.sips?drinkAt(seat):{...point,x:Math.max(leftEdge,x+drift)};
    let first=Infinity,victim=-1,slot=-1;
    function check(i,glass,index){
      const t=contact(origin,landing,glass);
      if(t<first){first=t;victim=i;slot=index}
    }
    s.guests.forEach((g,i)=>{
      if(g.sips)check(i,drinkAt(i),-1);
      s.empties[i].forEach((_,j)=>check(i,emptyAt(i,j),j))
    });
    if(victim>=0){
      const leaves=s.guests[victim].hits>=1;
      return {kind:'collision',seat:victim,slot,force,distance,origin,landing:between(origin,landing,first),
        fraction:first,leaves,penalty:leaves?Math.min(fine,s.score):0}
    }
    const kind=distance>=edge?'break':seat===s.target?'hit':seat<0?'miss':'wrong';
    const short=distance<seats[s.target];
    const clutter=s.empties[s.target].length;
    const pad=mark(s.target,clutter);
    const perfect=kind==='hit'&&Math.abs(force-band(s).center)<=2.5&&Math.abs(landing.x-pad.x)<=pad.h*.16;
    const dodge=perfect&&clutter>0;
    const points=kind==='hit'?100-s.guests[seat].waited*25+Math.min(s.streak,5)*10+(perfect?40:0)+(dodge?30:0):0;
    return {force,distance,seat,kind,short,perfect,dodge,points,origin,landing}
  }
  function launch(s,force,side=0){
    if(s.pending||s.end||!Number.isFinite(force)||force<=0||!Number.isFinite(side))return;
    s.pending=aim(s,Math.min(100,force),side);
    const shot=s.pending;
    // Терпение расходует только выбранный заказ. Второй удар по тому же гостю
    // уже вызывает уход, повторно за ожидание не штрафуем.
    if(shot.kind!=='hit'&&s.guests[s.target].waited+1>=patience&&!(shot.leaves&&shot.seat===s.target)){
      shot.waitPenalty=Math.min(waitFine,s.score-(shot.penalty||0))
    }
    return shot
  }
  function settle(s,rng=Math.random){
    if(!s.pending)return;
    const canLeave=!s.waiterAway&&!s.waiterAnger;
    const {kind,seat,slot,points,perfect,leaves,penalty,waitPenalty}=s.pending;
    s.pending=null;
    s.turn++;
    const changes=[];
    function replace(i){
      changes.push({i,id:s.guests[i].id});
      s.queue=s.queue.filter(n=>n!==i);
      if(s.target===i)s.target=-1;
      s.guests[i]=guest(s,rng,changes);
      s.visits++
    }
    s.guests.forEach((g,i)=>{
      // Гость в месте удара не делает глоток.
      if(i===seat||!g.sips)return;
      g.sips--;
      if(g.sips)return;
      s.empties[i].push(g.id);
      g.left--;
      if(!g.left)replace(i)
    });
    if(kind==='hit'){
      s.guests[seat].waited=0;
      s.served++;s.score+=points;s.streak++;
      // Как в «Ночной смене», каждая пара удачных подач снимает одну ступень злости.
      if(s.waiterAnger&&s.streak%calmAfter===0)s.waiterAnger--;
      if(perfect)s.perfect++;
      s.guests[seat].sips=2+Math.floor(rng()*2);
      if(s.waiterAway)s.waiterAway--;
      else{
        s.waiterIdle++;
        if(s.waiterIdle>=restAfter&&!s.waiterAnger&&!s.waiterPose)
          s.waiterPose=pick(['seated','standing'],rng)
      }
      if(s.served===goal)s.end='won'
    }else{
      wakeWaiter(s);
      s.streak=0;s.misses++;
      s.guests[s.target].waited++;
      if(kind==='break'||kind==='collision'){
        s.broken++;
        s.waiterAnger=angerAfterBreak(s)
      }
      if(kind==='collision'){
        // Слот −1 обозначает недопитый бокал. Осколки не попадают в пустую посуду.
        if(slot===-1)s.guests[seat].sips=0;
        s.guests[seat].hits++;
        if(leaves){
          s.score-=penalty;s.fines+=penalty;s.offended++;
          replace(seat)
        }
      }
      if(waitPenalty!=null){
        s.score-=waitPenalty;s.fines+=waitPenalty;s.unserved++;
        s.away[s.guests[s.target].id]=s.turn+3;
        replace(s.target)
      }
      if(s.misses===stock)s.end='lost'
    }
    // Четыре места, максимум три глотка. Хотя бы один заказ всегда свободен.
    orders(s,rng);
    // Пусть официант успеет вернуться или показать новую позу до следующего ухода.
    if(!s.end&&canLeave&&!s.waiterAnger&&s.turn>=2&&s.waiterIdle!==restAfter&&rng()<.25){
      wakeWaiter(s);
      s.waiterAway=rng()<.5?1:2
    }
    return changes
  }
  return {names,beers,seats,edge,edgeForce,settled,cleanBonus,goal,stock,patience,angerAfterBreak,select,places,home,handAt,handSide,handRange,mark,drinkAt,emptyAt,collect,between,stop,
    start,resume,stroke,band,aim,launch,settle}
})();
if(typeof module!=='undefined')module.exports=Slide;
