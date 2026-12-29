'use strict';
const Scene=(()=>{
  const g=document.getElementById('scene').getContext('2d');
  const images={},guests=[];
  const locals=['Лена','Герман','Толя'];
  const guestNames=Club.heroes;
  // Исходные кадры розлива из «Ночной смены». Границы по X и опора кулака на листе.
  const night={
    Лена:['Лена-и-Герман',0,640,38,233],
    Герман:['Лена-и-Герман',640,1337,674,235],
    Толя:['Виталя-и-Толя',640,1337,660,234]
  };
  const sheets=guestNames.filter(name=>Characters.sizes[name+'/Краны']).map(name=>name+(night[name]?'-подача':'-краны'));
  const idle=[],poses=[];
  const point=i=>({x:i%2?1090:510,y:i<2?421:794,sign:i%2?-1:1});
  const green='#c7ff60',cream='#fff0c1',gold='#ffbb35',red='#ff5a37';
  const limit=x=>Math.max(0,Math.min(1,x));
  function rect(x,y,w,h,r,fill,line,width=2){
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();
    if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke()}
  }
  function oval(x,y,rx,ry,col){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fill();
  }
  function shine(x,y,r,col){
    const glow=g.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,col);glow.addColorStop(1,col.slice(0,7)+'00');
    g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function label(msg,x,y,n,color=cream,stroke=5,damage=false){
    g.font=n+'px Impact, Arial Narrow, sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.lineJoin='round';g.lineWidth=stroke;g.strokeStyle='#1b0905';g.fillStyle=color;
    if(damage)return Scoreboard.damage(g,msg,x,y,n,stroke);
    if(stroke)g.strokeText(msg,x,y);g.fillText(msg,x,y);
  }
  function grad(x1,y1,x2,y2,colors){
    const c=g.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));return c;
  }
  function poly(points,color){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fillStyle=color;g.fill();
  }
  function crop(img,x,y,w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h);return c;
  }
  // При повороте бармена вправо надпись на груди должна остаться читаемой.
  // Центр принта, ширина, высота и наклон относительно горизонтали.
  const prints=[
    [[375,275,166,135,.125],[380,431,147,129,-.285],[396,327,132,124,0]],
    [[416,253,60,24,-.05],[422,426,67,23,-.35],[384,319,69,32,-.255]],
    [[383,227,128,65,-.08],[401,380,135,62,-.36],[395,304,137,61,-.32]],
    [[401,221,148,30,.02],[368,376,158,24,-.36],[381,290,157,24,-.29]]
  ];
  function reversePrint(frame,[x,y,w,h,angle]){
    const copy=crop(frame,0,0,frame.width,frame.height),ctx=copy.getContext('2d');
    ctx.translate(x,y);ctx.rotate(angle);
    ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
    ctx.scale(-1,1);ctx.rotate(-angle);ctx.drawImage(frame,-x,-y);
    return copy;
  }
  async function load(){
    // У «Идеального налива» и «Четырёх кранов» одни и те же листы гостей.
    const portraits={
      Компания:'Группы/Компания',normalGuests:'Группы/Динарыч-Серёжа/Гости',vovaGuest:'Вова/Гость',
      squat1:'Группы/На-корточках-1',squat2:'Группы/На-корточках-2',
      guests0:'Группы/Лена-Герман/Гости',guests2:'Группы/Виталя-Толя/Гости',
      'Лена-и-Герман':'Группы/Лена-Герман/Розлив','Виталя-и-Толя':'Группы/Виталя-Толя/Розлив'
    };
    const portraitsOnly=guestNames.slice(sheets.length);
    locals.concat(portraitsOnly).forEach(name=>portraits[name]=name+'/Портрет');
    sheets.forEach((key,i)=>portraits[key]=guestNames[i]+'/Краны');
    await Promise.all([...Object.keys(portraits),'tapBar','tapProp'].map(async name=>{
      const im=images[name]=new Image();im.src=portraits[name]?Characters.url(portraits[name]):'../../assets/pub/'+name+'.png';await im.decode();
    }));
    // В порядке guestNames. Ожидание, недовольство, жест ладонью, кулак.
    const frames=[
      ['vovaGuest',[52,515,79,432],[575,1031,100,430],[1114,1550,104,431],[45,493,596,922]],
      ['normalGuests',[8,440,4,320],[445,862,4,320],[880,1308,4,320],[28,434,322,637]],
      ['normalGuests',[8,440,640,918],[445,862,640,918],[880,1308,640,918],[10,426,920,1200]],
      ['guests2',[14,434,2,329],[450,866,2,329],[882,1302,2,329],[6,432,331,651]],
      ['guests0',[19,433,2,311],[440,850,2,311],[874,1290,2,311],[15,433,314,618]],
      ['guests0',[10,430,622,925],[437,853,622,925],[878,1302,622,925],[4,432,927,1200]],
      ['guests2',[10,434,654,943],[441,859,654,943],[882,1302,654,943],[5,426,945,1200]]
    ];
    frames.forEach(([name,...poses],id)=>{
      guests[id]=poses.map(([l,r,t,b])=>crop(images[name],l,t,r-l,b-t));
    });
    // Для ожидания берём те же фигуры, что и в меню выбора.
    for(const frame of [2,0,1,4])idle.push(crop(images.Компания,Math.round(frame*396.6),0,396,793));
    for(const name of locals)idle.push(images[name]);
    for(const [id,name] of sheets.entries()){
      const sheet=images[name],hold=night[guestNames[id]];
      // Первый лист разбит на четыре квадрата, на втором три героя в ряд.
      const squat=id<4?crop(images.squat1,id%2*627,(id>>1)*627,627,627)
        :crop(images.squat2,(id-4)*724,0,724,724);
      if(hold){
        const [file,l,r,x,y]=hold;
        const left=[crop(sheet,0,0,490,887),crop(sheet,490,0,790,887),squat];
        poses.push({left,right:left,shock:crop(sheet,1280,0,470,887),
          hold:crop(images[file],l,0,r-l,1176),grip:[x-l,y,1175]});
        continue;
      }
      // На высоте локтя верхней позе нужно больше места, чем на высоте кисти нижней.
      const upper=crop(sheet,0,0,620,887),lower=crop(sheet,568,0,736,887);
      upper.getContext('2d').clearRect(568,430,52,457);
      lower.getContext('2d').clearRect(0,0,52,430);
      const ink=prints[id],left=[upper,lower,squat];
      poses.push({left,right:left.map((frame,i)=>reversePrint(frame,ink[i])),
        shock:crop(sheet,1304,0,470,887)});
    }
    await GameUI.surpriseReady;
    background();
  }
  function counter(x,y,sign){
    g.save();g.translate(x,y);g.scale(sign,1);
    g.shadowColor='#080304';g.shadowBlur=15;g.shadowOffsetY=16;
    rect(-530,7,614,77,9,'#210c07','#170904',5);
    g.shadowBlur=0;g.shadowOffsetY=0;
    rect(-530,10,610,68,6,grad(0,8,0,76,['#542209','#a0511e','#47200e','#331408','#642809']));
    for(const k of [25,62,70])rect(-530,k,608,3,1,'#190805');
    for(const k of [-481,-254,58]){
      rect(k-15,23,30,51,2,grad(k-16,0,k+16,0,['#44200c','#ce7c38','#64300d','#a05e2a','#321509']),'#160906');
      oval(k,34,4,4,'#30160c');oval(k,64,4,4,'#221008');
    }
    poly([[-530,-52],[33,-52],[87,16],[85,26],[-530,26]],'#1b0904');
    const wood=grad(0,-50,0,22,['#6c2d0b','#b06428','#793813','#b55e1f','#d98934']);
    poly([[-530,-48],[31,-48],[84,20],[-530,20]],wood);
    g.save();g.clip();
    for(let i=0;i<96;i++){
      const a=-510+((i*97)%594),b=-48+((i*29)%65);
      oval(a,b,13+i%87,.4+(i%7)*.09,i%3?'#3c160740':'#ffb64651');
    }
    for(const dy of [-31,-13,4])rect(-530,dy,610,2,0,'#2c100889');
    g.restore();
    rect(-530,19,613,4,1,'#f2ad50');
    // Носик крана совмещён с горлышком, основание стоит за бутылкой.
    oval(-198,-20,57,12,'#150a06bb');
    const k=.236;
    g.drawImage(images.tapProp,-1095*k,-21-1245*k,1254*k,1254*k);
    rect(-85,-18,148,34,5,'#402414','#c1864d',2);
    for(let j=0;j<20;j++)rect(-79+j*7,-13,4,22,2,'#ac8c68');
    g.restore();
  }
  function background(){
    g.drawImage(images.tapBar,0,85,1600,855);
    rect(0,92,1600,848,0,'#0e060747');
    shine(800,565,424,'#f78a232e');
    for(const i of [2,3,0,1]){const {x,y,sign}=point(i);counter(x,y,sign)}
    images.base=crop(g.canvas,0,0,1600,940);
  }
  const glass=new Path2D('M-16 -157 Q-19 -151 -15 -147 L-18 -115 C-20 -100 -36 -99 -36 -77 L-36 -12 Q-36 0 -25 0 H25 Q36 0 36 -12 L36 -77 C36 -99 20 -100 18 -115 L15 -147 Q19 -151 16 -157 Z');
  function bottle(x,y,level,time,closed=false,foam=0,tilt=0,falling=false){
    g.save();g.translate(x,y);
    if(!falling)oval(0,1,43,9,'#170603ba');
    g.rotate(tilt);
    g.lineWidth=6;g.strokeStyle='#170806';g.stroke(glass);
    g.fillStyle=grad(-36,0,36,0,['#180e0c','#cbab8588','#482f2266','#36221c88','#8a735770','#25150e']);g.fill(glass);
    g.save();g.clip(glass);
    if(level>0){
      const h=7+level*108+foam*27;
      g.fillStyle=grad(-35,0,35,0,['#723004','#f89b05','#ffd545','#eb8101','#a34204']);
      g.fillRect(-38,-h,76,h-3);
      for(let j=0;j<20;j++){
        const dy=(time*.085+j*23)%Math.max(1,h-7);
        oval((j*19)%58-29,-5-dy,1.3,1.6,'#ffeeb999');
      }
      const top=-h+4;
      rect(-38,top-5,76,11,0,cream);
      for(let i=-6;i<=6;i++)oval(i*6,top+Math.sin(time*.008+i*7)*2,6,5,'#fffae4');
    }
    g.fillStyle=grad(-36,0,36,0,['#1e0604cc','#ffffff10','#ffffff11','#310a0011','#250a00aa']);
    g.fillRect(-36,-160,72,160);
    rect(-29,-84,6,65,3,'#fff6dcaa');rect(25,-76,3,50,2,'#fffae671');rect(-12,-148,4,36,2,'#fffcd89e');
    g.restore();
    g.lineWidth=2;g.strokeStyle='#f9dfa2b0';g.stroke(glass);
    rect(-18,-159,36,9,3,closed?'#bd6d0d':'#4c3525',closed?'#ffe9a7':'#f0d7b6');
    if(closed){
      for(let j=-15;j<=16;j+=6)rect(j,-158,2,8,1,'#ffdb5e');
      if(level===1){
        oval(0,-53,25,26,'#16492b');label('Б',0,-52,32,green,2);
      }
    }
    g.restore();
  }
  // Координаты ладони и высота подошв. Стоя, в выпаде, на корточках.
  const palms=[
    [[48,165],[19,532],[19,264,600]],
    [[22,175],[46,531],[13,271,600]],
    [[27,175],[17,525],[20,269,604]],
    [[56,174],[33,519],[20,270,604]],
    [[93,174,864],[61,542,857],[41,335,674]],
    [[46,181,867],[19,521,855],[26,335,674]],
    [[57,172,870],[21,518,859],[30,335,674]]
  ];
  function bartender(s,frac,impact){
    const id=s.station,hero=s.hero;
    g.save();oval(800,885,193,19,'#0c0504bf');
    g.shadowColor='#1a0705';g.shadowBlur=14;g.shadowOffsetY=7;
    if(!poses[hero]){
      const frame=images[guestNames[hero]],w=690*frame.width/frame.height;
      const x=id<0?800:point(id).x+point(id).sign*184;
      g.drawImage(frame,x-w/2,209,w,690);
    }else if(impact&&(s.over||id<0||s.taps[id].phase==='idle'||s.taps[id].phase==='spill')){
      // Испуг не прерывает работу у следующей бутылки.
      g.drawImage(poses[hero].shock,622,222,360,680);
    }else if(id<0){
      const frame=idle[hero],w=690*frame.width/frame.height;
      g.drawImage(frame,800-w/2,209,w,690);
    }else{
      const {x,y,sign}=point(id),row=id>>1;
      const frame=s.squat?2:row;
      const p=s.taps[id],handY=y-(row?146:74);
      const pose=poses[hero],holding=pose.hold&&row===0&&p.phase!=='serve';
      const [hx,hy,floor=867]=holding?pose.grip:palms[hero][frame];
      const k=(886-handY)/(floor-hy);
      const push=p.phase==='serve'?14*Math.sin(Math.PI*limit((s.turn+frac-p.at)/8)):0;
      g.translate(x+sign*((row?16:33)-push),handY);g.scale(sign*k,k);
      const frames=sign>0?pose.left:pose.right;
      g.drawImage(holding?pose.hold:frames[frame],-hx,-hy);
    }
    g.restore();
  }
  function guest(p,s,age,still){
    const {x,y,sign}=point(p.id);
    const spill=p.phase==='spill',broken=spill&&p.broken&&age<Pour.spillDuration(p.id);
    const short=p.phase==='serve'&&p.level<1;
    const angry=short?(p.level<.5?3:2):spill?2:p.phase==='pour'&&s.turn>=p.ready?1:0;
    const precise=p.phase==='serve'&&p.level===1&&p.at===p.ready;
    const surprise=(precise||broken)&&GameUI.surprised(guestNames[p.guest]);
    const sprite=surprise||guests[p.guest][angry];
    const h=168,w=h*sprite.width/sprite.height;
    g.save();g.translate(x-sign*371,y-25);
    if(sign<0&&(surprise||p.guest!==2))g.scale(-1,1);
    if(p.phase==='idle')g.globalAlpha=.78;
    if(p.phase==='serve')g.translate(0,-5*Math.sin(Math.PI*age/Pour.flight));
    if(broken&&!still){
      const jump=Math.sin(Math.PI*limit((age-Pour.impact(p.id))/10));
      g.translate(-18*jump,-13*jump);
    }
    g.shadowColor='#0b0404';g.shadowOffsetY=5;g.shadowBlur=10;
    g.drawImage(sprite,-w/2,-h,w,h);g.restore();
    if(short){
      const words=p.level===0?'Пустая?!':p.level<.5?'Это всё?!':'Долей!';
      label(words,x-sign*371,y-211,30,p.level<.5?red:gold,6);
    }else if(broken||p.phase==='serve'){
      const words=broken?['Ну вот!','За что?!','Опять?!','Ой!','Мимо!','Осколки!','Эх…']:
        p.at===p.ready?['Ого!','Класс!','Во!','Браво!','Спасибо!','Отлично!','Красота!']:['Успел!'];
      label(words[p.guest%words.length],x-sign*371,y-211,30,broken?red:green,6);
    }
  }
  function flinch(hero){
    const cry=['Ё-моё!','Минус тара!','Вот блин!','Ой-ой!','Упс!','Да ладно!','Эх!','Вот так смена!'][hero];
    g.save();g.translate(800,151);g.rotate(-.05);
    g.shadowColor='#210805';g.shadowBlur=8;g.shadowOffsetY=5;
    for(const [k,col] of [[1,'#240c09'],[.93,gold],[.86,'#741d0b']]){
      poly([[-164,-30],[-106,-25],[-119,-51],[-37,-34],[4,-52],[41,-36],[130,-51],
        [112,-21],[162,-23],[137,3],[163,35],[74,28],[81,49],[11,35],[-38,60],
        [-45,33],[-154,41],[-132,5]].map(([x,y])=>[x*k,y*k]),col);
      g.shadowBlur=g.shadowOffsetY=0;
    }
    label(cry,0,1,39,cream,5);g.restore();
  }
  function tap(s,p,time,frac,hover,focus){
    const {x,y,sign}=point(p.id),age=s.turn+frac-p.at;
    const active=p.phase==='pour',selected=s.station===p.id;
    const full=active&&s.turn>=p.ready;
    const level=active?limit(age/(p.ready-p.at)):0;
    const foam=full?limit((s.turn+frac-p.ready)/(p.until-p.ready)):0;
    const urgent=foam>.53;
    const short=p.phase==='serve'&&p.level<1;
    const color=p.phase==='spill'||(urgent&&!selected)?red:short?gold:full||p.phase==='serve'?green:selected?gold:cream;
    if(active)shine(x,y-57,96,(full?color:gold)+(full?'88':'35'));
    const led=selected||full||p.phase==='serve'||p.phase==='spill';
    const center=x-sign*213;
    if(led||hover===p.id){
      g.save();g.shadowBlur=14;g.shadowColor=color;
      rect(center-284,y+16,568,5,2,led?color:'#ffd99688');g.restore();
    }
    rect(x-39,y+23,78,56,12,led?color:'#291610',focus===p.id?'white':led?'#fff8d5':'#b17f4b',focus===p.id?5:3);
    label(['↖','↗','↙','↘'][p.id],x,y+52,38,led?'#2a0d05':cream,0);
    if(active){
      // Уровень пива, пена и струя движутся независимо.
      const stream=grad(x-5,0,x+5,0,['#d57f04','#fff39a','#fc9e06']);
      rect(x-5,y-200,10,186-level*107-foam*24,3,stream);
      for(let j=0;j<3;j++)oval(x-3,y-196+((time*.14+j*11)%34),1.3,4,'#fffddf');
      bottle(x,y,level,time,false,foam);
      for(const d of selected?[-sign]:[-1,1])poly([[x+d*25,y-115],[x+d*40,y-121],[x+d*40,y-109]],green);
      if(full){
        const cx=x-sign*105;
        label(selected?'БЕРУ!':urgent?'СРОЧНО!':'ГОТОВО',cx,y-149,27,color);
      }
    }else if(p.phase==='serve'){
      const u=limit(age/10),v=1-(1-u)**2;
      bottle(x-sign*v*286,y-5*v,p.level,time,true,0,-sign*.12*Math.sin(Math.PI*u));
      label(p.level===0?'0':'+'+p.points,x-sign*68,y-85-age*4,40,p.level===0?red:color);
    }else if(p.phase==='spill'){
      label('−1',x-sign*102,y-127,36,red,5,true);
    }else{
      bottle(x,y,0,time);
    }
  }
  // Бутылка соскальзывает с края стойки, поворачивается и падает на пол.
  function accident(p,age,time,still){
    const {x,y,sign}=point(p.id);
    const hit=Pour.impact(p.id),floor=887;
    if(age>=Pour.spillDuration(p.id))return;
    g.save();g.translate(x,0);g.scale(sign,1);
    const end=p.id<2?158:118;
    const slide=limit(age/5);
    const fall=limit((age-5)/(hit-5));
    const dx=62*slide**2+(end-62)*fall;
    if(!still&&age<hit){
      const tilt=.25*slide**2+fall*1.14;
      const bottom=y+21*slide**2+(floor-y-21)*fall**2-34*Math.sin(tilt);
      oval(0,y,32+25*slide,8,'#ffb53380');
      oval(dx,floor,20+47*fall,5+5*fall,'#150801a0');
      bottle(dx,bottom,1,time,false,1,tilt,true);
      // Пена и брызги вылетают из горлышка по касательной.
      const mx=dx+155*Math.sin(tilt),my=bottom-155*Math.cos(tilt);
      for(let j=-4;j<=4;j++){
        oval(mx+j*4,my-4+Math.sin(j*4+age)*5,8,7+3*Math.cos(j*2),cream);
        oval(mx+j*5-slide*(18+j*4),my-10-slide*(25-j*j),2,3,'#fff8dd');
      }
    }else{
      const u=still ? .68 : limit((age-hit)/13);
      const spread=1-(1-u)**3;
      g.translate(end+64,floor);
      g.globalAlpha=limit((1-u)*5);
      oval(0,0,50+spread*90,14+spread*7,'#431501ce');
      oval(-5,-4,45+spread*85,12+spread*6,'#ed8905df');
      for(let i=0;i<20;i++){
        const side=i%2?1:-1;
        const radius=(43+(i*47)%110)*spread;
        const bounce=4*u*(1-u);
        const h=still?0:bounce*(34+(i*23)%74);
        const xx=side*radius,yy=(i%5)*5-18;
        oval(xx,yy,7,3,'#fff0c1de');
        oval(xx*.85,yy-h*.62,4,5,i%3?'#ffc746':cream);
        g.save();g.translate(xx,yy-h);g.rotate(i+side*u*5);
        const w=5+i%6;
        poly([[-w,-6],[2,-10],[w,12],[-w,3]],i%3?'#a1cfcdcf':'#f9ebc8e8');
        g.strokeStyle='#fff9e2';g.lineWidth=2;g.stroke();
        g.restore();
      }
      if(!still&&u<.32){
        shine(0,-12,100,'#fff7c599');
        for(let i=0;i<7;i++){
          g.save();g.rotate(i*.43-1.29);
          poly([[-5,-19],[0,-95+i%2*37],[5,-19]],cream);g.restore();
        }
      }
    }
    g.restore();
  }
  function draw(s,time,frac=0,hover=-1,focus=-1,finish=0,still=false){
    g.drawImage(images.base,0,0);
    const impact=s.taps.find(p=>p.phase==='spill'&&p.broken&&s.turn-p.at+frac+finish<Pour.spillDuration(p.id));
    bartender(s,frac,impact);
    for(const p of s.taps){guest(p,s,s.turn-p.at+frac+finish,still);tap(s,p,time,frac,hover,focus)}
    if(impact)flinch(s.hero);
    for(const p of s.taps){
      if(p.phase==='spill')accident(p,s.turn-p.at+frac+finish,time,still);
    }
  }
  return {load,draw,guestNames,locals};
})();
