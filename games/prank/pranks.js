'use strict';
const Pranks=(()=>{
  // Один такт — один шаг работы бармена. Ожидание не расходует попытки.
  const quirks=['peanut','tray','combo','bell','bell','mug','peanut'];
  // Порядок задаёт клавиши 1–7. Отдельно задаём место руки и остановку для уборки.
  const items={
    mug:     {spot:-4,ticks:3,gain:10,clean:-2},
    peanut:  {spot:0,ticks:2,gain:16},
    bell:    {spot:4,ticks:5,gain:[19,22,25,20]},
    napkin:  {spot:-4,ticks:3,gain:11},
    ice:     {spot:-1,ticks:3,gain:9,clean:0},
    crackers:{spot:1,ticks:4,gain:14,clean:3},
    coaster: {spot:4,ticks:5,gain:21}
  };
  const actions=Object.keys(items);
  const supplies={mug:2,peanut:3,bell:4,napkin:2,ice:1,crackers:1,coaster:1};
  const repeatPenalty=5;
  function repeatCost(s,id){
    return s.caughtItem===id?Math.min(repeatPenalty,100-s.cringe):0
  }
  const throws=['peanut','napkin','coaster'];
  function hit(s){return s.reaction==='hit'&&s.steps===3}
  function bellStage(s){
    // Без арахиса до дальнего звонка герой тянется рукой.
    return !s.stock.peanut&&(s.bell===1||s.bell===2)?0:s.bell%4
  }
  // Нажатие — шаг 0. Кружку держим до конца. Остальные предметы отпускаем раньше.
  function lastRiskStep(s,id){
    if(id==='mug')return items[id].ticks;
    if(id==='coaster'||id==='bell'&&[1,2].includes(bellStage(s)))return 3;
    return items[id].ticks-1
  }
  function inFlight(s){
    return !!s.active&&s.active.step>lastRiskStep(s,s.active.id)
  }
  const spill=items.mug.clean;
  function working(s){return s.look==='pour'||s.look==='polish'}
  function glancing(s){return working(s)&&(s.peekIn===0||s.peekIn===-1)}
  function watching(s){return s.look==='front'||glancing(s)}
  // Два шага на взгляд. Планируем его заранее, чтобы прогноз всегда видел поворот.
  function work(s,job,random){
    s.look=job;s.stop=null;s.reaction=null;
    const delay=3+Math.floor(random()*4);
    s.peekIn=job==='polish'&&random()<.25?null:delay;
    s.steps=delay+5+Math.floor(random()*2)
  }
  function pose(s){
    // При поимке сначала показываем взгляд, затем жест рукой.
    if(s.reaction==='caught'&&s.steps===4&&s.caughtPose)return s.caughtPose;
    if(glancing(s))return s.look==='pour'?'shoulder':'eyes';
    return s.look
  }
  function walking(s){return !s.wiping&&(s.look==='left'||s.look==='right')}
  function position(s,fraction=0){
    return walking(s)?s.x+(s.look==='right'?fraction:-fraction):s.x
  }
  function sees(s,id){
    const distance=items[id].spot-s.x;
    if(watching(s))return Math.abs(distance)<=4;
    if(s.wiping)return Math.abs(items[id].spot-items[s.mess].spot)<=1;
    if(!walking(s))return false;
    const ahead=distance*(s.look==='right'?1:-1);
    return ahead>=0&&ahead<=2
  }
  function inspect(s,steps,random,reaction=null){
    s.caughtPose=reaction==='caught'&&glancing(s)?pose(s):null;
    s.look='front';s.steps=steps;s.reaction=reaction;s.wiping=false;s.stop=null;
    // Заранее выбираем маршрут, чтобы предупредить о приближении.
    if(s.x===0)s.dest=random()<.5?items.mug.spot:items.bell.spot;
    else s.dest=random()<.35?0:(s.x<0?items.bell.spot:items.mug.spot);
    const job=random();
    s.after=reaction==='hit'&&job<.42?'glassHere':job<.23?'pour':job<.43?'polish':job<.52?'away':'front'
  }
  function clean(s,random){
    s.look='left';s.wiping=true;s.stop=null;s.reaction=null;
    s.steps=6+Math.floor(random()*4)
  }
  function walk(s,to,stop){
    s.look=to<s.x?'left':'right';s.steps=Math.abs(to-s.x);
    s.dest=to;s.stop=stop;s.wiping=false;s.reaction=null
  }
  function start(hero,rival,random=Math.random){
    if(!Number.isInteger(hero)||!quirks[hero])throw new RangeError('Выбери героя');
    if(rival!==undefined&&(!Number.isInteger(rival)||!quirks[rival]))throw new RangeError('Выбери соперника');
    const s={hero,rival,turn:0,limit:hero===0?16:14,rage:0,cringe:0,score:0,
      ring:0,mess:'mug',bell:0,last:null,caught:0,end:null,active:null,x:0,
      stock:{...supplies},wiping:false};
    work(s,'pour',random);
    return s
  }
  function restore(saved){
    const stock=saved.stock||{...supplies,bell:Math.max(0,supplies.bell-(saved.bell||0))};
    if(saved.x!==undefined){
      const s={mess:'mug',...saved,stock};
      if(working(s)&&s.peekIn===undefined)s.peekIn=s.steps>=6?s.steps-3:null;
      return s
    }
    const s={...start(saved.hero,saved.rival),...saved,stock,ring:saved.ring?1:0,
      last:saved.last==='head'?'peanut':saved.last};
    if(s.wiping){s.x=spill;s.look='left'}
    else if(watching(s))inspect(s,s.steps,Math.random,s.reaction);
    else if(walking(s))walk(s,s.look==='left'?-4:4,'front');
    return s
  }
  function advance(s,random){
    if(walking(s))s.x=position(s,1);
    // 0 и −1 — два шага взгляда. Затем бармен снова смотрит на стакан.
    if(working(s)&&s.peekIn!=null)s.peekIn=s.peekIn===-1?null:s.peekIn-1;
    if(--s.steps===0){
      if(s.look==='front'&&s.after==='glassHere')work(s,'polish',random);
      else if(s.look==='front')walk(s,s.dest,s.after);
      else if(s.stop==='wipe')clean(s,random);
      else if(s.stop==='pour'||s.stop==='polish')work(s,s.stop,random);
      else if(s.stop==='away'){
        s.look='away';s.stop=null;s.steps=4+Math.floor(random()*3)
      }else inspect(s,(s.x===0?2:3)+Math.floor(random()*2),random)
    }
    if(s.wiping&&s.steps<=3)s.ring=0
  }
  function warning(s){
    if(working(s)&&s.peekIn>0&&s.peekIn<=2)return true;
    return !watching(s)&&s.steps<=2&&(!walking(s)||s.stop==='front')
  }
  function risk(s,id,steps=2){
    // До нажатия даём запас на реакцию. После нажатия прогноз ограничен движением руки.
    const remaining=s.active?.id===id?lastRiskStep(s,id)-s.active.step:steps;
    if(remaining<0)return 'clear';
    if(sees(s,id))return 'seen';
    // Следующие два шага уже известны. Прогноз не меняет партию и не тратит случайные числа.
    const next={...s};
    for(let i=1;i<=steps&&i<=remaining;i++){
      advance(next,()=>0);
      if(sees(next,id))return 'soon'
    }
    return 'clear'
  }
  function value(s,id){
    const stage=bellStage(s);
    const combo=s.wiping&&id==='bell';
    const quirk=quirks[s.rival];
    const bonus=quirk===id||combo&&quirk==='combo'||id==='bell'&&stage===2&&quirk==='tray';
    const base=id==='bell'?items.bell.gain[stage]:items[id].gain;
    return (s.last===id?4:base)+(combo?6:0)+(bonus?3:0)+(s.hero===3&&throws.includes(id)?5:0)
  }
  function resolve(s,kind,random){
    const a=s.active;
    s.active=null;
    const result={kind,id:a.id,stage:bellStage(s)};
    if(kind==='caught'){
      s.caught++;
      s.caughtItem=a.id;
      result.penalty=Math.min(100-s.cringe,s.hero===1&&s.caught===1?17:34);
      s.cringe+=result.penalty;
      inspect(s,4,random,'caught')
    }else if(kind==='success'){
      result.gain=Math.min(100-s.rage,a.gain);
      result.combo=a.combo;
      s.rage+=result.gain;s.score+=Math.round(result.gain*10*(s.hero===2?1.25:1));
      s.last=a.id;
      s.stock[a.id]--;
      const stop=items[a.id].clean;
      if(stop!==undefined){
        s.mess=a.id;
        s.ring=1;
        if(s.x===stop)clean(s,random);
        else walk(s,stop,'wipe')
      }else{
        if(a.id==='bell')s.bell++;
        inspect(s,3,random,throws.includes(a.id)?'hit':null)
      }
    }
    if(kind==='caught'||kind==='success'&&items[a.id].clean===undefined)s.ring=0;
    if(s.rage===100){
      s.end='won';
      s.score+=50*(s.limit-s.turn)+100*(s.caught===0)
    }else if(s.cringe===100)s.end='caught';
    else if(s.turn>=s.limit||!actions.some(id=>s.stock[id]))s.end='closed';
    return result
  }
  function begin(s,id,random=Math.random){
    if(s.end||s.active||!actions.includes(id)||!s.stock[id])return;
    s.turn++;
    // Только следующая попытка. Ожидание и нажатие на пустой предмет её не расходуют.
    const cost=repeatCost(s,id);
    s.caughtItem=null;
    s.suspicion=cost?{cost,steps:3}:null;
    s.cringe+=cost;
    if(s.cringe===100){
      s.end='caught';
      return {kind:'repeat',id}
    }
    s.active={id,step:0,total:items[id].ticks,gain:value(s,id),combo:s.wiping&&id==='bell'};
    if(sees(s,id))return resolve(s,'caught',random);
    return {kind:'start',id}
  }
  function hide(s){
    if(s.active&&!s.end&&!inFlight(s))return resolve(s,'hide')
  }
  function step(s,random=Math.random){
    if(s.end)return;
    if(s.suspicion&&!--s.suspicion.steps)s.suspicion=null;
    advance(s,random);
    if(!s.active)return;
    const id=s.active.id;
    s.active.step++;
    const last=lastRiskStep(s,id);
    if(s.active.step<=last&&sees(s,id))return resolve(s,'caught',random);
    if(s.active.step>=s.active.total)return resolve(s,'success',random);
    // Вблизи шум слышнее. Перед внеплановым поворотом остаются два шага.
    if(s.active.step+2<=last&&!watching(s)&&s.steps>2&&s.stop!=='wipe'&&Math.abs(items[id].spot-s.x)<=4&&
        random()<(s.rage>=60?.105:.065)){
      if(working(s))s.peekIn=Math.min(2,s.peekIn??2);
      else{
        s.steps=2;
        if(walking(s))s.stop='front'
      }
    }
  }
  return {items,quirks,actions,repeatCost,lastRiskStep,inFlight,hit,bellStage,pose,glancing,start,restore,watching,walking,position,spill,sees,risk,warning,value,begin,hide,step}
})();
if(typeof module!=='undefined')module.exports=Pranks;
