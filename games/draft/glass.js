'use strict';
// Радиусы стенки от венчика до дна через равные доли высоты.
// Один контур задаёт кромку, маску напитка и отражения на стекле.
const shapes={
  'Кружка': {top:254,base:444,widths:[73,74,70,72,73,74,74,74,73,71],handle:true,facets:7},
  'Тюльпан':{top:248,base:416,widths:[67,54,51,57,71,79,77,65,41,13],foot:57},
  'Пинта':  {top:241,base:449,widths:[74,77,79,78,74,68,61,55,49,47]},
  'Вайцен': {top:235,base:448,widths:[56,68,69,62,47,38,34,32,34,43]},
  'Снифтер':{top:281,base:421,widths:[54,59,68,81,91,92,81,62,37,12],foot:55},
  'Флейта': {top:235,base:442,widths:[61,58,54,49,43,38,32,27,23,20],foot:48},
  'Кубок':  {top:259,base:392,widths:[89,87,85,84,82,76,68,53,31,14],foot:66,facets:9},
  'Танкард':{top:272,base:444,widths:[70,72,78,81,83,83,81,77,72,71],handle:true,dimples:true}
};
// Радиус на заданной глубине от края чаши.
function glassRadius(shape,d){
  const n=shape.widths.length-1,t=n*d/(shape.base-shape.top),i=Math.min(n-1,Math.floor(t));
  return shape.widths[i]+(shape.widths[i+1]-shape.widths[i])*(t-i);
}
// Верх уходит к крану, дно приближается к бармену. Ось поворота горизонтальна.
// Каждое сечение чаши даёт эллипс. Масштаб зависит от глубины сечения.
function glassPose(shape,pull,fill=0){
  const tilt=pull*Math.min(1,Math.max(0,(78-fill)/52));
  const angle=tilt*38*Math.PI/180,sin=Math.sin(angle),cos=Math.cos(angle);
  const height=shape.base-shape.top;
  const scale=y=>1/(1+(350-y)*sin/420);
  const axis=y=>shape.top+tilt*8+(y-shape.top)*cos;
  const ring=(y,r)=>({y:axis(y),rx:r*scale(y),ry:r*scale(y)*sin});
  const step=height/48;
  const slices=tilt?Array.from({length:48},(_,i)=>{
    const d=(i+.5)*step,r=glassRadius(shape,d);
    return {d,area:r*r,ry:r*scale(shape.top+d)*sin};
  }):[];
  // Подбираем горизонтальный уровень с тем же объёмом, что в прямой чаше.
  // В каждом сечении пиво занимает круговой сегмент под поверхностью.
  function surface(level){
    const depth=height*(1-Math.min(100,level)/100);
    if(!tilt)return shape.top+depth;
    let lo=0,hi=height*cos+Math.max(...shape.widths)*scale(shape.base)*sin;
    for(let i=0;i<12;i++){
      const y=(lo+hi)/2;
      let excess=0;
      for(const {d,area,ry} of slices){
        const t=(y-d*cos)/ry;
        const segment=t>=1?0:t<=-1?Math.PI:Math.acos(t)-t*Math.sqrt(1-t*t);
        const upright=Math.PI*Math.min(1,Math.max(0,(d-depth)/step+.5));
        excess+=area*(segment-upright);
      }
      if(excess>0)lo=y;else hi=y;
    }
    return axis(shape.top)+(lo+hi)/2;
  }
  return {axis,scale,ring,surface,sin,cos};
}
function drawGlass(g,beer,liquid,foam,time,pose=glassPose(shapes[beer.glass],0),pour){
  const shape=shapes[beer.glass],{widths,foot,handle,facets,dimples}=shape;
  const rings=widths.map((r,i)=>pose.ring(shape.top+(shape.base-shape.top)*i/(widths.length-1),r));
  const {y:top,rx:rim,ry:lip}=rings[0],{y:base,rx:bottom,ry:curve}=rings.at(-1);
  const radius=Math.max(...rings.map(r=>r.rx)),footY=pose.axis(454);
  function tint(r,...colors){
    const c=g.createLinearGradient(-r,0,r,0);
    colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));return c;
  }
  function oval(x,y,rx,ry,fill,stroke){
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    g.fillStyle=fill;g.fill();
    if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}
  }
  function line(color,width){
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function side(scale,reverse=false){
    const n=rings.length-1,ring=i=>rings[reverse?n-i:i];
    const x=i=>ring(i).rx*scale,y=i=>ring(i).y-ring(i).ry*Math.sqrt(1-scale*scale);
    g.lineTo(x(0),y(0));
    for(let i=1;i<n;i++)g.quadraticCurveTo(x(i),y(i), (x(i)+x(i+1))/2,(y(i)+y(i+1))/2);
    g.lineTo(x(n),y(n));
  }
  const crystal=tint(radius,'#f9ffffb8','#98cbe452','#fffafa16','#bce2ef33','#fff5d5a6');
  const metal=tint(radius,'#8f6344','#ffe7a4','#774026','#e0a351','#fff4c4');
  g.save();
  g.lineJoin='round';g.lineCap='round';
  if(handle){
    const k=pose.scale(shape.base);
    g.beginPath();g.moveTo(rim*.88,top+36*pose.cos);
    g.bezierCurveTo(134,top+9,122*k,base-22,66*k,base-26*pose.cos);
    line('#23130c',24);line('#fff2ce',19);line('#716156',14);line('#bcdae5',8);line('#fff',3);
  }
  if(foot){
    g.beginPath();g.moveTo(0,base);g.lineTo(0,footY);
    line('#261509',23);line('#fff8d9',18);line('#787978',13);line('#c9edf4',6);
    if(foot===66)oval(0,pose.axis(420),17,11,metal,'#fff0c8');
  }else{
    g.fillStyle=crystal;g.fillRect(-bottom-3,base,bottom*2+6,footY-base);
    g.beginPath();g.moveTo(-bottom-3,base);g.lineTo(-bottom-3,footY);
    g.moveTo(bottom+3,base);g.lineTo(bottom+3,footY);line('#fff8dd',3);
  }
  g.beginPath();g.moveTo(-rim,top);
  g.ellipse(0,top,rim,lip,0,Math.PI,2*Math.PI);
  side(1);g.ellipse(0,base,bottom,curve+5,0,0,Math.PI);side(-1,true);g.closePath();
  line('#1b0e08',11);line('#fff4d8',6);
  g.fillStyle='#160f11ac';g.fill();
  g.fillStyle=crystal;g.fill();
  g.save();g.clip();
  const ly=pose.surface(liquid),fy=pose.surface(liquid+foam),low=base+curve+7;
  if(liquid){
    g.fillStyle=tint(radius,'#481407',beer.color,beer.color,beer.color,'#581805');
    g.fillRect(-radius,ly,2*radius,low-ly);
    const shade=g.createLinearGradient(0,ly,0,low);
    shade.addColorStop(0,'#2d080658');shade.addColorStop(.8,'#ffb9140d');shade.addColorStop(1,'#ffca304f');
    g.fillStyle=shade;g.fillRect(-radius,ly,2*radius,low-ly);
    for(let i=0;i<145;i++){
      const y=low-(i*47+time*(.016+i%3*.008))%(low-top);
      if(y>ly)oval(Math.sin(i*37.2)*radius,y,.7+i%4*.34,1+i%4*.34,'#fff6b675');
    }
  }
  if(foam){
    g.fillStyle=tint(radius,'#bf8251',beer.head,beer.head,beer.head,'#de9354');
    g.fillRect(-radius,fy,2*radius,ly-fy+1);
    for(let i=0;i<55;i++){
      const y=fy+i*13%31;
      if(y<ly)oval(i*47%(2*radius)-radius,y,1+i%4,1+i%4,i%2?beer.head:'#fff9dc80');
    }
    g.fillStyle='#ffffffbf';g.fillRect(-radius,fy,2*radius,2);
  }
  if(facets)for(let i=1;i<facets;i++){
    g.beginPath();side(i*2/facets-1);line('#451a092c',6);line('#ffffff4a',2);
  }
  if(dimples)for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
    const ring=pose.ring(shape.top+30+j*37,83);
    oval(i*ring.rx*.35,ring.y-ring.ry*Math.sqrt(1-(i*.35)**2),12,15*pose.cos,'#47120721','#fff6cf63');
  }
  for(const [x,width] of [[-.94,3],[-.76,9],[-.64,2],[.86,5]]){
    g.beginPath();side(x);line('#fffadd73',width);
  }
  if(dimples||facets){
    g.beginPath();g.ellipse(0,top+8,rim,lip,0,Math.PI,2*Math.PI);line(metal,4);
    g.beginPath();g.ellipse(0,base-4,bottom,curve,0,Math.PI,2*Math.PI);line(metal,5);
  }
  g.restore();
  // Струя проходит за ближней кромкой. Дно видно со стороны бармена.
  oval(0,top,rim+2,Math.max(5,lip),'#ffeed624','#fff8e0');
  if(pour)pour(fy);
  g.beginPath();g.ellipse(0,top,rim+2,Math.max(5,lip),0,Math.PI,2*Math.PI);
  line('#fff8e0',3);
  const sole=pose.ring(454,foot||widths.at(-1)+4),ry=Math.max(8,sole.ry);
  oval(0,footY+3,sole.rx,ry+1,'#291d1924','#211106');
  oval(0,footY,sole.rx,ry,crystal,'#fff7dd');
  oval(0,footY,sole.rx*.81,ry*.78,'#5d494010','#fff9da99');
  g.restore();
  return {top,rim};
}
if(typeof module!=='undefined')module.exports={shapes,glassPose};
