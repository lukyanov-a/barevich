'use strict';

// Координаты исходного спрайта левой руки. Края проходят под пальцами.
const radius = 220, center = 665, codeY = 598;
const canBody = new Path2D(
  'M487 87 Q655 27 845 85 Q863 104 884 140 L884 800 ' +
  'Q887 849 877 895 Q856 930 873 990 Q855 1011 861 1063 ' +
  'Q853 1076 838 1079 Q677 1107 495 1079 Q483 1008 442 946 ' +
  'L442 848 Q472 827 464 730 Q461 701 443 689 L443 145 Q465 109 487 87 Z'
);
function surface(w,h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// На развёртке середина кода лежит на нулевом меридиане.
const circumference = Math.round(2*Math.PI*radius);
let ink,dew,cylinder,light;
function releaseSide() {
  for (const layer of [ink,dew,cylinder,light]) if (layer) GameLoader.releaseCanvas(layer);
  ink=dew=cylinder=light=null;
  samples=null;
  strokes=[];
}
const label = surface(314,148), qrLabel = surface(164,164);
const sideX = 211, sideAngle = (sideX-circumference/2)/radius;
const lidAspect = .94, lidZoom = 1.32, wristRoll = .21;
const capPrint = 216/qrLabel.width, capZoom = .63*capPrint, capAspect = .60/.63;
let paintedAngle, wet, sideWet, cleared, samples, strokes;
const cleanEnough = () => cleared >= 86;
const wipeArea = () => qr ? qrLabel : label;

function prepareCan(art, foggy, fogOnSide) {
  ink ??= surface(circumference,1120);
  cylinder ??= surface(2*radius,1120);
  if (!light) prepareLight();
  const g = ink.getContext('2d');
  drawDesign(g,art,drink);
  g.drawImage(label,(ink.width-label.width)/2,codeY-label.height/2);
  paintedAngle = null;
  wet = foggy;
  sideWet = fogOnSide;
  startWipe(wet);
  if (!wet && !sideWet) {
    if (dew) GameLoader.releaseCanvas(dew);
    dew=null;
    return;
  }

  dew ??= surface(circumference,1120);
  const fog = dew.getContext('2d');
  fog.clearRect(0,0,dew.width,dew.height);
  fog.save();
  // Конденсат на боковом QR не зависит от состояния штрихкода.
  fog.beginPath();
  if (wet) fog.rect(0,0,dew.width,dew.height);
  if (!drink.topQR && wet!==sideWet)
    fog.rect(sideX-qrLabel.width/2,codeY-qrLabel.height/2,qrLabel.width,qrLabel.height);
  fog.clip('evenodd');
  fog.filter = 'blur(6px)';
  fog.globalAlpha = .26;
  fog.drawImage(ink,0,0);
  fog.save();
  fog.beginPath();
  fog.rect((dew.width-label.width)/2,codeY-label.height/2,label.width,label.height);
  if (sideWet) fog.rect(sideX-qrLabel.width/2,codeY-qrLabel.height/2,qrLabel.width,qrLabel.height);
  fog.clip();
  fog.globalAlpha = .91;
  fog.drawImage(ink,0,0);
  fog.restore();
  fog.filter = 'none';
  fog.globalAlpha = 1;
  const film = fog.createLinearGradient(0,0,0,dew.height);
  film.addColorStop(0,'#defaff14');
  film.addColorStop(.52,'#d7f8ff47');
  film.addColorStop(1,'#c7ebff18');
  fog.fillStyle = film;
  fog.fillRect(0,0,dew.width,dew.height);
  droplets(fog,1150,55);
  fog.restore();
  // Проецируем готовую мокрую этикетку за один проход.
  fog.save();
  fog.globalCompositeOperation='destination-over';
  fog.drawImage(ink,0,0);
  fog.restore();
}

function droplets(fog,count,margin) {
  for (let i=0;i<count;i++) {
    const x = Math.random()*fog.canvas.width;
    const y = margin+Math.random()*(fog.canvas.height-2*margin);
    const r = 1.4+Math.pow(Math.random(),4)*9;
    const h = r*(1+Math.random()*.75);
    const water = fog.createLinearGradient(x,y-h,x,y+h);
    water.addColorStop(0,'#113039be');
    water.addColorStop(.55,'#1b778684');
    water.addColorStop(1,'#f1ffffef');
    fog.fillStyle = water;
    fog.beginPath();
    fog.ellipse(x,y,r,h,0,0,Math.PI*2);
    fog.fill();
    fog.fillStyle = '#ffffffed';
    fog.beginPath();
    fog.arc(x-r*.28,y-h*.51,r*.27,0,Math.PI*2);
    fog.fill();
  }
}

// Оцениваем чистую площадь по сетке на коде, без чтения пикселей с диска.
function startWipe(foggy) {
  cleared = foggy ? 0 : 100;
  if (!foggy) return;
  const {width,height} = wipeArea();
  samples = [];
  for (let y=0;y<12;y++) for (let x=0;x<24;x++) {
    samples.push({x:((x+.5)/24-.5)*width, y:((y+.5)/12-.5)*height});
  }
}

function wipe(from,to) {
  const r = qr ? 77 : 72;
  const {width,height} = wipeArea();
  const g = dew.getContext('2d');
  g.save();
  const origin=qr ? sideX : g.canvas.width/2;
  g.translate(origin,codeY);
  g.beginPath();
  g.rect(-width/2,-height/2,width,height);
  g.clip();
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = r*2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(from.x,from.y);
  g.lineTo(to.x,to.y);
  g.stroke();
  // Восстанавливаем печать только под стёртым участком внутри кода.
  g.globalCompositeOperation='destination-over';
  g.drawImage(ink,-origin,-codeY);
  g.restore();

  const dx = to.x-from.x, dy = to.y-from.y;
  let changed=false;
  for (const p of samples) {
    if (p.dry) continue;
    const t = clamp(((p.x-from.x)*dx+(p.y-from.y)*dy)/(dx*dx+dy*dy || 1),0,1);
    p.dry = Math.hypot(p.x-from.x-dx*t,p.y-from.y-dy*t) <= r;
    if (p.dry) changed=true;
  }
  if (changed) strokes.push([qr,{...from},{...to}]);
  cleared = Math.round(100*samples.filter(p=>p.dry).length/samples.length);
  paintedAngle = null;
}

// Неподвижный свет подчёркивает форму алюминия при вращении.
function prepareLight() {
  light = surface(cylinder.width,cylinder.height);
  const g = light.getContext('2d');
  const shade = g.createLinearGradient(0,0,light.width,0);
  for (const [stop,color] of [[0,'#13091896'],[.035,'#ff91286b'],[.11,'#3b0f0b22'],
    [.29,'#fff7c51c'],[.44,'#ffffff00'],[.82,'#0215203b'],[.96,'#060915a8'],[1,'#23ffff78']])
    shade.addColorStop(stop,color);
  g.fillStyle = shade;
  g.fillRect(0,0,light.width,light.height);
  const ends = g.createLinearGradient(0,55,0,1095);
  for (const [stop,color] of [[0,'#0808109d'],[.06,'#ffe9b528'],[.12,'#00000000'],
    [.79,'#00000000'],[1,'#11051280']]) ends.addColorStop(stop,color);
  g.fillStyle = ends;
  g.fillRect(0,0,light.width,light.height);
}

const columns=Array.from({length:2*radius},(_,x)=>{
  const longitude=Math.asin((x+.5-radius)/radius);
  return {u:.5+longitude/(2*Math.PI),top:(1-Math.cos(longitude))*22};
});
function paintCan(angle) {
  if (paintedAngle === angle) return;
  const g = cylinder.getContext('2d');
  g.clearRect(0,0,cylinder.width,cylinder.height);
  const texture=dew || ink, shift=angle/(2*Math.PI);
  for (let x=0;x<columns.length;x++) {
    const {u,top}=columns[x], offset=u-shift;
    const source=(offset-Math.floor(offset))*(texture.width-1);
    g.drawImage(texture,source,0,1,texture.height,x,top,1,texture.height-2*top);
  }
  g.drawImage(light,0,0);
  paintedAngle = angle;

}

// Поза с вытянутым большим пальцем. Контур сохраняет кисть перед этикеткой.
const canWiping = new Path2D(
  'M474 86 Q660 32 846 85 L884 141 L884 555 Q851 615 870 655 ' +
  'Q849 692 863 757 Q850 814 884 852 L881 1040 Q871 1061 854 1067 ' +
  'Q690 1107 480 1073 Q448 980 523 898 Q571 818 573 728 ' +
  'Q610 672 655 642 Q743 577 731 514 Q711 451 645 501 ' +
  'L575 552 Q511 634 443 660 L443 142 Z'
);
const bottleWiping = new Path2D(
  'M462 551 Q618 535 772 551 L772 794 Q765 819 773 865 L770 1082 ' +
  'Q637 1099 489 1086 Q525 1029 521 978 L581 927 ' +
  'Q651 904 670 846 Q689 767 614 798 L539 845 Q503 892 462 906 Z'
);

// Центр QR на каждом спрайте и масштаб кода относительно исходной наклейки.
const canGrip = {x:641,y:519,unit:.82};
const bottleGrip = {x:650,y:412,unit:.75};

function drawOverhead(ctx) {
  const {x,y,unit}=isBottle() ? bottleGrip : canGrip;
  const size=topScale()/unit;
  ctx.rotate(wristRoll);
  ctx.scale(size,size);
  ctx.drawImage(images.lid,-x,-y,1024,1536);
  ctx.scale(unit,unit*topAspect());
  ctx.drawImage(qrLabel,-qrLabel.width/2,-qrLabel.height/2);
}

function drawCan(ctx,hand,angle,short,wiping) {
  paintCan(angle);
  if (short) {
    // Положение хвата остаётся общим для обеих банок.
    const key=wiping?'scan/can-wipe':'scan/can';
    const slice=(y,h)=>smallScan ? Compact.rect(key,0,y,1024,h) : [0,y,1024,h];
    ctx.drawImage(hand,...slice(0,244),0,160,1024,244);
    ctx.drawImage(hand,...slice(400,1136),0,400,1024,1136);
  } else ctx.drawImage(hand,0,0,1024,1536);
  ctx.save();
  if (short) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,1024,352);
    ctx.clip();
    ctx.translate(0,160);
    ctx.clip(wiping ? canWiping : canBody);
    ctx.drawImage(cylinder,0,0,440,510,center-radius,0,440,350);
    ctx.restore();
    ctx.beginPath();
    ctx.rect(0,352,1024,768);
    ctx.clip();
  }
  ctx.clip(wiping ? canWiping : canBody);
  if (short) {
    ctx.drawImage(cylinder,0,0,440,510,center-radius,160,440,350);
    ctx.drawImage(cylinder,0,510,440,610,center-radius,510,440,610);
  } else ctx.drawImage(cylinder,center-radius,0);
  ctx.restore();
  // Следы на металле поворачиваются вместе с рисунком. Отражения остаются на месте.
  for (const [a,w] of [[-.83,4],[-.76,2],[.24,6],[1.68,3],[2.8,5],[-2,7]]) {
    const t = a+angle, front = Math.cos(t);
    if (front<=0) continue;
    const x = center+Math.sin(t)*178;
    const top = 48-36*front+(short?160:0);
    ctx.fillStyle = '#30252c8a';
    ctx.fillRect(x,top,w*front,11);
    if (x>512 && x<803) ctx.fillRect(x,1085+15*front,w*front,8);
  }
}

const bottleBody=new Path2D('M481 551 Q636 536 790 551 L790 907 Q780 1006 779 1080 Q623 1103 491 1080 L486 971 Q475 936 484 918 Q521 828 481 819 Z');
function drawBottle(ctx,hand,angle,wiping) {
  paintCan(angle);
  ctx.save();
  ctx.drawImage(hand,0,0,1024,1536);
  ctx.save();
  ctx.clip(wiping ? bottleWiping : bottleBody);
  ctx.drawImage(cylinder,0,190,440,784,wiping ? 462 : 481,537,309,551);
  ctx.restore();
  // Блик на стекле и шов на кроненпробке.
  const a = angle+.45;
  if (Math.cos(a)>0) {
    ctx.fillStyle = '#5c220baf';
    ctx.fillRect((wiping?614:633)+Math.sin(a)*67,22,6*Math.cos(a),23);
    ctx.fillStyle = '#ffc68159';
    ctx.fillRect((wiping?614:633)+Math.sin(a)*54,120,3*Math.cos(a),227);
  }
  ctx.restore();
}
