'use strict';
function tavern(canvas,buttons){
  const c=canvas.getContext('2d'),art={};
  const view=roomCamera(canvas),layer=$('places'),controls=[...buttons,$('kitchen')];
  const floor=document.createElement('canvas'),bg=floor.getContext('2d');
  const files={Диваны:Compact.hall.Диваны,Гопник:Compact.hall.Гопник,idle:'characters/Официант/Посуда'};
  const area=(key,...box)=>Compact.rect(files[key],...box);
  const local={room:'../../assets/hall/room.webp',door:'../../assets/hall/entrance.webp',dishes:'../../assets/dishes/Посуда.webp',
    furniture:GameSprites.url('dishes/furniture'),steps:GameSprites.url('dishes/steps'),
    npc:GameSprites.url('hall/dance'),Вонючка:GameSprites.url('dishes/odor')};
  const ready=Promise.all([...Object.keys(files),...Object.keys(local)].map(key=>
    GameLoader.image(art,key,local[key]||Compact.url(files[key]))));
  function oval(g,x,y,w,h,fill,edge,line=1){
    g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);
    if(fill){g.fillStyle=fill;g.fill()}
    if(edge){g.lineWidth=line;g.strokeStyle=edge;g.stroke()}
  }
  function shade(x,y,r,color){
    const glow=bg.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);glow.addColorStop(1,'#ffb54100');
    bg.fillStyle=glow;bg.fillRect(x-r,y-r,2*r,2*r)
  }
  const D=Dishes;
  function cloud(p){
    const {x,y}=point(p);
    c.save();c.translate(x,y);
    c.scale(dx/100,dy/100);
    c.fillStyle='#bad1182b';c.fillRect(-48,-48,96,96);
    const vapor=c.createRadialGradient(0,0,3,0,0,51);
    vapor.addColorStop(0,'#ddff59ce');vapor.addColorStop(1,'#86c40200');
    oval(c,0,0,50,48,vapor);
    for(const [a,b,r] of [[-25,9,17],[2,14,20],[25,7,17],[-16,-12,14],[14,-12,17],[-26,-34,5],[26,-35,7]])
      oval(c,a,b,r,r,'#a5cb2787','#edff895e',2);
    c.strokeStyle='#e8fd68';c.lineWidth=3;c.setLineDash([12,6]);c.strokeRect(-46,-46,92,92);
    c.restore()
  }
  let w,h,unit,dx,dy,top,left,portrait,places;
  function point(p){
    const a=p%D.width,b=Math.floor(p/D.width);
    return {x:left+dx*((portrait?b:a)+.5),y:top+dy*((portrait?a:b)+.5)}
  }
  function cell(e){
    const hit=view.point(e);
    const x=Math.floor((hit.x-left)/dx),y=Math.floor((hit.y-top)/dy);
    const col=portrait?y:x,row=portrait?x:y;
    return col>=0&&col<D.width&&row>=0&&row<D.grid.length?col+row*D.width:-1
  }
  function direction(x,y){return portrait?y+x*D.width:x+y*D.width}
  function resize(){
    portrait=canvas.clientHeight>canvas.clientWidth*1.07;
    w=floor.width=portrait?780:1500;
    h=floor.height=portrait?1500:780;
    view.resize(w,h);
    bg.imageSmoothingQuality='high';
    const cols=portrait?D.grid.length:D.width,rows=portrait?D.width:D.grid.length;
    const wall=Math.min(h*(portrait?.078:.135),w*.15);
    dx=Math.min(w*.966/cols,1.85*(h-wall)/rows);
    dy=Math.min((h-wall)*.985/rows,dx*1.22);
    unit=Math.min(dx,dy*1.38);
    left=(w-cols*dx)/2;top=(h-rows*dy+wall)/2;
    bg.drawImage(art.room,0,0,1586,239,0,0,w,wall);
    bg.drawImage(art.room,0,239,1586,753,0,wall,w,h-wall);
    bg.fillStyle='#28090869';bg.fillRect(0,wall,w,h-wall);
    for(const x of [0,w/2,w])shade(x,h*.48,unit*4,'#ffb54133');
    const sofa=[248,740,1273];
    let couch=0,plank=0;
    for(const [p,key] of [...D.map].entries()){
      const {x,y}=point(p);
      if(D.walkable(p)){
        bg.strokeStyle='#ffd9a920';bg.lineWidth=1;
        bg.strokeRect(x-dx/2,y-dy/2,dx,dy)
      }
      bg.save();
      bg.shadowColor='#160608';bg.shadowBlur=unit*.1;bg.shadowOffsetY=unit*.05;
      if(key==='F'||key==='B'&&p!==D.barrel){
        bg.drawImage(art.furniture,...GameSprites.rect('dishes/furniture',key==='F'?0:1),x-unit*.45,y-dy*.48,unit*.9,dy*.96)
      }
      if(key==='S'||key==='H'){
        const next=point(p+(key==='S'?D.width:1));
        bg.translate((x+next.x)/2,(y+next.y)/2);
        if(portrait)bg.rotate(Math.PI/2);
        const a=portrait?dy:dx,b=portrait?dx:dy;
        if(key==='S')bg.drawImage(art.Диваны,...area('Диваны',sofa[couch++%3]-214,30,428,950),-a*.45,-b*.98,a*.9,b*1.96);
        else bg.drawImage(art.furniture,...GameSprites.rect('dishes/furniture',2+plank++%2),-a*.99,-b*.45,a*1.98,b*.9)
      }
      bg.restore()
    }
    const door=point(D.kitchen);
    shade(door.x,door.y,unit*1.45,'#54fff59e');
    bg.drawImage(art.door,door.x-unit*.46,door.y-dy*.94,unit*.85,dy*1.34);
    oval(bg,door.x,door.y+dy*.32,unit*.44,dy*.14,'#24dfb979','#7bffe1',2);
    places=D.tables.map(point);
    const k=view.scale;
    controls.forEach((b,i)=>{
      const {x,y}=i===D.sink?door:places[i];
      Object.assign(b.style,{left:x*k+'px',top:y*k+'px',width:dx*k+'px',height:dy*k+'px',
        fontSize:Math.max(11,Math.min(23,unit*k*.265))+'px'})
    })
  }
  const frames={
    glass:[122,18,142,213],mug:[479,17,200,217],
    sauce:[59,272,267,227],bone:[434,272,271,229]
  };
  // Выбираем рисунок по комплекту, чтобы он сохранился на подносе.
  const sets={
    g:['glass'],p:['sauce'],gp:['mug','bone'],gg:['glass','mug'],pp:['sauce','bone'],
    ggp:['glass','mug','bone'],gpp:['glass','sauce','bone']
  };
  const dishes=items=>sets[items];
  function piece(g,key,x,y,height){
    const [sx,sy,sw,sh]=frames[key],width=height*sw/sh;
    g.drawImage(art.dishes,sx,sy,sw,sh,x-width/2,y-height,width,height)
  }
  function dish(g,items,x,y,k){
    g.save();g.translate(x,y);g.scale(k,k);
    const n=items.length;
    // У тройки два предмета стоят сзади, третий ближе к краю.
    const layout=n===1?[[0,40,89]]:n===2?[[-28,24,72],[29,36,64]]:
      [[-29,9,59],[25,10,55],[5,43,54]];
    for(const [j,key] of dishes(items).entries()){
      const [cx,base,h]=layout[j];
      oval(g,cx,base-3,h*.37,7,'#250e07a8');
      piece(g,key,cx,base,h)
    }
    g.restore()
  }
  function table(g,i,t){
    const {x,y}=places[i];
    g.save();g.translate(x,y);g.scale(unit/160,Math.min(dy/125,unit/147));
    oval(g,0,19,78,54,'#1b0807a8');
    oval(g,0,10,74,50,'#542308','#210d07',4);
    oval(g,0,2,74,50,'#331710',t?'#ffce67':'#9f6134',3);
    g.save();oval(g,0,0,67,44);g.clip();
    g.drawImage(art.room,474,441,283,185,-68,-45,136,90);
    g.restore();
    for(let n=0;n<16;n++){
      const a=n*Math.PI/8;
      oval(g,70*Math.cos(a),46*Math.sin(a)+1,1.8,1.5,'#ecc279')
    }
    if(t){
      dish(g,t,0,0,1);
    }else{
      oval(g,0,0,67,44,'#1f060746');
      oval(g,0,1,25,20,'#361908a0');
      g.strokeStyle='#c1e886';g.lineWidth=5;g.beginPath();g.moveTo(-12,0);g.lineTo(-4,8);g.lineTo(13,-9);g.stroke()
    }
    oval(g,-56,30,20,20,'#2c130b','#da9a45',2);
    g.fillStyle='#ffe2a2';g.font='bold 28px Arial';g.textAlign='center';g.fillText(i+1,-56,40);
    g.restore()
  }
  function waiter(g,x,y,size,flip,tray,frame){
    g.save();g.translate(x,y);g.scale((flip?-1:1)*size/790,size/790);
    oval(g,-96,-10,frame?259:160,29,'#1c080787');
    g.translate(-260,-790);
    // Положение рук и подноса постоянно. На шаге меняется поза ниже пояса.
    if(frame){
      g.drawImage(art.steps,...GameSprites.rect('dishes/steps',frame===1?0:1),-98,368,544,422);
      g.drawImage(art.idle,...area('idle',0,0,1024,717),0,0,527,369)
    }else g.drawImage(art.idle,0,0,527,790);
    const items=tray.flatMap(dishes);
    for(const [j,key] of items.entries()){
      const at=395+(j-(items.length-1)/2)*39;
      piece(g,key,at,294+(j%2)*4,key==='glass'||key==='mug'?61:40)
    }
    g.restore()
  }
  const guests=[
    {key:'Гопник',color:'#64caff',crop:i=>area('Гопник',[65,728,1443][i],0,600,724)},
    {key:'npc',color:'#ff81eb',crop:i=>GameSprites.rect('hall/dance',i)},
    {key:'Вонючка',color:'#ffc456',crop:i=>GameSprites.rect('dishes/odor',i/2)}
  ];
  function arrow(i,p,q){
    if(q===p)return;
    const a=point(p),b=point(q),color=guests[i].color;
    c.save();c.translate(b.x,b.y);
    c.fillStyle=color+'38';c.fillRect(-dx*.47,-dy*.46,dx*.94,dy*.92);
    c.strokeStyle=color;c.lineWidth=Math.max(1,unit*.024);
    c.strokeRect(-dx*.47,-dy*.46,dx*.94,dy*.92);
    c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    const r=Math.min(dx,dy)*.34;
    c.scale(r,r);
    c.beginPath();c.moveTo(-.87,-.33);c.lineTo(-.08,-.33);
    c.lineTo(-.08,-.85);c.lineTo(.94,0);c.lineTo(-.08,.85);
    c.lineTo(-.08,.33);c.lineTo(-.87,.33);c.closePath();
    c.lineJoin='round';c.lineWidth=.25;c.strokeStyle='#240f23';c.stroke();c.fillStyle=color;c.fill();
    c.restore()
  }
  function guest(i,p,q,turn,t,near,player){
    const {key,color,crop}=guests[i],a=point(p),b=point(q);
    const walking=p!==q&&t>.08&&t<.92;
    const pose=i===2?(near?2:0):walking?(turn%4<2?0:2):1;
    const [sx,sy,sw,sh]=crop(pose);
    const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
    // В тесном проходе оставляем лица и кольцо официанта видимыми.
    const close=Math.max(0,1-Math.abs(x-player.x)/dx-Math.max(0,Math.abs(y-player.y)/dy-1));
    const behind=y<player.y?close:0;
    const shift=(player.flip?-1:1)*unit*.24*behind;
    const height=Math.min(unit*1.17,dy*(1.29-(y>player.y ? .35*close : 0)));
    const width=height*sw/sh;
    const aboveTable=cell=>D.tables.includes(cell+direction(0,1))?1:0;
    const lift=Math.max(.16*behind,.21*(aboveTable(p)*(1-t)+aboveTable(q)*t));
    c.save();c.translate(Math.max(width/2,Math.min(w-width/2,x+shift)),y+dy*(.39-lift));
    oval(c,0,-dy*.06,unit*.36,dy*.13,'#260e09cc',color,Math.max(1,unit*.028));
    if(b.x<a.x||b.x===a.x&&x>player.x)c.scale(-1,1);
    c.shadowColor=color+'99';c.shadowBlur=unit*.16;
    c.drawImage(art[key],sx,sy,sw,sh,-width/2,-height,width,height);
    c.restore()
  }
  function draw(s,move){
    const size=Math.min(unit*1.34,dy*1.56);
    const at=point(s.pos);
    let {x,y}=at,flip=s.facing<0,frame=0;
    const from=move?point(move.from):at;
    if(move){
      x=from.x+(x-from.x)*move.t;y=from.y+(y-from.y)*move.t
    }
    // Камера следует за шагом. Покачивание и толчки двигают только героя.
    view.follow(x,y);
    layer.style.translate=-view.x*view.scale+'px '+(-view.y*view.scale)+'px';
    controls.forEach((b,i)=>{
      const p=i===D.sink?point(D.kitchen):places[i];
      b.inert=p.x<view.x||p.x>view.x+view.width||p.y<view.y||p.y>view.y+view.height
    });
    c.drawImage(floor,0,0,w,h);
    for(const p of D.fumes)cloud(p);
    if(!move)D.nextGuests(s).forEach((q,i)=>arrow(i,s.guests[i],q));
    if(move){
      const t=move.t;
      if(from.x!==at.x)flip=from.x>at.x;
      if(move.event.blocked){
        // От толчка официант качается в пределах своей клетки.
        const q=point(move.q),kick=Math.sin(t*Math.PI)*(move.event.guest===0?-.18:.08);
        x+=(q.x-from.x)*kick;y+=(q.y-from.y)*kick;
        if(move.event.guest===0)oval(c,x,y,unit*.55,dy*.6,'#ff432455')
      }else if(move.from!==s.pos){
        frame=t<.18||t>.85?0:1+s.turn%2;
        y-=Math.sin(t*Math.PI)*size*.05
      }
    }
    // Если герой проходит под подписью, освобождаем место для лица.
    $('kitchen').classList.toggle('inside',s.pos===D.kitchen||move?.from===D.kitchen);
    const items=move?move.tables:s.tables;
    items.forEach((t,i)=>table(c,i,i===move?.event.picked?null:t));
    oval(c,x,y+dy*.32,unit*.42,dy*.18,'#aeff4e51','#c4ff61',Math.max(1,unit*.04));
    const player={x,y,flip};
    guest(2,D.barrel,D.barrel,s.turn,0,D.adjacent(s.pos,D.barrel),player);
    s.guests.forEach((p,i)=>guest(i,p,move?.guests?.[i]??p,s.steps,move?.t??0,false,player));
    waiter(c,x,y+dy*.4,size,flip,move?move.tray:s.tray,frame);
    if(move&&move.event.picked>=0){
      const i=move.event.picked,p=places[i],k=move.t;
      const end=x+(flip?-1:1)*size*.17;
      dish(c,items[i],p.x+(end-p.x)*k,p.y+(y+dy*.4-size*.64-p.y)*k-unit*.28*Math.sin(k*Math.PI),
        (unit/160)*(1-k)+size/900*k)
    }
  }
  return {ready,resize,draw,cell,direction,point,dishes}
}
