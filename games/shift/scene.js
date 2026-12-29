'use strict';
let game,frame;
const board=$('board'), ctx=board.getContext('2d'), fixtures=$('fixtures');
const room=document.createElement('canvas');
room.width=1672;room.height=941;
// Линии торцов и кранов сходятся в одной точке над кадром.
const firstTop=248, spacing=148, tableHeight=82, depth=60;
const firstAxis=firstTop+depth/2, vanishingX=914, vanishingY=-1110;
const farRow={left:400,end:1145,tap:1236};
const barBack=farRow.tap+39;
function project(x,y){
  return vanishingX+(x-vanishingX)*(y-vanishingY)/(firstAxis-vanishingY);
}
const stations=[[248,326],[414,494],[550,631],[681,764],[837,922]].map(([top,bottom],i)=>{
  const axis=firstAxis+i*spacing;
  return {top,bottom,axis,left:project(farRow.left,axis),end:project(farRow.end,axis),
    tap:project(farRow.tap,axis),guestScale:.84+i*.025};
});
// Стены и пол образуют единый фон. Мебель рисуем отдельно по координатам стоек.
function drawCounter(g,station,i){
  const {left,end,top,bottom}=station;
  const y=station.axis-depth/2, w=end-left;
  g.save();
  g.translate(left,y);
  g.shadowColor='#080401';
  g.shadowBlur=23;
  g.shadowOffsetY=16;
  rect(g,'#0c0605cd',0,54,w,49,10);
  g.restore();
  g.save();
  g.translate(left,y);
  for(const x of [22,w-58]){
    oval(g,'#08050298',x+18,130,38,7);
    g.drawImage(fixtures,144,324,34,45,x,78,35,52);
  }
  const dx=project(farRow.left,y)-left, dr=end-project(farRow.end,y);
  const shape=new Path2D(`M${dx} 0 H${w-dr} L${w+dr} ${depth} V78 Q${w+dr} 82 ${w+dr-4} 82 H${4-dx} Q${-dx} 82 ${-dx} 78 V${depth} Z`);
  g.fillStyle='#271105';g.fill(shape);
  g.clip(shape);
  const [src,row,width]=[[0,232,333],[344,232,154],[508,232,109],[628,232,102],[0,324,130]][i];
  const count=Math.ceil(w/width), span=(w+2*dx+2)/count;
  for(let n=0;n<count;n++){
    g.save();
    g.translate(-dx-1+span*(n+n%2),0);
    if(n%2)g.scale(-1,1);
    g.drawImage(fixtures,src,row,width,bottom-top,0,0,span+.5,tableHeight);
    g.restore();
  }
  g.lineJoin='round';
  g.lineWidth=4;
  g.strokeStyle='#1b0c04';g.stroke(shape);
  path(g,'#a15e2280',1,2-dx,depth,dx+1,2,w-dr-2,2,w+dr-2,depth);
  g.restore();
}
// Гостевые столы примыкают к длинной стойке. За ней остаётся проход до полок.
function drawBar(g){
  const y0=firstAxis-82, y1=room.height;
  const edge=farRow.end-3, back=barBack;
  const line=(x,color,width,dy=0)=>path(g,color,width,project(x,y0),y0+dy,project(x,y1),y1+dy);
  const a=project(edge,y0), b=project(edge,y1);
  g.save();
  g.lineJoin='round';
  g.shadowColor='#080401cf';g.shadowBlur=18;g.shadowOffsetY=16;
  path(g,'#1c0c06',0,a,y0,b,y1,b,y1+140,a,y0+140);
  g.restore();
  for(const s of stations){
    const x=project(edge,s.axis-58);
    path(g,'#080502',5,x,s.axis-58,x,s.axis+77);
    path(g,'#633011',2,x+3,s.axis-58,x+3,s.axis+77);
  }
  line(edge,'#100703',15,24);
  line(edge,'#59270b',10,12);
  line(edge,'#c67b31',2,14);
  // Доски идут вдоль стойки. Текстура взята с того же дерева, что и столы.
  g.save();
  g.beginPath();g.moveTo(a,y0);g.lineTo(project(back,y0),y0);
  g.lineTo(project(back,y1),y1);g.lineTo(b,y1);g.closePath();g.clip();
  const slope=(edge-vanishingX)/(firstAxis-vanishingY);
  g.transform(slope,1,1,0,a,y0);
  for(let n=0;n<3;n++){
    g.drawImage(fixtures,0,232,332,58,0,n*65,378,66);
    g.drawImage(fixtures,0,232,332,58,377,n*65,378,66);
  }
  rect(g,'#220a0270',0,0,y1-y0,200);
  g.restore();
  line(edge,'#130703',6);line(edge+2,'#eea34d',2);
  line(edge+8,'#3b1605',3);
  line(back,'#180b04',5);line(back-2,'#c17e3e',2);
  path(g,'#48200c',4,a,y0,project(back,y0),y0);
  // Врезные каплесборники под носиками.
  stations.forEach(({tap,axis},i)=>{
    g.save();
    g.translate(tap,axis-2);
    const scale=1+i*.035;
    g.transform(scale,0,(farRow.tap-vanishingX)/(firstAxis-vanishingY),1,0,0);
    rect(g,'#1c0e06',-33,-35,63,70,4);
    rect(g,gradient(g,-33,66,'#bc9466','#54463b','#938271','#453528','#c4935c'),-31,-33,59,66,4);
    rect(g,'#221b16',-28,-30,53,60,2);
    for(let n=-27;n<=27;n+=5){
      rect(g,'#635749',-26,n,49,2.7);
      rect(g,'#b49e80',-26,n,49,.9);
    }
    for(const x of [-15,10])rect(g,'#99846e',x,-29,1.3,58);
    g.restore();
  });
}
// Латунная колонна с основанием, ободками и краном со стороны бармена.
function drawTower(g,{tap,axis},i){
  const size=(94+i*2)/94;
  g.save();
  g.translate(tap,axis-64);
  g.scale(-size,size);
  const brass=g.createLinearGradient(36,0,77,0);
  for(const [k,c] of [[0,'#1d0d06'],[.16,'#633313'],[.24,'#c07631'],[.32,'#f3c574'],
    [.39,'#a15920'],[.53,'#552308'],[.78,'#301407'],[.92,'#9b602b'],[1,'#371606']])brass.addColorStop(k,c);
  oval(g,'#100701af',60,52,35,11);
  function ring(y,r){
    oval(g,'#160a04',56,y+2,r+2,r*.33+1);
    oval(g,brass,56,y,r,r*.33);
    oval(g,'#da9a4f',56,y-2,r-1,r*.30);
    oval(g,'#4e230e',56,y-2,r-3,r*.26);
  }
  ring(47,27);
  rect(g,'#160b07',35,-61,42,104,4);
  rect(g,brass,37,-61,38,103,3);
  for(const y of [39,35,10,-55,-60])ring(y,21);
  oval(g,'#210f08',56,-63,21,8);
  oval(g,'#b37738',56,-64,20,6);
  oval(g,'#53331b',56,-65,17,4.7);
  path(g,'#ffe19a',1.5,42,-66,48,-68,58,-68);
  // Центр носика на исходном спрайте находится в точке (270, 1165).
  const unit=94/1254;
  // В неподвижный фон входят только корпус и носик.
  const spout=$('spout');
  g.scale(unit,unit);
  g.translate(-270,-1165);
  g.drawImage(spout,590,0,664,1254,590,0,664,1254);
  g.drawImage(spout,0,683,590,571,0,683,590,571);
  g.restore();
}
const closedAngle=.48;
function leverAngle(pull){return closedAngle-.88*pull}
function leverScale(i){return (94+i*2)/1254}
function drawLever(g,{tap,axis},i,pull){
  const scale=leverScale(i);
  g.save();
  g.translate(tap,axis-64);
  g.scale(-scale,scale);
  g.translate(425-270,695-1165);
  g.rotate(leverAngle(pull));
  g.drawImage($('spout'),0,0,590,688,-425,-695,590,688);
  g.restore();
}
// Открытие, удержание и возврат. Уровень в кружке — интеграл расхода.
function pourMotion(progress){
  const ramp=.34;
  const u=Math.min(1,Math.max(0,Math.min(progress,1-progress)/ramp));
  const pull=u*u*(3-2*u);
  const edge=ramp*u**3*(1-u/2)/(1-ramp);
  const level=progress<ramp?edge:progress>1-ramp?1-edge:(progress-ramp/2)/(1-ramp);
  return {pull,level};
}
// Полки на правой стене остаются за спиной бармена.
function drawBackBar(g){
  const x0=1380;
  const bottle=new Path2D('M-8 -2 V-28 Q-8 -32 -3 -35 L-2 -48 H-3 V-51 H3 V-48 H2 L3 -35 Q8 -32 8 -28 V-2 Q8 2 0 2 Q-8 2 -8 -2Z');
  // Центры бутылок на полках холодильников исходного зала.
  const bottles=[[496,193],[531,193],[685,130],[855,193],[566,193],[820,130],[738,130]];
  for(const [row,y,slope] of [[0,168,1.71],[1,266,1.96]]){
    g.save();
    g.translate(x0,y);
    g.shadowColor='#080401';g.shadowBlur=14;g.shadowOffsetY=12;
    path(g,'#180b05',0,-16,0,20,0,340,320*slope,304,320*slope,304,320*slope+15,-16,15);
    g.shadowColor='transparent';
    path(g,'#633517',0,-16,0,20,0,340,320*slope,304,320*slope);
    path(g,'#ab6931',2,-16,0,304,320*slope);
    path(g,'#482312',3,-16,11,304,320*slope+11);
    for(let n=0;n<16;n++){
      const x=n*18+n*n*.25;
      const [cx,base]=bottles[(n+row*2)%bottles.length];
      g.save();
      g.translate(x,x*slope-5);
      g.scale(1.02+x/580,1.1+x/510);
      oval(g,'#0e0606ba',0,1,13,4);
      g.lineWidth=2;g.strokeStyle='#140c05';g.stroke(bottle);
      g.clip(bottle);
      g.drawImage($('hall'),cx-8,base-51,16,51,-8,-51,16,53);
      g.restore();
    }
    g.restore();
  }
}
// Вход в скошенной нише между окнами. У порога и притолоки общий наклон.
const entrance={x:82,y:624,w:136,h:309,slope:.36};
function doorTile(g,x,y,w,h,...dest){
  const door=$('pubDoor'),sx=door.naturalWidth/887,sy=door.naturalHeight/1773;
  g.drawImage(door,x*sx,y*sy,w*sx,h*sy,...dest)
}
function doorway(g,open){
  const {x,y,w,h,slope}=entrance;
  g.save();
  g.transform(1,-slope,0,1,x,y-h);
  // За дверью виден освещённый фонарём коридор.
  g.beginPath();g.rect(0,0,w,h);g.clip();
  g.drawImage($('hall'),334,0,127,339,0,0,w,h);
  rect(g,gradient(g,0,h,'#10163288','#1c2a442a','#0d0a0799'),0,0,w,h);
  const angle=open*1.43;
  const span=w*Math.cos(angle),depth=Math.sin(angle);
  g.translate(w,0);
  g.transform(1,depth*39/span,0,1,0,0);
  g.imageSmoothingQuality='high';
  doorTile(g,73,15,745,1741,-span,0,span,h);
  rect(g,gradient(g,0,h,'#0e050160','#38170024','#10050066'),-span,0,span,h);
  if(open)rect(g,'#301407',-span,0,7*depth,h);
  g.restore();
}
function prepareRoom(){
  prepareGuests();
  const g=room.getContext('2d');
  const hall=$('hall');
  g.drawImage(hall,0,0,room.width,room.height);
  const {x,y,w,h,slope}=entrance;
  const left=x-12,right=x+w+12,base=u=>y-(u-x)*slope;
  // Подгоняем обе части стены с окнами к краям ниши.
  for(let u=0;u<350;u++){
    if(u>=left && u<right)continue;
    const near=u<left;
    const src=near?u*156/left:164+(u-right)*186/(350-right);
    const floor=near?base(left)+(left-u)*(room.height-base(left))/left:245+(350-u)*(base(right)-245)/(350-right);
    g.drawImage(hall,src,0,1,245+(350-src)*1.2,u,0,1,floor);
  }
  for(let u=1345;u<room.width;u++){
    const offset=u-1345;
    const floor=245+offset*(245-vanishingY)/(1345-vanishingX);
    g.drawImage(hall,u,0,1,245+offset*2.14,u,0,1,floor);
  }
  g.save();
  g.transform(1,-slope,0,1,x,y-h);
  g.drawImage(hall,1260,0,84,219,-12,-y+h-2,w+24,y-h+2);
  // Бра над входом освещает верхний наличник.
  const lamp=document.createElement('canvas');
  lamp.width=112;lamp.height=112;
  const light=lamp.getContext('2d');
  light.drawImage(hall,324,0,112,112,0,0,112,112);
  light.globalCompositeOperation='destination-in';
  const fade=light.createRadialGradient(56,56,30,56,56,56);
  fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
  rect(light,fade,0,0,112,112);
  g.save();
  g.transform(1,slope,0,1,w/2,-169);
  g.drawImage(lamp,-72,0,144,144);
  g.restore();
  glow(g,w/2,-91,129,'#ed771433');
  rect(g,'#130805',-12,-19,w+24,h+22);
  for(const u of [-11,w+3]){
    doorTile(g,96,80,54,553,u,-10,8,h+10);
    rect(g,'#1c09047a',u,-10,8,h+10);
  }
  doorTile(g,89,22,702,81,-14,-17,w+28,13);
  rect(g,'#1c090460',-14,-17,w+28,13);
  rect(g,'#100602',-15,-4,w+30,4);
  rect(g,gradient(g,h,24,'#0e0603df','#10060400'),-11,h,w+22,24);
  rect(g,'#6d381b',-10,h,w+20,5);
  rect(g,'#bd7940',-10,h,w+20,1);
  g.restore();
  doorway(g,0);
  stations.forEach((s,i)=>drawCounter(g,s,i));
  drawBackBar(g);
  drawBar(g);
  stations.forEach((s,i)=>drawTower(g,s,i));
}
// Контуры следуют внешней линии рисунка, включая пальцы, волосы и просветы между руками.
// Точка привязки — середина фигуры и линия, где локти касаются столешницы.
const figures={
 'Баревич':[372,561,`
  M339 471 L339.4 464 L338 461 L339 459 L338 455 L340 452
  C334 440 343 430 353 427 Q366 418.8 379 422 Q391 424 392 435
  Q397 448 396 463 L399 468 Q409 469 418 474 C434 478 443 483 447 506
  Q456 512 459 526 Q467 536 465.3 550 Q463.6 558 446 560.4
  L432 562 L403 562 L391 563.1 L379 563.8 Q376 567.5 369.5 565.7
  L354 564.4 L346 561.2 L327 560.5 C312 561 289 559 283 553
  Q276 547 281 536 Q284 527 290 521 L291 515 L305 495 Q311 481 325 478
  L335 473 Z`],
 'Гостья':[858,721,`
  M866 613 Q872 596 889 599 Q900 599 906 614 Q910 621 909 634
  Q908 643 913 642 Q923 642 918 653 L915 656 L918 660 Q925 662 925 669
  Q922 663 921 665 Q920 678 929 678 Q922 683 925 690 L922 687 Q925 697 920 701 L921 694 L916 700
  Q915 708 912 713 Q913 720 904 719 Q894 716 890 707 L886 708
  L880 706 L886 710 Q891 713 889 716 L887 720 L884 724
  Q884 727 880 725 L873 722 Q866 724 858 722 L850 722 L848 720 L831 720
  Q821 720 816 716 Q804 715 809 706 Q813 691 826 678 Q831 661 841 659
  L840 656 Q840 646 849 642 Q843 631 853 624 Q854 619 866 613 Z
  M834 700 Q838 696 840 690 L841 705 Z`],
 'Гостья в фиолетовом':[425,860,`
  M389 759 Q387 741 398 733 Q405 726 412 727.7 Q424 722 439 730
  Q451 737 450 752 Q457 754 455 759 L457 767 L454 774 Q461 775 460 779
  L457 778 Q459 780 458 782 Q469 786 473 803 L480 807 L480 792 L477 780
  Q467 776 468 762 L465 756 Q464 752 467 753 Q471 756 472 762
  L478 760 L470 745 Q469 741 473 743 L481 754 L482 741 Q484 736 486 739
  L486 747 Q489 747 489 753 Q495 755 492 767 L490 780 Q492 783 493 790
  Q497 800 503 810 Q507 818 504 830 Q505 842 493 839
  Q482 835 464 823 Q464 843 443 845 L432 844 L437 849 L439 855
  Q441 861 436 862 L433 865 L428 866 Q427 870 423 868 L419 865
  Q411 867 402 861 L372 860 Q362 860 357 855 Q349 854 354 841
  L358 833 Q355 829 360 826 Q354 820 365 818 Q361 811 365 808
  Q365 800 372 799 Q369 794 378 792 L380 786 Q372 775 389 759 Z
  M381 839 L389 826 Q389 839 398 845 Q388 844 381 839 Z`],
 'Байкер':[895,875,`
  M881 765 L880 757 L881 752 L881 746 L883 743 C886 722 901 716 917 721
  Q935 725 934 748 Q941 751 935 765 L947 771 L967 776 L967 778
  Q985 782 990 803 Q1001 816 1005 838 Q1013 859 1000 865 Q989 873 952 875
  L938 874 Q931 881 918 879 L910 881 L906 879 L902 878 L899 875
  L892 877 L886 875 Q875 878 869 871 L840 871 Q819 871 813 864
  Q801 864 807 850 Q807 827 825 808 Q832 784 855 778 L862 775 L869 773 Z`]
};
// Рисуем маску и тень один раз. Поля оставляют место для поднятых рук.
const guestArt={},surprisedGuests={};
const anchorX=124,anchorY=196;
// Высота гостя и кадры [левый край, правый край, макушка, опора рук].
// На отдельных листах перед тремя эмоциями есть и спокойная поза.
const poses={
  'Динарыч':             [160,[30,426,10,317],[465,845,12,317],[888,1278,10,319],[28,434,322,637]],
  'Серёжа':              [144,[30,420,643,917],[460,842,643,915],[893,1273,643,918],[10,426,920,1200]],
  'Лена':                [145,[19,433,2,311],[440,850,2,311],[874,1290,2,311],[15,433,314,618]],
  'Герман':              [148,[10,430,622,925],[437,853,622,925],[878,1302,622,925],[4,432,927,1200]],
  'Виталя':              [148,[14,434,2,329],[450,866,2,329],[882,1302,2,329],[6,432,331,651]],
  'Толя':                [139,[10,434,654,943],[441,859,654,943],[882,1302,654,943],[5,426,945,1200]],
  'Баревич':             [145,[791,1183,135,446],[790,1190,121,463],[791,1188,131,466]],
  'Вова':                [157,[52,515,79,432],[575,1031,100,430],[1114,1550,104,431],[45,493,596,922]],
  'Гостья':              [129,[409,791,581,890],[419,790,550,903],[408,792,574,909]],
  'Гостья в фиолетовом': [140,[791,1175,581,894],[790,1182,557,909],[792,1167,579,910]],
  'Байкер':              [154,[1175,1586,571,895],[1182,1585,554,912],[1167,1586,571,909]]
};
function preparePose(name,image,level){
  const [height,...frames]=poses[name];
  const surprised=level==='surprised';
  const [left,right,crown,base]=surprised?[0,image.width,0,image.height]:frames[level];
  const pad=surprised||frames.length===4 && name!=='Вова'?0:4;
  const top=crown-pad;
  const frame=document.createElement('canvas');
  frame.width=anchorX*4;frame.height=440;
  const g=frame.getContext('2d');
  // Один масштаб по обеим осям. Локти остаются на столе при смене позы.
  const scale=height/(base-crown);
  g.scale(2,2);
  g.shadowColor='#0e0504ca';g.shadowBlur=10;g.shadowOffsetY=6;
  const w=(right-left)*scale,h=(base+pad-top)*scale;
  g.drawImage(image,left,top,right-left,base+pad-top,
    anchorX-w/2,anchorY+6-h,w,h);
  return frame;
}
// В руке и у губ. Края кадра, макушка, опора, центры ободка и дна, внутренний радиус.
const drinkPoses={
  'Динарыч':             [[466,852,322,634,696,511,696,578,26],[884,1284,322,632,1113,433,1135,490,23]],
  'Серёжа':              [[456,848,922,1195,689,1079,689,1144,25],[882,1276,923,1195,1103,1011,1127,1065,23]],
  'Лена':                [[440,860,314,618,694,505,694,574,28],[871,1293,315,618,1122,430,1146,489,24]],
  'Герман':              [[440,866,928,1200,689,1108,689,1175,28],[875,1309,928,1200,1115,1048,1141,1107,24]],
  'Виталя':              [[445,869,333,651,690,520,690,595,29],[880,1308,333,651,1125,442,1150,514,26]],
  'Толя':                [[446,858,946,1199,688,1104,688,1170,28],[886,1304,946,1199,1123,1049,1148,1110,24]],
  'Баревич':             [[629,944,22,316,818,192,818,260,25],[630,945,339,626,817,431,838,488,23]],
  'Вова':                [[580,1016,580,915,852,760,852,844,30],[1117,1551,579,916,1374,687,1402,751,27]],
  'Гостья':              [[324,633,641,933,522,810,522,877,25],[324,631,954,1243,513,1061,537,1115,23]],
  'Гостья в фиолетовом': [[633,932,653,933,830,810,830,877,25],[631,928,965,1243,809,1061,833,1115,23]],
  'Байкер':              [[932,1261,649,933,1138,810,1138,877,25],[928,1261,960,1243,1124,1049,1147,1107,23]]
};
const drinkArt={};
function prepareDrink(name,image,[left,right,crown,base,rx,ry,bx,by,r]){
  const hold=drinkPoses[name][0];
  const scale=poses[name][0]/(hold[3]-hold[2]);
  const frame=document.createElement('canvas');
  frame.width=anchorX*4;frame.height=440;
  const g=pen(frame),cx=(left+right)/2;
  const dx=(bx-cx)*scale,dy=(by-base)*scale;
  const angle=-Math.atan2(bx-rx,by-ry);
  const sx=scale*r/16.5,sy=scale*Math.hypot(bx-rx,by-ry)/45;
  // В каждой позе ободок и дно привязаны к исходному хвату.
  let lastLevel;
  function paint(level){
    if(level===lastLevel)return frame;
    g.clearRect(0,0,frame.width/2,frame.height/2);
    g.save();
    g.translate(anchorX,anchorY);
    g.save();
    g.shadowColor='#0e0504ca';g.shadowBlur=10;g.shadowOffsetY=6;
    g.scale(scale,scale);
    g.drawImage(image,left,crown-1,right-left,base-crown+2,
      left-cx,crown-1-base,right-left,base-crown+2);
    g.restore();
    g.translate(dx,dy);
    g.rotate(angle);
    // При глотке видно нижнюю грань дна. Ободок остаётся у губ.
    const vertical=angle?sy*1.09:sy;
    g.translate(0,-45*sy);
    g.scale(sx,vertical);
    g.translate(0,51);
    drawGlass(g,orders[name],level,-Math.tan(angle)*sx/vertical,true);
    g.restore();
    lastLevel=level;
    return frame;
  }
  return {paint,dx,dy:dy+6*sy,scale:sx};
}
function grip(p,i,x){
  const {axis,guestScale}=stations[i],hold=drinkArt[p.who][0];
  return {x:x+hold.dx*guestScale,y:axis-10+hold.dy*guestScale,scale:hold.scale*guestScale};
}
function prepareGuests(){
  for(const name of patrons){
    const sprite=GameUI.surprised(name);
    if(sprite)surprisedGuests[name]=preparePose(name,sprite,'surprised');
  }
  for(const [name,x] of Object.entries({'Гостья':0,'Гостья в фиолетовом':256,'Байкер':512})){
    const [cx,cy,outline]=figures[name];
    const sheet=document.createElement('canvas');
    sheet.width=248*2;
    sheet.height=220*2;
    const g=sheet.getContext('2d'), mask=new Path2D(outline);
    g.scale(2,2);
    g.translate(anchorX-cx,anchorY-cy);
    g.fillStyle=g.strokeStyle='#190d08';
    g.lineWidth=1.5;
    g.lineJoin='round';
    g.shadowColor='#0e0504ca';
    g.shadowBlur=10;
    g.shadowOffsetY=6;
    g.fill(mask,'evenodd');
    g.shadowColor='transparent';
    g.stroke(mask);
    g.clip(mask,'evenodd');
    g.drawImage(fixtures,x,0,248,220,cx-anchorX,cy-anchorY,248,220);
    const frames=[sheet,...angerSheets.map((image,i)=>preparePose(name,image,i))];
    guestArt[name]=frames;
  }
  const sheets={'Динарыч':$('duoGuest'),'Серёжа':$('duoGuest'),'Вова':$('vovaGuest'),
    'Лена':$('guests0'),'Герман':$('guests0'),'Виталя':$('guests2'),'Толя':$('guests2')};
  for(const [name,sheet] of Object.entries(sheets)){
    guestArt[name]=moods.map((_,i)=>preparePose(name,sheet,i));
  }
  for(const [name,frames] of Object.entries(drinkPoses)){
    const image=sheets[name]||$('drinkSheet');
    drinkArt[name]=frames.map(pose=>prepareDrink(name,image,pose));
  }
}
function guestFrame(p,sipping=false,level=1-p.drunk/p.sips){
  if(p.upset && p.phase!=='order' && !sipping)return guestArt[p.who][anger(p)];
  if(p.phase==='drink')return drinkArt[p.who][Number(sipping)].paint(level);
  return guestArt[p.who][p.phase==='order'?anger(p):0];
}
// Для позы с кружкой задаём сдвиг головы по высоте и две границы по плечам в кадре 496 × 440.
// Нижний слой сохраняет руки и хват. Верхний закрывает воротник до ободка кружки.
const turnedShoulders={
  'Динарыч':[3,'M0 173 L161 211 L203 233 H280 L321 207 L496 170',
    'M0 143 L187 220 L187 269 L237 289 L252 257 H300 L298 215 L496 130'],
  'Серёжа':[0,'M0 238 H176 L203 239 H299 L316 219 H496',
    'M0 163 L175 224 L184 275 L250 287 L263 258 H296 L305 232 L347 231 L496 152'],
  'Виталя':[2,'M0 173 L179 222 L203 248 H300 L317 224 H496',
    'M0 172 L177 224 L183 273 L235 299 L245 264 H306 L317 224 L496 180'],
  'Гостья':[-3,'M0 353 L124 353 L155 296 Q166 260 195 266 L220 286 L258 274 H336 L496 240',
    'M0 270 L149 277 L186 292 L220 306 L253 315 L260 274 H319 L334 285 L351 308 L389 334 H496'],
  'Байкер':[7,'M0 158 L172 197 L214 221 H300 L311 200 H496',
    'M0 121 L168 191 L176 261 L235 301 L251 250 H305 L302 200 L496 110'],
  'Лена':[3,'M0 194 L142 253 L176 262 L203 270 H311 L320 244 H496',
    'M0 163 L138 254 L173 346 L222 351 L224 307 L249 308 L256 276 H312 L357 258 L496 160'],
  'Герман':[11,'M0 215 L176 246 L209 263 H299 L318 239 H496',
    'M0 187 L164 238 L187 308 L233 352 L233 292 L246 281 H311 L334 242 L496 172'],
  'Толя':[20,'M0 227 L171 271 L198 278 H290 L317 257 H496',
    'M0 206 L163 258 L175 303 Q189 337 236 336 L241 280 H295 L315 260 L496 184'],
  'Вова':[-12,'M0 217 H171 L205 223 H285 L305 201 H496',
    'M0 149 L164 210 L179 275 L253 282 L258 239 H301 L321 221 L496 204'],
  'Гостья в фиолетовом':[-5,'M0 349 L101 349 L122 297 Q127 263 153 252 L205 277 L260 250 H310 L330 228 H496',
    'M0 194 L157 237 L177 300 L217 322 L260 302 L266 258 H319 L339 270 L366 308 H496']
};
function turnedGuest(p){
  const sheet=surprisedGuests[p.who],frame=document.createElement('canvas');
  frame.width=sheet.width;frame.height=sheet.height;
  const g=frame.getContext('2d');
  const holding=p.phase==='drink' && !p.upset;
  g.save();
  if(holding){
    const [dy,body,head]=turnedShoulders[p.who];
    g.save();
    g.clip(new Path2D(body+' V440 H0 Z'));
    g.drawImage(guestFrame(p),0,0);
    g.restore();
    g.clip(new Path2D(head+' V0 H0 Z'));
    g.translate(0,dy);
  }
  g.translate(sheet.width,0);
  g.scale(-1,1);
  g.drawImage(sheet,0,0);
  g.restore();
  // Сохраняем надписи на одежде при повороте к двери слева.
  if(!holding && ['Динарыч','Серёжа','Вова'].includes(p.who)){
    g.drawImage(sheet,164,291,168,60,164,291,168,60);
  }
  return frame;
}
function guestSprite(p,x,y,scale,sipping,level,surprised) {
  // При смене выражения лица сохраняем область нажатия обычной позы.
  const sheet=surprised||guestFrame(p,sipping,level);
  ctx.drawImage(sheet,x-anchorX*scale,y-anchorY*scale,sheet.width*scale/2,sheet.height*scale/2);
  if(p.phase==='drink' && p.upset && !sipping)mug(x-34*scale,y+6,level,scale,p.who);
  if(surprised || !p.upset && (p.phase!=='order' || !anger(p)))return;
  // Штрихи у виска дублируют жест на маленьком спрайте.
  const mood=anger(p);
  ctx.save();
  ctx.translate(x+42*scale,y-(poses[p.who][0]-31)*scale);
  ctx.scale(scale,scale);
  for(let n=0;n<mood;n++){
    ctx.rotate(n ? .52 : -.84);
    path(ctx,'#210d09',0,0,-1,25,-8,25,6);
    path(ctx,moods[mood].color,0,4,-1,23,-5,23,3);
  }
  ctx.restore();
}
// Лист, края фигуры, хват кружки, масштаб и наклон всей фигуры.
const pourPose={
  'Динарыч':['duoPour',0,660,261,451,.755,.08],
  'Серёжа':['duoPour',660,1337,900,451,.755,.12],
  'Вова':['bartenders',860,1303,1010,340,1],
  'Виталя':['pour2',0,640,251,465,.71,.10],
  'Лена':['pour0',0,640,271,466,.71,.13],
  'Герман':['pour0',640,1337,923,468,.705,.17],
  'Толя':['pour2',640,1337,913,466,.715,.17]
};
// Центры трёх шагов к ближним кранам и трёх шагов в глубину зала.
const walkPoses={
  'Динарыч':['walkDuo',0,[197,559,910,1277,1636,1994]],
  'Серёжа':['walkDuo',1,[192,558,911,1279,1635,1998]],
  'Вова':['walkVova',0,[304,769,1241,306,767,1240]],
  'Виталя':['walkTolya',0,[224,574,926,1272,1623,1975]],
  'Толя':['walkTolya',1,[221,570,920,1271,1622,1977]],
  'Лена':['walkLena',0,[224,579,934,1277,1625,1980]],
  'Герман':['walkLena',1,[217,577,927,1275,1625,1983]]
};
// Выбранная стойка может измениться, пока бармен идёт или наливает.
let barRow=1, stride=null, route=null;
function walkingBartender(tap,axis){
  if(!walkPoses[game.hero]){
    const scale=.46+.01*barRow;
    return person(ctx,game.hero,tap+35+195*scale,axis-30+496*scale,840*scale)
  }
  const [id,row,centers]=walkPoses[game.hero], sheet=$(id);
  const h=sheet.naturalHeight/2, w=h*.6;
  const y=(id==='walkVova'?Math.floor(stride/3):row)*h;
  const scale=.46+.01*barRow;
  const x=tap+35+195*scale, floor=axis-30+496*scale;
  const height=860*scale, width=height*w/h;
  oval(ctx,'#10070399',x,floor,128*scale,22*scale);
  ctx.drawImage(sheet,centers[stride]-w/2,y,w,h,
    x-width/2,floor-height+(stride%3===1?0:5),width,height);
}
// Плечо, локоть, центр хвата и радиус локтя на листах розлива.
const leverArm={
  'Динарыч':[330,288,231,283,99,235,38],
  'Серёжа':[990,291,863,281,725,235,39],
  'Вова':[1096,211,997,208,896,177,25],
  'Виталя':[301,294,194,287,70,233,48],
  'Лена':[294,295,196,289,77,233,49],
  'Герман':[946,307,839,293,716,235,53],
  'Толя':[953,295,829,287,701,234,49]
};
function drawArmLayer(image,left,lean,radius,pull,armOnly){
  const [sx,sy,ex,ey,hx,hy,r]=leverArm[game.hero];
  const top=hy-60,bottom=sy+r+18;
  if(!armOnly){
    // Закрываем исходную позу руки при отрисовке корпуса поверх кружки.
    ctx.beginPath();
    ctx.rect(left,0,image.naturalWidth-left,image.naturalHeight);
    ctx.rect(left,top,sx-left,bottom-top);
    ctx.clip('evenodd');
    return;
  }
  // Перенос точки хвата по дуге рычага в координаты спрайта.
  const angle=leverAngle(pull);
  const x=hx+radius*(Math.sin(closedAngle+lean)-Math.sin(angle+lean));
  const y=hy+radius*(Math.cos(closedAngle+lean)-Math.cos(angle+lean));
  // Пересечение двух окружностей сохраняет длины плеча и предплечья.
  const upper=Math.hypot(ex-sx,ey-sy),lower=Math.hypot(hx-ex,hy-ey);
  const d=Math.hypot(x-sx,y-sy);
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
  const ax=sx+((x-sx)*along+(y-sy)*bend)/d;
  const ay=sy+((y-sy)*along-(x-sx)*bend)/d;
  function segment(rotation,from,to,y0){
    ctx.save();
    ctx.translate(ax,ay);
    ctx.rotate(rotation);
    ctx.translate(-ex,-ey);
    ctx.beginPath();
    ctx.rect(from,y0,to-from,bottom-y0);
    ctx.moveTo(ex+r,ey);
    ctx.arc(ex,ey,r,0,Math.PI*2);
    ctx.clip();
    ctx.drawImage(image,left,y0,sx+14-left,bottom-y0,left,y0,sx+14-left,bottom-y0);
    ctx.restore();
  }
  segment(Math.atan2(sy-ay,sx-ax)-Math.atan2(sy-ey,sx-ex),ex,sx+14,ey-r-16);
  segment(Math.atan2(ay-y,ax-x)-Math.atan2(ey-hy,ex-hx),left,ex,top);
}
function bartender(tap,axis,pull,armOnly=false) {
  const row=(axis-firstAxis)/spacing;
  const scale=.46+.01*row;
  if(!pourPose[game.hero]){
    if(!armOnly)person(ctx,game.hero,tap+35+195*scale,axis-30+496*scale,840*scale);
    return
  }
  const [id,left,right,grip,handY,size,lean=0]=pourPose[game.hero];
  const image=$(id);
  ctx.save();
  ctx.translate(tap+35,axis-30);
  ctx.scale(scale,scale);
  if(!armOnly)oval(ctx,'#10070399',150,496,132,22);
  ctx.rotate(lean);
  ctx.scale(size,size);
  ctx.translate(-grip,-handY);
  // Хват в 280 пикселях от оси на исходном листе крана.
  if(pull)drawArmLayer(image,left,lean,280*leverScale(row)/(scale*size),pull,armOnly);
  if(armOnly){ctx.restore();return}
  if(id==='bartenders'){
    // На общем листе обувь Вовы выходит за правый край ячейки.
    ctx.beginPath();
    ctx.moveTo(left,0);ctx.lineTo(right,0);ctx.lineTo(right,250);
    ctx.lineTo(1324,270);ctx.lineTo(1324,887);ctx.lineTo(left,887);
    ctx.clip();
    ctx.drawImage(image,0,0);
  }else{
    const h=image.naturalHeight;
    ctx.drawImage(image,left,0,right-left,h,left,0,right-left,h);
  }
  ctx.restore();
}
// За пустой стол отправляется обычный лагер.
const houseGlass={height:50,profile:[19,19,19,19,19,19],
  colors:['#743004','#df6d03','#ffb328','#ffe9b7','#fff9e4']};
