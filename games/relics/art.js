'use strict';
const Art=(()=>{
  const g=document.querySelector('#scene').getContext('2d');
  const bar=new Image(),sheet=new Image();
  bar.src='../../assets/relics/bar.webp';sheet.src=GameSprites.url('relics/tiles');
  const ready=Promise.all([GameLoader.decode(bar),GameLoader.decode(sheet)]);
  // Первые предметы и пустая ячейка взяты из исходного экрана без бликов слияния.
  const crops=[
    [1096,68,168,188],null,[715,664,185,195],[522,664,185,195],
    [522,268,185,189],[715,69,185,188],[521,69,185,188]
  ];
  const x=i=>519+188*(i%4),y=i=>67+199*Math.floor(i/4);
  function tile(ctx,rank,left,top,w,h){
    const src=crops[rank];
    if(src)ctx.drawImage(bar,...src,left,top,w,h);
    else{
      const k=rank===1?0:rank-6;
      const size=sheet.width/3;
      ctx.drawImage(sheet,k%3*size,Math.floor(k/3)*size,size,size,left,top,w,h)
    }
  }
  function drawTile(i,rank,scale=1){
    const w=185*scale,h=192*scale;
    tile(g,rank,x(i)+(185-w)/2,y(i)+(192-h)/2,w,h)
  }
  function sparkle(i,f){
    const cx=x(i)+92,cy=y(i)+96;
    g.save();
    g.globalAlpha=1-f;g.globalCompositeOperation='lighter';
    g.strokeStyle='#ffb638';g.shadowColor='#ff8304';g.shadowBlur=15;
    g.lineWidth=7;g.beginPath();g.roundRect(x(i)+3,y(i)+3,179,186,19);g.stroke();
    for(let n=0;n<18;n++){
      const angle=n*2.4,r=63+(n%4)*9+68*f;
      g.beginPath();
      for(const d of [r,r+24*(1-f)])g.lineTo(cx+Math.cos(angle)*d,cy+Math.sin(angle)*d);
      g.lineWidth=2+n%3;g.stroke()
    }
    g.restore()
  }
  // Справа от поля оставляем на кирпичной стене только вывеску с хмелем.
  const background=new Path2D('M1312 101 L1344 61 V45 Q1344 26 1363 26 H1468 L1485 7 L1504 26 H1602 Q1624 26 1624 46 V61 L1655 101 V207 L1623 245 H1344 L1312 207 Z');
  background.rect(0,0,1306,941);
  function frame(s,anim,elapsed=0){
    g.save();g.clip(background);g.drawImage(bar,0,0);g.restore();
    g.fillStyle='#190702';g.fillRect(516,63,757,802);
    for(let i=0;i<16;i++)drawTile(i,0);
    const lit=Math.floor((Math.max(...s.cells)-1)/2);
    g.fillStyle='#150c05';g.fillRect(1344,104,280,79);
    for(let j=0;j<5;j++)g.drawImage(bar,j<lit?1405:1563,109,51,72,1350+j*54,109,51,72);
    if(anim&&elapsed<125){
      const f=1-(1-elapsed/125)**3;
      for(const {from,to} of anim.moves){
        tile(g,anim.old[from],x(from)+(x(to)-x(from))*f,y(from)+(y(to)-y(from))*f,185,192)
      }
    }else{
      const pop=anim?Math.min(1,(elapsed-125)/142):1;
      s.cells.forEach((v,i)=>{
        if(!v)return;
        const scale=i===anim?.added?pop:anim?.merges.includes(i)?1+.095*Math.sin(Math.PI*pop):1;
        if(scale>0)drawTile(i,v,scale)
      });
      if(anim)for(const i of anim.merges)sparkle(i,(elapsed-125)/235);
      if(!s.turn&&s.cells[10]===1&&s.cells[11]===1){
        g.save();
        g.shadowColor='#ff8400';g.shadowBlur=15;g.strokeStyle='#ffda65';g.lineWidth=4;
        for(const i of [10,11]){
          g.beginPath();g.roundRect(x(i)+3,y(i)+3,179,186,19);g.stroke()
        }
        g.restore()
      }
    }
  }
  function guide(mode,s,canvas){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,1100,406);
    const gold='#ffd580';
    function line(...points){
      ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='round';
      ctx.lineWidth=14;ctx.strokeStyle=gold;
      for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.stroke()
    }
    if(mode==='pause'){
      tile(ctx,1,175,27,188,188);tile(ctx,1,451,27,188,188);tile(ctx,2,737,27,188,188);
      line(385,121,429,121);line(407,99,407,143);
      line(663,121,713,121);line(690,98,713,121,690,144)
    }else if(mode==='won'){
      ctx.shadowColor='#ffb300';ctx.shadowBlur=36;
      tile(ctx,11,438,6,224,224);ctx.shadowBlur=0;
      for(const dir of [-1,1])for(let i=-1;i<=1;i++)line(550+dir*164,117+43*i,550+dir*220,117+75*i)
    }else{
      const restart=mode==='reset';
      ctx.save();ctx.translate(550,120);
      ctx.strokeStyle=restart?gold:'#ff7859';ctx.lineWidth=19;
      ctx.beginPath();ctx.arc(0,0,84,restart?-.65:0,Math.PI*2-(restart?1.3:0));ctx.stroke();
      if(restart)line(-4,-112,24,-80,-10,-55);
      else{line(-31,-31,31,31);line(-31,31,31,-31)}
      ctx.restore()
    }
    const best=Math.max(...s.cells);
    for(let i=1;i<=11;i++){
      const left=8+(i-1)*99;
      ctx.globalAlpha=i<=best||mode==='pause'?1:.45;
      tile(ctx,i,left,275,93,93);
      if(i===best)line(left+22,389,left+71,389)
    }
    ctx.globalAlpha=1
  }
  return {ready,frame,guide}
})();
