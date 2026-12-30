'use strict';

function makeSlideScene(canvas){
  const c=canvas.getContext('2d');
  let aspect=1;
  const sprite=name=>GameSprites.url('slide/'+name);
  const art={},cast={},effects={};
  const fixed={bar:'../../assets/slide/bar.webp',hand:sprite('hand'),
    waists:GuestSprites.url('waists'),waiter:Compact.url('characters/Официант/Смена')};
  const ready=GameLoader.bundle(art,fixed);
  const key=(id,action)=>GuestSprites.key(Slide.names[id],action);
  // Пока гость за стойкой, повторно используем его уже показанные позы.
  function plan(s,{route=[],instant=false,changes=[],rows=s.empties}={}){
    const animate=!instant;
    const shot=s.pending,files={},props={},full=new Set(),empty=new Set(rows.flat());
    function need(id,action){
      const k=key(id,action);
      files[k]=GuestSprites.url(k)
    }
    const seated=new Set(s.guests.map(g=>Slide.names[g.id]));
    for(const k of Object.keys(cast)){
      if(!k.endsWith('/walk')&&seated.has(k.split('/')[0]))files[k]=GuestSprites.url(k)
    }
    s.guests.forEach(({id,waited,sips},i)=>{
      const order=!s.end&&(i===s.target||s.queue.includes(i));
      if(order||sips)full.add(id);
      if(order)need(id,waited?'moods':'wave');
      if(!order||animate&&(shot||route.length))need(id,'idle')
    });
    for(const id of new Set([...full,...empty])){
      if(full.has(id)||!emptyFrames.has(id))props['glass-'+id]=sprite('glass-'+id)
    }
    if(s.waiterPose)props.rest=sprite(s.waiterPose);
    if(s.waiterAnger)props['mood-'+s.waiterAnger]=sprite('mood-'+s.waiterAnger);
    if(animate&&(shot?.kind==='break'||shot?.kind==='collision')){
      const mood='mood-'+Slide.angerAfterBreak(s);
      props[mood]=sprite(mood)
    }
    if(animate&&!s.end&&(shot||effects.throw))props.throw=sprite('throw');
    if(animate)for(const i of route)need(s.guests[i].id,'push');
    if(animate&&shot){
      if(shot.kind==='hit')need(s.guests[s.target].id,'catch');
      if(shot.kind==='collision')need(s.guests[shot.seat].id,'moods');
      if(shot.waitPenalty!=null)need(s.guests[s.target].id,'moods');
      if(shot.kind==='wrong'){
        need(s.guests[shot.seat].id,'push');
        need(s.guests[shot.seat].id,'wow')
      }
      s.guests.forEach((g,i)=>{if(g.sips&&i!==shot.seat)need(g.id,'drink')})
    }
    for(const {id,i} of changes){
      need(id,'walk');
      need(s.guests[i].id,'walk')
    }
    return {files,props,full,empty}
  }
  function warm(files,props){
    const urls=[];
    for(const [cache,set] of [[effects,props],[cast,files]]){
      for(const [k,url] of Object.entries(set)){
        if(cache[k]?.src!==new URL(url,document.baseURI).href)urls.push(url)
      }
    }
    GameLoader.prefetch(urls)
  }
  // Пока игрок целится, готовим хват и глотки только для гостей за стойкой.
  function aim(s,instant,force=0,side=0){
    if(s.end||instant&&!force&&!s.turn)return GameLoader.prefetch([]);
    const target=s.guests[s.target].id;
    const shot=force?Slide.aim(s,force,side):{kind:'hit',seat:s.target};
    const {files,props}=plan({...s,pending:shot},{instant});
    if(instant){
      for(const {id,sips} of s.guests)if(!sips){
        props['glass-'+id]=sprite('glass-'+id);
        const k=key(id,'wave');
        files[k]=GuestSprites.url(k)
      }
    }else{
      const k=key(target,'catch');
      files[k]=GuestSprites.url(k);
      s.empties.forEach((row,i)=>{
        if(!row.length)return;
        const push=key(s.guests[i].id,'push');
        files[push]=GuestSprites.url(push)
      })
    }
    warm(files,props)
  }
  function upcoming(next,changes){
    const {files,props}=plan(next,{changes});
    warm(files,props)
  }
  async function prepare(s,motion,stage=apply=>apply()){
    const {files,props,full,empty}=plan(s,motion);
    // Меняем посуду и гостей вместе, только после успешной подготовки всей сцены.
    const commits=[],defer=commit=>commits.push(commit);
    await Promise.all([GameLoader.bundle(effects,props,defer),GameLoader.bundle(cast,files,defer)]);
    stage(()=>{
      for(const commit of commits)commit();
      for(const [id,frame] of emptyFrames)if(!empty.has(id)){
        GameLoader.releaseCanvas(frame);
        emptyFrames.delete(id)
      }
      for(const id of empty){
        if(!emptyFrames.has(id))emptyFrames.set(id,makeEmpty(id));
        if(!full.has(id))delete effects['glass-'+id]
      }
    })
  }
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
  function behindBar(far=false){
    // Золотая кромка на фоне слегка выгнута в середине стойки.
    const right=far?1071:726;
    c.beginPath();c.moveTo(0,0);c.lineTo(right,0);c.lineTo(right,359);c.lineTo(726,359);
    c.quadraticCurveTo(363,614,0,829);c.clip()
  }
  function waist(id,x,y,h,angle,far=false){
    c.save();behindBar(far);
    c.translate(x,y);c.rotate(angle);c.scale(h*aspect,h);
    c.beginPath();c.moveTo(-.26,-.10);
    c.bezierCurveTo(-.27,.04,-.40,.17,-.34,.53);
    c.lineTo(.29,.53);c.lineTo(.26,-.10);c.closePath();
    c.clip();
    c.drawImage(art.waists,...GuestSprites.rect('waists',id),-.37,-.10,.67,.68);
    const shade=c.createLinearGradient(0,-.05,0,.35);
    shade.addColorStop(0,'#1a080498');shade.addColorStop(.35,'#20080426');shade.addColorStop(1,'#14080aa0');
    c.fillStyle=shade;c.fillRect(-.37,-.10,.67,.68);
    c.strokeStyle='#1b0908';c.lineWidth=.014;c.stroke();
    c.restore()
  }
  const frames=GameSprites.glasses;
  function paintGlass(g,id,x,y,width,height){
    const [,,w,h]=frames[id];
    g.drawImage(effects['glass-'+id],w%2/2,0,w,h,x,y,width,height)
  }
  function glass(id,{x,y,h},shadow=true){
    const [,,w,bh]=frames[id];
    if(shadow)oval(x,y,h*.36,h*.075,'#27100688');
    const width=h*w/bh*(shadow?aspect:1);
    paintGlass(c,id,x-width/2,y-h,width,h)
  }
  // На листе glasses для каждого сорта задаём Y ободка, его радиусы, Y знака и дна.
  const glassDetails=[
    [103,116,40,227,348],[93,101,34,220,352],[78,107,30,202,365],
    [48,87,26,154,355],[51,82,28,172,363],[493,75,25,613,786],
    [524,96,34,645,796],[504,89,26,629,775],[516,99,34,645,785],[519,122,40,646,754]
  ];
  const emptyFrames=new Map();
  function makeEmpty(id){
    const [,base,w,h]=frames[id],top=base-h;
    const [rim,rx,ry,hop,foot]=glassDetails[id];
    const frame=document.createElement('canvas');
    frame.width=w;frame.height=h;
    const g=frame.getContext('2d');
    g.translate(w/2,-top);
    const original=()=>paintGlass(g,id,-w/2,top,w,h);
    // Убираем цвет пива, сохраняя рельеф стекла и капли.
    original();
    g.globalCompositeOperation='color';
    g.fillStyle='#b9d1da';g.fillRect(-w/2,top,w,h);
    g.globalCompositeOperation='source-over';
    const shine=g.createLinearGradient(-w/2,0,w/2,0);
    for(const [at,color] of [[0,'#241610cc'],[.14,'#e6fbff77'],[.19,'#fffefce0'],[.23,'#85a5b244'],
      [.74,'#6a859355'],[.86,'#fff5cfbb'],[1,'#241610cc']])shine.addColorStop(at,color);
    g.fillStyle=shine;g.fillRect(-w/2,top,w,h);
    // Маска исходного кадра сохраняет точный силуэт каждого бокала.
    g.globalCompositeOperation='destination-in';
    original();
    // Убираем пену над краем и делаем стенки прозрачными между бликами.
    g.beginPath();g.rect(-w/2,rim,w,base-rim);
    g.fillStyle=shine;g.fill();
    g.globalCompositeOperation='source-over';
    g.beginPath();g.ellipse(0,rim,rx,ry,0,0,Math.PI*2);
    g.save();g.clip();g.clearRect(-w/2,top,w,h);g.restore();
    g.fillStyle='#30160969';g.fill();
    g.strokeStyle='#321a13';g.lineWidth=9;g.stroke();
    g.strokeStyle='#fff5d9';g.lineWidth=5;g.stroke();
    // Возвращаем знак хмеля, толстое дно, ножку и золотые полосы раухбира.
    g.beginPath();
    g.moveTo(-4,hop-34);g.lineTo(4,hop-34);g.lineTo(5,hop-25);
    g.bezierCurveTo(41,hop-21,20,hop+14,0,hop+34);
    g.bezierCurveTo(-20,hop+14,-41,hop-21,-4,hop-25);g.closePath();
    g.moveTo(-w/2,foot-18);g.quadraticCurveTo(0,foot+54,w/2,foot-18);
    g.lineTo(w/2,base);g.lineTo(-w/2,base);g.closePath();
    if(id===9){
      g.moveTo(-130,540);g.bezierCurveTo(-127,596,127,596,130,540);
      g.lineTo(130,566);g.bezierCurveTo(121,616,-121,616,-130,566);g.closePath()
    }
    g.clip();original();
    return frame
  }
  function emptyGlass(id,{x,y,h},onTray=false){
    // Последний глоток виден до того, как модель добавит бокал в ряд.
    if(!emptyFrames.has(id))emptyFrames.set(id,makeEmpty(id));
    const frame=emptyFrames.get(id);
    const width=h*frame.width/frame.height*aspect;
    if(!onTray)oval(x,y,width*.5,h*.075,'#27100688');
    c.drawImage(frame,x-width/2,y-h,width,h)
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
  const {grips}=GuestSprites;
  function takeOrder(id,i,p,reach,lift){
    const [a,b,tip,grip]=grips[id],top=id<5?0:391,bottom=id<5?391:793;
    const [seatX,y,height]=places[i],h=i===0?400:height;
    const scale=h/(id<5?375:380),sx=scale*aspect;
    // Двигаем всю фигуру за стаканом. При подъёме гость отклоняется назад.
    const extension=unit(((p.x-seatX)/h-.4)/.95);
    const angle=(.03+.42*extension)*reach-.21*lift;
    const width=p.h*frames[id][2]/frames[id][3]*aspect;
    const x=Math.max(seatX,h*.5*aspect);
    const dx=((a+b)/2-tip)*sx,dy=(bottom-grip)*scale;
    const gx=(x-dx)*(1-reach)+(p.x+width*(.23-.15*extension))*reach;
    const gy=(y-dy)*(1-reach)+(p.y-p.h*.44)*reach;
    waist(id,gx+dx*Math.cos(angle)-dy*Math.sin(angle)-(.1+.13*extension)*h*aspect,
      gy+dx*Math.sin(angle)+dy*Math.cos(angle),h,angle,i===3);
    c.save();c.translate(gx,gy);c.rotate(angle);c.scale(sx,scale);
    c.shadowColor='#180702b0';c.shadowBlur=7;c.shadowOffsetY=3;
    c.drawImage(cast[key(id,'catch')],a-tip,top-grip,b-a,bottom-top);
    c.restore()
  }
  function patron(id,i,pose,lean=0){
    const [seatX,y,height]=places[i];
    const h=i===0?400:height;
    const x=i===0?Math.max(seatX,h*.50*aspect):seatX;
    const mood=['waiting','warning','angry'].indexOf(pose);
    const action=mood>=0?'moods':pose==='sip'?'drink':pose;
    const k=key(id,action),img=cast[k];
    const index=pose==='sip'?1:Math.max(0,mood);
    const {dest:[sx,sy,w,bh],pad}=GuestSprites.files[k].frames[index];
    let offset=pose==='push'?h*((id>=7?.12:.18)+lean*.14):0;
    const scale=h/bodyHeight[pose][id];
    if(i===0&&pose==='angry'){
      // У края смещаем кулак в кадр без уменьшения всей фигуры.
      offset=Math.max(0,h*(id===6?.58:.54)*aspect-x)
    }
    const shift=pose==='push' ? .19 : id===7 ? .085 : id===8 ? .025 : .06;
    waist(id,x+offset-shift*h*aspect,y,h,0);
    c.save();c.translate(x+offset,y);
    c.scale(scale*aspect,scale);c.translate(-w/2,-bh+2*pad);
    c.shadowColor='#180702b0';c.shadowBlur=7;c.shadowOffsetY=3;
    c.drawImage(img,sx,sy+pad,w,bh-2*pad,0,0,w,bh-2*pad);
    if(pose==='sip'){
      const [a,,top,,rx,ry,bx,by,r]=GuestSprites.drinkPoses[Slide.names[id]][1];
      c.translate(-a,-top);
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
    const k=key(id,'walk'),img=cast[k];
    let left,top,w,bh;
    if(id<7){
      const j=Math.floor(t*6)%3+(out?3:0);
      bh=id===0?img.height/2:img.height;w=bh*.62;
      top=id===0&&out?bh:0;
      left=(id===0?[304,769,1241,306,767,1240][j]:[0,1,2].includes(id)?197+360*j:222+351*j)-w/2
    }else{
      const j=[2,4,0][id-7]+Math.floor(t*6)%2;
      bh=443;w=245;top=out?444:0;left=[201,495,779,1063,1345,1631][j]-w/2-GuestSprites.files[k].frames[0].x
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
    const rest=effects.rest,sits=pose==='seated',w=627,h=1254;
    function paint(){
      c.translate(sits?1380:1505,sits?331:222);
      c.scale(-.55*aspect,.55);
      c.drawImage(rest,sits?-340:-264,0,w,h)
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
      c.drawImage(art.waiter,0,0,1024,1536);c.restore();
      c.drawImage(effects['mood-'+mood],321,7,320,320)
    }else c.drawImage(art.waiter,0,0,1024,1536);
    c.restore();
    // Поднос и обе руки выступают над кромкой. Маска идёт от локтя к запястью.
    if(!back){
      c.save();c.translate(tray.x,tray.y);c.scale(-k*aspect,k);c.translate(-758,-566);
      c.beginPath();c.moveTo(208,434);c.lineTo(1024,434);c.lineTo(1024,684);
      c.lineTo(470,684);c.lineTo(405,652);c.lineTo(325,644);c.lineTo(245,615);
      c.closePath();c.clip();c.drawImage(art.waiter,0,0,1024,1536);c.restore()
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
      if(step)c.drawImage(effects.throw,...GameSprites.rect('slide/throw',step-1),0,0,724,724);
      else c.drawImage(art.hand,0,0,724,724);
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
  // При постоянном трении пройденный путь растёт по параболе.
  // При перелёте стакан пересекает край с ненулевой скоростью.
  function sliding(origin,landing,t,shot){
    const fraction=shot.fraction??(shot.kind==='break'?Slide.edge/shot.distance:1);
    const elapsed=unit(t)*(1-Math.sqrt(1-fraction));
    return between(origin,landing,elapsed*(2-elapsed)/fraction)
  }
  function draw(s,motion,pull=0,side=0){
    c.setTransform(canvas.width/1672,0,0,canvas.height/845,0,-96*canvas.height/845);
    c.drawImage(art.bar,0,0);
    const shot=s.pending,{id}=s.guests[s.target];
    const origin=shot?.origin||Slide.handAt(side,s.target);
    const t=motion?.t??0;
    const after=t-1;
    const broken=shot?.kind==='break',wrong=shot?.kind==='wrong';
    const collision=shot?.kind==='collision';
    const guestGlass=collision&&shot.slot===-1;
    const leavingAfterWait=shot?.waitPenalty!=null&&after>=.92;
    const landing=shot&&(shot.landing??stop(shot));
    let p=shot&&sliding(origin,landing,t,shot);
    const returning=guestGlass||wrong||shot?.kind==='miss';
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
    const catching=shot?.kind==='hit'&&t>=.66&&after<.67;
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
      if(catching&&i===s.target){
        const retract=ease((after-.12)/.55),lift=Math.sin(retract*Math.PI);
        const caught=after<0?p:between(landing,drinkAt(i),retract);
        caught.y-=lift*places[i][2]*.10;
        // Рисуем пальцы поверх стакана уже при сближении.
        glass(id,caught);
        takeOrder(id,i,caught,ease((t-.66)/.34),lift)
      }else if(serviceRun?.seat===i&&serviceRun.phase>.16&&serviceRun.phase<.77)
        patron(g.id,i,'push',ease((serviceRun.phase-.16)*3.3));
      else patron(g.id,i,pose,ease((after-.42)*4));
      drawEmpties();
      if(finished){
        // Ставим пустой стакан сразу после последнего глотка.
        emptyGlass(g.id,between(drinkAt(i),emptyAt(i,row.length),ease((t-.87)/.42)))
      }else if(g.sips&&!sipping&&!(upset&&guestGlass)){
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
    if(returning){
      p=between(p,tray,ease((after-(wrong?.49:.18))/.56));
      if(after>1.09)p.y-=ease((after-1.09)*2.6)*10
    }
    if(collision&&after>=0){
      const [x,y,h]=places[shot.seat];
      if(guestGlass)glass(id,p);
      splash(after*1.35,guestGlass?drinkAt(shot.seat):landing);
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
      if(wrong&&after>=0&&after<.88){
        const [x,y,h]=places[shot.seat];
        bubble(x+95,y-h-40,'Не моё!')
      }else if(shot.kind==='hit'&&after>0){
        const [x,y,h]=places[s.target];
        p=drinkAt(s.target);
        bubble(s.target>=2?landing.x+171:x+90,y-h-40,shot.perfect?'В точку!':'Спасибо!')
      }
      if(!catching)glass(id,p)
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
  return {ready,prepare,aim,upcoming,resize,draw,orderAt}
}
