'use strict';

function makeSlideScene(canvas){
  const c=canvas.getContext('2d');
  let aspect=1;
  const files=['bar.webp','hand.webp','glasses.webp','wave.webp','push.webp','walk.webp','seated.webp'];
  const characters=['Официант/Смена','Официант/Мимика','Гости/Глоток',
    'Вова/Гость','Группы/Динарыч-Серёжа/Гости','Группы/Виталя-Толя/Гости','Группы/Лена-Герман/Гости'];
  const urls=[...files.map(f=>'../../assets/slide/'+f),...[1,2,3].map(i=>Characters.url('Гости/Обида-'+i)),
    Characters.url('Официант/Отдых'),...characters.map(Characters.url),
    ...characters.slice(3).map(f=>Characters.url(f.replace(/Гост.*$/,'Ходьба')))];
  const fixed=urls.slice(0,-8).map(src=>Object.assign(new Image(),{src}));
  const [bar,hand,glasses,wave,push,walk,seated,impatient,annoyed,anger,rest,waiter,faces,drink]=fixed;
  const cast=[];
  async function loadHero(hero){
    // У Вовы отдельные листы. Остальные гости на парных листах.
    await Promise.all(urls.slice(-8).map((src,i)=>hero===0&&i%4===0?null:GameLoader.image(cast,i,src)))
  }
  const ready=Promise.all([GameUI.surpriseReady,loadHero(Club.load().hero),...fixed.map(GameLoader.decode)]);
  const unit=t=>Math.max(0,Math.min(1,t));
  const ease=t=>unit(t)**2*(3-2*unit(t));
  const {places,mark,drinkAt,emptyAt,between,stop}=Slide;
  function oval(x,y,w,h,fill,line,lw){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
  }
  function coaster(i,active,count,queued){
    const {x,y,h}=mark(i,count);
    c.save();c.translate(x,y);c.scale(h/200,h/510);
    oval(0,10,87,87,'#200904aa');
    if(active){c.shadowColor='#ffbe06';c.shadowBlur=22}
    oval(0,0,86,86,active?'#e98b14':'#aa5626',active?'#fff477':queued?'#59ebeb':'#351400',6);
    c.shadowBlur=0;
    oval(0,0,78,78,active?'#ffd66b':'#d28848','#542407',3);
    oval(0,0,71,71,null,'#71330a',1.5);
    // Шишка хмеля на активном бирдекеле повторяет знак на стакане.
    for(let j=0;j<4;j++)for(const side of [-1,1]){
      c.save();c.translate(side*(17-3*j),-31+j*19);c.rotate(side*.63);
      oval(0,0,12,23,active?'#c5ec23':'#9a502a',active?'#21450b':'#572208',4);c.restore()
    }
    c.restore()
  }
  // Левый и правый края, макушка и опора локтей на листах «Ночной смены».
  const idle=[
    [52,515,79,432],[30,426,10,317],[30,420,643,917],[14,434,2,329],
    [19,433,2,311],[10,430,622,925],[10,434,654,943]
  ];
  // Две стадии ожидания и уход на тех же листах, что в «Ночной смене».
  const waiting=[
    [575,1031,100,430],[465,845,12,317],[460,842,643,915],[450,866,2,329],
    [440,850,2,311],[437,853,622,925],[441,859,654,943],[409,791,581,890],
    [791,1175,581,894],[1175,1586,571,895]
  ];
  const warning=[
    [1114,1550,104,431],[888,1278,10,319],[893,1273,643,918],[882,1302,2,329],
    [874,1290,2,311],[878,1302,622,925],[882,1302,654,943],[419,790,550,903],
    [790,1182,557,909],[1182,1585,554,912]
  ];
  const angry=[
    [45,493,596,922],[28,434,322,637],[10,426,920,1200],[6,432,331,651],
    [15,433,314,618],[4,432,927,1200],[5,426,945,1200],[408,792,574,909],
    [792,1167,579,910],[1167,1586,571,909]
  ];
  const sip=[
    [1117,1551,579,916,1374,687,1402,751,27],[884,1284,322,632,1113,433,1135,490,23],
    [882,1276,923,1195,1103,1011,1127,1065,23],[880,1308,333,651,1125,442,1150,514,26],
    [871,1293,315,618,1122,430,1146,489,24],[875,1309,928,1200,1115,1048,1141,1107,24],
    [886,1304,946,1199,1123,1049,1148,1110,24],[324,631,954,1243,513,1061,537,1115,23],
    [631,928,965,1243,809,1061,833,1115,23],[928,1261,960,1243,1124,1049,1147,1107,23]
  ];
  const sheets=[0,1,1,2,3,3,2];
  // У сидящих фигур рисунок заканчивается у локтей. Ткань до края
  // стойки берём с одежды того же персонажа на листе ходьбы.
  const waists=[
    [269,166,81,104],[166,131,75,90],[162,496,75,88],[196,135,62,81],
    [190,133,66,79],[183,490,70,88],[193,493,67,84],
    [755,164,64,92],[1317,164,63,92],[160,145,86,109]
  ];
  function behindBar(){
    // Золотая кромка на фоне слегка выгнута в середине стойки.
    c.beginPath();c.moveTo(0,0);c.lineTo(726,0);c.lineTo(726,359);
    c.quadraticCurveTo(363,614,0,829);c.clip()
  }
  function waist(id,x,y,h,angle){
    const [sx,sy,w,bh]=waists[id];
    c.save();behindBar();
    c.translate(x,y);c.rotate(angle);c.scale(h*aspect,h);
    c.beginPath();c.moveTo(-.26,-.10);
    c.bezierCurveTo(-.27,.04,-.40,.17,-.34,.53);
    c.lineTo(.29,.53);c.lineTo(.26,-.10);c.closePath();
    c.clip();
    c.drawImage(id<7?cast[4+sheets[id]]:walk,sx,sy,w,bh,-.37,-.10,.67,.68);
    const shade=c.createLinearGradient(0,-.05,0,.35);
    shade.addColorStop(0,'#1a080498');shade.addColorStop(.35,'#20080426');shade.addColorStop(1,'#14080aa0');
    c.fillStyle=shade;c.fillRect(-.37,-.10,.67,.68);
    c.strokeStyle='#1b0908';c.lineWidth=.014;c.stroke();
    c.restore()
  }
  const frames=[
    [200,406,258,355],[550,406,268,366],[891,423,239,398],[1227,424,199,413],[1585,427,206,421],
    [193,852,176,394],[544,846,261,368],[884,853,250,391],[1227,846,267,382],[1584,847,270,383]
  ];
  function glass(id,{x,y,h},shadow=true){
    const [cx,base,w,bh]=frames[id];
    if(shadow)oval(x,y,h*.36,h*.075,'#27100688');
    const width=h*w/bh*(shadow?aspect:1);
    c.drawImage(glasses,cx-w/2,base-bh,w,bh,x-width/2,y-h,width,h)
  }
  // Радиусы у края, плеча, талии и дна для десяти сортов.
  const profiles=[
    [29,36,32,25],[31,35,34,27],[29,27,23,20],[23,20,13,16],[23,21,15,17],
    [21,21,20,20],[30,35,35,28],[23,34,28,12],[26,34,30,18],[29,35,29,22]
  ];
  function emptyGlass(id,{x,y,h},onTray=false){
    const [rim,a,b,foot]=profiles[id];
    c.save();c.translate(x,y);c.scale(h*aspect/100,h/100);
    if(!onTray)oval(3,0,35,8,'#2b0d06a0');
    const tint=c.createLinearGradient(-a,0,a,0);
    for(const [at,color] of [[0,'#241610d9'],[.11,'#ebfaffce'],[.19,'#63809180'],[.42,'#e2feff30'],
      [.7,'#3b1b1152'],[.85,'#fff5cfce'],[.94,'#9ccedd75'],[1,'#23150dd0']])tint.addColorStop(at,color);
    c.beginPath();c.moveTo(-rim,-92);
    c.bezierCurveTo(-a,-68,-b,-28,-foot,-7);c.quadraticCurveTo(0,2,foot,-7);
    c.bezierCurveTo(b,-28,a,-68,rim,-92);c.closePath();
    c.fillStyle=tint;c.fill();
    c.strokeStyle='#321a13';c.lineWidth=3;c.stroke();
    c.strokeStyle='#ffeed7';c.lineWidth=1.5;c.stroke();
    oval(0,-6,foot+1,5,'#c7e6ebaa','#ffe9bb',2);
    oval(0,-12,foot,4,'#a04f14a6','#ffc95a',1.8);
    oval(0,-92,rim,7,'#391e1577','#351804',4);
    oval(0,-92,rim,7,null,'#fff8e4',2.4);
    c.strokeStyle='#fff9e6d9';c.lineWidth=3;c.beginPath();
    c.moveTo(-rim+5,-82);c.quadraticCurveTo(-a+6,-62,-b+6,-39);c.stroke();
    for(let j=0;j<12;j++)oval((j*13%31-15)*rim/21,-77+j*11%19,1+j%2,1.8,'#ffeecbb3');
    c.restore()
  }
  // Высота от макушки до опоры рук в пикселях исходного кадра.
  // Не учитываем поля листа, поднятую ладонь и ширину жеста.
  const bodyHeight={
    idle:   [347,301,268,321,304,298,286,324,338,308],
    wave:   [361,366,361,371,365,364,369,324,338,308],
    waiting:[325,299,266,322,304,297,286,306,317,319],
    warning:[321,304,270,321,303,298,286,350,346,351],
    angry:  [326,310,280,318,304,276,263,333,330,336],
    wow:    [393,395,389,393,394,380,386,324,338,308],
    sip:    [337,310,272,318,303,281,260,282,276,280],
    push:   [317,323,320,323,319,327,326,319,331,308]
  };
  function patron(id,i,pose,lean=0,catchAt){
    const [seatX,y,height]=places[i];
    const h=i===0?400:height;
    const x=i===0?Math.max(seatX,h*.50*aspect):seatX;
    let img=cast[sheets[id]],box=idle[id],offset=0;
    if(pose==='waiting'){
      img=cast[sheets[id]]||impatient;box=waiting[id]
    }else if(pose==='warning'){
      img=cast[sheets[id]]||annoyed;box=warning[id]
    }else if(pose==='angry'){
      img=cast[sheets[id]]||anger;box=angry[id]
    }else if(id>=7&&pose!=='sip'){
      const row=[1,2,0][id-7],j=['idle','wave','wow','push'].indexOf(pose);
      const edges=row?[0,340,680,1032,1448]:[0,344,699,1053,1448];
      img=seated;
      box=[edges[j],edges[j+1],[0,357,706][row],[356,702,1077][row]];
      if(pose==='push')offset=h*(.12+lean*.14)
    }else if(pose==='wave'){
      img=wave;
      const edges=id<5?[0,397,790,1183,1586,1983]:[0,397,793,1190,1580,1983];
      box=[edges[id%5],edges[id%5+1],id<5?10:401,id<5?386:785]
    }else if(pose==='push'){
      img=push;
      const edges=id<5?[0,396,788,1179,1574,1983]:[0,396,781,1178,1567,1983];
      box=[edges[id%5],edges[id%5+1],id<5?53:417,id<5?385:780];
      offset=h*(.18+lean*.14)
    }else if(pose==='wow'){
      img=GameUI.surprised(Slide.names[id]);
      if(!img)return patron(id,i,'idle');
      box=[0,img.width,0,img.height]
    }else if(pose==='sip'){
      img=cast[sheets[id]]||drink;box=sip[id]
    }
    const [a,b,top,base,rx,ry,bx,by,r]=box;
    const scale=h/bodyHeight[pose][id];
    // Ведём всю фигуру за ладонью. При приёме гость наклоняется
    // от локтя, подхватывает стакан и переносит над пустой посудой.
    let angle=0;
    if(catchAt){
      angle=.34*lean;
      const palm=[.53,.52,.52,.52,.51,.49,.48,.45,.44,.43][id];
      const reach=scale*(base-top)*(palm*aspect*Math.cos(angle)+.48*Math.sin(angle));
      offset=(catchAt.x-x-reach-.16*catchAt.h)*lean
    }
    if(i===0&&pose==='angry'){
      // У края смещаем кулак в кадр без уменьшения всей фигуры.
      offset=Math.max(0,h*(id===6?.58:.54)*aspect-x)
    }
    const shift=pose==='push' ? .19 : id===7 ? .085 : id===8 ? .025 : .06;
    waist(id,x+offset-shift*h*aspect,y,h,angle);
    c.save();c.translate(x+offset,y);c.rotate(angle);
    c.scale(scale*aspect,scale);c.translate(-(a+b)/2,-base);
    c.shadowColor='#180702b0';c.shadowBlur=7;c.shadowOffsetY=3;
    c.drawImage(img,a,top,b-a,base-top,a,top,b-a,base-top);
    if(pose==='sip'){
      c.shadowColor='transparent';
      c.translate(bx,by);c.rotate(-Math.atan2(bx-rx,by-ry));
      const height=Math.hypot(by-ry,bx-rx);
      c.scale(2*r*frames[id][3]/(height*frames[id][2]),1);
      glass(id,{x:0,y:0,h:height},false)
    }
    c.restore()
  }
  function walking(id,i,out,t){
    const [x,y,h]=places[i];
    let img,left,top,w,bh;
    if(id<7){
      img=cast[4+sheets[id]];
      const j=Math.floor(t*6)%3+(out?3:0);
      bh=img.height/2;w=bh*.62;
      top=(id===0?Number(out):Number([2,5,6].includes(id)))*bh;
      left=(id===0?[304,769,1241,306,767,1240][j]:[0,1,2].includes(id)?197+360*j:222+351*j)-w/2
    }else{
      img=walk;
      const j=[2,4,0][id-7]+Math.floor(t*6)%2;
      bh=443;w=245;top=out?444:0;left=[201,495,779,1063,1345,1631][j]-w/2
    }
    const u=out?t:1-t;
    const px=x-u*h*.55,py=y-h*(1.16+.14*u)-Math.sin(t*6*Math.PI)*5;
    const height=h*(2.4-.36*u),width=height*w/bh;
    c.save();
    c.globalAlpha=unit((1-u)*3);
    behindBar();
    c.translate(px,py);
    c.scale(out?aspect:-aspect,1);
    c.drawImage(img,left,top,w,bh,-width/2,0,width,height);
    c.restore()
  }
  // Пузырьки заказов и области нажатия живут в координатах стойки.
  const requests=[[128,232,18],[317,176,26],[495,204,36],[946,248,-89]];
  function orderAt(s,clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    const x=(clientX-rect.left)*1672/rect.width,y=(clientY-rect.top)*845/rect.height+96;
    for(const i of s.queue){
      const [cx,cy]=requests[i];
      if(Math.hypot(x-cx,y-cy)<68)return i
    }
    for(const i of s.queue){
      const p=mark(i,s.empties[i].length);
      if(Math.hypot(x-p.x,(y-p.y)*1.5)<Math.max(58,p.h*.48))return i
    }
    return s.queue.find(i=>{
      const [cx,cy,h]=places[i];
      return Math.hypot(x-cx,y-(cy-h*.69))<h*.29
    })
  }
  function orderBubble(s,i){
    const [x,y,tail]=requests[i],{id,waited}=s.guests[i];
    if(i===s.target){
      bubble(x,y,waited===Slide.patience-1?'Уйду!':waited?'Я жду!':'Мне!',id,tail)
    }else{
      // Остальные сорта можно выбрать, пока стакан в руке.
      const dx=i===3?-1:1;
      c.beginPath();c.moveTo(x+dx*5,y+30);c.lineTo(x+dx*48,y+53);
      c.lineTo(x+dx*35,y+18);c.fillStyle='#5cece4';c.fill();
      oval(x,y,44,44,'#122c30','#251205',9);
      oval(x,y,42,42,null,'#5cece4',5);
      glass(id,{x,y:y+30,h:61},false)
    }
    if(waited){
      const p=mark(i,s.empties[i].length);
      const cx=p.x+p.h*.47,cy=p.y-18;
      oval(cx,cy,26,26,'#ab1e0a','#ffdf83',4);
      c.fillStyle='#fff4d6';c.textAlign='center';c.font='900 38px Arial';
      c.fillText(Slide.patience-waited,cx,cy+13)
    }
  }
  function bubble(x,y,text,id,tail=-42){
    c.save();
    c.font='italic 900 37px Arial';
    const w=c.measureText(text).width+(id==null?44:90);
    x=Math.max(w/2+12,Math.min(1656-w/2,x));
    y=Math.max(x<400?164:203,y);
    c.translate(x,y);
    c.fillStyle='#ffefc6';c.strokeStyle='#210d05';c.lineWidth=5;
    c.beginPath();c.roundRect(-w/2,-38,w,76,36);c.fill();c.stroke();
    c.beginPath();c.moveTo(tail+16,35);c.lineTo(tail,59);c.lineTo(tail+42,35);c.fill();c.stroke();
    c.fillStyle='#241008';c.textAlign='center';c.fillText(text,id==null?0:-20,12);
    if(id!=null)glass(id,{x:w/2-43,y:29,h:58},false);
    c.restore()
  }
  function behindCounter(back){
    c.beginPath();
    if(back)c.rect(0,0,1672,360);
    else{
      c.moveTo(0,0);c.lineTo(1672,0);c.lineTo(1672,838);
      c.lineTo(1071,360);c.lineTo(0,360)
    }
    c.clip();
  }
  function restingServer(pose){
    const sits=pose==='seated',w=rest.width/2,h=rest.height;
    function paint(){
      c.translate(sits?1380:1505,sits?331:222);
      c.scale(-.55*aspect,.55);
      c.drawImage(rest,sits?0:w,0,w,h,sits?-340:-264,0,w,h)
    }
    c.save();behindCounter(false);paint();c.restore();
    if(sits){
      // Сложенные руки лежат поверх столешницы. Колени остаются за стойкой.
      oval(1340,618,72*aspect,10,'#2a0d0766');
      c.save();c.beginPath();c.rect(1380-180*aspect,508,210*aspect,120);c.clip();paint();c.restore()
    }
  }
  function server(tray,mood,back){
    const k=tray.h/235;
    c.save();
    behindCounter(back);
    c.translate(tray.x,tray.y);c.scale(-k*aspect,k);c.translate(-758,-566);
    if(mood){
      c.save();c.beginPath();c.moveTo(0,0);c.lineTo(344,0);c.lineTo(344,209);
      c.lineTo(381,202);c.lineTo(453,305);c.lineTo(470,268);c.lineTo(1024,268);
      c.lineTo(1024,1536);c.lineTo(0,1536);c.clip();
      c.drawImage(waiter,0,0);c.restore();
      c.drawImage(faces,(mood-1)*724,0,724,724,321,7,320,320)
    }else c.drawImage(waiter,0,0);
    c.restore();
    // Поднос и обе руки выступают над кромкой. Маска идёт от локтя к запястью.
    if(!back){
      c.save();c.translate(tray.x,tray.y);c.scale(-k*aspect,k);c.translate(-758,-566);
      c.beginPath();c.moveTo(208,434);c.lineTo(1024,434);c.lineTo(1024,684);
      c.lineTo(470,684);c.lineTo(405,652);c.lineTo(325,644);c.lineTo(245,615);
      c.closePath();c.clip();c.drawImage(waiter,0,0);c.restore()
    }
  }
  function splash(t,point,behind=false){
    if(t<0||t>=1)return;
    c.save();c.translate(point.x,point.y);
    if(!behind)c.scale(point.h/185,point.h/185);
    for(let i=0;i<42;i++){
      const v=60+i*37%160;
      const x=Math.sin(7*i)*260*t;
      const y=-v*3*t+650*t*t;
      if(y>(behind?2:24))continue;
      c.save();c.translate(x,y);c.rotate(i+t*6);
      if(i%4)oval(0,0,3+i%5,7+i%8,i%3?'#ffc140':'#fff3ca','#783106',1);
      else{
        c.beginPath();c.moveTo(-7,-12);c.lineTo(8,-5);c.lineTo(-2,18);
        c.closePath();c.fillStyle='#bcffffaa';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke()
      }
      c.restore()
    }
    c.restore()
  }
  function drawHand(id,p,step,dy){
    const k=.62;
    // У узких бокалов сдвигаем хват целиком до касания пальцами стекла.
    const grip=[0,0,12,52,48,21,0,0,0,0][id];
    // Вращаем всю руку вокруг хвата, чтобы край рукава уходил вниз
    // за пределы поля даже в верхней точке толчка.
    function paint(front){
      c.save();c.translate(p.x+(step?30:0),p.y+dy);
      c.scale(k*aspect,k);c.translate(37-grip,-124);
      c.rotate(.31);c.translate(-180,-380);
      if(front){
        c.beginPath();c.moveTo(80,320);c.lineTo(260,363);c.lineTo(330,350);
        c.lineTo(365,270);c.lineTo(724,270);c.lineTo(724,724);c.lineTo(80,724);c.clip()
      }
      c.drawImage(hand,step*724,0,724,724,0,0,724,724);
      c.restore()
    }
    paint(false);
    if(step>0)return;
    glass(id,p);
    // В хвате пальцы за стаканом, большой палец перед ним.
    paint(true)
  }
  const standby={x:1336,y:490,h:104};
  function service({t,route,rows,calledBack}){
    const step=t*(route.length+1),n=Math.min(Math.floor(step),route.length-1);
    const station=i=>{
      const y=Math.min(630,places[i][1]);
      return {x:985+(y-360)*1.22,y:y-9,h:85+(y-360)*.16}
    };
    const exit=unit(step-route.length);
    const tray=between(n?station(route[n-1]):standby,station(route[n]),ease((step-n)*2.5));
    if(calledBack)tray.x+=560*(1-ease(step*3));
    tray.x+=ease(exit*1.6)*900;
    const carried=[];
    route.forEach((i,k)=>rows[i].forEach((id,j)=>{
      const u=ease((step-k-.36-j*.045)*2);
      if(u>0)carried.push({id,i,j,u})
    }));
    return {tray,carried,exit,seat:route[n],phase:step-n}
  }
  function pickup({tray,carried,exit}){
    if(exit>.65)return;
    carried.forEach(({id,i,j,u},k)=>{
      const place={x:tray.x+((k%4)-1.5)*tray.h*.36,y:tray.y+(k>=4?.07:-.05)*tray.h,h:tray.h*.67};
      const p=between(emptyAt(i,j),place,u);
      p.y-=Math.sin(Math.PI*u)*34;
      emptyGlass(id,p,true)
    })
  }
  function draw(s,motion,pull=0,side=0){
    c.setTransform(canvas.width/1672,0,0,canvas.height/845,0,-96*canvas.height/845);
    c.drawImage(bar,0,0);
    const shot=s.pending,{id}=s.guests[s.target];
    const origin=shot?.origin||Slide.handAt(side);
    const t=motion?.t??0;
    const after=t-1;
    const broken=shot?.kind==='break',wrong=shot?.kind==='wrong'||shot?.kind==='busy';
    const collision=shot?.kind==='collision';
    const leavingAfterWait=shot?.waitPenalty!=null&&after>=.92;
    const landing=shot&&(shot.landing??stop(shot));
    const returning=shot&&!broken&&!collision&&shot.kind!=='hit';
    const serviceRun=motion?.route&&service(motion);
    let tray=serviceRun?serviceRun.tray:standby;
    if(broken){
      const progress=s.waiterPose||s.waiterAway?after*4:(after+.15)*2.6;
      tray=between(standby,{x:883,y:357,h:74},ease(progress))
    }else if(returning){
      const y=Math.min(landing.y,676);
      const reach=ease(after*2.7)*(1-ease((after-1.09)*2.6));
      tray=between(standby,{x:1070+(y-360)*1.24-110,y:y-9,h:83+(y-360)*.16},reach)
    }
    const mood=(broken&&after>.25||collision&&after>=0)?Slide.angerAfterBreak(s):s.waiterAnger;
    const needed=shot&&shot.kind!=='hit'&&after>=0;
    let away=s.waiterAway?1:0;
    if(motion?.trip)away=motion.trip==='out'?ease(t):1-ease(t);
    else if(away&&needed)away=1-ease(after*4);
    if(s.waiterPose&&!serviceRun&&!needed)restingServer(s.waiterPose);
    else if(away<1)server({...tray,x:tray.x+560*away,y:tray.y-6*Math.abs(Math.sin(away*2*Math.PI))},mood,broken&&after>.2);
    if(serviceRun?.exit>.62)server({...standby,x:standby.x+560*(1-ease((serviceRun.exit-.62)/.38))},mood,false);
    const catching=shot?.kind==='hit'&&t>=.66&&after<.59;
    const retract=ease((after-.12)/.55);
    const caught=catching&&between(landing,drinkAt(s.target),retract);
    if(catching)caught.y-=Math.sin(retract*Math.PI)*places[s.target][2]*.20;
    for(let i=3;i>=0;i--){
      const g=s.guests[i],change=motion?.changes?.find(a=>a.i===i);
      const row=(motion?.rows||s.empties)[i];
      const queued=s.queue.includes(i);
      coaster(i,i===s.target,row.length,queued);
      const empties=row.map((id,j)=>({id,j,...emptyAt(i,j)})).sort((a,b)=>a.y-b.y);
      function drawEmpties(){
        for(const p of empties){
          if(serviceRun?.carried.some(a=>a.i===i&&a.j===p.j))continue;
          emptyGlass(p.id,p)
        }
      }
      if(change){
        const leaving=t<.5;
        walking(leaving?change.id:g.id,i,leaving,(t*2)%1);
        drawEmpties();
        continue
      }
      const rejects=wrong&&i===shot.seat&&after>=0;
      const upset=collision&&i===shot.seat&&after>=0;
      const drinking=g.sips&&shot&&i!==shot.seat;
      const sipping=drinking&&t>.24&&t<.87;
      const finished=drinking&&g.sips===1&&t>=.87;
      const request=g.waited===Slide.patience-1?'warning':g.waited?'waiting':'wave';
      const pose=upset||(leavingAfterWait&&i===s.target)?'angry':rejects?(after<.42?'wow':after<.91?'push':'idle'):
        sipping?'sip':(i===s.target||queued)&&!s.end&&!serviceRun&&after<0?request:'idle';
      if(catching&&i===s.target)patron(g.id,i,'push',ease((t-.66)/.34),caught);
      else if(serviceRun?.seat===i&&serviceRun.phase>.16&&serviceRun.phase<.77)
        patron(g.id,i,'push',ease((serviceRun.phase-.16)*3.3));
      else patron(g.id,i,pose,ease((after-.42)*4));
      drawEmpties();
      if(finished){
        // Ставим пустой стакан сразу после последнего глотка.
        emptyGlass(g.id,between(drinkAt(i),emptyAt(i,row.length),ease((t-.87)/.42)))
      }else if(g.sips&&!sipping){
        glass(g.id,drinkAt(i))
      }
      if(g.hits&&!upset){
        const drink=g.sips&&!sipping?drinkAt(i):empties[0]||mark(i);
        const x=drink.x+drink.h*.29,y=drink.y-drink.h*.92;
        oval(x,y,19,19,'#ac2211','#ffd574',3);
        c.fillStyle='#fff4d6';c.textAlign='center';c.font='900 30px Arial';c.fillText('!',x,y+11)
      }
    }
    if(serviceRun)pickup(serviceRun);
    if(!shot){
      if(motion||s.end)return;
      for(const i of s.queue)orderBubble(s,i);
      orderBubble(s,s.target);
      drawHand(id,{...origin,y:origin.y+pull},0,0);
      return
    }
    if(t<.35)drawHand(id,origin,t<.12?1:2,Math.max(0,t-.11)*1250);
    // При постоянном трении пройденный путь растёт по параболе.
    // При перелёте стакан пересекает край с ненулевой скоростью.
    const fraction=shot.fraction??(broken?Slide.edge/shot.distance:1);
    const elapsed=unit(t)*(1-Math.sqrt(1-fraction));
    const progress=elapsed*(2-elapsed)/fraction;
    let p=between(origin,landing,progress);
    if(collision&&after>=0){
      const [x,y,h]=places[shot.seat];
      splash(after*1.35,landing);
      if(!leavingAfterWait)bubble(x+95,y-h-40,shot.leaves?'Всё, ухожу!':
        shot.waitPenalty!=null&&shot.seat===s.target?'Хватит!':'Ещё раз — уйду!')
    }else if(broken&&after>=0){
      if(after<.22){
        c.save();c.beginPath();c.rect(0,0,1672,358);c.clip();
        glass(id,{...landing,y:landing.y+after*after*2600},false);c.restore()
      }
      splash((after-.16)*1.4,landing,true);
      if(after>.35&&!leavingAfterWait)bubble(1190,240,['Ну вот…','Опять?!','Да сколько можно!'][mood-1])
    }else{
      if(returning){
        if(wrong&&after>=0&&after<.88){
          const [x,y,h]=places[shot.seat];
          bubble(x+95,y-h-40,shot.kind==='busy'?'У меня уже есть!':'Не моё!')
        }
        p=between(p,tray,ease((after-(wrong?.49:.18))/.56));
        if(after>1.09)p.y-=ease((after-1.09)*2.6)*10
      }else if(after>0){
        const [x,y,h]=places[s.target];
        p=caught||drinkAt(s.target);
        bubble(s.target>=2?x+307:x+90,y-h-40,shot.perfect?'В точку!':'Спасибо!')
      }
      glass(id,p)
    }
    if(leavingAfterWait){
      const [x,y,h]=places[s.target];
      bubble(s.target>=2?x+275:x+75,y-h-40,'Всё, хватит!')
    }
  }
  function resize(){
    const ratio=Math.min(2,devicePixelRatio);
    canvas.width=Math.round(canvas.clientWidth*ratio);
    canvas.height=Math.round(canvas.clientHeight*ratio);
    aspect=Math.max(.76,Math.min(1.13,1672*canvas.height/(845*canvas.width)))
  }
  return {ready,loadHero,resize,draw,orderAt}
}
