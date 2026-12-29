'use strict';
// Кран выдаёт микропорции через равные интервалы только во время удержания.
// Пауза между наливами не тратит ход и не меняет объём.
const Draft=(()=>{
  const tickMs=20,refillLimit=2;
  // Индексы совпадают с каталогом Club и сохранёнными отметками Hoppd.
  const beers=[
    {name:'Лагер',glass:'Кружка',foam:.12,color:'#ffb511',head:'#fff6d5',hint:'Ровная струя и лёгкая пена'},
    {name:'IPA',glass:'Тюльпан',foam:.23,rate:1.08,color:'#ee7312',head:'#ffe5ac',hint:'Сильный напор, много пены'},
    {name:'Стаут',glass:'Пинта',foam:.18,keep:.66,color:'#492016',head:'#eac18a',hint:'Плотная пена долго держится'},
    {name:'Пшеничное',glass:'Вайцен',foam:.30,color:'#ffcd51',head:'#fff9e4',hint:'Пышная шапка. Доливай по чуть-чуть'},
    {name:'Кисляк',glass:'Снифтер',foam:.20,pulse:.23,color:'#df234c',head:'#ffdae1',hint:'Напор пульсирует'},
    {name:'Пилснер',glass:'Флейта',foam:.08,rate:1.14,color:'#ffdf52',head:'#fffbe5',hint:'Быстрая струя, мало пены'},
    {name:'Трипель',glass:'Кубок',foam:.27,keep:.6,rate:.94,color:'#e69516',head:'#fff0c1',hint:'Много стойкой пены. Закрой кран раньше'},
    {name:'Портер',glass:'Танкард',foam:.15,rate:.82,color:'#812f1c',head:'#ffd19b',hint:'Медленная струя, тонкая шапка'}
  ];
  const heroes=[
    {name:'Вова',hint:'После отпускания остаётся только треть пены.'},
    {name:'Динарыч',hint:'На пятую часть меньше пены. Поток чуть медленнее.'},
    {name:'Серёжа',hint:'Мощный поток. Быстрее заполняет кружку и сильнее пенится.'},
    {name:'Виталя',hint:'При повторном нажатии начинает с тонкой струи почти без пены.'},
    ...['Лена','Герман','Толя'].map(name=>({name,hint:'Обычная струя и пена'}))
  ];
  const menu=[[0,60],[1,72],[5,50],[3,80],[4,69],[2,87],[7,87],[6,84]];
  const flight=[[5,84],[2,88],[3,88],[6,88],[4,91]];
  const maxLives=extra=>extra?2:3;
  function start(hero=0,extra=false){
    const s={hero,extra,goal:extra?250:500,index:-1,score:0,combo:0,perfect:0,lives:maxLives(extra),orders:extra?flight:menu};
    next(s);return s;
  }
  function next(s){
    if(s.index>=0&&(!s.result||s.over))return;
    const [beer,target]=s.orders[++s.index];
    Object.assign(s,{beer,target,liquid:0,foam:0,pulls:0,ticks:0,flow:0,open:false,result:null,
      critic:s.index===s.orders.length-1,over:false});
  }
  function refillsLeft(s){
    return refillLimit-Math.max(0,s.pulls-1);
  }
  function begin(s){
    if(s.result||s.open||!refillsLeft(s))return false;
    s.open=true;s.pulls++;s.ticks=0;
    return true;
  }
  function pump(s,count){
    if(!s.open||!Number.isInteger(count)||count<=0)return;
    const fine=s.hero===3&&s.pulls>1;
    const beer=beers[s.beer];
    const speed=([1,.92,1.18,1][s.hero]??1)*(s.extra?1.2:1)*(beer.rate??1);
    while(count-->0&&s.open){
      const ramp=Math.min(1,++s.ticks/(fine?40:19));
      const pressure=(fine ? .14 : .38)+(fine ? .86 : .62)*ramp;
      const surge=beer.pulse?1+beer.pulse*Math.sin(s.ticks*.14):1;
      s.flow=pressure*speed*surge;
      const pour=.51*s.flow;
      s.liquid+=pour;
      s.foam+=pour*beer.foam*pressure*([1,.8,1.12,1][s.hero]??1)*(fine?ramp:1);
      if(s.liquid+s.foam>100){
        s.open=false;s.flow=0;score(s,true);
      }
    }
  }
  function settled(s){
    return s.foam*(s.hero===0?1/3:(beers[s.beer].keep??.5));
  }
  function finalLevel(s){
    return Math.round(s.liquid+(s.open&&s.ticks?settled(s):s.foam));
  }
  function release(s){
    if(!s.open)return false;
    if(s.ticks)s.foam=settled(s);
    else s.pulls--;
    s.open=false;s.flow=0;
    if(!refillsLeft(s))serve(s);
    return true;
  }
  function serve(s){
    if(s.open||s.result||!s.liquid)return false;
    score(s,false);return true;
  }
  function score(s,spill){
    const level=finalLevel(s),delta=level-s.target;
    const error=spill?Infinity:Math.abs(delta);
    const rank=error<=2?3:error<=8?2:error<=15?1:0;
    s.combo=rank===3?s.combo+1:0;
    if(rank===3)s.perfect++;
    const points=rank===3?Math.min(300,50+50*s.combo):[0,25,60][rank];
    s.score+=points;
    if(!rank)s.lives--;
    const reaction=spill?'spill':rank===3?'perfect':delta<0?'under':'over';
    s.result={spill,rank,level,delta,points,reaction};
    s.over=!s.lives||s.critic;
    s.won=s.over&&s.lives>0&&s.score>=s.goal;
  }
  return {maxLives,beers,heroes,tickMs,refillLimit,refillsLeft,start,next,begin,pump,release,serve,finalLevel};
})();
if(typeof module!=='undefined')module.exports=Draft;
