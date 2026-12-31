'use strict';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const dialog=$('#result'), fire=$('#fire'), speech=$('#speech');
let state, guests, loaded=false, paused=false;
GameUI.mount({
  id:'scan',dialog,hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.scan,
  ready:()=>loaded && phase!=='loading',freeze,resume,restart,change:restart,
  progress:()=>phase!=='over' && (state.turn>0 || qr || strokes.length>0 || remaining<patience || lives<3)
});
const assets='../../assets/';
// Один масштаб на запуск. При повороте устройства не загружаем вторую копию.
const smallScan=Math.min(innerWidth,innerHeight)*Math.min(2,devicePixelRatio)<=840;
const images={};
const sprite=file=>smallScan ? Compact.url('scan/'+file.slice(0,-5)) : assets+'scan/'+file;
let assortment, drink, guestKey, pose, width, scale, bottleScale, pending;
let lives, points, paidPoints, order, item, size, remaining, patience, misses;
let phase, elapsed, angle, speed, drag, lastTime, target, qr;
let waiting=0, lastOnTarget=-Infinity;
const portrait = matchMedia('(max-aspect-ratio: 1/1)');
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const random = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function resize() {
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  width = 1000 * innerWidth / innerHeight;
  scale = clamp(width / 1470,.80,1);
  const top = ($('#gameNav').getBoundingClientRect().bottom+3)*1000/innerHeight;
  bottleScale = clamp((609-top)/824,.55,.625);
  ctx.setTransform(canvas.height / 1000, 0, 0, canvas.height / 1000, 0, 0);
  drag = null;
  if (loaded && paused && !portrait.matches) render();
}
resize();
addEventListener('resize', resize);

// Наклейка игровая. Камера и распознавание реальных кодов не нужны.
function printCode(label,qr) {
  const g = label.getContext('2d');
  g.fillStyle = '#fff8df';
  g.fillRect(0, 0, label.width, label.height);
  g.fillStyle = '#170f0b';
  if (!qr) {
    for (let x = 16, i = 0; x < 298; i++) {
      const w = [3,6,2,4,8,2,5,3,7,3,2][i % 11];
      g.fillRect(x, 12, w, 94);
      x += w + [3,5,2,7,3][i % 5];
    }
    g.font = 'bold 28px monospace';
    g.fillText('4 607123 005012', 29, 136);
    return;
  }
  for (let x = 0; x < 21; x++) for (let y = 0; y < 21; y++) {
    const d = Math.min(...[[3,3],[3,17],[17,3]].map(([i,j]) => Math.max(Math.abs(x-i), Math.abs(y-j))));
    if (d === 3 || d < 2 || (d > 4 && (x*x + 7*y + x*y) % 13 < 6))
      g.fillRect(19 + 6*x, 19 + 6*y, 6, 6);
  }
}
printCode(label,false);
printCode(qrLabel,true);

// Координата пальца на развёртке. Жест кручения и протирания выбирается при касании.
function isBottle() { return drink.vessel === 2; }
function topStep() { return qr && drink.topQR; }
function scanAngle() { return qr && !drink.topQR ? wrap(angle+sideAngle) : angle; }
function scanHeight() { return isBottle() ? 609 : 563; }
function labelScale() { return isBottle() ? bottleScale*309/440 : .615*scale; }
function topScale() { return isBottle() ? bottleScale*capZoom : labelScale()*lidZoom; }
function topAspect() { return isBottle() ? capAspect : lidAspect; }
function canPoint(e) {
  const unit = innerHeight/1000*labelScale();
  const x = (e.clientX-innerWidth*.268)/unit;
  const y = (e.clientY-innerHeight*scanHeight()/1000)/unit;
  const a = Math.asin(clamp(x/radius,-1,1));
  return {x:(a-scanAngle())*radius,y};
}

function needsWipe() {
  return !topStep() && !cleanEnough() && Math.abs(scanAngle())<.45;
}

