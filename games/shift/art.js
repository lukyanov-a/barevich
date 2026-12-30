'use strict';
const $ = id => document.getElementById(id);
const art = {};
const portraits = {'Баревич':'p0','Серёжа':'p1','Вова':'p2','Динарыч':'p4'};
function preparePortraits(hero){
  const sheet=$('cast4');
  const bounds={'Лена':[50,386],'Герман':[408,744],'Виталя':[772,1108],'Толя':[1141,1477]};
  for(const [name,[left,right]] of Object.entries(bounds)){
    if(name!==hero)continue;
    const c=document.createElement('canvas');
    c.width=right-left;
    c.height=sheet.naturalHeight;
    c.getContext('2d').drawImage(sheet,-left,0);
    art[name]=c;
  }
}

function pen(canvas) {
  const g = canvas.getContext('2d');
  g.scale(2,2);
  g.lineJoin='round';
  g.lineCap='round';
  return g;
}
function rect(g,color,x,y,w,h,r=0) {
  g.fillStyle=color;
  if (!r) return g.fillRect(x,y,w,h);
  g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
}
function oval(g,color,x,y,rx,ry) {
  g.fillStyle=color;
  g.beginPath(); g.ellipse(x,y,rx,ry,0,0,Math.PI*2); g.fill();
}
function path(g,color,width,...points) {
  g.beginPath(); g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
  if (width) {
    g.strokeStyle=color; g.lineWidth=width; g.stroke();
  } else {
    g.fillStyle=color; g.fill();
  }
}
function gradient(g,y,h,...colors) {
  const grad=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
  return grad;
}
function glow(g,x,y,r,color) {
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+'00');
  rect(g,grad,x-r,y-r,2*r,2*r);
}
function label(g,text,x,y,size,fill='#ffebae',stroke=0,damage=false) {
  g.textAlign='center'; g.textBaseline='middle';
  g.font='900 '+size+'px Impact, Arial Black, Arial';
  if(stroke){g.strokeStyle='#1a0b17';g.lineWidth=stroke}
  g.fillStyle=fill;
  if(damage)return Scoreboard.damage(g,text,x,y,size,stroke);
  if(stroke)g.strokeText(text,x,y);
  g.fillText(text,x,y);
}
let seed=47;
function random() {
  seed=seed*16807%2147483647;
  return seed/2147483647;
}
function bricks(g,w,h) {
  rect(g,'#1b1020',0,0,w,h);
  for(let j=0;j<h/25;j++) for(let i=-1;i<w/62;i++) {
    const x=i*62+(j%2)*31, y=j*25;
    rect(g,['#502532','#482332','#422033','#381e2b','#643031'][Math.floor(random()*5)],x,y,59,22,3);
    rect(g,'#ed815629',x+3,y,54,2);
    rect(g,'#120d1b3d',x+1,y+17,58,5);
    for(let k=0;k<8;k++)rect(g,'#180b1a35',x+random()*48,y+2+random()*16,random()*10,2);
  }
}
function lamp(g,x,y,s) {
  g.save();g.translate(x,y);g.scale(s,s);
  rect(g,'#130e1a',-3,-400,6,390);
  rect(g,'#100e19',-12,-39,24,30,4);
  path(g,'#100916',0,-43,0,-13,-30,13,-30,43,0);
  path(g,'#724133',0,-39,-3,-12,-29,-6,-29,-28,-5);
  oval(g,'#e56f21',0,0,43,7);oval(g,'#fff7ba',0,1,36,4);
  path(g,gradient(g,0,230,'#ffbc4c47','#ff9f3100'),0,-33,0,33,0,124,230,-124,230);
  glow(g,0,8,106,'#ff812499'); glow(g,0,6,30,'#ffdf77cf');
  oval(g,'#fffcd7',0,4,9,8);
  g.restore();
}
function background() {
  const g=pen($('pub'));
  bricks(g,1800,828);
  for(let i=0;i<5;i++){
    const x=590+124*i;
    g.drawImage($('tavern'),640,66,156,182,x,191,124,145);
    g.drawImage($('tavern'),640,105,156,143,x,336,124,114);
    g.drawImage($('tavern'),640,105,156,143,x,450,124,114);
    rect(g,'#ffb545',x+9,204,2,329);
    glow(g,x+10,330,128,'#ffb84744');
  }
  g.drawImage($('tavern'),0,99,240,480,293,62,272,544);
  g.drawImage($('tavern'),1440,108,231,123,1230,130,444,237);
  for(let i=0;i<4;i++)g.drawImage($('tavern'),900,253,360,61,1210+i*156,363,156,220);
  rect(g,'#14080b',0,562,1800,46);
  rect(g,'#b35921',0,565,1800,5);
  for(let i=0;i<10;i++)g.drawImage($('tavern'),900,253,360,61,i*180,569,180,259);
  rect(g,gradient(g,567,261,'#1d0b079c','#19090bd9'),0,567,1800,261);
  for(let i=-12;i<=12;i++)path(g,'#170c0c99',2,900+i*56,570,900+i*114,828);
  for(const x of [560,690,1110,1240])lamp(g,x,x===560||x===1240?100:70,.88);
  rect(g,'#0e06066b',0,0,1800,828);
  glow(g,900,450,380,'#fc721d70');
  glow(g,900,540,204,'#ffa23b96');
  for(let i=0;i<300;i++)oval(g,'#ffcc6d99',random()*1800,random()*820,random()*1.7,random()*2);
}
function person(g,who,x,bottom,height,flip=false,outline='#ffb357') {
  const image=art[who], w=image.width*height/image.height;
  g.save();g.translate(x,bottom);
  if(flip) g.scale(-1,1);
  oval(g,'#100815a6',0,0,w*.43,height*.042);
  g.shadowColor=outline;g.shadowBlur=height*.035;
  g.shadowOffsetX=height*.009;g.shadowOffsetY=-height*.009;
  g.drawImage(image,-w/2,-height,w,height);
  g.shadowBlur=0;g.shadowColor='transparent';
  g.drawImage(image,-w/2,-height,w,height);
  g.restore();
}
let chosen=2;
function cast() {
  const g=$('cast').getContext('2d');
  g.setTransform(2,0,0,2,0,0);
  g.clearRect(0,0,480,550);
  const choice=roster[chosen];
  $('player').textContent=choice+' в деле';
  person(g,roster[(chosen+roster.length-1)%roster.length],95,491,309);
  person(g,roster[(chosen+1)%roster.length],385,491,309);
  g.save();
  g.shadowColor='#ff8400';g.shadowBlur=28;
  oval(g,'#ffb024',240,517,100,24);
  oval(g,'#481908',240,517,96,21);
  g.restore();
  person(g,choice,240,521,355,false,'#ffca56');
}
// Центр лица и верх кадра в долях высоты портрета из меню.
const faceCrop={'Баревич':[0,.01],'Динарыч':[.043,.017],'Серёжа':[0,.028],'Вова':[.04,.02],
  'Виталя':[-.01,0,.27],'Лена':[.01,.017,.27],'Герман':[-.014,0,.27],'Толя':[-.022,0,.27]};
