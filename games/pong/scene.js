'use strict';

function makeScene(canvas){
  const c=canvas.getContext('2d');
  const images=['../../assets/pub/room.webp',Characters.url('Руки/Бирпонг'),Characters.url('Руки/Бирпонг-хват')]
    .map(src=>Object.assign(new Image(),{src}));
  const [room,hand,closedHand]=images,portraits=[],reactions={};
  async function loadRival(i){
    if(i===undefined)return;
    const set=i===1?'Динарыч':'Группы';
    await Promise.all([GameLoader.image(portraits,i,Characters.url(Club.heroes[i]+'/Портрет')),
      i<4&&GameLoader.image(reactions,set,Characters.url(set+'/Бирпонг'))])
  }
  // Левый верхний угол, ширина корпуса и центр лица в исходной позе.
  const poses=[[-225,81,402,0],[-214,85,402,15],[-203,77,400,0],[-119,98,238,-5],
    [-119,98,238,0],[-119,98,238,0],[-119,98,238,0],[-201,80,402,0]];
  const ready=Promise.all([GameUI.surpriseReady,...images.map(GameLoader.decode)]);
  let width,scale=1;
  const mix=(a,b,t)=>a+(b-a)*t;
  function paint(fill,line,weight){
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=weight;c.strokeStyle=line;c.stroke()}
  }
  function oval(x,y,w,h,...style){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);paint(...style)
  }
  function poly(points,...style){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();paint(...style)
  }
  function gradient(x,y,x2,y2,...colors){
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g
  }
  function resize(){
    const ratio=Math.min(2,devicePixelRatio);
    canvas.width=Math.round(canvas.clientWidth*ratio);
    canvas.height=Math.round(canvas.clientHeight*ratio);
    width=1000*canvas.width/canvas.height;
    scale=Math.min(1.05,width/600)
  }
  // Одна перспектива для стола, стаканов, тени и точки приземления.
  function project(t,x=0){
    const k=1/(1-.55*t);
    return {x:x*k*scale,y:372+283.5*t*k,k}
  }
  function rim(side,{x,z}){
    const t=side===1 ? .285-.105*z : .74+.092*z;
    const p=project(t,x*84),r=37*p.k*scale;
    return {x:p.x,y:p.y-r*1.52,r,h:r*(.29+.23*t)}
  }
  // Рисуем стол один раз. Узор древесины не зависит от случайных бросков соперника.
  function oakTable(){
    const wood=document.createElement('canvas'),g=wood.getContext('2d');
    wood.width=1480;wood.height=648;
    const pixels=g.createImageData(wood.width,wood.height);
    let seed=7621;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const values=Float32Array.from({length:65536},()=>random()-.5);
    function noise(x,y){
      const i=Math.floor(x),j=Math.floor(y),n=i+j*257;
      const a=x-i,b=y-j;
      return mix(mix(values[n&65535],values[(n+1)&65535],a),
        mix(values[(n+257)&65535],values[(n+258)&65535],a),b)
    }
    const edges=[-320,-202,-82,82,196,320];
    const stain=[-14,6,-5,9,-10];
    const knots=[[-260,.58],[-151,.34],[34,.8],[148,.64],[233,.22]];
    for(let row=0;row<wood.height;row++){
      const y=row+352;
      // Обратная проекция переводит строку изображения в координаты доски.
      const k=1+.55*(y-372)/283.5,t=(y-372)/(283.5*k);
      if(t<-.023)continue;
      const length=t*1100;
      for(let col=0;col<wood.width;col++){
        const x=(col-740)/k;
        if(Math.abs(x)>320)continue;
        let board=0;
        while(x>edges[board+1])board++;
        const left=x-edges[board],right=edges[board+1]-x;
        const [cx,ct]=knots[board],dx=x-cx,dy=(t-ct)*530;
        const dist=dx*dx+dy*dy;
        const u=x+dx*1.6*Math.exp(-dist/540)+10*noise(x/80,length/200)
          +3*noise(x/28,length/110)+.6*noise(x/7,length/25);
        const ring=Math.sin(u*.77+noise(u/11,length/160)*5);
        const grain=36*noise(u/13,length/150)+37*noise(u/3,length/90)
          +42*noise(u*1.2,length/20)-28*Math.max(0,ring)**6;
        const pore=18*noise(u*2,length/5)+14*(random()-.5);
        const tone=stain[board]+grain+pore-76*Math.exp(-dist/60)-52*t*t;
        // Отражения двух подвесных ламп на лаке.
        const lamp=(Math.abs(x)-173+16*noise(x/25,y/3))/55;
        const shine=Math.exp(-lamp*lamp-((y-492)**2)/44000)*(56+53*noise(x/14,y/2));
        const seam=Math.min(left,right);
        const bevel=-112*Math.max(0,1.5-seam)+(left<right?27:-36)*Math.max(0,1-Math.abs(seam-2)/2);
        const gloss=shine+bevel+(t<-.014?49:0);
        const i=(row*wood.width+col)*4;
        pixels.data[i]=158+tone+gloss;
        pixels.data[i+1]=81+tone*.68+gloss*.86;
        pixels.data[i+2]=36+tone*.29+gloss*.54;
        pixels.data[i+3]=255
      }
    }
    g.putImageData(pixels,0,0);
    g.translate(740,-352);
    // На столешнице остались неполные следы от кружек и мелкие царапины.
    for(const [x,t,r] of [[-207,.56,36],[152,.41,32],[245,.83,41],[-141,.88,40]]){
      const {y,k}=project(t);
      g.save();g.translate(x*k,y);g.scale(k,.42*k*k);
      for(let i=0;i<32;i++){
        const angle=random()*6;
        g.beginPath();g.arc(0,0,r+random()*3,angle,angle+random()*1.25);
        g.strokeStyle=i%3?'#3f110b15':'#ffe4a321';g.lineWidth=.4+random();g.stroke()
      }
      g.restore()
    }
    for(let i=0;i<420;i++){
      const {y,k}=project(random());
      const x=(random()-.5)*545*k;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+(random()-.5)*42*k,y+(random()-.5)*14*k);
      g.strokeStyle=i%2?'#ffe9be52':'#38140847';g.lineWidth=random()*k;g.stroke()
    }
    return wood
  }
  const oak=oakTable();
  function table(){
    const a=project(-.035,326),b=project(1.03,326);
    poly([[-a.x,a.y],[a.x,a.y],[b.x,b.y],[-b.x,b.y]],'#270f0a');
    c.drawImage(oak,-740*scale,352,1480*scale,648);
    // Выжженное клеймо в центре стола.
    c.save();c.translate(0,project(.46).y);c.scale(scale*.84,.435);
    c.globalAlpha=.72;
    c.shadowColor='#ffc37199';c.shadowOffsetY=1;
    oval(0,0,103,103,null,'#3b160c',5);
    oval(0,0,94,94,null,'#3b160c',2);
    c.textAlign='center';c.fillStyle='#32100a';c.font='italic 900 30px Arial';
    c.fillText('БАРЕВИЧ',0,13);
    c.font='900 23px Arial';c.fillText('★  ★  ★',0,-30);c.fillText('—  •  —',0,57);
    c.restore()
  }
  function cup({x,y,r,h},red){
    c.save();c.translate(x,y);c.scale(r,r);
    const lip=h/r;
    const fill=red?['#6d0f18','#dd2521','#ff5533','#eb2b23','#c61420','#860f1b','#ff5538']:
      ['#102248','#155cb1','#40b6fa','#1982e5','#1463b3','#103467','#2191c8'];
    const enamel=gradient(-1,0,1,0,...fill);
    c.beginPath();c.moveTo(-1,0);c.lineTo(-.74,1.52);
    c.bezierCurveTo(-.7,1.52+lip, .7,1.52+lip, .74,1.52);
    c.lineTo(1,0);c.closePath();paint(enamel,'#210f19',.05);
    for(const v of [.24,.35,.46,1.23,1.34]){
      const w=1-v*.17;
      c.beginPath();c.ellipse(0,v,w,w*lip,0,0,Math.PI);
      paint(null,'#28071e6b',.049);paint(null,'#ffeedf5c',.024)
    }
    poly([[-.65,lip*.85],[-.43,lip],[-.38,1.54],[-.49,1.48]],'#fff8d73c');
    oval(0,.035,1.03,lip+.04,'#3f1015');
    oval(0,0,1.04,lip+.04,'#fff6dc','#3e1a17',.032);
    oval(0,0,.92,lip*.89,gradient(0,-lip,0,lip,'#491509','#d7640a','#ffbb17'));
    oval(0,lip*.17,.84,lip*.64,'#ffdb81');
    oval(.06,lip*.23,.66,lip*.44,'#ec8e13');
    for(let i=0;i<13;i++)oval(.68*Math.cos(i*.5),lip*(.16+.48*Math.sin(i*.5)),.04+i%4*.019,.035,'#fff1c1');
    c.restore()
  }
  function ball(x,y,r){
    const g=c.createRadialGradient(x-.32*r,y-.38*r,0,x,y,r);
    g.addColorStop(0,'#fff');g.addColorStop(.58,'#fffbe6');g.addColorStop(.9,'#e1d3ba');g.addColorStop(1,'#baa697');
    oval(x,y,r,r,g,'#4e2e2099',r*.04)
  }
  // Обе позы рисуем в половину исходного размера. Радиус мяча на новом кадре — 130 пикселей.
  const gripRadius=65;
  function hold(p,gripping,release=0){
    const lift=Math.sin(release*Math.PI);
    c.save();
    c.translate(p.x-p.r*lift*.7,p.y-p.r*lift+release**3*580);
    c.rotate(-.25*lift);
    c.scale(-p.r/gripRadius,p.r/gripRadius);
    if(gripping){
      c.drawImage(closedHand,-794/2,-315/2,512,768);
      c.restore();return
    }
    c.translate(-427,-97);
    c.drawImage(hand,0,0,513,770);
    if(release){c.restore();return}
    ball(427,97,gripRadius);
    // Большой палец проходит перед мячом.
    c.beginPath();c.moveTo(362,136);c.lineTo(394,114);c.lineTo(453,101);
    c.lineTo(462,139);c.lineTo(404,172);c.lineTo(364,166);c.closePath();
    c.clip();c.drawImage(hand,0,0,513,770);c.restore()
  }
  function arc(a,b,t,height){
    return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)-4*t*(1-t)*height,r:mix(a.r,b.r,t)}
  }
  // За дальним рядом высота замаха определяет высоту мяча у соперника.
  // Голова и плечи заданы в координатах исходной позы на сцене.
  function contact(rival,side,point){
    if(side||point.z<2.55)return null;
    const x=rim(1,point).x,y=292-(point.z-2.55)*144;
    const head=Math.hypot((x-poses[rival][3])/45,(y-185)/67)<=1;
    const chest=Math.hypot((x-5)/91,(y-318)/91)<=1;
    return head||chest?{x,y,r:15}:null
  }
  function opponent(rival,flight){
    if(flight?.side===0&&flight.hit>=0&&flight.t>=1){
      const sprite=GameUI.surprised(Club.heroes[rival]);
      if(sprite){
        const width=267*sprite.width/sprite.height;
        c.drawImage(sprite,-width/2,104,width,267);
        return
      }
    }
    if(!flight?.contact||flight.t<1||rival>=4){
      const [x,y,w]=poses[rival],image=portraits[rival];
      if(image?.naturalWidth)c.drawImage(image,x,y,w,w*image.naturalHeight/image.naturalWidth);
      return
    }
    const {Группы:others,Динарыч:reaction}=reactions;
    const look=flight.still||flight.t>=1.45;
    if(rival!==1){
      const col=[0,null,1,2][rival],size=others.naturalWidth/3;
      c.drawImage(others,col*size,look?size:0,size,size,-134,108,268,268);
      return
    }
    const size=reaction.naturalHeight;
    if(look)c.drawImage(reaction,size,0,size,size,-137,119,302,302);
    else c.drawImage(reaction,0,0,size,size,-144,114,306,306)
  }
  function rebound({x,y,r},u){
    if(u<.23){
      c.save();c.translate(x,y);
      for(let i=0;i<9;i++){
        c.rotate(Math.PI*2/9);
        const inner=16+u*115,outer=inner+(1-u/.23)*(i%2?34:49);
        poly([[inner,-5],[outer,0],[inner,5]],i%2?'#fffbd9':'#ffb526','#7a350d',1.4)
      }
      c.restore()
    }
    if(u>=1)return;
    c.save();c.globalAlpha=Math.min(1,(1-u)*5);
    ball(x+(x<0?-1:1)*146*u,y+u*(445*u-193),r+7*u);
    c.restore()
  }
  // Верхняя часть поля остаётся открытой. Кисть движется в пределах досягаемости.
  function grip(pos){
    const size=Math.max(42,Math.min(49,width*.076));
    const r=gripRadius*size/48;
    if(!pos)return {x:Math.min(width*.286,348),y:width<850?604:693,r};
    const edge=width/2-size*1.35;
    return {x:Math.max(-edge,Math.min(edge,(pos.x-.5)*width)),
      y:480+Math.max(0,Math.min(1,pos.y))*420,r}
  }
  // Совмещаем мяч и стакан по горизонтали с учётом перспективы ряда.
  function shot(pos,z){
    const depth=Pong.aim(0,z).z;
    const spacing=rim(1,{x:1,z:depth}).x;
    return Pong.aim(grip(pos).x/spacing,depth)
  }
  function keyboardGrip(point){
    return {x:.5+rim(1,point).x/width,y:.78-(.21+point.z*.095)}
  }
  function draw(s,pos,flight,gripping){
    c.setTransform(canvas.height/1000,0,0,canvas.height/1000,canvas.width/2,0);
    const bg=Math.max(width,1778);
    c.drawImage(room,-bg/2,0,bg,bg*9/16);
    c.fillStyle=gradient(0,0,0,1000,'#1c090933','#15081047','#100608aa');c.fillRect(-width/2,0,width,1000);
    opponent(s.rival,flight);
    table();
    const cups=[];
    for(const team of [1,0]){
      Pong.rack.forEach((pos,i)=>{
        if(!s.racks[team][i])return;
        const p=rim(team,pos);
        cups.push({...p,team});
        c.save();c.translate(p.x+p.r*.15,p.y+p.r*1.62);c.scale(p.r,p.h);
        const shadow=c.createRadialGradient(0,0,.4,0,0,1.4);
        shadow.addColorStop(0,'#220901ed');shadow.addColorStop(1,'#22090100');
        oval(0,0,1.4,1.4,shadow);c.restore();
      })
    }
    cups.sort((a,b)=>a.y-b.y);
    for(const p of cups)cup(p,p.team===1);
    if(!flight)hold(grip(pos),gripping);
    else{
      const {t,side,point}=flight;
      const held=grip(flight.release);
      const from=side?{x:-43,y:312,r:15}:held;
      const b=rim(1-side,point);
      const goal=flight.contact||{x:b.x,y:b.y,r:b.r*.36};
      const height=flight.contact?185:212;
      if(!side&&t===0){hold(held,true);return}
      if(!flight.still&&!side&&t<.48)hold(held,false,t/.48);
      if(flight.still){
        if(!flight.contact)ball(b.x,b.y,goal.r)
      }else if(t<1){
        const p=arc(from,goal,t,height);
        for(let i=5;i>0;i--){
          if(t<i*.023)continue;
          const q=arc(from,goal,t-i*.023,height);
          oval(q.x,q.y,q.r*.74,q.r*.74,'#fff8cd44')
        }
        ball(p.x,p.y,p.r)
      }else if(flight.contact){
        rebound(goal,(t-1)/.9)
      }else{
        const u=(t-1)*2;
        if(flight.hit>=0){
          for(let i=0;i<18;i++){
            const angle=i*2.4;
            const x=b.x+Math.cos(angle)*b.r*(.45+u*1.65);
            const y=b.y-b.r*u*(4+i%4-6*u)+Math.sin(angle)*b.h;
            oval(x,y,(1-u)*5,(1-u)*8,i%2?'#ffba30':'#fff6c1')
          }
        }else{
          ball(b.x+b.r*u*(b.x>0?1:-1),b.y+b.r*(1.9*u-3*u*(1-u)),goal.r)
        }
      }
    }
  }
  return {draw,resize,ready,loadRival,shot,keyboardGrip,contact}
}
