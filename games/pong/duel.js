'use strict';

const Pong=(()=>{
  // Координаты в шагах между центрами стаканов. Дальний ряд — 2.
  const rack=[{x:0,z:0},{x:-.5,z:1},{x:.5,z:1},{x:-1,z:2},{x:0,z:2},{x:1,z:2}];
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  // Ширина половины столешницы в шагах между стаканами.
  const edge=320/84;
  const aim=(x,z)=>({x:clamp(x,-edge,edge),z:clamp(z,-1.5,3.3)});
  const radius=.37;
  // У соперников четыре стиля игры. Точность дана в процентах.
  const cast=(typeof module==='undefined'?Club:require('../../shared/club.js')).coaster;
  const styles=[
    {base:36,level:'Легко',rule:'Всегда бросает с одной точностью'},
    {base:50,boost:62,level:'Эксперт',rule:'на двух последних стаканах',active:s=>s.hits[1]>=4},
    {base:39,boost:48,level:'Средне',rule:'после попадания',active:s=>s.lastReply===true},
    {base:45,boost:55,level:'Сложно',rule:'после промаха',active:s=>s.lastReply===false}
  ];
  const rivals=cast.style.map(i=>styles[i]);
  function accuracy(s){
    const r=rivals[s.rival];
    return r.active?.(s)?r.boost:r.base
  }
  function start(hero,rival=hero===1?0:1){
    if(!Number.isInteger(hero)||!cast.names[hero])throw new RangeError('Выбери героя');
    if(!Number.isInteger(rival)||!rivals[rival]||hero===rival)throw new RangeError('Выбери другого соперника');
    return {hero,rival,racks:[rack.map(()=>true),rack.map(()=>true)],hits:[0,0],turn:0,
      score:0,streak:0,best:0,pending:null,end:null};
  }
  function target(s,side,point){
    const tolerance=side===0&&s.hero===1 ? .38 : radius;
    return rack.findIndex(({x,z},i)=>s.racks[1-side][i]&&Math.hypot(x-point.x,z-point.z)<=tolerance)
  }
  function launch(s,point,release){
    if(s.end||s.pending)return;
    s.turn++;
    s.pending={side:0,point:aim(point.x,point.z),release}
  }
  function reply(s,random){
    const left=rack.filter((_,i)=>s.racks[0][i]);
    const cup=left[Math.floor(random()*left.length)];
    const angle=random()*2*Math.PI;
    // Равномерная ошибка по площади круга. Доля площади стакана равна точности.
    const spread=radius*Math.sqrt(random()*100/accuracy(s));
    return {side:1,point:{x:cup.x+spread*Math.cos(angle),z:cup.z+spread*Math.sin(angle)}}
  }
  function land(s,random=Math.random){
    if(!s.pending)return;
    const {side,point}=s.pending,index=target(s,side,point);
    if(side)s.lastReply=index>=0;
    if(index>=0){
      s.racks[1-side][index]=false;
      s.hits[side]++;
      if(!side){
        s.best=Math.max(s.best,++s.streak);
        const points=100+20*(s.streak-1);
        s.score+=s.hero===2?Math.round(points*1.15):points;
        if(s.hero===0&&s.streak===1)s.score+=25;
        if(s.hero===3)s.savedStreak=false
      }
      if(s.hits[side]===rack.length)s.end=side?'lost':'won'
    }else if(!side){
      if(s.hero===3&&s.streak&&!s.savedStreak)s.savedStreak=true;
      else s.streak=0
    }
    s.pending=!s.end&&!side?reply(s,random):null;
    return index
  }
  return {rack,rivals,accuracy,aim,start,target,launch,land}
})();
if(typeof module!=='undefined')module.exports=Pong;