function mug(x,y,level,scale=1,who) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  oval(ctx,'#1c0907ad',0,1,29,6);
  drawGlass(ctx,orders[who]||houseGlass,level);
  ctx.restore();
}
function drawGlass(g,order,level,tilt=0,held=false){
  const {height,profile,colors,trim}=order;
  const [shade,body,light,cream,foam]=colors;
  // У гостя ручка уже зажата в пальцах. Сохраняем её и точки опоры обеих поз.
  const widths=held?profile.map(r=>Math.max(19.8,r+1)):profile;
  const rim=widths[5],base=widths[0];
  const h=held?51:height;
  const bottom=held?2:5,step=(h-bottom)/5;
  g.save();
  if(!held){
    const handle=new Path2D();
    handle.moveTo(widths[4]-2,-h+9);
    handle.bezierCurveTo(34,-h+5,35,-h+10,32,-14);
    handle.quadraticCurveTo(29,-9,widths[1]-1,-11);
    for(const [color,w] of [['#291712',7],['#ffe9c9',5],['#887466',3]]){
      g.strokeStyle=color;g.lineWidth=w;g.stroke(handle);
    }
  }
  // Две зеркальные стенки из плавных отрезков. Внутренний контур удерживает пену.
  const slope=k=>(widths[Math.min(5,k+1)]-widths[Math.max(0,k-1)])/6;
  function shape(inset){
    const outline=new Path2D();
    outline.moveTo(-base+inset,-bottom);
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        const a=side<0?j:5-j,b=a-side;
        outline.bezierCurveTo(side*(widths[a]-inset)-slope(a),-bottom-(a-side/3)*step,
          side*(widths[b]-inset)+slope(b),-bottom-(b+side/3)*step,side*(widths[b]-inset),-bottom-b*step);
      }
      if(side===-1)outline.quadraticCurveTo(0,-h-8,rim-inset,-h);
    }
    outline.quadraticCurveTo(0,held?4:1,-base+inset,-bottom);
    outline.closePath();
    return outline;
  }
  function shine(stops){
    const grad=g.createLinearGradient(-22,0,22,0);
    stops.forEach((c,i)=>grad.addColorStop(i/(stops.length-1),c));
    return grad;
  }
  const silhouette=shape(0);
  const gold=trim==='gold';
  const foot=trim==='foot'||gold?Math.max(18,base+3):base;
  if(!held){
    oval(g,'#1e0f0b',0,-3,foot+1,4.7);
    oval(g,gold?'#ffbf3b':'#ebded0',0,-3,foot,3.8);
    oval(g,gold?'#994714':'#685448',0,-4,foot-1,2.7);
  }
  g.lineWidth=3.4;g.strokeStyle='#1f110ded';g.stroke(silhouette);
  g.fillStyle=shine(['#bb917cbd','#fff1d16e','#663d262e','#41291e53','#fff1d793']);
  g.fill(silhouette);
  g.save();
  g.clip(shape(2.2));
  if(level>0){
    const top=-6-(h-9)*level;
    const skew=Math.min(tilt*rim,top+h,-6-top);
    const beer=shine([shade,body,light,body,shade]);
    const y=top+level*(trim==='foam'?6:2);
    path(g,beer,0,-28,y-28*skew/rim,28,y+28*skew/rim,28,2,-28,2);
    for(let n=0;n<15;n++){
      const by=-7-(n*17%41),bx=-15+(n*11+n*n*5)%31;
      if(by>y+4+skew*bx/rim)oval(g,foam+'85',bx,by,.55,.88);
    }
    g.transform(1,skew/rim,0,1,0,y);
    const depth=Math.min(1,level*5)*(trim==='foam'?11:trim==='line'?4:7);
    rect(g,gradient(g,-depth,depth+4,foam,cream),-28,-depth,56,depth+2);
    oval(g,cream,0,1,28,2);
    for(let n=0;n<13;n++){
      const radius=1+(n*7%5)*.7;
      oval(g,foam,-24+n*4,2-depth+n%3,radius,Math.min(radius,depth*.6));
    }
  }
  g.restore();
  g.save();
  g.clip(silhouette);
  if(trim==='facets'){
    for(let i=-16;i<=16;i+=8)rect(g,'#fff5ce4d',i,-h+7,2,h-13);
  }else if(trim==='honey'){
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=-15+10*i,y=-11-10*j-(i%2)*4;
      oval(g,'#70280550',x,y,4.3,4.5);
      oval(g,'#fff3b48c',x-1,y-2,2,1.1);
    }
  }
  for(const side of [-1,1]){
    g.beginPath();
    widths.forEach((r,i)=>g.lineTo(side*(r-5),-bottom-step*i));
    g.strokeStyle=side<0?'#fff9e69c':'#fff6df74';
    g.lineWidth=side<0?2.7:1.4;
    g.stroke();
  }
  if(trim==='bands'||trim==='ring'||trim==='line'||gold){
    const bands=trim==='bands'?[-11,-h+9]:[gold?-h+4:-h+11];
    for(const y of bands){
      path(g,'#4119059c',4,-27,y,0,y+3,27,y);
      path(g,gold||trim==='bands'?'#ffc458':'#fff1c4a8',2,-27,y-1,0,y+2,27,y-1);
    }
  }
  g.restore();
  g.lineWidth=1.35;g.strokeStyle=gold?'#ffd765':'#fff1d8da';g.stroke(silhouette);
  g.beginPath();g.ellipse(0,-h,rim,3.5,0,0,Math.PI*2);
  g.strokeStyle=gold?'#ffe177':'#fffbec';g.stroke();
  g.restore();
}
// Миниатюра заказа остаётся рядом со счётчиком даже на последней порции.
function orderIcon(g,x,y,who,size){
  g.save();
  g.translate(x,y);
  g.scale(size,size);
  drawGlass(g,orders[who],1);
  g.restore();
}
function counters(pouring,chasing) {
  const row=game.rows[game.seat],target=nextAction(row);
  const drinking=row.find(p=>p.phase==='drink');
  const order=priorityOrder(game), pickup=pickupLane(game);
  let hint;
  if(pouring)hint=pouring.who?orders[pouring.who].beer+'  ·  Розлив':'Розлив…';
  else if(target)hint=orders[target.who].beer+'  ·  Налить  +'+orderPoints(game,target);
  else if(!row.length)hint='Пусто  ·  Штраф −'+breakCost;
  else if(drinking)hint=lastWarning(drinking)?'Уйдёт!  −'+departureCost(game,true)+'  −1 жизнь':'Уже пьёт  ·  Повтор −'+hitCost;
  else if(order)hint='Заказ у стойки '+(order.i+1);
  else if(pickup>=0)hint=game.manualWaiter?'Собрать слева  ·  Стол '+(pickup+1):'Официант уже идёт';
  else hint='Гости пьют';
  GameUI.prompt('Волна '+(game.wave+1)+' / 3 · ×'+bonus(game)+' · '+hint);
  if(game.manualWaiter){
    const ready=game.rows[game.waiter].some(p=>p.phase==='return');
    rect(ctx,'#0c1618eb',14,107,299,36,7);
    const prompt=distracted(game)||chasing?'Официант занят':ready?'Забрать до хода':pickup>=0?'До хода  ·  Стол '+(pickup+1):'Официант слева';
    label(ctx,prompt,164,126,21,'#93efe1');
  }
}
function at(p,i){
  const {left,end}=stations[i];
  return left+119+(1-p.left/p.limit)*(end-left-268);
}
function glassX(p,i,state){
  if(!state.manualWaiter)return at(p,i)-42;
  const slot=state.rows[i].findIndex(other=>other.id===p.id);
  return stations[i].left+49+slot*48;
}
const waiterLines={
  break:[null,['Опять за веником…','Это из чаевых?'],['Пожалей посуду!','Я только подмёл!'],['ВЕНИК В РУКИ!','ВСЁ! Я ЗА ШЛЕМОМ!']],
  relief:[['Вот теперь красота!','Мир? Мир!'],['Уже лучше.','Ладно, живём.'],['Веник пока рядом.','Ладно. Дышу…']]
};
function waiterReaction(x,y,state,chasing){
  const portrait=$('waiterMood'),level=state.waiterAnger;
  const bubble=$('waiterLine'),lines=waiterLines[state.notice.waiterReply]?.[level];
  const words=!chasing && lines?lines[(state.bill.broken-1)%lines.length]:'';
  if(bubble.textContent!==words)bubble.textContent=words;
  if(words){
    const side=y<370;
    bubble.classList.toggle('side',side);
    bubble.style.setProperty('--x',100*(side?x-235:Math.max(141,x-80))/board.width+'%');
    bubble.style.setProperty('--y',100*(side?Math.max(213,y-77):y-157)/board.height+'%');
  }
  if(portrait.dataset.level===String(level))return;
  const {name,color}=waiterMoods[level],text='Официант '+name;
  portrait.dataset.level=level;
  portrait.setAttribute('aria-label',text);
  mobile.style.setProperty('--tone',color);
  mobile.querySelector('small').textContent=text;
}
const impactTime=.65;
function impactPoint(station,guest,i){
  const {left,axis,guestScale}=station;
  if(!guest)return {x:left+122,y:axis-4};
  return {x:at(guest,i)+42*guestScale,y:axis-46*guestScale};
}
function brokenMug(point,station,t,who,empty=false){
  const {x}=point, floor=empty?point.y:station.axis-4;
  const y=point.y+(floor-point.y)*t*t;
  const colors=(orders[who]||houseGlass).colors;
  const scatter=1-(1-t)**3;
  const height=Math.sin(Math.PI*t);
  oval(ctx,'#592407ce',x,floor+3,53*scatter,12*scatter);
  if(!empty)oval(ctx,colors[1],x,floor,48*scatter,9*scatter);
  if(who && t<.55){
    ctx.save();
    ctx.translate(x,point.y-21);
    ctx.globalAlpha=1-t/.55;
    for(let i=0;i<9;i++){
      ctx.rotate(Math.PI*2/9);
      path(ctx,'#fff2ad',5,0,23,0,41+scatter*17);
    }
    ctx.restore();
  }
  // На столе остаются дно и ручка кружки.
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.8*scatter);
  ctx.beginPath();
  ctx.moveTo(-26,2);ctx.lineTo(-26,-20);ctx.lineTo(-9,-7);
  ctx.lineTo(-1,-18);ctx.lineTo(7,-9);ctx.lineTo(23,-22);
  ctx.lineTo(23,5);ctx.closePath();
  ctx.clip();
  mug(0,0,empty?0:.18,1,who);
  ctx.restore();
  ctx.save();
  ctx.translate(x+31*scatter,y-35*height);
  ctx.rotate(scatter*1.35);
  ctx.beginPath();
  ctx.rect(-2,-30,23,39);
  ctx.clip();
  mug(-19,13,0,1,who);
  ctx.restore();
  for(let n=0;n<12;n++){
    const side=n%2?1:-1;
    // У гостя осколки летят от лица к краю стола.
    const dx=side*(14+n*5)*scatter*(who && side<0 ? .24 : 1);
    const dy=(n%3-1)*11*scatter-(39+n%4*11)*height;
    ctx.save();
    ctx.translate(x+dx,y+dy);
    ctx.rotate(side*n*scatter);
    if(n%3===0)oval(ctx,colors[2],0,0,3,3+6*height);
    else{
      path(ctx,'#b1d6deac',0,-9,4,7,-9,5,6);
      path(ctx,'#fff7dd',2,-9,4,7,-9,5,6);
    }
    ctx.restore();
  }
}
const dropImpact=.58;
function dropMugs(before,events,t){
  for(const e of events){
    const station=stations[e.i],row=before.rows[e.i];
    const p=row.find(p=>p.id===e.id);
    const start=glassX(p,e.i,before);
    // Вторая кружка скатывается следом и падает ближе к столу.
    const pair=row.length===2 && row.every(other=>other.phase==='return');
    const second=pair && p===row[1];
    const u=second?t-.06:t;
    const slide=Math.max(0,Math.min(1,(u-.24)/.24));
    const fall=Math.max(0,Math.min(1,(u-.48)/(dropImpact-.48)));
    const x=start+(station.left-start)*slide-(second?12:pair?70:32)*fall;
    const y=station.axis-6+fall*fall*(second?67:58);
    if(u<dropImpact){
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-fall*1.3);
      mug(0,0,0,1.04,p.who);
      ctx.restore();
    }else{
      ctx.save();
      ctx.globalAlpha=Math.min(1,(1-t)*6);
      brokenMug({x,y},station,Math.min(1,(u-dropImpact)*5),p.who,true);
      ctx.restore();
    }
  }
}
// Выбираем гостей один раз на визит. По возможности один из них держит кружку.
const visitReactions=new WeakMap();
function onlookers(visit,rows){
  if(visitReactions.has(visit))return visitReactions.get(visit);
  const guests=rows.flat().filter(p=>surprisedGuests[p.who]);
  const watching=new Map();
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  if(guests.length){
    const first=pick(guests);
    watching.set(first.id,turnedGuest(first));
    const others=guests.filter(p=>p!==first);
    const opposite=others.filter(p=>(p.phase==='drink')!==(first.phase==='drink'));
    if(opposite.length || others.length>1){
      const second=pick(opposite.length?opposite:others);
      watching.set(second.id,turnedGuest(second));
    }
  }
  visitReactions.set(visit,watching);
  return watching;
}
function heckler(visit,t){
  const words=visit && t>=.23 && t<.76?visit.line:'';
  if($('heckle').textContent!==words)$('heckle').textContent=words;
  if(!visit)return;
  const stink=visit.who==='Вонючка';
  const enter=Math.min(1,(t-.14)/.2,(.87-t)/.17);
  const leaving=t>=.7;
  const step=stink?0:enter<.5?2:0;
  const pose=enter<1?step:stink && t>.43?2:1;
  const x=stink?pose*724:[65,728,1443][pose],w=stink?724:600;
  ctx.save();
  // Косяк скрывает фигуру, пока она не переступит порог.
  const jamb=entrance.x*Math.min(1,(1-enter)/.45);
  ctx.beginPath();ctx.rect(jamb,250,350,630);ctx.clip();
  const stride=Math.abs(Math.sin(enter*2*Math.PI));
  const forward=1-(1-enter)**2;
  ctx.translate(164*forward,entrance.y-108+213*enter);
  oval(ctx,'#0c0605aa',0,-4,63,13);
  ctx.translate(0,-6*stride);
  const scale=.33+.063*enter;
  ctx.scale(leaving?-scale:scale,scale);
  glow(ctx,0,-350,345,stink?'#b4fc4155':'#54caff55');
  ctx.drawImage($(visit.who),x,0,w,724,-w/2,-724,w,724);
  ctx.restore();
}
// Точка привязки спрайта — центр подноса на высоте столешницы.
function waiter(before,pickups,t,state,chasing){
  const lane=pickups[0]?.i??game.waiter;
  const from=stations[before.waiter], to=stations[lane];
  const walk=Math.min(1,t/.68);
  const k=walk*walk*(3-2*walk);
  const trayX=station=>station.left-10;
  let x=trayX(from)+(trayX(to)-trayX(from))*k, y=from.axis+(to.axis-from.axis)*k-4;
  let scale=(309+9*(before.waiter+(lane-before.waiter)*k))/1536;
  ctx.save();
  if(chasing){
    const approach=Math.max(0,Math.min(1,(t-.23)/.29,(1-t)/.21));
    const progress=approach*approach*(3-2*approach);
    scale+=(309/1536-scale)*progress;
    x+=(285+485*scale-x)*progress;
    y+=(460-y)*progress-6*Math.abs(Math.sin(approach*4*Math.PI));
    // Снизу идём по проходу. Поворачиваем к двери в просвете между столами.
    const feet=y+933*scale;
    const aisle=project(farRow.left,feet)-48;
    if(before.waiter>2)x=Math.min(x,aisle+485*scale+Math.max(0,837-feet)*.64);
    if(t>.44 && t<.79){
      ctx.translate(2*(x-485*scale),0);
      ctx.scale(-1,1);
    }
  }
  oval(ctx,'#11080899',x-485*scale,y+933*scale,48,11);
  ctx.save();
  ctx.translate(x-758*scale,y-566*scale);
  ctx.scale(scale,scale);
  if(state.waiterAnger){
    // Сохраняем корпус и ворот футболки. Лицо совмещаем по уху и основанию шеи.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0,0);ctx.lineTo(344,0);ctx.lineTo(344,209);
    ctx.lineTo(381,202);ctx.lineTo(453,305);ctx.lineTo(470,268);
    ctx.lineTo(1024,268);ctx.lineTo(1024,1536);ctx.lineTo(0,1536);
    ctx.clip();
    ctx.drawImage($('waiter'),0,0);
    ctx.restore();
    const faces=$('waiterFaces'),cell=faces.naturalHeight;
    ctx.drawImage(faces,(state.waiterAnger-1)*cell,0,cell,cell,321,7,320,320);
  }else ctx.drawImage($('waiter'),0,0);
  ctx.restore();
  waiterReaction(x,y,state,chasing);
  const slot=(n,count)=>count===1?0:n*37-18;
  if(!pickups.length || t<.24){
    ctx.save();
    if(pickups.length)ctx.globalAlpha=1-t/.24;
    before.tray.forEach((who,n)=>mug(x+slot(n,before.tray.length),y,0,.76,who));
    ctx.restore();
  }
  ctx.restore();
  pickups.forEach((e,n)=>{
    const old=before.rows[e.i].find(p=>p.id===e.id);
    const start=glassX(old,e.i,before);
    const progress=Math.min(1,t/.84);
    const dx=start+(trayX(to)+slot(n,pickups.length)-start)*progress;
    const dy=to.axis-6+2*progress;
    if(progress<1){
      path(ctx,'#fff0c480',4,dx+33,dy-15,dx+76,dy-15);
      path(ctx,'#fff0c450',3,dx+30,dy-24,dx+58,dy-24);
    }
    mug(dx,dy,0,1.04-.28*progress,e.who);
  });
  if(pickups.length && t>.7 && t<1){
    label(ctx,'+'+pickupPoints*pickups.length,x+54,y-54,27,'#a1efff',4);
  }
}
// Модель уже рассчитала ход, а гость на экране ещё движется.
const visibleGuests=new Map();
function draw(before=game,events=[],t=1,exit=t,visitorTime=t) {
  visibleGuests.clear();
  ctx.drawImage(room,0,0);
  const ease=a=>1-(1-Math.max(0,Math.min(1,a)))**3;
  const mix=(a,b,k)=>a+(b-a)*k;
  const motion=ease(t*1.6);
  const serve=events.find(e=>e.kind==='serve');
  const broken=events.find(e=>e.kind==='break');
  const pour=serve||broken;
  const release=broken ? .28 : .52, arrival=broken ? impactTime : .8;
  const {pull,level}=pourMotion(pour?t/release:0);
  stations.forEach((s,i)=>drawLever(ctx,s,i,i===pour?.i?pull:0));
  const scene=stride===null?game:before;
  const crash=scene.notice.broken;
  const victim=crash && before.rows[crash.i].find(p=>p.id===crash.id);
  const point=crash && impactPoint(stations[crash.i],victim,crash.i);
  const impact=broken?Math.max(0,(t-impactTime)/(1-impactTime)):1;
  const pickups=events.filter(e=>e.kind==='pickup');
  const visit=events[0]?.kind==='drop'?scene.notice.distraction:null;
  const visitor=visitorTime>.14 && visitorTime<.87?visit:null;
  const watching=visitor && onlookers(visitor,before.rows);
  if(visit)doorway(ctx,ease(Math.min(t/.17,(1-t)/.15)));
  scene.rows.forEach((row,i)=>{
    const {end,axis,guestScale}=stations[i], selected=i===game.seat;
    const urgent=row.some(p=>due(p)<=2);
    if(selected || urgent){
      const color=urgent?'#ff5119':'#ffb134';
      ctx.save();ctx.shadowBlur=15;ctx.shadowColor=color;
      const front=axis+depth/2-1;
      path(ctx,color,2,project(farRow.left,front)+2,front,project(farRow.end,front)-2,front);
      ctx.restore();
    }
    const target=nextAction(row);
    const color=urgent?'#ff6935':target?'#ffce70':'#ad8965';
    const queued=queue.some(q=>q.lane===i && q.phase==='order');
    if(game.manualWaiter){
      const x=stations[i].left, ready=!distracted(scene) && row.some(p=>p.phase==='return');
      const tint=ready?'#79f8ee':i===game.waiter?'#6bd4c8':'#7da8a0';
      path(ctx,tint,ready?4:2,x+1,axis+27,x+116,axis+27);
      if(ready){
        glow(ctx,x+66,axis-12,54,'#44eada5f');
        path(ctx,tint,4,x+28,axis-14,x+17,axis-5,x+28,axis+4);
      }
    }
    oval(ctx,'#190b05',end-26,axis,21,21);
    oval(ctx,color,end-26,axis,19,19);
    if(!selected)oval(ctx,'#30190e',end-26,axis,17,17);
    label(ctx,queued?'✓':i+1,end-26,axis,24,selected?'#241005':color);
    const previous=before.rows[i], drinks=[];
    // Ушедшие гости остаются видимыми до конца возврата кружки.
    for(const p of previous){
      if(exit>=1 || row.some(a=>a.id===p.id))continue;
      const served=p.phase==='return';
      const x=at(p,i);
      const retreat=exit*exit;
      ctx.save();
      ctx.globalAlpha=1-Math.max(0,(exit-.32)/.68)**2;
      guestSprite(p,x+(served?-108:80)*retreat,axis-10-15*ease(exit)-3*Math.sin(exit*4*Math.PI),guestScale,
        false,0,watching?.get(p.id));
      ctx.restore();
    }
    for(const p of row){
      const old=previous.find(a=>a.id===p.id)||p;
      // Если пауза кончилась на промахе, гость входит после удара.
      const enterAt=broken?.i===i && !victim ? .84 : .58;
      const enter=p.id>=before.next?ease((exit-enterAt)/(1-enterAt)):1;
      const serving=serve?.id===p.id;
      const sending=old.phase==='drink' && p.phase==='return';
      const advance=serving?ease((t-.8)*5):motion;
      const struck=broken?.id===p.id;
      const recoil=struck?14*Math.sin(Math.PI*impact):0;
      const x=mix(at(old,i),at(p,i),advance)-80*(1-enter)-recoil;
      ctx.save();
      ctx.globalAlpha=enter;
      // Пока кружка в руке, её рисует только спрайт гостя.
      const holding=sending && t<.6;
      const sipping=old.phase==='drink' && p.drunk>old.drunk && t>=.08 && t<.51;
      const level=1-mix(old.drunk/old.sips,p.drunk/p.sips,ease((t-.12)/.37));
      const pose=(serving && t<.8) || holding || (struck && !impact) ? old : p;
      // Модель может измениться между двумя нажатиями до следующего кадра.
      if(enter>.15)visibleGuests.set(p.id,{x,pose:{...pose},sipping,level});
      const reaction=struck && impact>0 && impact<1?surprisedGuests[pose.who]:watching?.get(p.id);
      guestSprite(pose,x,axis-10,guestScale,sipping,level,reaction);
      if(pose.phase==='drink' && pose.hits){
        const mark=x+86*guestScale;
        rect(ctx,'#310e0e',mark-36,axis-109,72,34,8);
        label(ctx,offense(pose)+'%',mark,axis-92,24,lastWarning(pose)?'#ff8063':'#ffce70',3);
      }
      if(p.phase==='order'){
        orderIcon(ctx,x+94*guestScale,axis-89,p.who,p.role ? .47 : .63);
        if(p.role)label(ctx,p.role,x+94*guestScale,axis-130,19,p.role==='Спешит'?'#ff8b67':'#ffdc76',5);
        const remaining=mugsLeft(p);
        if(remaining>1)label(ctx,'×'+remaining,x+94*guestScale,axis-74,25,'#ffcd57',5);
        if(due(p)<=2)label(ctx,due(p),x+94*guestScale,axis-41,30,'#ff7146',5);
      }
      ctx.restore();
      if(p.phase==='return' && !holding){
        const from=!sending?{x:glassX(old,i,before),y:axis-6,scale:1.04}
          :old.upset?{x:x-34*guestScale,y:axis-4,scale:guestScale}:grip(p,i,x);
        const slide=sending?ease((t-.6)/.4):motion;
        const lower=Math.min(1,slide*2);
        drinks.push([mix(from.x,glassX(p,i,scene),slide),mix(from.y,axis-6,lower),0,mix(from.scale,1.04,lower),p.who]);
      }
    }
    for(const e of events){
      if(e.i!==i)continue;
      if(e.kind==='serve' && t>.4 && t<1){
        ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*5);
        label(ctx,'+'+e.points,end-89,axis-86*t,39,'#ffcf60',6);
        if(e.speed)label(ctx,'Скорость +'+e.speed,end-89,axis-86*t+33,23,'#ffe9b2',5);
        ctx.restore();
      }
      if((e.kind==='miss'||e.tip) && t>.22 && exit<1){
        const x=at(previous.find(p=>p.id===e.id),i);
        const y=axis-27-27*exit;
        ctx.save();ctx.globalAlpha=Math.min(1,(1-exit)*4);
        rect(ctx,'#1b0e08ed',x-58,y-19,116,38,9);
        if(e.tip)label(ctx,'+'+e.tip,x,y,29,'#ffd174');
        else{
          label(ctx,e.points?'−'+Math.abs(e.points):'0',x-22,y,26,'#ff846b');
          label(ctx,'−1',x+32,y,20,'#ff846b',0,true);
        }
        ctx.restore();
      }
    }
    for(const drink of drinks)mug(...drink);
    if(crash?.i===i && impact>0 && (victim || !crash.who)){
      ctx.save();
      if(!victim && row.length)ctx.globalAlpha=Math.min(1,(1-impact)*2);
      brokenMug(point,stations[i],impact,crash.who);
      ctx.restore();
      if(victim && broken){
        const loss=broken.points?'−'+Math.abs(broken.points):'!';
        label(ctx,loss+(broken.offended?' −1':''),point.x+64,point.y-46-25*impact,32,'#ff9569',5,broken.offended);
      }
    }
    if(game.manualWaiter && !distracted(scene)){
      for(const p of row){
        if(p.phase!=='return' || (t<.98 && previous.some(old=>old.id===p.id && old.phase==='drink')))continue;
        const x=glassX(p,i,scene);
        oval(ctx,'#1c1007',x,axis-31,14,14);
        label(ctx,'1',x,axis-31,21,'#8effee',2);
      }
    }
  });
  // До удара, включая подход к крану, показываем прежнее настроение.
  const passing=visit && before.waiter>2 && t<.44;
  if(passing)heckler(visitor,visitorTime);
  waiter(before,pickups,t,(pour && t<arrival)||(visit && t<dropImpact)?before:scene,visit && t<1);
  // У двери поднос проходит за плечом нарушителя.
  if(!passing)heckler(visitor,visitorTime);
  if(visit){
    visitScore(scene,t<dropImpact);
    dropMugs(before,events,t);
  }
  // Бармен завершает подачу у исходного крана, даже если выбрана следующая стойка.
  const lane=pour?.i??barRow;
  const handY=firstAxis+lane*spacing, handX=project(farRow.tap,handY);
  if(stride===null && (!pour || t>=.85))mug(handX,handY-2,0,1.04,barTarget(game.rows[lane])?.who);
  if(pour && t<arrival) {
    const b=stations[lane], {axis,tap,end}=b;
    if(t<release) {
      // Дальняя рука проходит за струёй и ободком бокала.
      if(pull)bartender(tap,axis,pull,true);
      // Струя и уровень пива видны до броска.
      glow(ctx,tap,axis-22,67,'#ffbd304f');
      const order=orders[pour.who];
      if(pull>0)path(ctx,order?.colors[2]||'#ffca4f',6*pull,tap,axis-64,tap,axis-9-level*((order?.height||50)-10));
      mug(tap,axis-2,level,1.04,pour.who);
    } else {
      const travel=(t-release)/(arrival-release);
      const guest=serve && before.rows[serve.i].find(p=>p.id===serve.id);
      const hand=guest?grip(guest,serve.i,at(guest,serve.i)):{...point,scale:1.04};
      const x=mix(tap,hand.x,travel);
      const lift=ease((travel-.8)*5);
      if(x<end-54 && !lift)path(ctx,'#fff2baad',4,x+21,axis,x+81,axis);
      // Кружка огибает основание колонны с ближней стороны.
      const around=Math.min(1,(tap-x)/(tap-end+35));
      const y=axis-2-4*around+25*Math.sin(Math.PI*around);
      mug(x,mix(y,hand.y,lift),1,mix(1.04,hand.scale,lift),pour.who);
    }
  }
  // Нижняя часть фигуры скрыта за рабочей кромкой, руки остаются над ней.
  ctx.save();
  const rim=handY+6;
  ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(board.width,0);ctx.lineTo(board.width,board.height);
  ctx.lineTo(project(barBack,board.height),board.height);
  ctx.lineTo(project(barBack,rim),rim);ctx.lineTo(0,rim);
  ctx.clip();
  if(stride===null)bartender(handX,handY,pull);
  else walkingBartender(handX,handY);
  ctx.restore();
  if(feedback){
    const {left,end,axis}=stations[feedback.lane];
    const x=feedback.waiter?left+204:end-194;
    const w=feedback.text.length>16?260:164;
    rect(ctx,'#170c06ef',x-w/2,axis-21,w,42,12);
    label(ctx,feedback.text,x,axis,23,feedback.waiter?'#95f7f0':'#ffdc96');
  }
  counters(t<arrival?pour:null,visit && t<1);
}
// Кадры показывают уже рассчитанный ход. Частые нажатия не обрывают розлив.
let busy=false, queue=[];
// Свободный выбор крана не останавливает таймер и не расходует ход.
function walkTo(lane,before=game,arrive=draw){
  // Пробел в пути добавляет розлив к уже начатому движению.
  if(route?.lane===lane){
    route.before=before;
    route.arrive=arrive;
    return;
  }
  cancelAnimationFrame(frame);
  const from=barRow, distance=Math.abs(lane-from);
  const duration=130*Math.min(1,distance)+65*distance;
  route={lane,before,arrive};
  const start=performance.now();
  let elapsed=0, last=start;
  function finishWalk(){
    barRow=lane;
    stride=null;
    const done=route.arrive;
    route=null;
    done();
  }
  if(duration<32 || matchMedia('(prefers-reduced-motion: reduce)').matches)return finishWalk();
  function walk(now){
    elapsed+=Math.max(0,now-last)*animationSpeed();
    last=Math.max(last,now);
    if(elapsed>=duration)return finishWalk();
    const t=elapsed/duration;
    barRow=from+(lane-from)*t*t*(3-2*t);
    const step=Math.floor(t*Math.max(3,Math.round(distance*2)))%4;
    stride=(lane<from?3:0)+(step===3?1:step);
    draw(route.before);
    frame=requestAnimationFrame(walk);
  }
  walk(start);
}
function animationSpeed(){
  return queue.length && queue[0].phase!=='empty'?Math.min(4,2+queue.length):1;
}
function stopMotion(keepQueue=false){
  cancelAnimationFrame(frame);
  route=null;
  stride=null;
  barRow=game?.seat??1;
  busy=false;
  if(!keepQueue){queue=[];syncQueue()}
}
const firstSip={
  Динарыч:'Стаут густой. Дай вилку.',
  Серёжа:'IPA пахнет ёлкой. Где подарки?',
  Виталя:'Пилснер на горизонте. Бросаю якорь!',
  Гостья:'Малина! Маме скажу, что морс.',
  Байкер:'Копчёное! Прямо как мой выхлоп.',
  Лена:'Пшеничное. Хлеб можно вычеркнуть.',
  Герман:'Пена ровная. Кто тут штукатур?',
  Толя:'Медовое! Пчёлам оставь на чай.',
  Баревич:'Трипель. В счёт запиши как одно.',
  Вова:'Портер! Борода уже тянется.',
  'Гостья в фиолетовом':'Красное. Под цвет глаз к утру.'
};
function shiftTalk(before,events){
  const broken=events.find(e=>e.kind==='break');
  const gone=events.find(e=>e.kind==='miss');
  const served=events.find(e=>e.kind==='serve');
  if(broken?.offended){
    GameUI.say([broken.who,'Всё, я в травмпункт!','Ухожу. Там хоть лёд бесплатно.']);
  }else if(broken && lastWarning(broken)){
    GameUI.say([broken.who,'Ещё раз — и я ухожу!'],[game.hero,'Понял. Следующая с собой.']);
  }else if(broken?.who){
    GameUI.say([broken.who,'Я ещё пью!','У меня один рот!'],[game.hero,'Она сама в тебя пошла.','Это на вырост.']);
  }else if(broken){
    GameUI.say([game.hero,'Кто заказал вон за тот стол?'],['Официант','Он. Стол.']);
  }else if(gone){
    const guest=before.rows[gone.i].find(p=>p.id===gone.id);
    if(guest)GameUI.say([guest.who,'Спасибо. Уже завязали всем столом.','Я за пивом. В соседний бар.']);
  }else if(served){
    GameUI.aside([served.who,firstSip[served.who],'Вот и мой любимый сорт! Полный.']);
  }else if(events.some(e=>e.tip)){
    GameUI.aside(['Официант','Оставили на чай!'],[game.hero,'А мы им весь вечер пиво…']);
  }
}
function animate(before,events) {
  const chase=events[0]?.kind==='drop';
  if(!game.result&&mode==='game'&&!chase&&!distracted(game))shiftTalk(before,events);
  if(events.some(e=>e.kind==='miss'))effects('miss');
  else if(events.length && events[0].kind!=='break')effects(game.result||events[0].kind);
  const start=performance.now();
  // Для пустых столов оставляем время отменить случайную серию ходов.
  const broken=events.some(e=>e.kind==='break');
  const speechTime=chase?3100:0;
  const duration=chase?2400:broken?800:events.some(e=>e.kind==='serve')?375:events.length?245:205;
  const leaving=before.rows.some((row,i)=>row.some(p=>!game.rows[i].some(a=>a.id===p.id)));
  const exitStart=speechTime+duration*.85;
  const exitDuration=events.some(e=>e.kind==='pickup')?195:275;
  const total=leaving?Math.max(speechTime+duration,exitStart+exitDuration):speechTime+duration;
  let elapsed=0,previousTime=start,crashed=false;
  function paint(now) {
    // Пока есть очередь, ускоряем только анимацию. Все ходы остаются в порядке ввода.
    // На медленном устройстве один запоздалый кадр не должен пропустить всю реплику.
    const delta=Math.max(0,now-previousTime);
    elapsed+=chase?Math.min(delta,200):delta*animationSpeed();
    previousTime=Math.max(previousTime,now);
    // Нарушитель выходит сразу. Официант реагирует после реплики, кружки падают с обычной скоростью.
    const delay=Math.max(0,Math.min(speechTime,elapsed-.23*duration));
    const t=Math.min(1,(elapsed-delay)/duration);
    const exit=leaving?Math.min(1,Math.max(0,(elapsed-exitStart)/exitDuration)):t;
    if(!crashed && ((broken && t>=impactTime)||(chase && t>=dropImpact))){
      crashed=true;
      if(broken)GameUI.surprise();
      effects('break');
    }
    const progress=chase && reduced && t<1 ? (t<dropImpact ? .45 : .69) : t;
    const visitorTime=chase && !reduced?Math.max(t,Math.min(.43,elapsed/duration)):progress;
    draw(before,events,progress,exit,visitorTime);
    if(elapsed<total)frame=requestAnimationFrame(paint);
    else {
      busy=false;
      if(game.result)showPanel(game.result);
      else if(mode==='game')continuePlay();
    }
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced && !chase)paint(start+total+1);
  else paint(start);
}

// Маски нужны для запуска с диска. Пиксели внешних изображений браузер читать не разрешает.
const hitMasks=new WeakMap();
async function prepareHits(){
  const bytes=Uint8Array.from(atob(guestMasks),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const poses=await new Response(stream).json();
  for(const name of patrons){
    const frames=[...guestArt[name],...drinkArt[name].map(d=>d.paint(1))];
    frames.forEach((frame,i)=>hitMasks.set(frame,poses[name][i]))
  }
}
function hitAt(frame,x,y){
  if(x<0||y<0||x>=frame.width||y>=frame.height)return 0;
  // Строка из 512 позиций. Младшие два бита кодируют пороги прозрачности.
  const runs=hitMasks.get(frame),limit=(y*512+x)*4+3;
  let lo=0,hi=runs.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(runs[mid]<=limit)lo=mid+1;else hi=mid
  }
  return lo?runs[lo-1]&3:0
}
function nearHit(frame,x,y){
  for(let dy=-18;dy<=18;dy++)for(let dx=-18;dx<=18;dx++){
    if(dx*dx+dy*dy<=324&&hitAt(frame,x+dx,y+dy)===2)return true
  }
  return false
}
