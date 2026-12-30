'use strict';
const Track=(()=>{
  const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false});
  const pics={},heroArt={},H=900,horizon=205,foot=810;
  let W,lane,center,heroH;
  function loadHero(i,stage){
    const {file,frames}=runners[i];
    return GameLoader.bundle(heroArt,{[file]:frames?GameSprites.url('junk/'+file):Characters.url(file+'/Портрет')},stage)
  }
  async function load(){
    await Promise.all([RoadNPC.load(),loadHero(Club.load().hero),
      GameLoader.image(pics,'cargo',GameSprites.url('junk/cargo')),
      GameLoader.image(pics,'sunset','../../assets/junk/sunset.webp')]);
    resize();
  }
  function resize(){
    const r=canvas.getBoundingClientRect(),scale=Math.min(2,devicePixelRatio,2400/r.width);
    W=H*r.width/r.height;
    // Оставляем место для трёх полос и смещения камеры при смене полосы.
    lane=Math.min(320,W*.23);heroH=Math.min(296,lane*1.12);
    canvas.width=Math.round(r.width*scale);canvas.height=Math.round(r.height*scale);
    g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    g.imageSmoothingQuality='medium';
  }
  const runners=Club.heroes.map(file=>({file,frames:RunFrames[file+'/Бег']}));
  const cargo=Object.fromEntries(GameSprites.cargo.map((name,i)=>[name,GameSprites.rect('junk/cargo',i)]));
  function sprite(img,rect,x,y,h,w=h*rect[2]/rect[3]){
    g.drawImage(img,...rect,x-w/2,y-h,w,h)
  }
  function poly(color,...points){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fillStyle=color;g.fill()
  }
  function line(color,width,...points){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  function oval(x,y,w,h,fill){
    g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  function glow(x,y,r,ink){
    const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,ink);c.addColorStop(1,ink.slice(0,7)+'00');
    g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r)
  }
  function ramp(y,to,a,b){
    const r=g.createLinearGradient(0,y,0,to);r.addColorStop(0,a);r.addColorStop(1,b);return r
  }
  function project(z){
    const k=1080/(1080+z);
    return {x:W/2+(center-W/2)*k,y:horizon+(foot-horizon)*k,w:lane*k,k}
  }
  function stripe(a,b,l,r,color){
    poly(color,a.x+a.w*l,a.y,a.x+a.w*r,a.y,b.x+b.w*r,b.y,b.x+b.w*l,b.y)
  }
  function crate(x,y,u){
    const w=u*.83,h=u*.74;
    poly('#935140',x-w*.5,y-h,x-w*.32,y-h*1.14,x+w*.68,y-h*1.14,x+w*.5,y-h);
    poly('#361a27',x+w*.5,y,x+w*.68,y-h*.14,x+w*.68,y-h*1.14,x+w*.5,y-h);
    g.fillStyle='#28171c';g.fillRect(x-w/2,y-h,w,h);
    for(let i=0;i<5;i++){
      g.fillStyle=i%2?'#84402a':'#6a3427';g.fillRect(x-w*.46,y-h*.96+i*h*.19,w*.92,h*.165)
    }
    line('#341e23',u*.12,x-w*.42,y-h*.08,x+w*.42,y-h*.92);
    line('#b36337',u*.067,x-w*.42,y-h*.08,x+w*.42,y-h*.92);
    line('#fa9b47',u*.027,x-w/2,y-h,x+w/2,y-h);
    for(const dir of [-1,1]){
      line('#432b32',u*.08,x+dir*w*.44,y-h,x+dir*w*.44,y);
      for(const row of [.1,.9])oval(x+dir*w*.44,y-h*row,u*.016,u*.016,'#ffc980')
    }
  }
  function lamp(x,y,d,u){
    const a=x-d*u*.32;
    line('#241827',u*.063,x,y,x,y-u*2.15,a,y-u*2.32,a-d*u*.43,y-u*2.32);
    line('#d57846',u*.009,x-d*u*.026,y,x-d*u*.026,y-u*2.15,a,y-u*2.3);
    line('#fff0a1',u*.038,a,y-u*2.29,a-d*u*.43,y-u*2.29);
    glow(a-d*u*.2,y-u*2.26,u*.39,'#ffb32da0')
  }
  function road(s){
    const far=project(12000),bottom=project(-440);
    const bgH=Math.min(540,Math.max(320,W*.34)),bgW=Math.max(W+60,bgH*2.4);
    g.drawImage(pics.sunset,(W-bgW)/2-(s.x-1)*12,horizon+50-bgH*.90,bgW,bgH);
    g.fillStyle=ramp(horizon,horizon+80,'#46264100','#42283e');g.fillRect(0,horizon,W,80);
    g.fillStyle=ramp(horizon+80,H,'#42283e','#160f1f');g.fillRect(0,horizon+80,W,H-horizon-80);
    stripe(far,bottom,-1.62,1.62,ramp(far.y,H,'#925352','#272336'));
    for(let n=-1;n<=1;n++){
      stripe(far,bottom,n-.47,n+.47,n===0?'#281d354d':'#22182d60');
      stripe(far,bottom,n-.25,n+.25,'#ca83540b')
    }
    for(let side of [-1,1]){
      stripe(far,bottom,side*1.43,side*1.47,'#ffa746');
      stripe(far,bottom,side*1.5,side*1.62,'#1c1c2a')
    }
    const offset=s.z%300,num=Math.floor(s.z/300);
    for(let i=39;i>=-1;i--){
      const n=num+i,z=i*300-offset,a=project(z+300),b=project(z);
      if(a.y>H)continue;
      stripe(a,b,-1.5,1.5,n%2?'#160a1d1c':'#f6ba8b08');
      const gap=project(z+30);
      for(const side of [-1,1]){
        if(n%2===0)stripe(project(z+265),gap,side*.5-.014,side*.5+.014,'#ffe7bba3');
        const edge=n%2?'#ffc157':'#302334';
        stripe(a,b,side*1.52,side*1.60,edge);
        const x1=a.x+side*1.62*a.w,x2=b.x+side*1.62*b.w;
        for(let l=3;l>=0;l--){
          const seed=Math.abs(n*29+l*97+(side+1)*11+n*l*13);
          const x=b.x+side*b.w*(2.18+l*.89+(seed%7)*.035);
          if(x<-b.w||x>W+b.w||z>6800)continue;
          if(l===0&&n%5===0)lamp(x,b.y,side,b.w);
          if(seed%5<2)continue;
          oval(x,b.y,b.w*.56,b.w*.12,'#100d2399');
          if(seed%4!==0){
            crate(x,b.y,b.w);
            if(l>=1&&seed%3===0)crate(x,b.y-b.w*.76,b.w)
          }
          else{
            sprite(pics.cargo,cargo.keg,x,b.y,b.w*.84);
            if(seed%5===0)sprite(pics.cargo,cargo.keg,x,b.y-b.w*.8,b.w*.8)
          }
        }
        poly('#201622',x1,a.y,x1,a.y-.24*a.w,x2,b.y-.24*b.w,x2,b.y);
        for(let j=0;j<2;j++)line(j?'#925350':'#efa958',Math.max(1,b.w*.027),x1,a.y-a.w*(.22-j*.10),x2,b.y-b.w*(.22-j*.10));
        line('#392436',.059*b.w,x2,b.y,x2,b.y-.28*b.w);
        oval(x2,b.y-.27*b.w,.032*b.w,.025*b.w,'#fff093');
        if(n%2===0)glow(x2,b.y-.27*b.w,.16*b.w,'#ff6e17cc')
      }
      for(let j=0;j<9;j++){
        const l=Math.sin(n*156+j*77)*1.38;
        stripe(a,project(z+211),l,l+.009+(j%3)*.008,j%2?'#ffdead1c':'#12091a39')
      }
    }
    for(const d of [-1,1])stripe(far,bottom,d*1.63,d*42,'#17102670');
    g.fillStyle=ramp(far.y-80,far.y,'#ff9b5300','#ff9b535e');g.fillRect(0,far.y-80,W,80);
    g.fillStyle=ramp(far.y,far.y+145,'#ff9b535e','#ffc86900');g.fillRect(0,far.y,W,145);
  }
  function pipe(x,y,w,h){
    const top=y-h*.96,bottom=y-h*.64;
    for(const dir of [-1,1]){
      const u=x+dir*w*.44;
      line('#1a1025',w*.08,u,y,u,top);
      line('#269fc3',w*.04,u,y,u,top);
    }
    g.fillStyle='#191626';g.fillRect(x-w*.5,top-3,w,bottom-top+6);
    g.fillStyle=ramp(top,bottom,'#81f1ff','#127098');g.fillRect(x-w*.48,top,w*.96,bottom-top);
    for(let i=-1;i<=1;i++){
      const m=x+i*w*.29;
      line('#0f2c51',h*.065,m-w*.10,top+h*.09,m,top+h*.23,m+w*.1,top+h*.09)
    }
  }
  const spitRange=480;
  function objects(s,z,row,reduced){
    const a=project(z),w=a.w,h=a.k*heroH;
    row.cells.forEach((v,i)=>{
      if(!v||z<=0&&['meat','bottle','can'].includes(v))return;
      const x=a.x+(i-1)*w,y=a.y,bonus=['can','meat','bottle'].includes(v);
      if(v==='truck'){
        if(i!==1)return;
        const size=Math.min(w*2.25,h*2.36);
        g.save();
        if(s.pint){
          const turn=1-z/s.swerve;
          g.translate(w*3.5*turn*turn,0);
          g.globalAlpha=Math.max(0,1-turn*turn);
        }
        oval(x,y,size*.51,w*.14,'#11091eca');
        sprite(pics.cargo,cargo.truck,x,y,size);
        for(const d of [-1,1])glow(x+d*size*.31,y-size*.44,w*.34,'#ffffa8d1');
        g.restore();return
      }
      oval(x,y,w*(bonus?.22:.42),w*.078,'#11091e9c');
      if(v==='odor')return RoadNPC.cloud(g,x,y,w,row.cells[0]);
      if(v==='seeds'){
        if(z>0&&(z>spitRange||reduced||Run.position(s)!==1))RoadNPC.warning(g,x,y,w);
        return
      }
      if(v==='pipe')return pipe(x,y,w,h);
      if(bonus){
        const lift=h*(.12+Math.sin(s.step*.085+i)*.037);
        glow(x,y-h*.38,h*.51,v==='can'?'#ffdf23eb':v==='meat'?'#ff5635a6':'#75ff43c2');
        sprite(pics.cargo,cargo[v],x,y-lift,h*.53);
        if(v==='can'){
          const spark=h*(.055+.02*Math.sin(s.step*.21)),sx=x+h*.15,sy=y-lift-h*.45;
          line('#fffacc',h*.021,sx,sy-spark,sx,sy+spark);
          line('#fffacc',h*.021,sx-spark,sy,sx+spark,sy)
        }
      }else if(v==='keg')sprite(pics.cargo,cargo.keg,x,y,h*.82);
      else if(Run.blocks[v])RoadNPC.draw(g,v,x,y,w,h,reduced?0:s.step,i===2)
      else sprite(pics.cargo,cargo.bar,x,y,h*.55,w*.94)
    })
  }
  function spit(s){
    const cells=Run.near(s).cells,z=Run.distance(s);
    if(cells[1]!=='seeds'||Run.position(s)!==1||z>spitRange||z<=0)return;
    const a=project(z),left=Run.attackByNPC[cells[0]]==='seeds',dir=left?1:-1;
    const squat=cells[left?0:2]==='squat';
    const h=Math.min(a.w*.98*(squat?1:724/600),a.k*heroH*(squat ? .83 : 1));
    const mouthX=a.x-dir*a.w+dir*(squat ? .09 : .12)*h;
    const mouthY=a.y-h*(squat ? .79 : .85);
    RoadNPC.spit(g,mouthX,mouthY,center+(s.x-1)*lane,shoulders(s),a.w,1-z/spitRange)
  }
  const shoulders=s=>foot-heroH*(s.slide ? .42 : .76+Run.height(s)*.88);
  function runner(s,still){
    const x=center+lane*(s.x-1),lift=Run.height(s),h=heroH;
    const frame=s.slide?5:s.jump?4:Math.abs(s.lane-s.x)>.12?(s.lane<s.x?6:7):Math.floor(s.z/95)%4;
    const bob=still||s.jump||s.slide?0:Math.sin(s.z*.033)*h*.016;
    oval(x,foot+3,h*(.37-lift*.15),h*.081,'#140c20c2');
    if(s.dash)glow(x,foot-h*.45,h*.83,'#ff9614db');
    if(!still&&!lift)for(let i=0;i<9;i++){
      const k=(i*.137+s.z/220)%1;
      oval(x+h*(.07+k*.18)*(i%2?1:-1),foot+h*.32*k,h*.04*k,h*.018*k,'#ffd3a052')
    }
    g.save();
    if(s.stun&&s.stun%8<4)g.globalAlpha=.6;
    // У двух опорных поз на листе одна ведущая нога. Меняем опору целой фигурой.
    g.save();
    const runner=runners[s.hero];
    if(runner.frames&&frame===1){g.translate(2*x,0);g.scale(-1,1)}
    if(runner.frames&&frame===5){
      // Левая верхняя граница подката проходит рядом с пальцами соседней позы.
      g.beginPath();g.rect(x-h*.26,0,h,foot);g.rect(x-h,foot-h*.51,h*2,h);g.clip()
    }
    const poseHeight=runners[0].frames[frame][3];
    const pic=heroArt[runner.file];
    const rect=runner.frames?GameSprites.scaled('junk/'+runner.file,...runner.frames[frame]):[0,0,pic.width,pic.height];
    sprite(pic,rect,x,foot-lift*h*.88+bob,h*poseHeight/470);
    g.restore();
    if(!still&&s.step-s.pickup<38){
      const t=(s.step-s.pickup)/38;
      g.globalAlpha=1-t;
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,r=h*(.2+t*(.5+(i%3)*.14)),u=x+Math.sin(a)*r,v=foot-h*.55+Math.cos(a)*r-t*h*.4;
        line(i%2?'#fff9b0':'#ffb934',4,u,v,u+Math.sin(a)*12,v+Math.cos(a)*12)
      }
    }
    g.restore()
  }
  function draw(s,reduced){
    center=W/2-(s.x-1)*lane*.18;
    if(!reduced)center+=Math.sin(s.z*.003)*s.hop*s.assist*.13+(s.stun?Math.sin(s.stun*4)*6:0);
    road(s);
    for(let i=s.rows.length-1;i>=s.index;i--){
      const row=s.rows[i],z=row.at-s.z;
      if(z>6800)continue;
      objects(s,z,row,reduced)
    }
    runner(s,s.mode!=='run'||reduced);
    if(!reduced)spit(s);
    if(!reduced&&s.step-s.spitHit<20){
      const x=center+lane*(s.x-1),y=shoulders(s);
      const progress=(s.step-s.spitHit)/20;
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4,r=lane*(.16+.38*progress);
        line('#ffe590',4*(1-progress),x+Math.cos(angle)*r,y+Math.sin(angle)*r,
          x+Math.cos(angle)*(r+lane*.09),y+Math.sin(angle)*(r+lane*.09))
      }
    }
    // После контакта стойка или труба проходит между героем и камерой.
    const prior=s.rows[s.index-1];
    if(prior&&s.z-prior.at<415&&!s.dash){
      g.save();g.globalAlpha=Math.max(0,1-(s.z-prior.at)/415);
      objects(s,prior.at-s.z,prior,reduced);g.restore()
    }
    if(s.stun){
      const vignette=g.createRadialGradient(W/2,450,100,W/2,450,Math.max(W/2,450));
      vignette.addColorStop(0,'#ff142700');vignette.addColorStop(1,'#ff142799');
      g.fillStyle=vignette;g.fillRect(0,0,W,H)
    }
  }
  return {load,loadHero,draw,resize}
})();
