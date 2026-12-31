'use strict';
function sinkScene(canvas){
  const W=Wash,c=canvas.getContext('2d',{alpha:false}),art={};
  const sprite=v=>v==='wet'?'glass':v;
  // При продолжении партии видны только поле и ближайший поднос.
  function missing(s){
    const keys=new Set(['sink','rinse',...s.board,...(s.trays[0]||[])].map(sprite));
    return [...keys].filter(key=>key&&!art[key])
  }
  function prepare(s){
    return Promise.all(missing(s).map(key=>GameLoader.image(art,key,
      key==='sink'?'../../assets/wash/sink.webp':GameSprites.url('wash/'+key))))
  }
  const point=i=>[178+W.x(i)*197,247+W.y(i)*174];
  const [jx,jy]=point(W.jet);
  function cell(e){
    const r=canvas.getBoundingClientRect();
    const x=Math.floor(((e.clientX-r.left)*1672/r.width-79.5)/197);
    const y=Math.floor(((e.clientY-r.top)*941/r.height-160)/174);
    return x>=0&&x<W.cols&&y>=0&&y<W.rows?x+W.cols*y:-1
  }
  let aspect=1;
  function resize(){
    const scale=Math.min(devicePixelRatio,2048/canvas.clientWidth,1280/canvas.clientHeight);
    canvas.width=Math.round(canvas.clientWidth*scale);
    canvas.height=Math.round(canvas.clientHeight*scale);
    c.setTransform(canvas.width/1672,0,0,canvas.height/941,0,0);
    aspect=Math.sqrt(canvas.height*1672/(canvas.width*941))
  }
  function oval(x,y,w,h,fill,line,width=4){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
  }
  function piece(v,x,y,size,flip=false){
    const key=sprite(v),w=size*Math.min(1.09,aspect),h=size*Math.min(1.04,1/aspect);
    c.save();c.translate(x,y);
    if(flip)c.scale(1,-1);
    const offset=key==='glass'||key==='kiss'||key==='mug'?h*.04:0;
    c.drawImage(art[key],-w/2,-h/2+offset,w,h);
    c.restore();
    if(v==='wet'){
      for(const [a,b,r] of [[-32,21,17],[-12,35,13],[-12,8,9],[7,14,13],[25,30,15]])
        oval(x+a,y+b,r,r,'#44e9ffe0','#dcffff',3)
    }
  }
  function line(points,color,width,curve=false){
    c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.moveTo(...points[0]);
    if(curve)c.quadraticCurveTo(...points[1],...points[2]);
    else for(const p of points.slice(1))c.lineTo(...p);
    c.stroke()
  }
  function spray(x,y,t){
    const arc=[[jx,jy],[jx+(x-jx)*.6,(jy+y)/2-(y<jy?48:90)],[x,y]];
    line(arc,'#12bfff85',22,true);line(arc,'#72e9ff',12,true);line(arc,'#e7ffff',5,true);
    for(let n=0;n<16;n++){
      const angle=n*2.4,u=(n*.34+t*2)%1,r=9+u*52;
      const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r+u*u*35;
      oval(x+dx,y+dy,2+n%3,4+n%3,'#5ee6ff','#fff',1.8)
    }
  }
  function draw(s,{path=[],cursor=-1,tool,source=-1,preview,motion}){
    c.drawImage(art.sink,0,0,1672,941);
    const event=motion?.event||preview;
    const board=motion?.board||s.board;
    const jet=event?.tool==='jet'||(!event&&tool==='jet');
    const active=jet&&event,origin=active?event.path[0]:-1;
    const power=event?.power??s.pressure;
    const tray=motion?.tray??s.trays[0];
    tray?.forEach((v,i)=>piece(v,1204+i*86,492+(i%2)*14,111));
    for(const [i,v] of board.entries()){
      const [x,y]=point(i);
      const target=jet&&(i===origin||W.neighbors(i,power));
      const danger=target&&v==='wine'&&power===3;
      const selected=i===source||event?.hits.includes(i)||target||path.includes(i);
      if(selected||cursor===i){
        const color=danger?'#ff544d':cursor===i?'#ffffff':i===source?'#ffc341':'#47faff';
        oval(x,y,87,79,color+'35',color,motion?2:5)
      }else if(!v&&i!==W.jet){
        oval(x,y+24,54,23,'#07263070','#78dfff42');
        oval(x,y+24,37,14,null,'#65d9ee35',2)
      }
      if(i===W.jet){
        oval(x,y+13,88,60,'#0008',power?'#52edff':'#735844',6);
        piece('rinse',x,y,180);
        continue
      }
      if(!v||motion&&i===origin)continue;
      oval(x,y+56,58,18,'#0008');
      if(motion&&event.clean.includes(i))c.globalAlpha=1-motion.t*.8;
      piece(v,x,y,v==='foam'||v==='wine'?172:189);
      c.globalAlpha=1;
      if(danger){
        oval(x+49,y-48,24,24,'#c61911','#fff5d8',3);
        c.fillStyle='#fff';c.font='900 38px Arial';c.textAlign='center';c.fillText('!',x+49,y-34)
      }
    }
    const route=motion?event.path:path;
    if(!jet&&route.length>1){
      const dots=route.map(point);
      line(dots,'#02cfbead',23);line(dots,'#deffff',9);
      for(const [i,[x,y]] of dots.entries()){
        oval(x,y,12,12,'#8effff','#fff');
        if(!i)continue;
        const [px,py]=dots[i-1];
        for(let n=1;n<9;n++){
          oval(px+(x-px)*n/9+Math.sin(n*3)*11,py+(y-py)*n/9+Math.cos(n*4)*12,
            3+n%5,3+n%5,'#8cecee','#fff',2)
        }
      }
    }
    if(motion&&active){
      for(const i of event.hits)if(i!==origin){
        const [x,y]=point(i);
        spray(x,y-38,motion.t)
      }
      piece(board[origin],jx,jy-59,175,true);
      spray(jx,jy-104,motion.t)
    }
    if(motion){
      for(const i of [...event.breaks,...event.clean]){
        const [x,y]=point(i);
        if(i===origin)continue;
        const r=Math.sin(motion.t*Math.PI)*28;
        const color=event.breaks.includes(i)?'#ff6555':'#e0ffff';
        c.fillStyle=color;c.beginPath();
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4,d=k%2?r*.23:r;
          c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
        }
        c.fill()
      }
    }
  }
  return {prepare,missing,resize,draw,cell,point}
}
