'use strict';

function makePlayers(c){
  // Слева направо, сверху вниз. Центр основания рукоятки в каждом кадре.
  const stance=0,windup=1,reach=2,strike=3,cheer=4,miss=5;
  const grips=[
    [[440,290],[440,290],[471,290],[472,290],[440,290],[471,290]],
    [[53,358],[53,358],[47,361],[46,360],[53,358],[53,358]],
    [[418,294],[443,294],[475,294],[464,301],[440,301],[467,301]],
    [[428,294],[439,294],[471,294],[470,294],[437,294],[460,294]],
    [[419,291],[434,291],[468,291],[451,298],[436,298],[467,298]],
    [[433,289],[433,289],[465,289],[464,289],[433,289],[465,289]],
    [[433,295],[433,296],[466,296],[465,296],[433,296],[466,296]],
    [[432,293],[434,293],[468,293],[466,293],[434,293],[466,293]]
  ];
  const sheets={};
  function load(hero,rival,stage){
    const files={};
    for(const i of [hero,rival])if(i!==undefined){
      const name=Club.coaster.names[i];
      files[i]=reduced.matches?GameSprites.url('coaster/'+name):Characters.url(name+'/Дуэль')
    }
    return GameLoader.bundle(sheets,files,stage)
  }

  let winner,reaction;
  const age=[Infinity,Infinity];
  function reset(){
    winner=null;
    age.fill(Infinity);
  }
  function goal(i){
    winner=i;
    reaction=1200;
  }
  function relax(ms){
    if(winner==null)return false;
    reaction-=ms;
    if(reaction>0)return false;
    reset();
    return true;
  }
  function hit(i,serve=false){
    winner=null;
    age[i]=serve?-7:0;
  }
  function step(){
    age[0]++;age[1]++;
  }
  function pose(s,i,reduced){
    if(winner!=null)return winner===i?cheer:miss;
    if(!s.live)return s.owner===i?windup:stance;
    if(reduced)return stance;
    if(age[i]<0)return reach;
    if(age[i]<16)return strike;
    if(age[i]<30||!i&&s.lunge!=null)return reach;
    const b=s.ball;
    if((i?1:-1)*b.dx<=0)return stance;
    // Длительность замаха сохраняется при разгоне диска.
    const seconds=(Duel.contact[i]-b.x)/(b.dx*Duel.speed(s));
    if(seconds>.34||seconds<-.12)return stance;
    if(seconds>.18)return windup;
    return i&&seconds>.10?stance:reach;
  }

  // Борт и зрители закрывают ноги. Предплечье с рукояткой проходит поверх борта.
  const behind=new Path2D(
    'M0 0 V779 Q18 780 30 807 Q36 766 80 766 Q125 742 166 757 V650 L276 470 '+
    'Q295 442 338 442 H1320 Q1370 442 1386 470 L1516 650 Q1518 715 1462 727 '+
    'L1445 785 H1516 L1576 810 L1585 777 '+
    'L1547 767 Q1531 749 1542 730 L1572 708 Q1598 702 1605 727 L1624 758 L1672 743 V0 Z');
  // При отражении фигуры меняем порядок обхода контура. Иначе пересечение
  // масок руки и фона вырезает участок фигуры над столом.
  function arm(points){
    return [points,points.slice().reverse()].map(vertices=>new Path2D('M'+vertices.join(' L')+' Z'));
  }
  const arms=[
    arm([[180,0],[180,145],[236,162],[275,189],[305,213],[352,258],[392,322],[510,322],[510,0]]),
    arm([[5,0],[5,380],[92,380],[113,319],[161,271],[196,231],[224,190],[298,158],[298,0]])
  ];
  const lunges=[
    arm([[180,0],[180,160],[230,182],[278,201],[324,227],[392,322],[510,322],[510,0]]),
    arm([[5,0],[5,380],[92,380],[115,320],[165,275],[186,257],[230,220],[333,165],[333,0]])
  ];

  function swipe(i){
    const t=age[i]/16;
    c.save();
    c.translate(0,-46);
    c.scale(i?-1:1,1);
    c.globalAlpha=.9*(1-t);
    c.fillStyle=i?'#80efff':'#ffce55';
    for(let n=0;n<3;n++){
      const end=20+55*t-16*n,y=38+n*11;
      c.beginPath();c.moveTo(end-120*(1-t),y+9);
      c.quadraticCurveTo(end-30,y+12,end,y-8);
      c.quadraticCurveTo(end-26,y+5,end-120*(1-t),y+9);
      c.fill();
    }
    c.restore();
  }
  // Постоянный масштаб для каждого края стола с запасом на самый широкий выпад.
  const scales=[.81,.9];
  function draw(s,i,reduced,{x,y}){
    if(!sheets[i?s.rival:s.hero])return false;
    const hero=i?s.rival:s.hero,sheet=sheets[hero];
    // При изменении системной настройки продолжаем показывать готовые кадры.
    const short=sheet.width===sheet.height;
    const frame=pose(s,i,reduced||short),[gx,gy]=grips[hero][frame];
    // Только Динарыч на исходном листе смотрит влево.
    const facing=+(hero===1);
    c.save();
    c.translate(x,y-8);
    c.scale(scales[i],scales[i]);
    if(frame===strike)swipe(i);
    if(i!==facing)c.scale(-1,1);
    c.translate(-gx,-gy);
    const mask=new Path2D();
    mask.addPath(behind,c.getTransform().inverse());
    const contours=frame===reach||frame===strike?lunges:arms;
    mask.addPath(contours[facing][+(i!==facing)]);
    c.clip(mask);
    c.beginPath();c.ellipse(facing?430:80,491,75,14,0,0,Math.PI*2);
    c.fillStyle='#16080499';c.fill();
    const box=short?GameSprites.rect('coaster/'+Club.coaster.names[hero],frame<2?frame:frame-2):
      [frame%3*512,Math.floor(frame/3)*512,512,512];
    c.drawImage(sheet,...box,0,0,512,512);
    c.restore();
    return true;
  }
  return {load,reset,hit,step,pose,draw,goal,relax};
}
