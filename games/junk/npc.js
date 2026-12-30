'use strict';
const RoadNPC=(()=>{
  const images={};
  const paths={
    gopnik:'characters/Гопник/Движение',stink:'characters/Вонючка/Движение',
    squat:'characters/Гопник/На-корточках',lying:'characters/Вонючка/Лёжа'
  };
  async function load(){
    await Promise.all(Object.entries(paths).map(([key,path])=>GameLoader.image(images,key,Compact.url(path))))
  }
  function draw(g,key,x,y,lane,height,step,flip){
    const img=images[key];
    let [w,h]=Compact.sizes[paths[key]],left=0;
    if(key==='gopnik'||key==='stink'){
      const pose=[0,1,2,1][Math.floor(step/(key==='gopnik'?16:35))%4];
      w=key==='gopnik'?600:724;
      left=key==='gopnik'?[65,728,1443][pose]:724*pose
    }
    const scale=Math.min(lane*.98/w,height*(key==='gopnik'?1:.83)/h);
    g.save();g.translate(x,y);
    if(flip)g.scale(-1,1);
    g.drawImage(img,...Compact.rect(paths[key],left,0,w,h),-w*scale/2,-h*scale,w*scale,h*scale);
    if(flip&&key==='squat'){
      // Повернули Гопника к центру. Надпись «Жигулёвское» оставляем читаемой.
      g.scale(-1,1);
      g.drawImage(img,...Compact.rect(paths[key],489,977,186,73),(w/2-675)*scale,(977-h)*scale,186*scale,73*scale)
    }
    g.restore()
  }
  function cloud(g,x,y,w,left){
    g.save();g.translate(x,y);g.scale(w/100,w/100);
    // Узкий хвост тянется к Вонючке. Противоположный край остаётся чистым.
    g.save();
    if(Run.attackByNPC[left]!=='odor')g.scale(-1,1);
    g.fillStyle='#779f22da';g.strokeStyle='#dfff69';g.lineWidth=2;
    g.beginPath();g.moveTo(-63,-26);
    g.quadraticCurveTo(-55,-20,-42,-23);
    g.bezierCurveTo(-52,-36,-41,-50,-29,-48);
    g.bezierCurveTo(-26,-67,1,-68,8,-51);
    g.bezierCurveTo(22,-62,40,-48,36,-35);
    g.bezierCurveTo(58,-23,41,0,22,-6);
    g.bezierCurveTo(9,4,-9,2,-16,-6);
    g.quadraticCurveTo(-38,-2,-42,-17);
    g.quadraticCurveTo(-58,-16,-63,-26);
    g.fill();g.stroke();
    g.beginPath();g.arc(-34,-63,4,0,Math.PI*2);g.fill();g.stroke();
    g.beginPath();g.arc(22,-66,6,0,Math.PI*2);g.fill();g.stroke();
    g.restore();
    if(w>35){
      g.font='900 30px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.lineWidth=5;g.lineJoin='round';g.strokeStyle='#233413';g.fillStyle='#fff9db';
      Scoreboard.damage(g,'−½',0,-28,28,5)
    }
    g.restore()
  }
  function seed(g,x,y,r,angle){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
    g.lineWidth=.14;g.strokeStyle='#ffdb82';g.fillStyle='#211421';
    g.beginPath();g.moveTo(1.2,0);
    g.bezierCurveTo(.1,-.38,-1,-.76,-1,0);
    g.bezierCurveTo(-1,.76,.1,.38,1.2,0);g.fill();g.stroke();
    g.strokeStyle='#f8edd3';g.lineWidth=.11;
    g.beginPath();g.moveTo(-.78,-.12);g.quadraticCurveTo(-.55,-.33,.75,-.08);g.stroke();
    g.restore()
  }
  function warning(g,x,y,w){
    g.save();g.translate(x,y);g.scale(w/100,w/100);
    g.fillStyle='#321523ed';g.strokeStyle='#ffb337';g.lineWidth=2.5;
    g.beginPath();g.roundRect(-42,-40,84,38,12);g.fill();g.stroke();
    if(w>35){
      g.font='900 30px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='#ffdf8a';Scoreboard.damage(g,'−¼',0,-20,28)
    }
    seed(g,-17,-50,13,.42);seed(g,3,-56,15,1.3);seed(g,20,-49,12,2.4);
    g.restore()
  }
  function spit(g,fromX,fromY,toX,toY,w,t){
    g.save();
    for(let i=0;i<3;i++){
      const f=t*1.36-i*.18;
      if(f<0||f>1)continue;
      const x=fromX+(toX-fromX)*f;
      const y=fromY+(toY-fromY)*f-w*(.48+i*.34)*f*(1-f);
      g.strokeStyle='#ffe297d9';g.lineWidth=w*.015;
      g.beginPath();g.moveTo(x,y);g.lineTo(x-(toX-fromX)*.12,y-(toY-fromY)*.12);g.stroke();
      seed(g,x,y,w*.071,f*7+i)
    }
    g.restore()
  }
  return {load,draw,cloud,warning,spit}
})();
