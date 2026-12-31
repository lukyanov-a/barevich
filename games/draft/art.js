'use strict';
const BarArt=(()=>{
  const canvas=document.querySelector('#scene canvas'),g=canvas.getContext('2d');
  const counter=document.createElement('canvas');
  const guest=document.getElementById('guest');
  let w,h,offset,guestWidth,guestX,guestY,wide;
  function resize(){
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return;
    wide=r.width>=r.height*1.1;
    // В кадре остаются три постоянных гостя, заказчик и рука на рычаге.
    const unit=wide?Math.min(r.width/1100,r.height/478):Math.min(r.width/446,r.height/630);
    w=r.width/unit;h=r.height/unit;
    // Расстояние от гостя до крана не зависит от ширины экрана.
    offset=w/2+(wide?24:-10);
    guestY=h-(wide?113:330);
    const gap=wide?66:44;
    const font=parseFloat(getComputedStyle(guest).fontSize)/unit;
    const room=guestY-5.8*font-34;
    guestWidth=Math.min(wide?280:218,wide?w*.205:offset-gap-12,room/.81);
    guestX=offset-gap-guestWidth/2;
    const labelX=Math.max(guestX,guest.offsetWidth/(2*unit)+6);
    guest.style.left=labelX/w*100+'%';
    guest.style.top=(guestY-guestWidth*.81-22)/h*100+'%';
    const density=Math.min(2,Math.max(1.25,devicePixelRatio),3200/r.width);
    canvas.width=Math.round(r.width*density);canvas.height=Math.round(r.height*density);
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    g.imageSmoothingQuality='medium';
    const depth=h-guestY+2;
    const height=Math.ceil(depth*canvas.height/h);
    if(counter.width!==canvas.width||counter.height!==height){
      counter.width=canvas.width;counter.height=height;
      drawCounter(depth);
    }
  }
  const pictures={};
  const regulars=['Гостья','Гостья в фиолетовом','Байкер'];
  const visitorArt={};
  function guestFiles(s){
    const name=guestNames[guestId(s)];
    return {
      idle:GuestSprites.url(GuestSprites.key(name,'idle')),
      moods:GuestSprites.url(GuestSprites.key(name,'moods')),
      wow:GuestSprites.url(GuestSprites.key(name,'wow'))
    }
  }
  function loadGuest(s,stage){
    return GameLoader.bundle(visitorArt,guestFiles(s),stage)
  }
  function nextGuest(s){
    const index=s.index+1,last=s.orders.length-1;
    if(index>last)return;
    const next={hero:s.hero,index,critic:index===last};
    if(guestId(next)!==guestId(s))GameLoader.prefetch(Object.values(guestFiles(next)))
  }
  async function load(s){
    const drinks=regulars.map(name=>GameLoader.image(pictures,name,GuestSprites.url(GuestSprites.key(name,'drink'))));
    await Promise.all([loadGuest(s),...drinks,...['lever','pulling','pulled','grip','fridges','tapProp'].map(async name=>{
      const img=pictures[name]=new Image();
      img.src=name==='tapProp'?'../../assets/pub/tapProp.webp':name==='fridges'?'../../assets/draft/fridges.webp':
        Characters.url('Руки/Налив/'+name);
      await GameLoader.decode(img);
    })]);
  }
  function grad(x,w,...colors){
    const c=g.createLinearGradient(x,0,x+w,0);
    colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));return c;
  }
  function box(x,y,w,h,r,fill,line,width=2){
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();
    if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke()}
  }
  function oval(x,y,w,h,fill){
    g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
  }
  function label(msg,x,y,color,size=17){
    g.font='900 '+size+'px Arial';g.textAlign='center';g.textBaseline='middle';
    g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#230c06';g.strokeText(msg,x,y);
    g.fillStyle=color;g.fillText(msg,x,y);
  }
  const guestNames=['Динарыч','Серёжа','Лена','Герман','Виталя','Толя'];
  function regular(i,x,width,sipping,flip){
    const name=regulars[i],pose=Number(sipping);
    const [left,right,,bottom,rx,ry,bx,by,r]=GuestSprites.drinkPoses[name][pose];
    const key=GuestSprites.key(name,'drink');
    const {x:srcX,y:srcY,w:sw,h:sh}=GuestSprites.files[key].frames[pose];
    const scale=width/(right-left);
    g.save();
    g.translate(x,guestY);g.scale(flip?-scale:scale,scale);
    g.translate(-(left+right)/2,-bottom);
    g.drawImage(pictures[name],...GuestSprites.rect(key,pose),srcX,srcY,sw,sh);
    // Стекло и ручка уже на спрайте. Пиво рисуем внутри стенок, от ободка до дна.
    g.translate(rx,ry);
    const angle=Math.atan2(bx-rx,by-ry),depth=Math.hypot(bx-rx,by-ry);
    g.rotate(-angle);
    g.beginPath();g.roundRect(-r,0,2*r,depth,5);g.clip();
    const level=sipping?10:17;
    g.transform(1,Math.tan(angle),0,1,0,level);
    g.fillStyle=grad(-r,2*r,'#bb5308','#ffd34e','#f59a0b','#c35909');
    g.fillRect(-r,0,2*r,depth);
    g.fillStyle='#fff3cb';g.fillRect(-r,-10,2*r,11);
    g.fillStyle='#ffffff80';g.fillRect(-r+4,-10,3,depth);
    g.restore()
  }
  function seats(sipping){
    if(!wide)return;
    // Слева оставляем место заказчику, справа учитываем локоть бармена.
    const left=guestX-guestWidth/2,right=w-offset-298;
    const width=Math.min(196,left*.49);
    regular(0,left*.25,width,sipping===0,false);
    regular(1,left*.75,width,sipping===1,true);
    regular(2,w-right/2,Math.min(221,width*1.14),sipping===2,true)
  }
  // Небольшой перелив удивляет гостя. При большом промахе он сердится.
  function visitor(ctx,s,x,y,width,progress=1){
    const name=guestNames[guestId(s)],r=s.result;
    const surprise=r?.reaction==='over'&&r.rank===2&&visitorArt.wow;
    const pulse=Math.sin(progress*Math.PI)*(1-progress);
    let frame=0;
    if(r&&r.reaction!=='perfect'){
      frame=1;
      if(r.spill)frame=3;
      else if(progress>=.26&&r.reaction==='under')frame=2;
      else if(progress>=.26&&!r.rank)frame=3;
      // При переливе гость отшатывается от бокала.
      if(r.reaction==='over')x-=width*.055*pulse;
    }
    const [left,right,top,bottom]=GuestSprites.poses[name][frame+1];
    const height=width*(bottom-top)/(right-left);
    if(surprise){
      const size=height*surprise.width/surprise.height;
      ctx.drawImage(surprise,x-size/2,y-height,size,height);
    }else{
      const action=frame?'moods':'idle';
      const rect=GuestSprites.rect(GuestSprites.key(name,action),frame?frame-1:0);
      ctx.drawImage(visitorArt[action],...rect,x-width/2,y-height,width,height)
    }
    if(!r)return;
    // Знак у виска появляется один раз. Он остаётся в кадре до следующего заказа.
    ctx.save();
    ctx.translate(x+width*.32,y-height*.76);
    const k=width/200*(1+pulse*(r.rank===2 ? .32 : .7));
    ctx.scale(k,k);ctx.rotate(.18);
    ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle='#210d09';
    if(r.reaction==='spill'){
      ctx.fillStyle='#ff4733';
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.moveTo(3,-20);ctx.quadraticCurveTo(0,-1,20,-3);
        ctx.lineTo(20,-10);ctx.quadraticCurveTo(8,-7,10,-20);ctx.closePath();
        ctx.stroke();ctx.fill();ctx.rotate(Math.PI/2);
      }
    }else{
      const under=r.reaction==='under',perfect=r.reaction==='perfect';
      const symbol=perfect?'✦':under?'?':'!';
      ctx.font='900 48px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=perfect?'#c2ff76':under?'#ffcd49':'#7eeaff';
      ctx.strokeText(symbol,0,0);ctx.fillText(symbol,0,0);
    }
    ctx.restore();
  }
  function portrait(canvas,s){
    visitor(canvas.getContext('2d'),s,canvas.width/2,canvas.height,canvas.width);
  }
  function guestId(s){
    const choices=[2,4,0,3,1,2,4].filter(i=>guestNames[i]!==Club.heroes[s.hero]);
    return s.critic?(s.hero===6?4:5):choices[s.index%choices.length];
  }
  function fridges(){
    // В исходнике за стеклом пять секций. Таблички над дверцами оставляем за кадром.
    const image=pictures.fridges;
    const scale=Math.max(w/1010,guestY/362);
    const width=w/scale;
    g.drawImage(image,(image.width-width)/2,362,width,guestY/scale,0,0,w,guestY);
    box(0,0,w,guestY,0,'#14050854');
  }
  // Рисунок цельной столешницы сохраняем между кадрами налива.
  function drawCounter(depth){
    const c=counter.getContext('2d');
    c.scale(counter.width/w,counter.height/depth);
    function band(y,height,...colors){
      const shade=c.createLinearGradient(0,y,0,y+height);
      colors.forEach((v,i)=>shade.addColorStop(i/(colors.length-1),v));
      c.fillStyle=shade;c.fillRect(0,y,w,height);
    }
    // Закруглённый край с латунной вставкой и креплениями.
    function edge(y){
      band(y,24,'#ed9846','#883813','#45150b','#220c06','#110605');
      band(y+2,2,'#ffca73','#ce6a22');
      band(y+17,5,'#2c0f05','#ffe397','#b46521','#3a1305');
      for(let x=w/2%108;x<w;x+=108){
        const metal=c.createRadialGradient(x-1,y+9,0,x,y+11,4);
        ['#fff6bb','#dc842c','#481604','#180902'].forEach((v,i)=>metal.addColorStop(i/3,v));
        c.fillStyle=metal;c.beginPath();c.arc(x,y+11,4,0,2*Math.PI);c.fill();
      }
    }
    band(0,depth,'#59200e','#813818','#491709','#722708','#471708');
    // Волокна идут вдоль стойки. Одинаковый узор при повторной отрисовке.
    let seed=43;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<depth*w/56;i++){
      const x=rand()*(w+280)-280,y=rand()*depth,l=14+rand()*266;
      const bend=Math.sin(y*.16+x*.009)*11;
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+l*.25,y+bend,x+l*.68,y-bend,x+l,y);
      c.bezierCurveTo(x+l*.68,y-bend+rand()*2,x+l*.25,y+bend+rand()*2,x,y);
      c.fillStyle=rand()<.62?'#23060535':'#ffb35836';c.fill();
    }
    const sheen=c.createLinearGradient(0,0,w,0);
    ['#18060794','#ffb04e44','#380c0644','#ffcb763b','#380c0644','#ffad4944','#18060794']
      .forEach((v,i)=>sheen.addColorStop(i/6,v));
    c.fillStyle=sheen;c.fillRect(0,0,w,depth);
    // В лаке отражается подсветка холодильников.
    for(const x of [w*.16,w*.82]){
      for(let i=0;i<depth*2;i++){
        const y=rand()*depth,r=rand()**2*46+3;
        c.fillStyle='#ffcb7520';
        c.fillRect(x+(rand()-.5)*35-r,y,r*2,rand()*1.6);
      }
    }
    band(0,6,'#240a04','#ffcb71','#ae501f','#713417');
    if(!wide){
      // На телефоне за рабочей поверхностью виден приподнятый край со стороны гостя.
      edge(48);
      band(72,100,'#120907','#26100cbb','#34110a00');
    }
    edge(depth-24);
  }
  function coaster(x,y){
    g.save();g.translate(x,y);g.scale(1,.27);
    oval(0,8,66,66,'#1a0606b0');
    oval(0,0,65,65,'#311307');oval(0,0,63,63,'#cb8742');
    oval(0,0,60,60,'#271613');oval(0,0,54,54,'#98622a');oval(0,0,52,52,'#271613');
    g.scale(1,1.8);label('БАРЕВИЧ',0,0,'#d7984f',20);
    g.restore();
  }
  // Передний край поддона ближе к игроку.
  function tray(){
    g.save();
    g.translate(0,449);g.scale(1,.76);
    g.beginPath();
    g.moveTo(-124,-32);g.lineTo(124,-32);g.lineTo(148,29);g.lineTo(-148,29);g.closePath();
    g.lineJoin='round';
    g.lineWidth=9;g.strokeStyle='#1b0e08';g.stroke();
    g.lineWidth=5;g.strokeStyle=grad(-148,296,'#825234','#fbd188','#653617','#f0b462','#542512');g.stroke();
    g.fillStyle=grad(-130,260,'#28191a','#564036','#291b18');g.fill();
    for(let i=-12;i<=12;i++){
      g.beginPath();g.moveTo(i*9.5,-25);g.lineTo(i*11,22);
      g.lineWidth=6;g.strokeStyle='#0f0909';g.stroke();
      g.lineWidth=1;g.strokeStyle='#907053';g.stroke();
    }
    g.restore();
  }
  const outlet=204;
  function tap(pull){
    // Колонна за краном. Фланец, клапан и носик обращены к бармену.
    const tap=pictures.tapProp;
    g.save();
    g.translate(0,66);g.scale(.3,.3);
    // В месте бокового отвода продолжаем правую кромку колонны по левой.
    g.drawImage(tap,0,0,530,229,-261,0,530,229);
    g.drawImage(tap,0,228,324,243,-261,228,324,243);
    g.drawImage(tap,0,470,530,784,-261,470,530,784);
    g.scale(-1,1);
    g.drawImage(tap,110,228,90,243,-151,228,90,243);
    g.restore();
    valve();
    lever(pull);
  }
  function valve(){
    const brass=r=>grad(-r,2*r,'#3b1608','#bd6317','#ffedac','#e79e3d','#662700','#ffce72','#411803');
    const bronze=grad(-36,72,'#190e0e','#9a7660','#2c1810','#130b0b','#69401d');
    oval(0,158,43,43,'#160a06');
    oval(0,158,40,40,brass(40));
    oval(0,158,37,37,bronze);
    for(let i=0;i<8;i++){
      const x=32*Math.cos(i*Math.PI/4),y=158+32*Math.sin(i*Math.PI/4);
      oval(x,y,3.8,3.8,'#180b05');oval(x,y-1,2.7,2.7,'#c27b35');oval(x-1,y-2,1.3,1,'#ffec9e');
    }
    box(-12,169,24,outlet-169,5,brass(12),'#190c05',3);
    box(-14,outlet-9,28,8,2,brass(14),'#271008');
    oval(0,outlet,14,4,'#ffcc6d');oval(0,outlet,11,3,'#220e04');
    box(-14,124,28,19,3,brass(14),'#271008',3);
    oval(0,161,27,28,'#170905');oval(0,161,25,26,brass(25));
    oval(0,162,20,20,'#3d1c0c');oval(0,161,17,17,brass(17));
    oval(0,161,12,12,bronze);oval(0,161,8,8,brass(8));
  }
  function lever(pull){
    // Боковой рычаг смещён к бармену. Носик остаётся над центром бокала.
    g.save();
    const brass=grad(85,30,'#562405','#fff1ac','#e68a30','#6b3006','#ffcc61');
    const pipe=g.createLinearGradient(0,145,0,171);
    ['#632700','#ffe796','#d07818','#7a3506','#ffc477'].forEach((v,i)=>pipe.addColorStop(i/4,v));
    box(34,145,82,26,10,pipe,'#271008',3);
    box(42,141,10,34,3,pipe,'#311704',2);
    box(85,145,30,84,12,brass,'#271008',3);
    box(79,180,42,10,3,grad(79,42,'#712c08','#ffdb75','#8b4106'),'#311704');
    g.translate(100,228);
    oval(0,0,24,24,'#1b0803');
    oval(0,0,21,21,grad(-21,42,'#532207','#ffdf81','#ce740c','#733307'));
    oval(0,0,15,15,'#341405');
    oval(0,0,10,10,grad(-10,20,'#964e09','#ffdf81','#ad5e09'));
    const angle=pull*1.48;
    const x=42*Math.sin(angle),y=-134*Math.cos(angle);
    // В каждой фазе масштаб одинаков для кисти и всего предплечья.
    if(pull<.33){
      const k=.306;
      g.rotate(.25*pull);
      g.scale(k,k);
      g.drawImage(pictures.lever,-115,-533);
    }else{
      g.save();g.rotate(Math.atan2(x,-y));
      const length=Math.hypot(x,y);
      box(-6,-length,12,length,3,grad(-6,12,'#713307','#ffdb75','#8b4106'),'#311704');
      g.restore();
      g.translate(x,y);
      g.rotate(-.08);
      if(pull<.83){
        const k=.301+.024*pull;
        g.scale(k,k);
        g.drawImage(pictures.pulling,-193,-151);
      }else{
        const k=.25+.02*pull;
        g.scale(k,k);
        g.drawImage(pictures.pulled,-204,-214);
      }
    }
    g.restore();
  }
  // Точка хвата на левой стенке чаши. Флейту и вайцен удобнее брать ниже расширения.
  const grips={
    'Кружка':[-72,357],'Тюльпан':[-76,334],'Пинта':[-70,339],'Вайцен':[-43,329],
    'Снифтер':[-89,341],'Флейта':[-39,354],'Кубок':[-78,323],'Танкард':[-82,350]
  };
  function hold(beer,pose,release,front){
    if(release>=1)return;
    const [x,y]=grips[beer.glass];
    g.save();
    const grip=pose.ring(y,-x);
    g.translate(-grip.rx-100*release,grip.y-grip.ry*.28+240*release);
    g.rotate(-pose.sin*.24);
    g.scale(.235,.235);
    g.translate(-650,-264);
    if(front){
      // Тот же спрайт в тех же координатах. Поверх стекла виден только большой палец.
      g.beginPath();g.moveTo(500,430);
      g.bezierCurveTo(580,335,620,347,659,311);
      g.lineTo(750,220);g.lineTo(930,212);g.lineTo(928,276);
      g.bezierCurveTo(850,325,800,348,764,360);
      g.bezierCurveTo(702,390,703,458,670,527);
      g.quadraticCurveTo(633,583,503,601);g.closePath();g.clip();
    }
    g.drawImage(pictures.grip,0,0);
    g.restore();
  }
  // Струя попадает на дальнюю стенку. По стеклу пиво растекается шире.
  function pour(beer,stream,time,pose,start,surface){
    const shape=shapes[beer.glass],rim=pose.ring(shape.top,shape.widths[0]);
    const width=7+stream*10;
    const contact=Math.min(surface,rim.y+rim.ry+(.5*rim.rx*pose.cos)/Math.max(.01,pose.sin));
    box(-width/2,start,width,contact-start+2,3,grad(-width/2,width,'#ffe9ae',beer.color,beer.color,'#ffc975'));
    if(contact<surface){
      const half=width*.84;
      box(-half,contact-3,half*2,surface-contact+4,5,grad(-half,half,beer.head,beer.color,beer.color,beer.head));
    }
    for(let i=0;i<8;i++){
      const t=(time*.002+i/8)%1;
      oval((i%3-1)*width*.22,start+(contact-start)*t*t,1.3,4,'#ffffbead');
      oval(Math.sin(i*9)*22*t,contact-14*4*t*(1-t),3*(1-t),3*(1-t),beer.head);
    }
  }
  function draw(s,liquid,foam,stream,pull=0,time=0,served=0,reaction=1,sipping=-1){
    const beer=Draft.beers[s.beer];
    g.clearRect(0,0,w,h);
    fridges();
    seats(sipping);
    visitor(g,s,guestX,guestY,guestWidth,reaction);
    g.drawImage(counter,0,guestY-2,w,h-guestY+2);
    // Подставка целиком помещается между гостем, поддоном и кромкой.
    const servingX=wide?Math.min(guestX,offset-218):guestX;
    const servingY=wide?h-46:guestY+28;
    if(wide)coaster(servingX,servingY);
    g.save();g.translate(offset,h-500);
    tray();tap(pull);
    const release=Math.min(1,served*2);
    const slide=Math.max(0,served*2-1);
    // Левая рука наклоняет бокал вместе с открытием крана. По мере наполнения
    // бармен выпрямляет его, чтобы пена не коснулась нижнего края венчика.
    const shape=shapes[beer.glass],pose=glassPose(shape,pull*(1-release),liquid+foam);
    const lift=(13+3*pull)*(1-release);
    // На телефоне ставим бокал на приподнятый край стойки перед гостем.
    const scale=.94+((wide ? .52 : guestWidth/510)-.94)*slide;
    const base=463+(servingY-(h-500+463))*slide;
    const x=(servingX-offset)*slide;
    oval(x,base,88*scale,11*scale,'#15080894');
    g.translate(x,base-lift);
    g.scale(scale,scale);g.translate(0,-463);
    hold(beer,pose,release,false);
    const {top,rim}=drawGlass(g,beer,liquid,foam,time,pose,surface=>{
      if(stream)pour(beer,stream,time,pose,463+(outlet-base+lift)/scale,surface);
    });
    if(s.result?.spill){
      for(const [x,h] of [[-rim,75],[-rim+17,39],[rim-26,52],[rim-9,104]])box(x,top-5,13,h,7,beer.head);
      for(let i=0;i<=18;i++)oval(rim*(i/9-1),top-i%3*3,11,10+i%6,beer.head);
    }
    hold(beer,pose,release,true);
    g.globalAlpha=1-served;
    const ty=pose.surface(s.target);
    g.setLineDash([9,4]);
    for(const [width,ink] of [[6,'#182815'],[3,'#b1ff66']]){
      g.beginPath();g.moveTo(-99,ty);g.lineTo(89,ty);g.lineWidth=width;g.strokeStyle=ink;g.stroke();
    }
    g.setLineDash([]);
    box(-152,ty-16,56,32,8,'#162610','#aeff60');
    label(s.target+'%',-124,ty+1,'#c7ff79',21);
    if(s.liquid&&!s.result?.spill){
      const value=Draft.finalLevel(s);
      const reading=pose.axis(shape.top+(shape.base-shape.top)*.78);
      label(value+'%',0,reading,Math.abs(value-s.target)<=2?'#c7ff79':'#fff4c9',28);
    }
    g.restore();
  }
  const preview=document.getElementById('sample').getContext('2d');
  function sample(beer){
    preview.clearRect(0,0,160,180);
    preview.save();preview.scale(.7,.7);preview.translate(shapes[beer.glass].handle?95:114,-218);
    drawGlass(preview,beer,71,21,0);
    preview.restore();
  }
  return {draw,load,loadGuest,nextGuest,guestId,resize,sample,portrait};
})();
