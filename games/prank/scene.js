'use strict';
// Сцена глазами гостя. Центры предметов совпадают с кнопками в обоих вариантах раскладки.
function counter(canvas,portrait,motion){
  const g=canvas.getContext('2d');
  const images=['../../assets/prank/Стойка.webp',GameSprites.url('prank/props'),
    GameSprites.url('prank/hands'),GameSprites.url('prank/grip'),GameSprites.url('prank/toss'),
    '../../assets/prank/Пакости.webp','../../assets/prank/Краны.webp'].map(src=>Object.assign(new Image(),{src}));
  const ready=Promise.all(images.map(GameLoader.decode));
  const [wood,props,hands,grip,toss,extras,wall]=images;
  // Нижние контуры тряпки, кисти и рукава на портретах 460 × 460.
  // Они идут от локтя к пальцам в порядке персонажей из меню.
  const sleeves=[
    'L425 379 Q424 395 403 400 Q371 420 317 424 L249 431 Q226 447 208 444',
    'L422 386 Q416 405 384 410 L350 423 Q312 429 256 425 L253 431 L225 431 L211 440 L207 441',
    'L425 377 Q423 396 401 401 Q369 423 309 426 L269 430 L241 437 Q222 449 209 446',
    'L437 395 Q436 421 418 425 Q382 452 272 446 L243 452 L218 453 L205 454 L181 454',
    'L390 397 Q390 427 366 435 Q343 452 284 454 Q214 455 190 459',
    'L423 397 Q423 427 390 439 Q362 454 292 455 Q234 454 190 459',
    'L418 397 Q419 428 390 439 Q352 455 290 455 Q232 454 188 459',
    'L414 370 Q414 395 392 401 Q357 421 321 423 L260 428 L256 435 L233 436 L215 442 L207 442'
  ].map(line=>new Path2D('M0 300 H460 V360 '+line+' V460 H0 Z'));
  let w,h,compact;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    compact=getComputedStyle(canvas).getPropertyValue('--compact')==='1';
    const k=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
    g.setTransform(k,0,0,k,0,0)
  }
  function oval(x,y,rx,ry,fill){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill()
  }
  function prop(n,x,y,size,angle=0){
    g.save();g.translate(x,y);g.rotate(angle);
    g.drawImage(props,...GameSprites.scaled('prank/props',n*724,0,724,724),-size/2,-size,size,size);
    g.restore()
  }
  function hand(n,x,y,size){
    // Точки привязки — орех между пальцами и кончик указательного пальца.
    const [sx,sy]=n===1?[.15,.14]:[.116,.081];
    // Нижний край первого предплечья чуть заходит в соседнюю ячейку.
    const inset=n===1?56:0;
    g.drawImage(hands,...GameSprites.rect('prank/hands',n-1),x-size*sx+size*inset/724,y-size*sy,size*(1-inset/724),size)
  }
  function wet(x,y,r,fade){
    g.save();g.translate(x,y);g.scale(r,r*.32);g.globalAlpha=fade;
    g.lineCap='round';
    oval(0,0,1.08,1.12,'#71300966');
    for(const [color,width,offset] of [['#441808',.2,.08],['#ffb430',.15,0],['#fff2a1',.055,-.05]]){
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(0,offset,1,.28,Math.PI*2+.14);g.stroke()
    }
    for(let i=0;i<34;i++){
      const a=i*2.4,d=i%3===0?1.18+(i%7)*.07:.96;
      const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
      oval(dx,dy,.038+i%4*.019,.08+i%5*.024,'#ffb83c');
      oval(dx-.014,dy-.044,.03,.052,'#fff6ca')
    }
    g.strokeStyle='#ffcb6bc4';g.lineWidth=.11;g.beginPath();
    g.moveTo(-.5,.9);g.quadraticCurveTo(.1,1.54,1.8,1.22);g.stroke();g.restore()
  }
  function nut(x,y,r){
    g.drawImage(toss,...GameSprites.rect('prank/toss',0),x-1.4*r,y-1.27*r,2.8*r,2.54*r)
  }
  // Границы шести рисунков на листе. Точка привязки — центр предмета.
  const cuts=[[60,84,394,371],[560,68,390,394],[1011,85,508,380],
    [48,550,424,440],[579,586,348,358],[1022,571,482,400]];
  function sprite(i,x,y,width,angle=0,flat=1){
    const [sx,sy,sw,sh]=cuts[i],height=width*sh/sw;
    g.save();g.translate(x,y);g.scale(1,flat);g.rotate(angle);
    g.drawImage(extras,sx,sy,sw,sh,-width/2,-height/2,width,height);
    g.restore()
  }
  // Координаты носиков на стене 2172 × 724. Стена не зависит от позы бармена.
  const spouts=[150,359,567,777,986,1191,1400,1609,1817,2025];
  // Пятый кран в центре экрана. Бармен закрывает собой кран и бокал.
  function tapX(sx,wallWidth){
    return w/2+(sx-spouts[4])*wallWidth/2172
  }
  function tapAt(guest,size,wallWidth){
    let tap=w/2;
    for(const sx of spouts){
      const x=tapX(sx,wallWidth);
      if(x<size/2||x>w-size/2)continue;
      if(Math.abs(x-guest)<Math.abs(tap-guest))tap=x
    }
    return tap
  }
  function draw(s,fraction){
    if(!w||!h||!wood.naturalWidth)return;
    const a=s.active,id=a?.id,phase=a?clamp((a.step+fraction)/a.total):0;
    const reduce=motion.matches;
    const flying=Pranks.inFlight(s);
    const p=reduce&&a ? (flying?.87:.48) : phase;
    const center=w/2,edge=h*.535,base=h*(compact?.727:.822);
    const scale=compact?Math.min(w*.29,h*.17):Math.min(w*.145,h*.265);
    const cup=scale,bowl=scale*.86;
    const mx=compact?w/6:w*1.5/7,px=center,bx=w-mx;
    const front=h*(compact?.906:.822);
    const unit=compact?Math.min(w*.21,h*.125):scale*.88;
    const nx=compact?w/8:w*.5/7,ix=compact?w*3/8:w*2.5/7,cx=w-ix,dx=w-nx;
    const stage=Pranks.bellStage(s),far=stage===1||stage===2;
    const bell=scale*(far ? .52 : .73),by=base-(far?scale*.38:0);
    const wiping=s.wiping,watching=Pranks.watching(s);
    const walking=Pranks.walking(s),right=s.look==='right';
    const pose=Pranks.pose(s);
    const hit=Pranks.hit(s),pour=pose==='pour'||pose==='shoulder',polish=pose==='polish'||pose==='eyes';
    const normalSize=Math.min(w*.74,h*.49);
    const pourSize=Math.min(w*.61,h*.423);
    const size=pour?pourSize:normalSize;
    const stride=Math.min(w*.30,w*.5-normalSize*.35)/4;
    const wallWidth=Math.max(w*1.12,Math.min(w*1.76,edge*3));
    const progress=reduce?0:fraction;
    const shift=stride*Pranks.position(s,progress);
    const scrub=wiping&&!reduce?Math.cos((s.steps-fraction)*1.6)*scale*.21:0;
    const warning=Pranks.warning(s);
    const recoil=hit&&!reduce?Math.sin(progress*Math.PI):0;
    const work=pour||polish||hit;
    const x=pour?tapAt(center+shift,size,wallWidth):work?Math.max(size*.46,Math.min(w-size*.46,center+shift)):center+shift+scrub;
    // Середина шага — верхняя точка. Стойка скрывает пояс на всём пути.
    const rise=walking&&!reduce?Math.sin(progress*Math.PI)*size*.036:0;
    const bottom=work?edge+size*(hit?.062:.021):edge+(watching ? .045*h : 0)+size*(wiping ? .12 : walking ? .105 : .05)-rise;
    const contact=x-size*.21;
    function bartender(){
      g.save();
      const pose=new DOMMatrix();
      if(hit){
        pose.translateSelf(x,bottom).rotateSelf(6*recoil).translateSelf(-x,-bottom)
      }else if(warning&&!reduce&&!pour){
        // При наклоне оставляем тряпку на месте.
        const pivot=wiping?contact:x;
        pose.translateSelf(pivot,bottom).rotateSelf(right?3.15:-3.15).translateSelf(-pivot,-bottom)
      }
      pose.translateSelf(x-size/2,bottom-size).scaleSelf(size/portrait.width);
      if(wiping){
        oval(contact,bottom-size*.014,size*.155,size*.025,'#1c080276');
        // Кромка скрывает корпус. На столешнице лежат рукав, кисти и тряпка.
        const visible=new Path2D();
        visible.rect(0,0,w,edge);
        visible.addPath(sleeves[s.rival],pose);
        g.clip(visible)
      }
      g.transform(pose.a,pose.b,pose.c,pose.d,pose.e,pose.f);
      g.drawImage(portrait,0,0);
      if(pose==='polish'&&!reduce){
        const k=portrait.width,gleam=Math.sin(progress*Math.PI);
        g.translate(k*(s.steps%2?.42:.47),k*(.74+.12*progress));
        g.fillStyle='#fffcdf';g.rotate(.26);
        g.fillRect(-k*.037*gleam,-1,k*.074*gleam,2);
        g.fillRect(-1,-k*.05*gleam,2,k*.10*gleam)
      }
      g.restore()
    }
    g.clearRect(0,0,w,h);
    g.drawImage(wall,tapX(0,wallWidth),0,wallWidth,edge);
    g.fillStyle='#16080470';g.fillRect(0,0,w,edge);
    if(work||!wiping&&!watching)bartender();
    g.drawImage(wood,0,edge,w,h-edge);
    g.fillStyle='#ffbb58';g.fillRect(0,edge,w,2);
    const shade=g.createLinearGradient(0,edge,0,h);
    shade.addColorStop(0,'#1c08012b');shade.addColorStop(.63,'#290d0244');shade.addColorStop(1,'#0e0302e0');
    g.fillStyle=shade;g.fillRect(0,edge,w,h-edge);
    const mark=key=>center+stride*Pranks.items[key].clean-size*.21;
    const markX=mark('mug'),markY=edge+size*.1;
    const iceX=mark('ice')+unit*.12,crumbX=mark('crackers')+unit*.21;
    const clearing=wiping?clamp((s.steps-fraction-2.95)/2):1;
    if(s.ring&&s.mess==='mug'||id==='mug'&&p>.42){
      const fade=s.mess==='mug'?clearing:1;
      wet(markX,markY,scale*.33,fade);
      wet(markX+scale*.23,markY+scale*.08,scale*.3,fade*.7);
    }
    const slide=id==='ice'?clamp((p-.14)/.65):0;
    const cube=unit*.56;
    const iceY=markY+cube*.36;
    const frostX=ix+(iceX-ix)*slide,frostY=front+(iceY-front)*slide;
    function ice(x,y,r){
      oval(x,y,r*.56,r*.13,'#160805a3');
      sprite(1,x,y-r*.46,r)
    }
    const tip=id==='crackers'?Math.sin(p*Math.PI):0;
    const trayX=cx+(crumbX-cx)*tip+unit*.34*tip,trayY=front-h*(compact?.21:.12)*tip;
    function scatter(t,fade){
      g.save();g.globalAlpha=fade;
      for(let j=0;j<13;j++){
        const f=clamp((t-.24-j*.019)*2.12);
        if(!f)continue;
        const toX=crumbX+Math.cos(j*2.4)*unit*(.25+.045*(j%7));
        const toY=markY+unit*(.08+.13*Math.sin(j*2.4)+.04*(j%4));
        const x=toX*f+(trayX-unit*.39)*(1-f),y=toY*f+(trayY-unit*.21)*(1-f);
        const r=unit*(.119+.017*(j%4));
        oval(x,y,r*.64,r*.26,'#21080388');
        sprite(4,x,y-r*.55-1.6*unit*f*(1-f),r,f*5+j)
      }
      g.restore()
    }
    if(s.ring&&s.mess==='crackers')scatter(1,clearing);
    if(id==='crackers')scatter(p,1);
    if(!work&&(wiping||watching))bartender();
    if(hit&&!reduce){
      // Предмет отскакивает от бармена и падает за кромку стойки.
      const t=progress,side=s.last==='coaster'?1:-1;
      const tx=x+size*(s.last==='coaster'?.08:-.06),ty=edge-size*(s.last==='coaster'?.51:.72);
      const fx=tx+side*size*.34*t,fy=ty-size*.29*t+size*1.1*t*t;
      g.save();g.beginPath();g.rect(0,0,w,edge);g.clip();
      g.globalAlpha=clamp(1.7-t*2);
      if(s.last==='peanut')nut(fx,fy,scale*.058);
      else if(s.last==='napkin')sprite(0,fx,fy,unit*.29,t*6);
      else sprite(3,fx,fy,unit*.42,t*10,.46+.35*t);
      g.globalAlpha=clamp(1-t*1.5);
      g.strokeStyle='#ffe8a6';g.lineCap='round';g.lineWidth=Math.max(2,size*.013);
      for(let j=0;j<7;j++){
        const angle=j*2*Math.PI/7,d=size*(.1+.2*t);
        g.beginPath();g.moveTo(tx+Math.cos(angle)*d,ty+Math.sin(angle)*d);
        g.lineTo(tx+Math.cos(angle)*(d+size*.062),ty+Math.sin(angle)*(d+size*.062));g.stroke()
      }
      g.restore()
    }
    // Лёд лежит у ближнего края тряпки.
    if(s.ring&&s.mess==='ice'){
      g.save();g.globalAlpha=clearing;
      oval(iceX,iceY,cube*.52,cube*.16,'#79d7ff70');
      oval(iceX-cube*.46,iceY+cube*.16,cube*.13,cube*.055,'#b3edffb0');
      ice(iceX,iceY,cube*.7*(.24+clearing*.76));
      g.restore()
    }
    const lift=id==='mug'?Math.sin(p*Math.PI):0;
    const mugX=mx+(markX-mx)*lift,mugY=base+(markY-base)*lift;
    for(const [key,x,y,r] of [['mug',mugX,mugY,cup*.44],['peanut',px,base,bowl*.55],['bell',bx,by,bell*.5]]){
      if(!s.stock[key])continue;
      oval(x,y-r*.05,r*1.1,r*.26,'#18040275');oval(x,y-r*.06,r*.88,r*.18,'#1204039c')
    }
    if(s.stock.peanut)prop(1,px,base,bowl);
    if(s.stock.bell)prop(2,bx,by,bell,id==='bell'&&p>.71&&!reduce?.08*Math.sin(p*56):0);
    if(stage===2){
      oval(bx-bell*.73,by,bell*.32,bell*.13,'#c7d7de');
      oval(bx-bell*.73,by,bell*.26,bell*.08,'#596068')
    }
    if(id==='mug'){
      const height=Math.max(cup*2.35,(h-mugY)*1.78);
      g.drawImage(grip,mugX-.125*height,mugY-.411*height,height*2/3,height)
    }else if(s.stock.mug)prop(0,mx,base,cup);
    // Ближний ряд. Стопка салфеток остаётся, с неё летит один комок.
    const paper=unit*.84,disc=unit*.91;
    if(s.stock.napkin){
      oval(nx,front,paper*.54,paper*.13,'#18040287');
      sprite(5,nx,front-paper*.28,paper,0,.78)
    }
    if(s.stock.ice&&id!=='ice')ice(ix,front,cube);
    if(s.stock.crackers){
      oval(trayX,front,unit*.46,unit*.11,'#18040287');
      sprite(2,trayX,trayY-unit*.34,unit,-tip*1.06)
    }
    if(s.stock.coaster&&id!=='coaster'){
      oval(dx,front,disc*.52,disc*.13,'#18040287');
      sprite(3,dx,front-disc*.2,disc,0,.53)
    }
    const target=x+(walking?(right?1:-1)*size*.055:0);
    if(id==='napkin'||id==='coaster'){
      const paperBall=id==='napkin';
      const ox=paperBall?nx:dx,oy=front-(paperBall?paper*.56:disc*.2);
      const wind=clamp(p/.37),t=clamp((p-.37)/.61);
      const startX=ox+(center-ox)*.23*wind,startY=oy-h*.13*wind;
      const targetY=edge-size*(paperBall?.72:.51);
      const arc=h*(paperBall?.235:.073)*4*t*(1-t);
      const fx=startX+(target-startX)*t,fy=startY+(targetY-startY)*t-arc;
      const reach=Math.max(h*.58,unit*2.5);
      if(!t)hand(2,startX,startY,reach);
      else if(!flying)g.drawImage(toss,...GameSprites.rect('prank/toss',1),startX-.22*reach,startY-.19*reach+h*.52*t,reach*2/3,reach);
      if(paperBall)sprite(0,fx,fy,unit*(.53-.26*t),-t*7);
      else sprite(3,fx,fy,disc*(1-.56*t),t*13,.53+.3*wind-.48*Math.sin(t*Math.PI))
    }else if(id==='ice'){
      ice(frostX,frostY,cube*(1-.3*slide));
      hand(2,frostX+cube*.19,frostY-cube*.14+h*.46*clamp((p-.79)/.21),h*.58)
    }else if(id==='crackers'){
      hand(2,trayX+unit*.23,trayY-unit*.27+h*.37*clamp((p-.79)/.21),h*.58)
    }else if(id==='peanut'||id==='bell'&&far){
      const lift=clamp(p*3),release=clamp((p-.46)*3.2);
      const x=px+scale*.12,y=base-bowl*(.42+.5*lift)+release*h*.54;
      const reach=Math.max(h*.61,scale*1.86);
      if(p<=.46)hand(1,x,y,reach);
      else{
        // На кадре выпуска орех и раскрытая кисть движутся раздельно.
        if(!flying)g.drawImage(toss,...GameSprites.rect('prank/toss',1),x-.22*reach,y-.19*reach,reach*2/3,reach);
        const t=clamp((p-.46)/.51);
        const tx=id==='bell'?bx:target;
        const ty=id==='bell'?by-bell*.85:edge-size*.74;
        const bounce=id==='bell'&&stage===2;
        const u=bounce?Math.min(t/.7,1):t;
        let fx=x+(tx-x)*u,fy=(base-bowl*.92)*(1-u)+ty*u-h*.21*4*u*(1-u);
        if(bounce){
          fx-=bell*.73*Math.min(t/.7,(1-t)/.3);
          fy+=bell*.85*Math.min(t/.7,(1-t)/.3)
        }
        nut(fx,fy,scale*(.091-.047*t))
      }
    }else if(id==='bell'){
      const reach=clamp(Math.sin(p*Math.PI)*1.13);
      hand(2,bx+(1-reach)*scale*.42,by-bell*.88+(1-reach)*h*.47,h*.58)
    }
  }
  return {ready,resize,draw}
}
