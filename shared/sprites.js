'use strict';
// Вырезки для игровых сцен. Один ключ соответствует одному загружаемому WebP.
const GameSprites=(()=>{
  const heroes=typeof module==='undefined'?Club.heroes:require('./club.js').heroes;
  const files={};
  function pack(key,parts,columns=parts.length){
    let x=0,y=0,width=0,height=0;
    const frames=parts.map(([src,left,top,w,h,scale=1],i)=>{
      if(i&&i%columns===0){x=0;y=height+4}
      const dw=Math.round(w*scale),dh=Math.round(h*scale);
      const dest=[x,y,dw,dh];
      width=Math.max(width,x+dw);height=Math.max(height,y+dh);x+=dw+4;
      return {src,x:left,y:top,w,h,dest}
    });
    files[key]={frames,width,height}
  }
  function resize(key,src,w,h,scale){pack(key,[[src,0,0,w,h,scale]])}
  const url=key=>'../../assets/sprites/'+key+'.webp';
  const rect=(key,index=0)=>files[key].frames[index].dest;
  // Для уменьшенных листов с прежней сеткой округляем общие границы одинаково.
  function scaled(key,x,y,w,h){
    const {frames:[src],width,height}=files[key];
    const left=Math.round(x*width/src.w),top=Math.round(y*height/src.h);
    return [left,top,Math.round((x+w)*width/src.w)-left,Math.round((y+h)*height/src.h)-top]
  }

  // Подсобка. Макеты 1536 × 1024, отдельная маска для каждой упаковки.
  const tiles=[[805,193,166,174],[640,193,163,174],[471,720,168,174],[972,193,163,174],[806,370,164,172],[641,371,162,169]];
  tiles.forEach((rect,i)=>pack('stock/tile'+(i===5?0:i+1),[[i===2?'Инвентаризация':'Выдача',...rect]]));
  const packets=[
    [489,592,184,235,'M2 63L82 31 102 29 164 2 170 61 184 127 163 186 64 234 58 191 36 118Z'],
    [480,229,196,207,'M4 35L157 2 161 36 174 96 181 146 193 169 40 203 44 168 17 70Z'],
    [996,481,124,239,'M9 235Q-1 202 8 161Q14 103 77 57L56 52 55 38 66 34 80 46 84 20 95 2 120 12 95 53 121 60 120 73 108 77 96 64Q112 151 9 235'],
    [0,0,156,176,null,'Сухарики'],
    [966,684,160,201,'M2 152L40 95 77 2 157 28 142 59 116 127 96 198 47 177 33 167 1 159Z']
  ];
  packets.forEach(([x,y,w,h,mask,source='Закуски'],i)=>{
    const key='stock/snack'+(i+1);
    pack(key,[[source,x,y,w,h]]);
    files[key].frames[0].mask=mask
  });

  // Общие кадры мойки. Поля каждой ячейки сохраняют опорную точку предмета.
  ['glass','kiss','mug','wine','foam','rinse'].forEach((name,i)=>{
    const side=name==='wine'||name==='foam'?208:256;
    pack('wash/'+name,[['wash/glasses',i%3*512,Math.floor(i/3)*512,512,512,side/512]])
  });

  // Боулинг. Центр, дно, ширина и высота в координатах исходного листа.
  const glasses=[
    [200,406,258,355],[550,406,268,366],[891,423,239,398],[1227,424,199,413],[1585,427,206,421],
    [193,852,176,394],[544,846,261,368],[884,853,250,391],[1227,846,267,382],[1584,847,270,383]
  ];
  glasses.forEach(([cx,base,w,h],id)=>{
    // У нечётных кадров центр обрезки попадает между пикселями.
    pack('slide/glass-'+id,[['slide/glasses',cx-Math.ceil(w/2),base-h,w+w%2,h]])
  });
  pack('slide/hand',[['slide/hand',0,0,724,724,.75]]);
  pack('slide/throw',[1,2].map(i=>['slide/hand',i*724,0,724,724,.75]));
  for(const [i,pose] of ['seated','standing'].entries())
    pack('slide/'+pose,[['characters/Официант/Отдых',i*627,0,627,1254,.75]]);
  for(let i=0;i<3;i++)
    pack('slide/mood-'+(i+1),[['characters/Официант/Мимика',i*724,0,724,724,.375]]);

  // Одинаковый нижний ряд патрулей в лабиринте и в зале с посудой.
  pack('hall/dance',[0,1,2].map(i=>['characters/Гости/Патрули',i*505+31,503,462,521,.75]));
  pack('dishes/furniture',[
    ['hall/booths',528,15,440,434,.5],['hall/props',593,308,337,391,.5],
    ['hall/props',22,26,478,272,.5],['hall/props',1039,26,478,272,.5]
  ],2);
  pack('dishes/steps',[120,1460].map(x=>['characters/Официант/Движение',x,360,546,362,.5]));
  pack('dishes/odor',[0,1448].map(x=>['characters/Вонючка/Движение',x,0,724,724,.5]));
  // На трёх листах прохожие из левой и правой половин встречаются в разных залах.
  const halves={crate:['cargo',0],pack:['cargo',1],dance:['party',0],fan:['party',1],
    barrel:['staff',0],shaker:['staff',1]};
  for(const [name,[sheet,side]] of Object.entries(halves))
    pack('tray/'+name,[['characters/Гости/Прохожие/'+sheet,side*768,0,768,1024]]);

  // Грузовик подъезжает вплотную. Для бонусов достаточно меньшего разрешения.
  const cargo=['keg','can','bottle','bar','truck','meat'];
  pack('junk/cargo',[
    [120,10,349,489,.7],[650,20,270,469,.5],[1168,3,206,489,.5],
    [12,610,514,381,.7],[545,507,488,517],[1096,534,375,465,.5]
  ].map(box=>['junk/cargo',...box]),3);
  // Самая крупная плитка в справке занимает 224 × 224 пикселя.
  resize('relics/tiles','relics/tiles',1536,1024,.5);
  resize('pong/hand','characters/Руки/Бирпонг',1024,1536,.75);
  resize('pong/grip','characters/Руки/Бирпонг-хват',1024,1536,.75);
  resize('prank/props','prank/Предметы',2172,724,.5);
  resize('prank/grip','characters/Руки/Пакости/Хват',1024,1536,.75);
  pack('prank/hands',[780,1448].map(x=>['characters/Руки/Пакости/Рука',x,0,x===780?668:724,724]));
  pack('prank/toss',[['characters/Руки/Пакости/Бросок',44,70,152,138],
    ['characters/Руки/Пакости/Бросок',418,0,836,1254,.75]]);
  const poses=['Спиной','Боком','Поймал','За-стойкой',null,'Шаг-1','Шаг-2','Спиной-к-гостю',
    'Стакан-1','Стакан-2','Попадание','Через-плечо','Взгляд-поверх-стакана'];
  const still=[0,1,2,3,5,7,8,10,11,12],motion=[6,9];
  heroes.forEach((name,i)=>{
    const src='characters/'+name+'/';
    if(i<4){
      const [w,h]=[[1448,1086],[1449,1085],[1448,1086],[1449,1085]][i];
      resize('maze/'+name,src+'Лабиринт',w,h,.8);
      if(!i)resize('maze/Заказ',src+'Заказ',w,h,.8);
      if(i!==1){
        const x=[0,null,512,1024][i];
        pack('pong/'+name,[0,512].map(y=>['characters/Группы/Бирпонг',x,y,512,512,.75]))
      }
    }
    resize('junk/'+name,src+'Бег',1536,1024,.75);
    // В режиме сокращённой анимации нет выпада и удара.
    pack('coaster/'+name,[0,1,4,5].map(j=>[src+'Дуэль',j%3*512,Math.floor(j/3)*512,512,512]),2);
    function pose(index){
      const turn=i>=3&&index<2;
      const col=turn?i-3:i%4,row=turn?Number(index===0):Math.floor(i/4);
      const top=index>=7?row*445:row&&(turn||index>=5)?452:row*444;
      return ['characters/Группы/За-стойкой/'+(turn?'У-крана':poses[index]),
        Math.round(col*1774/4),top,443,top===452?432:turn?445:439]
    }
    pack('prank/'+name,still.map(pose),5);
    pack('prank/'+name+'-шаг',motion.map(pose))
  });
  return {files,url,rect,scaled,halves,cargo,still,motion,glasses}
})();
if(typeof module!=='undefined')module.exports=GameSprites;