function drawWipeGuide(x,y,s,rotation) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  const {width,height}=wipeArea();
  const left = radius*Math.sin(rotation-width/(2*radius));
  const right = radius*Math.sin(rotation+width/(2*radius));
  const h = height/2+12;
  ctx.shadowColor = '#1c0b00';
  ctx.shadowBlur = 4;
  for (const [edge,d] of [[left-10,1],[right+10,-1]]) {
    for (const v of [-1,1]) {
      line(edge,h*v,edge+d*28,h*v,'#ffde76',7);
      line(edge,h*v,edge,(h-28)*v,'#ffde76',7);
    }
  }
  ctx.restore();
}

function drawGuest(exit) {
  const [x,y,w,h] = GuestSprites.rect(guestKey, pose);
  const height = 395 * Math.min(scale,width/1470);
  const dw = height*w/h;
  ctx.save();
  ctx.translate(width*.51 + exit*width*.55, 527);
  ctx.globalAlpha = 1-exit;
  ctx.fillStyle = '#170502ac';
  ctx.filter = 'blur(7px)';
  ctx.beginPath();
  ctx.ellipse(0,-14,dw*.48,22,0,0,Math.PI*2);
  ctx.fill();
  ctx.filter = 'none';
  ctx.drawImage(images.guest,x,y,w,h,-dw/2,-height,dw,height);
  ctx.restore();
}

