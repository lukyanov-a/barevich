'use strict';
const Art=(()=>{
  const canvas=document.getElementById('bar'),g=canvas.getContext('2d');
  const base=document.createElement('canvas'),floor=base.getContext('2d');
  base.width=canvas.width;base.height=canvas.height;
  const view=roomCamera(canvas);
  const resize=()=>view.resize(base.width,base.height);
  const tileW=96,tileH=70,left=30,top=140;
  const X=p=>left+(p%15+.5)*tileW,Y=p=>top+(Math.floor(p/15)+.5)*tileH;
  const mix=(a,b,t)=>a+(b-a)*t;
  const frames={};
  let roomImage,heroFrames={};
  const green='#ccff61',gold='#ffd050',red='#ff5a47',pink='#ff8aff';
  function rect(c,x,y,w,h,r,fill,edge,width=2){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function oval(c,x,y,w,h,color,line=0){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
    if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function halo(c,x,y,r,color){
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function text(c,str,x,y,size,color='#ffedc8',border=5,damage=false){
    c.font=size+'px Impact, Arial Narrow, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.strokeStyle='#170806';c.fillStyle=color;c.lineWidth=border;c.lineJoin='round';
    if(damage)return Scoreboard.damage(c,str,x,y,size,border);
    if(border)c.strokeText(str,x,y);c.fillText(str,x,y);
  }
  function cut(image,x,y,w,h){
    const f=document.createElement('canvas');
    f.width=w;f.height=h;f.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
    return f
  }
  async function loadHero(hero,stage=apply=>apply()){
    const images={},next={};
    const frame=(id,img,...box)=>{
      const key='maze/'+(img==='carry'?'Заказ':Club.heroes[hero]);
      next[id]=cut(images[img],...GameSprites.scaled(key,...box))
    };
    await prepareHero(hero,images,next,frame);
    stage(()=>{
      for(const frame of Object.values(heroFrames))if(frame instanceof HTMLCanvasElement)GameLoader.releaseCanvas(frame);
      heroFrames=next
    })
  }
  // На листе ходьбы три позы спереди и три со спины.
  // Для каждой позы указаны центр кадра и координаты кисти на листе.
  const strides={
    'Лена':[[224,168,139],[579,526,157],[934,870,137],[1277,1214,130],[1625,1563,146],[1980,1911,142]],
    'Герман':[[217,153,132],[577,522,153],[927,858,130],[1275,1201,130],[1625,1557,137],[1983,1906,142]],
    'Толя':[[221,159,133],[570,524,152],[920,871,131],[1271,1200,133],[1622,1560,155],[1977,1901,132]]
  };
  async function prepareHero(hero,images,next,frame){
    // У Вовы два отдельных листа. У следующих трёх героев шаг и заказ на одном листе.
    const sheets=[
      ['Динарыч',[190,540,910,1268],[3,355,717,1085]],
      ['Серёжа',[194,527,890,1235],[4,363,709,1086]],
      ['Виталя',[196,550,915,1270],[5,362,718,1085]]
    ];
    const name=Club.heroes[hero];
    if(!hero){
      await Promise.all([GameLoader.image(images,'walk',GameSprites.url('maze/Вова')),
        GameLoader.image(images,'carry',GameSprites.url('maze/Заказ'))]);
      for(let i=0;i<4;i++){
        const x=[192,542,900,1252][i];
        for(const set of ['walk','carry']){
          frame(set+'down'+i,set,x-133,4,266,355);
          frame(set+'side'+i,set,x-133,360,266,355);
          frame(set+'up'+i,set,x-133,715,266,369);
        }
      }
      return
    }
    if(strides[name]){
      await GameLoader.image(images,name,GuestSprites.url(GuestSprites.key(name,'walk')));
      strides[name].forEach(([cx],i)=>{
        next[name+i]=cut(images[name],cx-120,0,240,images[name].height)
      });
      return
    }
    const sheet=sheets.find(([who])=>who===name);
    await GameLoader.image(images,name,GameSprites.url('maze/'+name));
    const [,centers,rows]=sheet;
    for(const [row,view] of ['down','side','up'].entries()){
      centers.forEach((x,i)=>{
        const key=name+(i<2?'walk':'carry')+view+(i%2);
        frame(key,name,x-133,rows[row],266,rows[row+1]-rows[row]);
      });
    }
  }
  async function load(){
    const files={...Compact.hall,faces:'characters/Баревич/Эмоции','Круглые-столы':'maze/Круглые-столы'};
    const images={};
    await Promise.all([loadHero(Club.load().hero),GameLoader.image(images,'room','../../assets/hall/room.webp'),
      ...Object.entries(files).map(([name,key])=>GameLoader.image(images,name,name==='npc'?GameSprites.url('hall/dance'):Compact.url(key)))]);
    roomImage=images.room;
    const frame=(id,img,...box)=>{frames[id]=cut(images[img],...Compact.rect(files[img],...box))};
    const props=[[22,26,478,272],[530,26,474,272],[1039,26,478,272],
      [103,327,312,328],[593,308,337,391],[1146,302,236,398],
      [180,684,163,334],[588,704,336,318],[1090,704,337,318]];
    props.forEach((box,i)=>frame(['t0','t1','t2','square','O','C','b','B','D'][i],'props',...box));
    const set=[[528,15,440,434],[1085,2,389,494],
      [96,552,341,427],[652,517,230,499],[1168,514,225,500]];
    set.forEach((box,i)=>frame(['fern','W','mug','F','L'][i],'booths',...box));
    for(let i=0;i<3;i++){
      frame('round'+i,'Круглые-столы',724*i,0,724,724);
      frame('sofa'+i,'Диваны',[248,740,1273][i]-214,30,428,950);
      frame(['boss','happy','sad'][i],'faces',724*i,0,724,724);
      frame('waiter'+i,'Официант',[360,1010,1700][i]-300,0,600,724);
      frame('gopnik'+i,'Гопник',[365,1028,1743][i]-300,0,600,724);
      frame('stink'+i,'Вонючка',724*i,0,724,724);
      frames['dance'+i]=cut(images.npc,...GameSprites.rect('hall/dance',i));
    }
  }
  function sprite(c,key,x,y,h,w=0,flip=false,glow=''){
    const f=frames[key]||heroFrames[key];if(!w)w=h*f.width/f.height;
    c.save();c.translate(x,y);if(flip)c.scale(-1,1);
    if(glow){c.shadowColor=glow;c.shadowBlur=10}
    c.imageSmoothingQuality='high';
    c.drawImage(f,-w/2,-h,w,h);c.restore();
  }
  function icon(c,key,x,y,h){
    if(key==='X'){
      c.save();c.translate(x,y-h*.51);c.scale(h/50,h/50);
      rect(c,-17,-21,28,43,2,'#203513',green,4);
      text(c,'➜',5,0,28,green,3);c.restore();
    }else if(key==='~')puddle(c,x,y-h/2);
    else sprite(c,key==='G'?'b':key,x,y,h);
  }
  function puddle(c,x,y){
    c.save();c.translate(x,y);c.scale(.88,.7);
    c.beginPath();c.moveTo(-44,2);c.bezierCurveTo(-40,-19,-25,-7,-15,-19);
    c.bezierCurveTo(-2,-30,6,-6,26,-9);c.bezierCurveTo(53,-9,48,13,22,14);
    c.bezierCurveTo(2,13,0,28,-21,18);c.bezierCurveTo(-40,13,-46,16,-44,2);
    c.fillStyle='#266886d9';c.fill();c.strokeStyle='#6edaec';c.lineWidth=2;c.stroke();
    oval(c,31,-16,5,3,'#82e5ee');oval(c,-34,21,6,3,'#76bcdd');
    oval(c,-24,-3,8,2,'#d7faff');oval(c,14,7,14,2,'#b1fdff');c.restore();
  }
  function prepare(s){
    const r=Maze.rooms[s.index],c=floor;
    c.drawImage(roomImage,0,20,1586,219,0,0,1500,140);
    c.drawImage(roomImage,0,239,1586,753,0,140,1500,640);
    const tint=['#200c0a55','#29103265','#17071177'][s.index];
    rect(c,0,140,1500,640,0,tint);
    for(const x of [70,740,1430])halo(c,x,440,440,['#ff8b1033','#cf36fd33','#0897a844'][s.index]);
    const used=new Set(),single=['round0','fern','round1','square','round2'];
    let singles=s.index,sofas=s.index,pairs=s.index,longTables=s.index;
    function drawSingle(x,y){
      const key=single[singles++%single.length];
      sprite(c,key,x,y+33,77,key.startsWith('round')?96:88);
    }
    for(let p=0;p<r.map.length;p++){
      if(used.has(p))continue;
      const x=X(p),y=Y(p),k=r.map[p];
      if(k==='#'||k==='O'||k==='C'){
        const pair=k==='#'&&p%15!==14&&r.map[p+1]==='#'&&!used.has(p+1);
        const bench=!pair&&k==='#'&&r.map[p+15]==='#';
        c.save();c.shadowColor='#080107';c.shadowBlur=15;c.shadowOffsetY=8;
        if(pair){
          if(pairs++%3===1){drawSingle(x,y);drawSingle(x+tileW,y)}
          else sprite(c,'t'+(longTables++%3),x+tileW/2,y+33,79,187);
          p++;
        }else if(bench){
          used.add(p+15);
          sprite(c,'sofa'+(sofas++%3),x,y+33+tileH,142,85,p%2!==0);
        }else if(k==='#')drawSingle(x,y);
        else sprite(c,k,x,y+33,k==='C'?96:80,k==='C'?59:88);
        c.restore();
      }else if(k==='~')puddle(c,x,y);
      else if(k==='W')icon(c,k,x,y+33,86);
      else if(k==='X'){
        rect(c,x-46,y-32,92,65,6,'#611d17','#dfa544',3);
        rect(c,x-39,y-26,78,53,4,'#491412','#a3693c');
        text(c,'ВХОД',x,y,25);
      }
    }
  }
  function chevron(c,x,y,angle,color){
    c.save();c.translate(x,y);c.rotate(angle);
    c.beginPath();c.moveTo(-8,-9);c.lineTo(5,0);c.lineTo(-8,9);
    c.lineJoin='round';c.lineCap='round';c.lineWidth=9;c.strokeStyle='#280d09';c.stroke();
    c.strokeStyle=color;c.lineWidth=5;c.stroke();c.restore();
  }
  function pickups(s,t){
    const bob=Math.sin(t*.004)*3;
    for(let p=0;p<135;p++){
      const k=s.items[p],x=X(p),y=Y(p);
      if(k==='G'||k==='L'){
        if(k==='G'&&s.cargo)continue;
        const col=k==='G'?green:red;
        halo(g,x,85,87,col+'81');oval(g,x,99,36,10,col+'aa');
        icon(g,k,x,101+bob,77);
        rect(g,x-57,102,114,31,7,'#1b0c09',col);
        text(g,k==='G'?'ГЕЙЗЕР':'ЛАГЕР',x,118,22,col,2);
        oval(g,x,y,36,21,col+'38');oval(g,x,y,35,20,col,3);
        chevron(g,x,y-1+bob,-Math.PI/2,col);
      }else if(k==='K'){
        halo(g,x,y,43,'#44ffdaaa');
        oval(g,x,y+bob,23,19,'#10585b');
        oval(g,x,y+bob,23,19,gold,3);
        text(g,'◆',x,y+bob,26,gold,2);
      }else if('DbBF'.includes(k)){
        const col=k==='F'?pink:k==='b'?green:gold;
        oval(g,x,y+17,24,8,'#180908aa');
        halo(g,x,y,47,col+'75');
        icon(g,k,x,y+20+bob,k==='b'?50:k==='F'?59:55);
        if(k==='D')text(g,'★',x+26,y-19,25,gold,4);
      }else if(k==='X'&&s.cargo){
        halo(g,x,y,82,'#a8fa3888');
        rect(g,x-46,y-32,92,65,6,'#284818',green,4);
        text(g,'ВЫХОД',x,y,23,green,3);
        chevron(g,x,y-42+bob,Math.PI/2,green);
      }
    }
  }
  function whiff(x,y,phase){
    const bend=4*Math.sin(phase),lift=3*Math.cos(phase);
    g.beginPath();g.moveTo(x,y+14+lift);
    g.bezierCurveTo(x-15+bend,y+4,x+14+bend,y-3,x+bend,y-15+lift);
    g.lineCap='round';g.lineWidth=7;g.strokeStyle='#344407bb';g.stroke();
    g.lineWidth=3;g.strokeStyle='#edff75';g.stroke();
  }
  function odor(room,time){
    g.save();
    for(const p of room.odor){
      const x=X(p),y=Y(p);
      g.setLineDash([6,5]);
      rect(g,x-43,y-30,86,60,14,'#adc82a54','#d3e752cf');
      g.setLineDash([]);
      halo(g,x,y,43,'#c7e83c99');
      for(let i=-1;i<=1;i++)whiff(x+i*15,y+Math.abs(i)*5-3,time/350+p+i*2);
    }
    g.restore();
  }
  function route(s,list,hover){
    if(!list.length)return;
    for(const p of list){
      const x=X(p),y=Y(p),end=p===list.at(-1),bad=Maze.blocked(s,p)||Maze.smells(s,p)||p===list[0]&&Maze.risk(s,p);
      const color=bad?red:green;
      if(end)rect(g,x-41,y-30,82,60,12,color+'20',color,3);
      if(end&&hover)continue;
      oval(g,x,y,6,6,'#211005');oval(g,x,y,4,4,color);
    }
  }
  function render(s,ev,t,time,path,hover,still,award){
    const phase=t*t*(3-2*t);
    const x=ev?mix(X(ev.from),X(s.pos),phase):X(s.pos),y=ev?mix(Y(ev.from),Y(s.pos),phase):Y(s.pos);
    const room=Maze.rooms[s.index];
    view.follow(x,y);
    g.drawImage(base,0,0);odor(room,time);pickups(s,time);
    route(s,path,hover);
    if(t===1&&s.shield<=1&&Maze.risk(s,s.pos,true)){
      for(const d of Maze.dirs){
        const p=s.pos+d;
        if(!Maze.legal(s,s.pos,p)||Maze.blocked(s,p)||Maze.risk(s,p))continue;
        oval(g,X(p),Y(p)+19,11,6,'#1b100d');
        oval(g,X(p),Y(p)+19,8,4,green);
      }
    }
    const actors=[],ticks=ev?ev.patrol+ev.n*phase:s.patrol;
    const sx=X(room.stinker),sy=Y(room.stinker);
    actors.push({y:sy,draw(){
      const pose=still?1:[0,0,0,1,1,2,2,1][Math.floor(time/420)%8];
      g.save();
      oval(g,sx,sy+22,34,11,'#150607c9');
      halo(g,sx,sy-19,64,'#b4d329aa');
      whiff(sx-39,sy-28,time/350);whiff(sx+39,sy-31,time/350+2);
      sprite(g,'stink'+pose,sx,sy+28,103,0,sx>750,'#c7e83caa');
      g.restore();
    }});
    const target=Maze.actors(s,Math.floor(ticks));
    for(const [i,a] of target.entries()){
      const f=ticks%1,ax=mix(X(a.pos),X(a.next),f),ay=mix(Y(a.pos),Y(a.next),f);
      const color=a.type==='dance'?pink:a.type==='gopnik'?'#65caff':red;
      if(t===1&&Maze.beats(s)){
        const to=a.next;
        const angle=Math.atan2(Y(to)-ay,X(to)-ax);
        const px=X(to)-Math.cos(angle)*25,py=Y(to)+10-Math.sin(angle)*14;
        rect(g,X(to)-41,Y(to)-27,82,57,14,color+'22',color+'91',2);
        chevron(g,px,py,angle,color);
        if(to===s.pos)text(g,'!',X(to)-33,Y(to)-35,31,color,5);
        if(Maze.beats(s)>1){
          const second=Maze.actors(s,s.patrol+1)[i].next;
          oval(g,X(second),Y(second)+22,26,10,color,3);
        }
      }
      actors.push({y:ay,draw(){
        const h=a.type==='dance'?96:101;
        g.save();
        if(Math.abs(x-ax)<31&&Math.abs(y-ay)<38)g.translate(ax>750?-37:37,0);
        oval(g,ax,ay+22,32,12,'#150607c9');oval(g,ax,ay+22,29,10,color,3);
        const j=a.type==='dance'?(still?1:[0,1,2,1][Math.floor(time/320+i)%4]):f>.03&&f<.97?(Math.floor(ticks)%2?2:0):1;
        sprite(g,a.type+j,ax,ay+25,h,0,X(a.next)<X(a.pos),color+'bb');
        g.restore();
      }});
    }
    actors.push({y:y+1,draw(){
      const hit=ev?.hit&&t<1,light=hit?red:s.shield?'#91ebff':green;
      halo(g,x,y-5,64,light+'61');oval(g,x,y+23,37,13,'#160a07d9');
      oval(g,x,y+23,35,12,light,4);
      const view=s.face===15?'down':s.face===-15?'up':'side';
      const moving=ev&&ev.from!==ev.to&&t<1;
      const hero=s.hero?Club.heroes[s.hero]:'';
      const foot=y+26-(moving?Math.sin(t*Math.PI)*4:0);
      const carrying=ev&&t<.75&&ev.spill?ev.hadOrder:s.cargo&&(!ev?.pick||t>.7);
      if(strides[hero]){
        const i=(view==='up'?3:0)+(moving?Math.floor(t*3):1);
        const flip=s.face===1;
        if(carrying){
          const [cx,hx,hy]=strides[hero][i],scale=112/heroFrames[hero+i].height;
          sprite(g,'mug',x+(flip?-1:1)*((hx-cx)*scale-8),foot-112+hy*scale+13,26,0,flip)
        }
        sprite(g,hero+i,x,foot,112,0,flip,light);
      }else{
        const frame=moving?(Math.floor(t*2)+s.steps*2)%(hero?2:4):1;
        sprite(g,hero+(carrying?'carry':'walk')+(s.steps?view:'down')+frame,x,foot,view==='up'?118:114,0,s.face===-1,light);
      }
      if(s.double)text(g,'×2',x-34,y-58,23,pink);
      if(s.confuse)text(g,'↔',x,y-94,26,pink);
      else if(!s.steps)text(g,'ТЫ',x,y-92,21,light);
    }});
    actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
    if(s.hop>20){
      const cx=view.x+view.width/2,cy=view.y+view.height/2;
      const shade=g.createRadialGradient(cx,cy,view.height*.38,cx,cy,Math.hypot(view.width,view.height)/2);
      shade.addColorStop(0,'#2c001300');shade.addColorStop(1,'rgba(49,4,36,'+Math.min(.62,s.hop*.007)+')');
      rect(g,0,0,1500,780,0,shade);
    }
    if(award&&time<award.until){
      g.save();
      const f=1-(award.until-time)/900;
      g.globalAlpha=Math.min(1,(1-f)*3);
      text(g,award.label,X(award.pos),Y(award.pos)-77-41*f,28,award.color,6,award.damage);
      g.restore();
    }
    if(ev&&(ev.hit||ev.spill))rect(g,view.x+3,view.y+3,view.width-6,view.height-6,8,'#0000','#ff5040'+Math.floor(255*(1-t)).toString(16).padStart(2,'0'),8);
  }
  function cell(e,s){
    const {x,y}=view.point(e);
    if(y<top){
      for(const k of ['G','L']){
        const p=s.items.indexOf(k);
        if(Math.abs(x-X(p))<60)return p;
      }
      return -1;
    }
    if(x<left||x>=1500-left||y>=top+9*tileH)return -1;
    return Math.floor((x-left)/tileW)+15*Math.floor((y-top)/tileH);
  }
  return {load,loadHero,render,prepare,icon,cell,resize};
})();