let portraitVersion=0;
function clearResult(){
  portraitVersion++;
  for(const [key,source] of Object.entries(art)){
    if(source instanceof HTMLCanvasElement)GameLoader.releaseCanvas(source);
    else source.removeAttribute('src');
    delete art[key]
  }
  GameLoader.clearPanel($('copy'));
  GameLoader.releaseCanvas($('resultHero'))
}
async function resultPortrait(hero,kind){
  const version=++portraitVersion;
  const canvas=$('resultHero');
  canvas.width=canvas.height=240;
  const g=canvas.getContext('2d');
  if(kind==='lost'){
    // У кадра «Недоволен» двойной масштаб. Оставляем место над макушкой.
    const key=GuestSprites.key(hero,'moods');
    const images={};
    await GameLoader.image(images,key,GuestSprites.url(key));
    if(version!==portraitVersion)return;
    const frame=preparePose(hero,images[key],1,GuestSprites.rect(key));
    const top=2*(anchorY-poses[hero][0]-5);
    g.drawImage(frame,(canvas.width-frame.width)/2,-top);
    GameLoader.releaseCanvas(frame);
  }else{
    if(!art[hero]){
      const img=$(portraits[hero]||'cast4');
      if(!img.src)img.src=img.dataset.src;
      await GameLoader.decode(img);
      if(version!==portraitVersion)return;
      if(portraits[hero])art[hero]=img;
      else {preparePortraits(hero);img.removeAttribute('src')}
    }
    const source=art[hero];
    const [dx,top,span=.32]=faceCrop[hero], size=source.height*span;
    g.drawImage(source,source.width/2+dx*source.height-size/2,top*source.height,
      size,size,0,0,canvas.width,canvas.height);
  }
  canvas.setAttribute('aria-label','Бармен — '+hero+(kind==='lost'?'. На лице недовольство.':''));
}