function line(x1,y1,x2,y2,stroke,w) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.stroke();
}
function drawAim(x,y,sx,sy,r,hit) {
  ctx.save();
  ctx.lineCap = 'round';
  const color = hit ? '#47ff99' : '#ff1525';
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  if (!topStep()) {
    line(sx,sy,x,y,color+'91',6);
    line(sx,sy,x,y,'#ffb0a7',1.8);
  }
  line(x-r,y,x+r,y,color,10);
  line(x-r,y,x+r,y,'#fff5ed',3);
  const corners = qr ? 1 : .24;
  for (const dx of [-1,1]) for (const dy of [-1,1]) {
    const edge = x+dx*r, top = y+dy*r*corners;
    line(edge,top,edge,top-dy*13*scale,color,5);
    line(edge,top,edge-dx*14*scale,top,color,5);
  }
  ctx.fillStyle = '#fff6db';
  for (const [cx,cy] of topStep() ? [[x,y]] : [[x,y],[sx,sy]]) {
    ctx.beginPath();
    ctx.arc(cx,cy,6*scale,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}

function render() {
  ctx.clearRect(0,0,width,1000);
  const lost = phase === 'lost' || phase === 'over';
  const success = phase === 'hit' || phase === 'paid';
  const above = topStep();
  const exit = lost || phase === 'paid' ? clamp((elapsed-.55)*1.6,0,1) : 0;
  speech.style.opacity = String(1-exit);
  drawGuest(exit*exit);
  const x = width*.268, s = labelScale();
  const thumb = drag?.wipe ? drag.point : null;
  const rotation = thumb ? .07-thumb.x/radius-(qr ? sideAngle : 0) : angle;
  const hand = thumb ? images.wipe : images.hand;
  const drop = success ? 850 * clamp((elapsed-.23)*2.4,0,1)**2 : 0;
  const y = scanHeight() + drop;
  ctx.save();
  ctx.translate(x,y);
  if (above) {
    drawOverhead(ctx);
  } else {
    if (thumb) {
      ctx.translate(thumb.x*s*.26,thumb.y*s*.22);
      ctx.rotate(thumb.x*.00035);
    }
    if (isBottle()) {
      ctx.scale(bottleScale,bottleScale);
      ctx.translate(thumb ? -616 : -635,-824);
      drawBottle(ctx,hand,rotation,thumb);
    } else {
      ctx.scale(s,s);
      ctx.translate(-center,-codeY);
      drawCan(ctx,hand,rotation,drink.vessel===1,thumb);
    }
  }
  ctx.restore();

  // Рука поворачивается вокруг запястья. Луч выходит из окна сканера.
  const wave = Math.sin(motion*2.1) + .1*Math.sin(motion*7.9);
  const tilt = (wave * 103 + 9*Math.sin(motion*19))*scale/(width*.37 + 380*scale);
  const gunSize = clamp(width*.435,583,745);
  const gx = Math.min(width*.664, width-.54*gunSize) + Math.sin(motion*3.5)*12*scale;
  const gy = scanHeight()-8 - .16*gunSize + wave*13*scale + (lost ? 260*exit : 0);
  const wristX = .62*gunSize, wristY = .67*gunSize;
  const dx = -.594*gunSize, dy = -.51*gunSize;
  const sx = gx + wristX+Math.cos(tilt)*dx-Math.sin(tilt)*dy;
  const sy = gy + wristY+Math.sin(tilt)*dx+Math.cos(tilt)*dy;
  // Сканер за кадром сохраняет тот же ритм дрожания и окно попадания.
  if (!above) {
    ctx.save();
    // Привязываем красное окно на корпусе к началу луча.
    ctx.translate(sx,sy);
    ctx.rotate(tilt);
    // На широком экране край предплечья должен остаться за кадром даже при качании.
    const size = gunSize * clamp(width/2000,1,1.03);
    ctx.drawImage(images.gun,-.068*size,-.176*size,size,size);
    ctx.restore();
  }
  const aimY = sy + (x-sx)*Math.tan(tilt);
  const aimX = x + (qr ? 13 : 7)*scale*Math.sin(motion*3.2);
  const margin = isBottle() ? Scan.frameScale(width/1000,above,bottleScale) : 1;
  const r = (above ? 102 : qr ? 78 : 116)*s/.615*margin;
  const facing = scanAngle();
  const codeX = u => x + s*radius*Math.sin(facing + u/radius);
  const a = (qr ? qrLabel : label).width/2;
  const half = above ? topScale()*a*(Math.cos(wristRoll)+topAspect()*Math.sin(wristRoll)) : s*a;
  const aligned = above ? Math.abs(aimX-x)+half <= r :
    Math.abs(facing)+a/radius < 1.53 && codeX(-a) >= aimX-r && codeX(a) <= aimX+r;
  const vertical = qr ? Math.abs(aimY-y) <= r-half :
    aimY >= y-s*62*margin && aimY <= y+s*32*margin;
  const eligible = phase==='play' && aligned && cleanEnough() && !drag?.wipe;
  target = eligible && vertical;
  if (!eligible || paused) lastOnTarget=-Infinity;
  else if (target) lastOnTarget=performance.now();
  const rub = needsWipe();
  if (!lost && drop < 1 && !thumb) {
    if (rub) drawWipeGuide(x,y,s,scanAngle());
    else drawAim(aimX,aimY,sx,sy,r,success);
  }
  fire.classList.toggle('ready',phase === 'play' && target);
  fire.disabled = phase !== 'play' || rub || !!drag?.wipe;

}

let motion = 0, audio;
function beep(ok) {
  if (!Club.load().sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  osc.type = ok ? 'sine' : 'triangle';
  osc.frequency.value = ok ? 1460 : 155;
  gain.gain.setValueAtTime(.12,now);
  gain.gain.exponentialRampToValueAtTime(.001,now+(ok ? .13 : .28));
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now+.3);
}
function change(state) {
  phase = state;
  target = false;
  lastOnTarget=-Infinity;
  elapsed = 0;
  drag = null;
  speed = 0;
}
function setStep(second) {
  qr = second;
  fire.disabled = true;
  fire.setAttribute('aria-label',qr?'Пикнуть QR-код':'Пикнуть штрихкод');
  $('#turn').hidden = topStep();
  $('#fire svg').toggleAttribute('hidden',qr);
  $('#qrIcon').toggleAttribute('hidden',!qr);
}
function updateHUD() {
  const tries=remaining===1?'попытка':remaining>=2 && remaining<=4?'попытки':'попыток';
  GameUI.score({
    player: Scoreboard.lives(lives,3), score: points,
    target: {name:'Заказ '+(item+1)+'/'+size,detail:remaining+' '+tries,icon:isBottle()?'bottle':'can',
      label:'Попытки',value:remaining,max:patience}
  });
}
function fogRoll() { return Math.random()<.55; }
function guestFor(index) {
  return GuestSprites.key(guests[index % guests.length],'moods');
}
function filesFor(plan) {
  const product=assortment.products[plan.product];
  const base=product.vessel===2 ? 'bottle' : 'can';
  const files={guest:GuestSprites.url(guestFor(plan.order))};
  if (!plan.qr || !product.topQR) {
    files.hand=sprite(base+'.webp');
    files.gun=sprite('scanner-grip.webp');
    if (plan.wet || plan.sideWet) files.wipe=sprite(base+'-wipe.webp');
    const art=prints[product.design];
    if (art) files.art=sprite(art);
  }
  if (product.topQR) files.lid=sprite(base==='can'?'can-rim.webp':'bottle-neck.webp');
  return files;
}
function display(plan) {
  drink=assortment.products[plan.product];
  guestKey=guestFor(plan.order);
  waiting=0;
  strokes=[];
  setStep(!!plan.qr && drink.topQR);
  if (topStep()) {
    releaseSide();
    wet=sideWet=false;
    startWipe(false);
  } else prepareCan(images.art,plan.wet,plan.sideWet);
  speech.textContent=styles[drink.style]+', пожалуйста!';
  change('play');
  updateHUD();
}
async function present(product,foggy=fogRoll(),fogOnQR,second=false) {
  change('loading');
  const plan={order,product:assortment.products.indexOf(product),wet:foggy,
    sideWet:!product.topQR && (fogOnQR ?? fogRoll()),qr:second};
  await GameLoader.bundle(images,filesFor(plan));
  display(plan);
}

// Очередь и случайные параметры фиксируем один раз, до фоновой загрузки.
function planDrink(nextOrder,nextItem) {
  const count=nextItem ? size : nextOrder ? random(1,3) : 3;
  const attempts=nextItem ? patience : Scan.patience(nextOrder,random);
  const rotation=!nextItem && !nextOrder ? 0 : (random(0,1) ? 1 : -1)*random(65,150)/60;
  const product=assortment.next();
  return {order:nextOrder,item:nextItem,size:count,patience:attempts,angle:rotation,
    product:assortment.products.indexOf(product),wet:fogRoll(),sideWet:!product.topQR && fogRoll()};
}
function queueDrink() {
  if (!lives || !['hit','paid','lost'].includes(phase)) return;
  pending ??= phase==='hit' ? planDrink(order,item+1) : planDrink(order+1,0);
  GameLoader.prefetch(Object.entries(filesFor(pending))
    .filter(([key,url])=>images[key]?.src!==new URL(url,document.baseURI).href)
    .map(([,url])=>url));
}
function serve(plan) {
  ({order,item,size,patience,angle}=plan);
  if (!item) {
    paidPoints=points;
    remaining=patience;
    speech.className='';
  }
  pose=misses=0;
  pending=null;
  display(plan);
}

function save() {
  if (!loaded || phase==='loading' || phase==='over') return;
  const profile=Club.load();
  profile.scan={...state,pending,assortment:assortment.snapshot(),product:assortment.products.indexOf(drink),
    lives,points,paidPoints,order,item,size,remaining,patience,misses,angle,motion,
    wet,sideWet,qr,strokes,phase,elapsed,waiting,pose,text:speech.textContent,angry:speech.className};
  Club.save(profile);
}

async function start(fresh=false) {
  const profile=Club.load();
  const saved=!fresh && Club.resume(profile,'scan');
  state={hero:profile.hero,served:saved?.served??0,turn:saved?.turn??0};
  guests=Scan.guests(Club.heroes[state.hero]);
  assortment=makeAssortment(random,saved?.assortment);
  GameLoader.prefetch([]);
  pending=saved?.pending??null;
  if (!saved) {
    lives=3;
    points=order=motion=0;
    const first=planDrink(0,0);
    await GameLoader.bundle(images,filesFor(first));
    return serve(first);
  }
  ({lives,points,paidPoints,order,item,size,remaining,patience,misses,angle,motion,pose}=saved);
  await present(assortment.products[saved.product],saved.wet,saved.sideWet,saved.qr);
  // Сохраняем короткие следы пальца, а не весь холст.
  for (const [second,from,to] of topStep() ? [] : saved.strokes) {
    if (second && !qr) showQR();
    wipe(from,to);
  }
  if (saved.qr && !qr) showQR();
  change(saved.phase);
  queueDrink();
  angle=saved.angle;
  elapsed=saved.elapsed;
  waiting=saved.waiting??0;
  speech.textContent=saved.text;
  speech.className=saved.angry;
}
function showQR() {
  setStep(true);
  if (topStep()) {
    releaseSide();
    wet=sideWet=false;
    delete images.wipe;
    delete images.hand;
    delete images.art;
    delete images.gun;
  } else angle=-sideAngle;
  startWipe(sideWet);
}
function ready() {
  loaded=true;
  paused=false;
  lastTime=null;
  GameUI.sync();
  resize();
  updateHUD();
  render();
  save();
}
function prepare() {
  change('loading');
  const plan=pending;
  return GameLoader.during(()=>GameLoader.bundle(images,filesFor(plan)),()=>{
    serve(plan);
    lastTime=null;
    render();
    save();
  },prepare);
}
function restart() {
  dialog.close();
  loaded=false;
  change('loading');
  GameUI.sync();
  GameLoader.transition(()=>start(true),ready);
}
function freeze() {
  if (!loaded || phase==='loading' || phase==='over' || paused) return false;
  drag=null;
  speed=0;
  paused=true;
  lastOnTarget=-Infinity;
  save();
  return true;
}
function resume() {
  paused=false;
  lastTime=null;
  render();
}
function finish() {
  if (phase==='over') return;
  change('over');
  GameLoader.prefetch([]);
  releaseSide();
  for (const key of Object.keys(images)) delete images[key];
  const p=Club.load(),win=Scan.won(state.served);
  const coins=Club.settle(p,'scan',win,points,state.hero);
  p.last={id:'scan',win,score:points,coins};
  p.scan=null;
  Club.visit(p);
  Club.save(p);
  $('#summary').innerHTML=GameUI.result({score:points,coins,stats:[['Заказов',state.served],['Ушли',3]],
    note:win?'Три заказа выполнены. Смена засчитана!':'Для победы выполни три заказа за смену.'});
  GameUI.actions($('#choices'),[$('#resume')],'result');
  dialog.showModal();
  $('#resume').focus();
}
function loseAttempts(count) {
  remaining=Math.max(0,remaining-count);
  pose=remaining<=1 ? 2 : 1;
  speech.className=remaining<=1 ? 'angry' : '';
  if (!remaining) {
    change('lost');
    points=paidPoints;
    lives--;
    queueDrink();
    speech.textContent='Всё, я ухожу!';
  } else if (remaining===1) {
    speech.textContent='Последний шанс!';
  }
}
function waitForScan(dt) {
  const before=Scan.waiting(waiting);
  waiting+=dt;
  const after=Scan.waiting(waiting);
  if (after===before) return;
  if (after===0) {
    pose=1;
    speech.className='angry';
    speech.textContent='Я уже заждался!';
  } else {
    loseAttempts(after-Math.max(0,before));
    if (remaining>1) speech.textContent='Сколько ещё ждать?';
    updateHUD();
  }
  save();
}
function shoot() {
  if (phase !== 'play' || paused || portrait.matches || drag?.wipe || fire.disabled) return;
  state.turn++;
  const hit = target || performance.now()-lastOnTarget<=Scan.graceMs;
  beep(hit);
  if (hit) {
    waiting=0;
    pose=0;
    speech.className='';
    if (!qr) {
      showQR();
      speech.textContent=styles[drink.style]+', пожалуйста!';
      change('play');
      render();
      save();
      return;
    }
    const done = item+1 === size;
    const bonus = done ? Scan.bonus(size) : 0;
    points += Scan.price(misses)+bonus;
    remaining = Math.min(remaining+1,patience);
    if (done) state.served++;
    change(done ? 'paid' : 'hit');
    queueDrink();
    speech.textContent = bonus ? 'Спасибо! Бонус +'+bonus : done ? 'Спасибо!' : 'Вот так!';
  } else {
    misses++;
    loseAttempts(1);
    if (remaining) change('miss');
    if (remaining>1) speech.textContent =
      ['Может, другой стороной?', 'Ну сколько можно?', 'Я вообще-то спешу!'][(misses-1)%3];
  }
  updateHUD();
  save();
}

dialog.oncancel=e=>e.preventDefault();
$('#resume').onclick=restart;
window.addEventListener('pagehide',save);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)GameUI.pause()});
function turn(direction) {
  if (phase !== 'play' || paused || portrait.matches || drag || topStep()) return;
  speed = 0;
  angle = wrap(angle+direction*.31);
  render();
}
$('#left').onclick = () => turn(-1);
$('#right').onclick = () => turn(1);
$('#turn').onclick = e => { if (e.target === e.currentTarget) turn(1); };
// Попадание проверяем по кадру в момент касания, до отпускания пальца.
fire.onpointerdown = e => { if (e.button === 0) shoot(); };
fire.onclick = e => { if (!e.detail) shoot(); };
addEventListener('keydown', e => {
  if (paused || dialog.open || portrait.matches || e.defaultPrevented) return;
  if (e.key === 'ArrowLeft') turn(-1);
  if (e.key === 'ArrowRight') turn(1);
  if (['ArrowUp','ArrowDown'].includes(e.key) && !drag && phase === 'play' && !e.repeat) {
    if (!needsWipe()) return;
    const y = e.key === 'ArrowUp' ? -44 : 44;
    const half = wipeArea().width/2;
    speed = 0;
    drag = {wipe:true, key:e.key, point:{x:-half,y}};
    wipe(drag.point,{x:half,y});
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) shoot();
  }
});
addEventListener('keyup', e => {
  if (drag?.key === e.key) { drag=null; save(); }
});
addEventListener('blur', () => { drag = null; speed = 0; });
canvas.onpointerdown = e => {
  if (phase !== 'play' || paused || drag || topStep() || e.clientX > innerWidth*.52) return;
  canvas.setPointerCapture(e.pointerId);
  speed = 0;
  const point = canPoint(e);
  const {width,height} = wipeArea();
  const rub = needsWipe() && Math.abs(point.y)<=height/2+12 && Math.abs(point.x)<=width/2+12;
  drag = {id:e.pointerId,x:e.clientX,time:e.timeStamp,wipe:rub,point};
};
canvas.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  if (drag.wipe) {
    const point = canPoint(e);
    const {width,height} = wipeArea();
    point.x = clamp(point.x,-width/2,width/2);
    point.y = clamp(point.y,-height/2,height/2);
    wipe(drag.point,point);
    drag.point = point;
    return;
  }
  const delta = (e.clientX-drag.x)/(innerHeight*.16*scale);
  angle = wrap(angle+delta);
  speed = clamp(delta*1000/Math.max(12,e.timeStamp-drag.time),-4,4);
  drag.x = e.clientX;
  drag.time = e.timeStamp;
};
canvas.onpointerup = e => {
  if (drag?.id !== e.pointerId) return;
  if (e.timeStamp-drag.time > 70) speed = 0;
  drag = null;
  save();
};
canvas.onpointercancel = () => { drag = null; speed = 0; };

