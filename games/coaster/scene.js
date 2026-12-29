'use strict';

function makeScene(canvas){
  const c=canvas.getContext('2d'),tau=2*Math.PI;
  const players=makePlayers(c);
  const gold='#ffb217',ice='#28eeff';
  // Проекция прямоугольника на столешницу. Обратная проекция нужна для мыши.
  function project(p){
    const t=p.y/Duel.height,z=1/(1-.15*t);
    return {x:831+5*t+(p.x-500)*z,y:468+199*.85*t*z,z};
  }
  function pointer(e){
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)*canvas.width/box.width;
    const y=(e.clientY-box.top)*canvas.height/box.height-468;
    const t=y/(199*.85+.15*y);
    return {x:500+(x-831-5*t)*(1-.15*t),y:t*Duel.height};
  }
  function ellipse(x,y,w,h,fill,edge,line=2){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=line;c.strokeStyle=edge;c.stroke()}
  }
  function metal(r){
    const g=c.createLinearGradient(-r,0,r,0);
    ['#4c1b02','#e57709','#fff494','#8d3906','#4c1c06','#ffb22b','#fff7ad','#8b3001'].forEach((v,i)=>g.addColorStop(i/7,v));
    return g;
  }
  function line(a,b,color,width){
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function mallet(pos,color){
    const {x,y,z}=project(pos);
    c.save();c.translate(x,y);c.scale(z*.64,z*.64);
    ellipse(4,5,45,19,'#1c0901aa');
    ellipse(0,0,41,18,'#251307','#100802',3);
    ellipse(0,-6,39,16,metal(40),'#241107',3);
    ellipse(0,-9,36,14,'#5a2405',color,3);
    c.beginPath();c.moveTo(-30,-10);c.lineTo(-27,-36);c.lineTo(27,-36);c.lineTo(30,-10);
    c.bezierCurveTo(20,1,-20,1,-30,-10);c.fillStyle=metal(28);c.fill();c.strokeStyle='#270b00';c.stroke();
    ellipse(0,-35,27,13,metal(27),'#230e03',3);
    ellipse(0,-35,23,10,'#752d03','#fff098');
    ellipse(0,-35,19,8,color);
    ellipse(-7,-38,9,3,'#fffae4');
    for(const i of [-1,0,1])ellipse(i*20,i?-17:-14,2,3,'#3b1a04','#e89727',1);
    c.restore();
  }
  function puck(pos,spin){
    const {x,y,z}=project(pos);
    c.save();c.translate(x,y);c.scale(z*Duel.radius/31,z*Duel.radius/31);
    ellipse(4,3,33,15,'#250d06ad');
    ellipse(0,0,31,14,'#a55620','#160902',3);
    c.translate(0,-6);c.scale(1,.48);c.rotate(spin);
    ellipse(0,0,31,31,'#ffdd8f','#2a1101',4);
    ellipse(0,0,26,26,'#ffefbf','#8e471b',2);
    // Шишка хмеля на лицевой стороне бирдекеля.
    for(let i=0;i<4;i++){
      const n=[1,2,3,2][i];
      for(let j=0;j<n;j++){
        const dx=(j-(n-1)/2)*10;
        c.save();c.translate(dx,12-i*7);c.rotate(-dx*.06);
        ellipse(0,0,5.6,8,'#75a428','#23370a',2);
        ellipse(-1,-1,1.8,4,'#d7e74e');c.restore();
      }
    }
    line({x:-2,y:-14},{x:2,y:-21},'#243610',3);
    c.restore();
  }
  function sparks(p,t,color){
    if(t<0||t>1)return;
    const {x,y}=project(p);
    c.save();c.globalAlpha=1-t;c.shadowBlur=13;c.shadowColor=color;
    for(let i=0;i<20;i++){
      const angle=tau*i/20;
      const r=(.35+.65*Math.sin(i*12.3)**2)*(40+92*t);
      const dx=r*Math.cos(angle),dy=r*Math.sin(angle);
      line({x:x+t*dx,y:y+t*dy},{x:x+dx,y:y+dy},i%3?color:'#fff8af',i%3?3:5);
    }
    ellipse(x,y,19,10,'white');c.restore();
  }
  // Грани ящиков и бит следуют перспективе столешницы.
  function face(p,w,h,top,fill,edge='#2d1005',lineWidth=2){
    c.beginPath();
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const q=project({x:p.x+w*a,y:p.y+h*b});
      c.lineTo(q.x,q.y-top);
    }
    c.closePath();c.fillStyle=fill;c.fill();
    c.strokeStyle=edge;c.lineWidth=lineWidth;c.stroke();
  }
  function paddle(s,i,reduced){
    const p={x:Duel.padX(s,i),y:s.pads[i]},color=i?ice:gold;
    const h=Duel.size(s,i),w=Duel.depth;
    c.save();
    const ready=!i&&Duel.inRange(s);
    c.shadowBlur=ready||s.boost[i]?30:11;c.shadowColor=color;
    face(p,w,h,-2,'#231008','#1a0804',4);
    face(p,w,h,5,color);
    c.shadowBlur=0;
    face(p,w-3,h-6,7,'#3b1a09','#ffeaa3');
    face(p,w-7,h-10,8,i?'#03789a':'#d25a04',color,3);
    if(ready){
      const a=project({x:p.x+w,y:p.y-h}),b=project({x:p.x+w,y:p.y+h});
      c.shadowBlur=16;
      line({x:a.x,y:a.y-5},{x:b.x,y:b.y-5},'#fff7ba',7);
      c.shadowBlur=0;
    }
    const a=project({x:p.x,y:p.y-h}),b=project({x:p.x,y:p.y+h});
    for(const v of [a,b])ellipse(v.x,v.y-6,12,3,'#fff4c2',color);
    const center=project(p);
    ellipse(center.x,center.y-7,24*center.z,10*center.z,'#270e06',color);
    if(!players.draw(s,i,reduced,center))mallet(p,color);
    c.restore();
  }
  function crate(p){
    const {x,y,z}=project(p),w=Duel.halfW,h=Duel.halfH;
    const light=p.gold?'#ffeb75':'#ffc17b',wood=p.gold?'#f59606':'#99421b';
    c.save();
    c.shadowBlur=p.gold?23:9;c.shadowColor=p.gold?gold:'#190905';
    face(p,w,h,-3,'#351306','#190702',4);
    face(p,w,h,2,p.gold?'#aa5202':'#693015');
    c.shadowBlur=0;face(p,w,h,12,wood,'#230c03',3);
    face(p,w-3,h-4,12,p.gold?'#ffcc2e':'#c26227',light);
    for(const dy of [-10,10]){
      const a=project({x:p.x-w+4,y:p.y+dy}),b=project({x:p.x+w-4,y:p.y+dy});
      line({x:a.x,y:a.y-12},{x:b.x,y:b.y-12},'#622506',2);
    }
    for(const dir of [-1,1]){
      const strap={x:p.x+dir*25,y:p.y};
      face(strap,4,h,12,'#60351c','#291707',1);
      const q=project(strap);
      for(const d of [4,20])ellipse(q.x,q.y-d,2,2,light);
    }
    c.translate(x,y-12);c.scale(z,z*.78);
    ellipse(0,0,15,14,p.gold?'#782603':'#542209',light);
    if(p.gold){
      c.beginPath();
      for(let i=0;i<10;i++){
        const angle=i*tau/10-Math.PI/2,r=i%2?5:12;
        c.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
      }
      c.fillStyle='#ffec66';c.fill();
    }else{
      c.strokeStyle=light;c.lineWidth=2;c.strokeRect(3,-4,6,8);
      c.fillStyle=light;c.fillRect(-7,-6,11,14);c.fillStyle='#fff4d8';c.fillRect(-8,-8,13,5);
    }
    c.restore();
  }
  function guide(s,color){
    const copy=structuredClone(s);
    Duel.serve(copy);
    for(let i=0;i<87;i++){
      const e=Duel.step(copy),q=project(copy.ball);
      if(e){
        ellipse(q.x,q.y,15,8,'#31120477',color,3);
        break;
      }
      if(i%5===0)ellipse(q.x,q.y,5,3,'#fff2bf',color,2);
    }
  }
  function streak(history){
    c.save();c.lineCap='round';
    for(let i=1;i<history.length;i++){
      const a=project(history[i-1]),b=project(history[i]);
      const color=history[i].owner?ice:gold;
      const f=i/history.length;
      c.globalAlpha=f*.86;
      line(a,b,color,11*f);line(a,b,'#fffddf',4*f);
      if(f>.6){
        for(const d of [-1,1]){
          line({x:a.x,y:a.y+9*d},{x:b.x,y:b.y+9*d},'#ffedbc',1.8);
        }
      }
    }
    c.restore();
  }
  function draw(s,history,effects,spin,reduced){
    c.clearRect(0,0,canvas.width,canvas.height);
    if(!s.live&&!s.end)guide(s,s.owner?ice:gold);
    streak(history);
    const x=Duel.padX(s,0),front=x+Duel.depth+Duel.radius;
    if(Club.coaster.style[s.hero]===3&&s.live&&s.ball.dx<0&&s.ball.x>front){
      const q=project({x,y:Duel.intercept(s.ball,front)});
      ellipse(q.x,q.y,42,12,'#ffb21744','#fff7ad',3);
    }
    for(const p of s.rack)if(!p.broken)crate(p);
    paddle(s,0,reduced);paddle(s,1,reduced);
    for(const e of effects)sparks(e,e.age/38,e.owner?ice:gold);
    if(s.power){
      const q=project(s.ball);
      ellipse(q.x,q.y-5,36*q.z,18*q.z,'#ffb21766','#fff19d',4);
    }
    puck(s.ball,spin);
  }
  return {draw,pointer,players};
}
