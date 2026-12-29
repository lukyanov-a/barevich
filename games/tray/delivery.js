'use strict';

const Delivery=(()=>{
  const distance=20, target=70, hz=60, stride=72;
  const green=.23, danger=.56;
  const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
  const venues={
    room:{name:'Старый паб',left:['cue','crate'],right:['shirt','fan']},
    garden:{name:'Пивной сад',left:['pretzel','accordion'],right:['camera','flowers']},
    lodge:{name:'Горное шале',left:['ski','barrel'],right:['board','pack']},
    roof:{name:'Бар на крыше',left:['sax','dance'],right:['dj','shaker']}
  };
  const patterns={
    cue:'bump',crate:'heavy',shirt:'bump',fan:'rush',
    pretzel:'lean',accordion:'double',camera:'rush',flowers:'bump',
    ski:'rush',barrel:'heavy',board:'bump',pack:'lean',
    sax:'lean',dance:'double',dj:'rush',shaker:'bump'
  };
  const firstContact=42;
  // В старых сохранениях у гостя есть только сторона прохода.
  const kind=event=>event.guest||(event.push>0?'cue':'shirt');
  function shuffle(items,random){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function populate(route,random,venue){
    const left=shuffle([...venues[venue].left],random);
    const right=shuffle([...venues[venue].right],random);
    const gaps=shuffle([2,2,2,2,2,3,3],random);
    let at=2;
    // В каждой паре встречаем обе стороны. Через четыре встречи круг повторяется.
    for(let i=0;i<4;i++){
      const side=random()<.5?1:-1;
      for(const push of [side,-side]){
        const guest=(push>0?left:right)[i%2];
        Object.assign(route[at],{push,guest});
        at+=gaps.pop()??0;
      }
    }
  }
  function impulse(pattern,tick){
    if(pattern==='double')return tick===firstContact||tick===stride?5:0;
    if(pattern==='lean')return tick===firstContact?3:tick===stride?4:0;
    if(tick!==stride)return 0;
    if(pattern==='heavy')return 11;
    if(pattern==='rush')return 9;
    return 8;
  }
  function start(hero=0,levels=0,hop=0,random=Math.random,venue='room'){
    // Знак толчка задаёт направление движения подноса.
    const route=Array.from({length:distance},(_,i)=>({
      push:0, sway:(random()-.5)*.24+(i%2?.06:-.06)
    }));
    populate(route,random,venue);
    const drift=Math.min(1,levels/6)*hop/100;
    return {hero,venue,route,drift,hop,step:0,tick:0,roll:-.23,speed:0,fill:[100,100,100],left:100,
      clean:0,score:0,end:'',shield:hero===1,braced:0,spill:0};
  }
  function restore(saved){
    // Старые сохранения привязаны к целому шагу.
    return {venue:'room',tick:saved.step*stride,braced:0,spill:0,...saved};
  }
  function advance(s,dir){
    if(s.end)return;
    const event=s.route[s.step],push=s.shield?0:event.push;
    const phase=s.tick/stride, tick=s.tick%stride+1;
    const pattern=patterns[kind(event)];
    const sway=(event.sway*3+.51*Math.sin(phase*Math.PI))*(1+s.drift);
    const brace=push&&dir===-push;
    // Во время предупреждения встречная рука держит поднос у центра.
    // После контакта даём отпустить клавишу без рывка.
    const steady=brace||(s.braced===dir&&dir&&s.tick%stride<14);
    // Гость давит на край до конца шага. Встречная рука снимает давление.
    const pressure=pattern==='lean'&&tick>firstContact?push*1.5:0;
    const drive=steady?clamp(-4*s.roll,1.6):dir*1.52+sway+.43*s.roll+pressure;
    const correcting=steady||dir*s.roll<0;
    if(correcting&&s.speed*s.roll>0)s.speed=0;
    s.speed+=(drive-s.speed)*(.15-.05*s.drift);
    s.roll=clamp(s.roll+s.speed/hz,1);
    if(Math.abs(s.roll)===1)s.speed=0;

    // На шкале, в отрисовке подноса и при расчёте потерь один угол.
    const excess=Math.max(0,Math.abs(s.roll)-danger)/(1-danger);
    s.spill=correcting?0:excess;
    if(s.spill){
      for(let i=0;i<3;i++)s.fill[i]-=s.fill[i]*s.spill*(.21+.05*i)/hz;
      s.left=Math.floor((s.fill[0]+s.fill[1]+s.fill[2])/3);
    }
    s.tick++;
    const force=push&&!brace?impulse(pattern,tick):0;
    const hit=force?push:0;
    s.speed+=hit*force;
    let blocked=false;
    if(s.tick%stride===0){
      s.step++;
      if(Math.abs(s.roll)<=green)s.clean++;
      blocked=!!event.push&&s.shield;
      if(blocked)s.shield=false;
      s.braced=brace?dir:0;
    }
    s.end=s.left<target?'lost':s.step===distance?'won':'';
    s.score=Math.round((s.step*10+s.clean*20+(s.end==='won'?s.left*10:0))*(s.hero===2?1.25:1));
    return {hit,blocked};
  }
  return {start,restore,advance,kind,venues,patterns,firstContact,distance,target,green,danger,hz,stride};
})();
if(typeof module!=='undefined')module.exports=Delivery;