function frame(time) {
  const active = Math.max(0,(time-(lastTime ?? time))/1000);
  const dt = Math.min(.05,active);
  lastTime = time;
  if (loaded && !paused && !portrait.matches) {
    if (!dialog.open && phase !== 'loading') {
      elapsed += dt;
      if (phase === 'play' && !document.hidden) waitForScan(active);
      if (phase === 'play') {
        motion += dt*Scan.tempo(state.served);
        if (drag?.key) drag.point.x = Math.min(wipeArea().width/2,drag.point.x+900*dt);
        if (!drag && Math.abs(speed) > .02) {
          angle = wrap(angle+speed*dt);
          speed *= Math.exp(-10*dt);
        }
      } else if (phase === 'miss' && elapsed > .46) {
        change('play');
      } else if (phase === 'hit' && elapsed > .68) {
        prepare();
      } else if (['lost','paid'].includes(phase) && elapsed > 1.24) {
        if (lives) {
          prepare();
        } else {
          finish();
        }
      }
    }
    if (phase !== 'loading' && !dialog.open) render();
  }
  requestAnimationFrame(frame);
}
GameLoader.run(Promise.all([
  start(),
  GameLoader.preload(assets+'pub/room.webp'),
  GameLoader.preload(assets+'prank/Стойка.webp'),
  GameLoader.decode(Scoreboard.heart)
]),()=>{ready();requestAnimationFrame(frame)});
