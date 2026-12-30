'use strict';

// Лист, центр фигуры в её половине и масштаб относительно старых гостей.
const traySprites={
  cue:['guests',388,1],shirt:['guests',367,1],
  crate:['cargo',430,.91],pack:['cargo',347,.94],
  dance:['party',396,.96],fan:['party',355,.96],
  pretzel:['picnic',360,.92],camera:['picnic',393,.94],
  accordion:['summer',365,.93],flowers:['summer',399,.9],
  ski:['winter',394,.94],board:['winter',384,.92],
  sax:['night',365,.94],dj:['night',371,.92],
  barrel:['staff',367,.94],shaker:['staff',387,.96]
};

function makeScene(canvas,art){
  const c=canvas.getContext('2d',{alpha:false});
  const tau=Math.PI*2;
  const glasses=[
    {x:-240,y:17,h:348,r:91,b:64,colors:['#803900','#ffac06','#ffd548','#f49500','#8c3904']},
    {x:0,y:-4,h:301,r:96,b:69,colors:['#4b1104','#e86508','#ffa013','#b83500','#551301']},
    {x:233,y:19,h:266,r:89,b:70,colors:['#421206','#140b0b','#2d1414','#0a0708','#7d2509']}
  ];
  const fraction=x=>x-Math.floor(x);
  const seeds=Array.from({length:120},(_,i)=>[
    fraction(501*Math.sin(i+3)),fraction(354*Math.sin(i*17)),.8+i*.223%2.6
  ]);
  function ellipse(x,y,w,h,fill,edge,width=1){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  function gradient(r,colors){
    const g=c.createLinearGradient(-r,0,r,0);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function glass(i,amount,roll,kick,time){
    const {x,y,h,r,b,colors}=glasses[i];
    c.save();c.translate(x,y);
    ellipse(6,5,b*1.35,23,'#1d0805a8');
    ellipse(0,0,b+4,18,'#381204','#1b0e09',4);
    const shine=gradient(b,['#552816','#fff5dc','#6b4c39','#f9af50','#382423','#fff','#ac5729']);
    ellipse(0,-5,b+2,18,shine,'#ffde9e',2);
    // Профиль пшеничного бокала, прямой пинты и округлого стаута.
    c.beginPath();c.moveTo(-r,-h);
    function side(d,up){
      const a=i===0?[r+19,-h*.64,b-19,-h*.32]:[r+i*11,-h*.75,b+1,-h*.26];
      const [x1,y1,x2,y2]=a;
      if(up)c.bezierCurveTo(d*x2,y2,d*x1,y1,d*r,-h);
      else c.bezierCurveTo(d*x1,y1,d*x2,y2,d*b,-13);
    }
    side(-1,false);c.bezierCurveTo(-b,5,b,5,b,-13);side(1,true);
    c.quadraticCurveTo(0,-h-20,-r,-h);
    c.strokeStyle='#271007';c.lineWidth=9;c.stroke();
    c.strokeStyle='#ffdc99';c.lineWidth=4;c.stroke();
    c.save();c.clip();
    c.fillStyle='#ffdeae46';c.fillRect(-120,-h-18,240,h+40);
    c.save();
    c.translate(0,-h+39+(h-53)*(1-amount/100));
    c.rotate(-roll*.19-kick*.24);
    c.beginPath();c.moveTo(-154,-23);
    for(let j=-154;j<=154;j+=7){
      c.lineTo(j,-27+(3+Math.abs(kick)*10)*Math.sin(j*.066+time*3+i)+Math.cos(j*.16)*2);
    }
    c.lineTo(154,h+30);c.lineTo(-154,h+30);c.clip();
    c.fillStyle=gradient(r,colors);
    c.fillRect(-154,-60,308,h+90);
    for(const [a,f,size] of seeds){
      const v=(f+time*(.05+size*.015))%1;
      const bx=(a-.5)*r*1.96,by=h*(1-v);
      ellipse(bx,by,size,size*1.3,'#45130052','#ffe19765');
      ellipse(bx-1,by-1,size*.44,size*.44,'#fff6aca6');
    }
    const foam=c.createLinearGradient(0,-29,0,9);
    foam.addColorStop(0,'#fffde6');foam.addColorStop(.6,'#ffe5b6');foam.addColorStop(1,i===2?'#b56836':'#e69b43');
    c.fillStyle=foam;c.fillRect(-155,-62,310,64);
    ellipse(0,1,r+15,9,foam);
    for(const [a,f,size] of seeds)ellipse((a-.5)*217,f*32-25,size,size,'#ffe4ac73','#a955134d');
    c.restore();
    // Отражения окон на стекле.
    c.fillStyle=gradient(r,['#ffdb7db3','#fffaaf29','#fff0','#31171018','#fff0','#ffde897a','#fff0','#fff0','#ffeeba99']);
    c.fillRect(-110,-h,220,h);
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(d*(r-10),-h);
      c.bezierCurveTo(d*(r+3),-h*.77,d*(b-14),-h*.32,d*(b-9),-25);
      c.strokeStyle='#fff9e893';c.lineWidth=d===1?4:8;c.stroke();
    }
    for(const [a,f,size] of seeds.slice(0,40)){
      const dx=(a-.5)*1.8*b,dy=-30-f*(h-62);
      ellipse(dx,dy,size,size*1.55,'#1c090945','#ffdaa666');
      ellipse(dx-1,dy-1,size*.56,size*.55,'#ffffffcd');
    }
    c.restore();
    ellipse(0,-h,r+1,12,'#4116003d','#281006',7);
    ellipse(0,-h,r+1,12,null,'#fff2c9',3.6);
    ellipse(0,-h,r-4,9,null,'#e0ad6c',1.8);
    ellipse(-r*.64,-h+9,13,2,'white');
    ellipse(0,-12,b,12,'#fff3','#ffdda4',2);
    c.restore();
  }
  function approach(guest,gap){
    const peak=(center,width)=>Math.exp(-((gap-center)**2)/width);
    const near=peak(0,4);
    switch(Delivery.patterns[guest]){
      case 'double':return 50*near+132*peak(1-Delivery.firstContact/Delivery.stride,.025)+145*peak(0,.026);
      case 'lean':return 112*near+125*peak(.19,.21);
      case 'rush':return 96*near+167*peak(0,.07);
      case 'heavy':return 125*near+110*peak(0,.62);
      default:return 106*peak(0,.5);
    }
  }
  // Координаты столешницы в системе координат холста.
  const tables={room:[784,235],garden:[780,281],lodge:[789,270],roof:[784,249]};
  function pub(state,step,bob){
    const [tx,ty]=tables[state.venue];
    const z=1.03/(1-step/27);
    const y=ty+(365-ty)*(z-1.03)/(1.03*20/7)+bob*.55;
    c.save();c.translate(800,y);c.scale(z,z);c.drawImage(art[state.venue],-tx,-ty,1600,900);
    c.restore();
    // На каждой стороне виден ближайший гость. Дальнего рисуем первым.
    const encounters=[];
    state.route.forEach((event,i)=>{
      const gap=i+1-step,push=event.push;
      if(!push||gap>8||gap< -1.45)return;
      const front=encounters.find(e=>e.push===push);
      if(front&&front.gap>=0)return;
      const visibility=front?Math.min(1,-front.gap):1;
      encounters.unshift({push,gap,visibility,guest:Delivery.kind(event)});
    });
    for(const {push,gap,guest,visibility} of encounters){
      const [sheet,anchor,size]=traySprites[guest];
      const depth=1.42/(1+.153*gap),scale=depth*size;
      const offset=490*depth-approach(guest,gap)+Math.max(0,-gap)*354;
      const x=800-push*offset;
      const top=196-82*scale+bob;
      c.save();
      c.globalAlpha=Math.min(visibility,8-gap,(gap+1.45)*2);
      c.drawImage(art[guest]||art[sheet],art[guest]||push>0?0:768,0,768,1024,x-anchor*scale,top,768*scale,1024*scale);
      c.restore();
      if(gap>0&&gap<=1&&!state.shield){
        c.save();c.translate(800-push*305,top+scale*115);c.scale(push,1);
        for(let j=0;j<3;j++){
          c.beginPath();c.moveTo(32,0);c.lineTo(2,-19);c.lineTo(2,19);c.closePath();
          c.fillStyle='#ffbd27';c.strokeStyle='#4b1605';c.lineWidth=4;c.stroke();c.fill();
          c.translate(26,0);
        }
        c.restore();
      }
    }
    c.save();c.translate(800,y-42);
    c.beginPath();c.moveTo(-68,-54);c.lineTo(-52,-74);c.lineTo(52,-74);c.lineTo(68,-54);
    c.lineTo(0,2);c.closePath();c.fillStyle='#190e06';c.fill();
    c.strokeStyle='#ffcd62';c.lineWidth=3;c.shadowBlur=16;c.shadowColor='orange';c.stroke();c.shadowBlur=0;
    c.font='30px Impact, sans-serif';c.textAlign='center';c.fillStyle='#fff0c1';c.fillText('СТОЛ 7',0,-43,92);
    c.fillStyle='#ffbe30';c.fillText('▼',0,-14,31);
    c.restore();
  }
  function gauge(roll){
    c.save();c.translate(800,1265);
    function arc(radius,angle,color,width){
      c.beginPath();c.arc(0,0,radius,-Math.PI/2-angle,-Math.PI/2+angle);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    arc(460,.493,'#190d08',66);arc(460,.485,'#ecac52',57);
    arc(460,.477,'#321909',49);arc(460,.47,'#da462a',43);
    arc(460,Delivery.danger*.44,'#ffe3a2',43);
    arc(460,Delivery.green*.44,'#90c83e',43);
    for(let j=-8;j<=8;j++){
      c.save();c.rotate(j*.055);
      c.fillStyle='#432211';c.fillRect(-1.3,-481,2.6,j%4?11:21);c.restore();
    }
    c.save();c.rotate(roll*.44);c.translate(0,-426);
    c.beginPath();c.moveTo(-10,1);c.lineTo(0,-67);c.lineTo(10,1);c.closePath();
    c.lineWidth=5;c.strokeStyle='#180a03';c.stroke();c.fillStyle='#e3300b';c.fill();
    ellipse(0,2,12,12,'#fdb739','#180a03',4);ellipse(-2,0,5,5,'#ffefb0');
    c.restore();c.restore();
  }
  function draw(state,pose,time){
    const {step,bob,kick,spill}=pose,roll=state.roll;
    pub(state,step,bob);
    c.save();c.translate(800,673-bob);c.rotate(roll*.18);
    c.drawImage(art.tray,-917,-426,1834,852);
    // Бирдекель и следы на металле остаются в системе координат подноса.
    c.save();c.translate(-387,87);c.scale(1,.48);c.rotate(-.27);
    ellipse(0,8,91,91,'#5e2e0d','#241105',5);
    ellipse(0,0,90,90,'#e5a84e','#361807',4);
    ellipse(0,0,81,81,null,'#8a4019',3);
    c.textAlign='center';c.font='29px Impact,sans-serif';c.fillStyle='#53290f';c.fillText('БАРЕВИЧ',0,48,127);
    for(let j=0;j<4;j++){
      for(let d=-1;d<=1;d+=2){
        c.save();c.translate(d*(12-j*2),3-j*16);c.rotate(.66*d);
        ellipse(0,0,12,19,'#819238','#472415',3);
        c.restore();
      }
    }
    c.restore();
    for(const [a,f,size] of seeds.slice(0,Math.ceil((100-state.left)*1.8))){
      const x=(a-.5)*760,y=38+f*97;
      ellipse(x,y,size*3,size*1.6,'#a74600ab','#ffe198',1.3);
      ellipse(x-size,y-size*.5,size,1,'#fffada');
    }
    glasses.forEach((g,i)=>glass(i,state.fill[i],roll,kick,time));
    if(spill){
      const side=Math.sign(roll);
      for(const [i,g] of glasses.entries()){
        c.save();c.translate(g.x+side*g.r,g.y-g.h+10);c.scale(side,1);
        const surge=Math.sqrt(spill)*(.86+.14*Math.sin(time*19+i));
        const surface=(g.h-53)*(1-state.fill[i]/100);
        c.beginPath();c.moveTo(-20,17+surface);c.quadraticCurveTo(-3,-16,48*surge,-9);
        c.quadraticCurveTo(93*surge,-6,121*surge,71*surge);
        c.quadraticCurveTo(36*surge,-8,-5,20+surface);c.closePath();
        c.fillStyle=i===2?'#7b371a':'#ffa410';c.lineWidth=4;c.strokeStyle='#ffedbd';
        c.fill();c.stroke();
        for(let j=0;j<spill*36;j++){
          const t=fraction(time*2.6+seeds[j][0]);
          const x=t*(125+j%13*16),y=-t*110+511*t*t+(j%5)*7;
          ellipse(x,y,3+j%5,4+j%6,i===2?'#692614':'#f29a07','#ffe692',1.6);
          ellipse(x-1,y-2,2,1,'white');
        }
        c.restore();
      }
    }
    c.restore();gauge(roll);
  }
  return draw;
}
