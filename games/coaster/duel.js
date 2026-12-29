'use strict';

const Duel=(()=>{
  const cast=(typeof module==='undefined'?Club:require('../../shared/club.js')).coaster;
  // Плоский стол. Положение на экране вычисляет сцена.
  const width=1000,height=440,radius=26,post=60,target=5,hz=120;
  const rails=[92,850],depth=28,halfW=36,halfH=32;
  const contact=[rails[0]+depth+radius,rails[1]-depth-radius];
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const size=(s,i)=>(i?51:70)+(!i&&cast.style[s.hero]===1?10:0)+(s.boost[i]?23:0);
  const baseSpeed=520,powerPercent=25,powerFactor=1+powerPercent/100;
  const speed=s=>(baseSpeed+25*Math.min(s.hits,8))*(s.power?powerFactor:1);
  // Один выпад на встречный полёт. На обратном ходе бита движется медленнее диска.
  const forward=32,back=24,travel=48;
  function padX(s,i){
    if(i||s.lunge==null)return rails[i];
    // В начале бита быстрее отзывается на нажатие, перед возвратом замедляется.
    const t=s.lunge/forward;
    return rails[0]+travel*(t<=1?t*(1+.35*(1-t)):(forward+back-s.lunge)/back);
  }
  function canLunge(s){
    return s.live&&!s.spent&&s.lunge==null&&s.ball.dx<0&&s.ball.x>=contact[0];
  }
  // Подсветка учитывает скорость сближения с передней гранью биты.
  function inRange(s){
    return canLunge(s)&&s.ball.x-contact[0]<=travel-s.ball.dx*speed(s)*forward/hz;
  }
  function lunge(s){
    if(!canLunge(s))return false;
    s.lunge=0;s.spent=true;
    return true;
  }
  function resetLunge(s){
    s.lunge=null;s.spent=false;s.power=false;
  }
  // После третьего отражения сопернику труднее предугадать быстрый возврат.
  const reactionError=s=>(random(s)-.5)*190*(1+.65*clamp(s.hits-3,0,3));
  // Последовательность соперника продолжается после загрузки.
  function random(s){
    s.seed=s.seed*16807%2147483647;
    return s.seed/2147483647;
  }
  function rack(round){
    const layouts=[
      [[414,125],[566,125],[490,220],[414,315],[566,315]],
      [[472,93],[560,145],[472,220],[560,273],[472,347],[390,93],[390,347],[648,145],[648,273]],
      [[395,220],[490,111],[490,220],[490,329],[585,220],[395,111],[585,329]]
    ];
    return layouts[round%layouts.length].map(([x,y],i)=>({x,y,gold:i===2,broken:false}));
  }
  function ready(s,server){
    const round=s.goals[0]+s.goals[1];
    s.rack=rack(round);s.boost=[0,0];s.pads=[220,220];
    resetLunge(s);
    s.live=false;s.owner=server;s.hits=0;
    s.bias=reactionError(s);
    s.ball={};
    s.serveAngle=round?(random(s)>.5?1:-1)*(.25+.44*random(s)):-.04;
    position(s);
  }
  function start(hero=0,seed=1+Math.floor(Math.random()*2147483646),rival=hero===1?0:1){
    if(!Number.isInteger(hero)||!cast.names[hero])throw new RangeError('Выбери героя');
    if(rival===hero||!Number.isInteger(rival)||!cast.names[rival])throw new RangeError('Выбери другого соперника');
    const s={hero,rival,seed,goals:[0,0],blocks:0,saves:0,score:0,end:''};
    ready(s,0);return s;
  }
  function restore(s){
    if(s.lunge===undefined)resetLunge(s);
    if(s.rival!==undefined)return s;
    // В старом матче правая бита стояла на x=806. Сохраняем сторону
    // контакта и не даём более широкой левой бите накрыть диск.
    s.rival=s.hero===1?0:1;
    if(s.live&&s.ball.x>=806-depth-radius){
      s.ball.x=Math.min(width,s.ball.x+rails[1]-806);
    }
    move(s,0,s.pads[0]);
    return s;
  }
  function position(s){
    const b=s.ball;
    b.x=contact[s.owner];b.y=s.pads[s.owner];
    const angle=s.serveAngle+(b.y-height/2)*.004;
    b.dx=Math.cos(angle)*(s.owner?-1:1);b.dy=Math.sin(angle);
  }
  function serve(s){
    if(s.live||s.end)return;
    position(s);s.live=true;
  }
  function move(s,i,y){
    const h=size(s,i);
    // Быстрый перевод мыши не должен провести биту сквозь диск.
    const gap=Math.max(0,Math.abs(s.ball.x-padX(s,i))-depth);
    if(s.live&&gap<radius){
      const clearance=h+Math.sqrt(radius*radius-gap*gap);
      y=s.pads[i]<s.ball.y?Math.min(y,s.ball.y-clearance):Math.max(y,s.ball.y+clearance);
    }
    s.pads[i]=clamp(y,h,height-h);
    if(!s.live&&!s.end)position(s);
  }
  function intercept(b,x=contact[+(b.dx>0)]){
    const span=height-2*radius;
    const y=b.y+(x-b.x)*b.dy/b.dx-radius;
    const folded=((y%(span*2))+2*span)%(span*2);
    return radius+Math.min(folded,span*2-folded);
  }
  function point(s,i){
    s.goals[i]++;
    if(s.goals[i]===target){
      s.end=i?'lost':'won';s.live=false;resetLunge(s);
    }else ready(s,1-i);
    const bonus=s.end==='won'?50*(target-s.goals[1]):0;
    const points=s.goals[0]*100+s.blocks*10+Math.min(20,s.saves)*5+bonus;
    s.score=Math.round(points*(cast.style[s.hero]===2?1.25:1));
  }
  // Проверяем всю площадку, включая скруглённый путь центра диска вокруг углов.
  function returnBall(s,i){
    const b=s.ball,h=size(s,i),offset=b.y-s.pads[i];
    const center=padX(s,i),x=b.x-center,gap=Math.abs(x)-depth,over=Math.abs(offset)-h;
    if(gap>radius||over>radius)return false;
    if(gap<=0){
      // Короткий торец отражает диск по вертикали.
      const direction=Math.sign(offset);
      const edge=s.pads[i]+direction*(h+radius);
      b.y=clamp(edge,radius,height-radius);
      // В узком зазоре диск скользит вдоль торца, сохраняя направление хода.
      // Иначе при движении биты он может дребезжать между ней и бортом.
      if(b.y!==edge)s.pads[i]=b.y-direction*(h+radius);
      if(Math.min(b.y,height-b.y)<=2*radius){
        if(!b.dy&&b.y===edge)return false;
        b.dx=Math.sign(b.dx)||(i?1:-1);b.dy=0;
      }else if(offset*b.dy<0)b.dy=-b.dy;
      else return false;
      return 'wall';
    }else{
      const corner=Math.max(0,over);
      if(gap*gap+corner*corner>radius*radius)return false;
      const side=Math.sign(x);
      const reach=Math.sqrt(radius*radius-corner*corner);
      b.x=center+side*(depth+reach);
      // Центр бьёт прямо. Обратная сторона после отскока от штанги
      // отправляет диск обратно к воротам, не перенося его через биту.
      if(side*b.dx>0)return false;
      const rear=side===(i?1:-1);
      if(!rear)s.power=!i&&s.lunge!=null&&s.lunge<=forward;
      // Выпад добавляет скорость вперёд и уменьшает угол отскока.
      const angle=rear?Math.atan((height/2-b.y)/(i?width-b.x:b.x)):
        clamp(offset/(h+radius*.8),-1,1)*1.12/(s.power?powerFactor:1);
      b.dx=side*Math.cos(angle);b.dy=Math.sin(angle);
      if(rear)return 'wall';
    }
    s.spent=false;
    s.owner=i;s.hits++;if(s.boost[i])s.boost[i]--;
    if(!i)s.saves++;
    s.bias=reactionError(s);
    return 'bat';
  }
  function breakCrate(s){
    const b=s.ball;
    for(const box of s.rack){
      if(box.broken)continue;
      // Нормаль к ближайшей точке ящика учитывает и скользящий удар об угол.
      const ax=b.x-box.x,ay=b.y-box.y;
      const nx=ax-clamp(ax,-halfW,halfW),ny=ay-clamp(ay,-halfH,halfH);
      const r2=nx*nx+ny*ny,dot=b.dx*nx+b.dy*ny;
      if(r2>radius*radius||dot>=0)continue;
      b.dx-=2*dot*nx/r2;b.dy-=2*dot*ny/r2;
      if(Math.abs(b.dx)<.55){
        b.dx=b.dx<0?-.55:.55;b.dy=Math.sign(b.dy)*Math.sqrt(1-.55**2);
      }
      s.power=false;s.spent=false;
      box.broken=true;
      if(!s.owner)s.blocks++;
      if(box.gold){
        s.boost[s.owner]=2;
        move(s,s.owner,s.pads[s.owner]);
      }
      return box;
    }
  }
  function step(s,dir=0){
    if(s.end)return;
    if(dir)move(s,0,s.pads[0]+dir*670/hz);
    if(!s.live)return;
    if(s.lunge!=null&&++s.lunge>=forward+back)s.lunge=null;
    const b=s.ball;
    // На быстрый удар соперник реагирует с большей погрешностью.
    const goal=b.dx>0&&b.x>375?intercept(b)+s.bias*(s.power?powerFactor:1):height/2;
    move(s,1,s.pads[1]+clamp(goal-s.pads[1],-265/hz,265/hz));
    const delta=speed(s)/hz;
    b.x+=delta*b.dx;b.y+=delta*b.dy;
    const bounce=b.y<radius||b.y>height-radius;
    if(bounce){
      b.y=2*(b.y<radius?radius:height-radius)-b.y;
      b.dy=-b.dy;
    }
    const box=breakCrate(s);
    if(box)return {type:'crate',...box,owner:s.owner};
    const i=+(b.x>width/2);
    const type=returnBall(s,i);
    if(type)return {type,...b};
    if(b.x<=0||b.x>=width){
      if(b.y>=post&&b.y<=height-post){
        const event={type:'goal',...b,owner:1-i};
        point(s,1-i);return event;
      }
      s.power=false;s.spent=false;
      b.x=i?width:0;
      // Скошенная кромка у штанги возвращает диск к центру стола.
      const angle=Math.atan((height/2-b.y)/width);
      b.dy=Math.sin(angle);b.dx=(i?-1:1)*Math.cos(angle);
      return {type:'wall',...b};
    }
    if(bounce)return {type:'wall',...b};
  }
  return {start,restore,move,serve,step,canLunge,inRange,lunge,padX,powerPercent,intercept,size,speed,baseSpeed,width,height,radius,rails,contact,depth,halfW,halfH,target,hz};
})();
if(typeof module!=='undefined')module.exports=Duel;
