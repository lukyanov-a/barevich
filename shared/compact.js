'use strict';
// Ширина и высота исходного PNG, затем ширина игровой копии.
const Compact=(()=>{
  const sizes={
    'wash/glasses':[1536,1024,768],
    'hall/props':[1536,1024,768],
    'hall/booths':[1536,1024,768],
    'hall/Диваны':[1536,1024,384],
    'maze/Круглые-столы':[2172,724,543],
    'pub/tapProp':[1254,1254,448],
    'characters/Баревич/Эмоции':[2172,724,543],
    'characters/Гопник/Движение':[2172,724,1086],
    'characters/Вонючка/Движение':[2172,724,1086],
    'characters/Официант/Движение':[2172,724,1086],
    'characters/Гости/Патрули':[1536,1024,1152],
    'characters/Официант/Посуда':[1024,1536,512],
    'characters/Вова/Гость':[1595,986,1064],
    'characters/Группы/Динарыч-Серёжа/Гости':[1310,1201,874],
    'characters/Группы/Лена-Герман/Гости':[1310,1201,874],
    'characters/Группы/Виталя-Толя/Гости':[1310,1201,874],
    'characters/Гопник/На-корточках':[1254,1254,627],
    'characters/Вонючка/Лёжа':[1774,887,1024],
    'characters/Динарыч/Бирпонг':[1774,887,1024],
    'characters/Группы/Бирпонг':[1536,1024,1152],
    'characters/Официант/Эмоции':[1254,1254,512],
    'characters/Официант/Мимика':[2172,724,1086],
    'characters/Официант/Смена':[1024,1536,512],
    'characters/Вонючка/Стоя':[2172,724,1086],
    'scan/can':[1024,1536,576],
    'scan/can-wipe':[1024,1536,576],
    'scan/bottle':[1024,1536,576],
    'scan/bottle-wipe':[1024,1536,576],
    'scan/can-rim':[1024,1536,848],
    'scan/bottle-neck':[1024,1536,608],
    'scan/scanner-grip':[1254,1254,768],
    'scan/wrap':[1466,1073,864],
    'scan/peaks':[1466,1073,864],
    'shift/spout':[1254,1254,418]
  };
  // Фрагменты без масштабирования. Укладываем полосы слева направо с зазором.
  const strips={
    'characters/Гости/Обида-1':[[406,568,1180,348]],
    'characters/Гости/Обида-2':[[416,548,1169,368]],
    'characters/Гости/Обида-3':[[406,568,1180,348]],
    'characters/Гости/Глоток':[[322,950,939,297]],
    'slide/wave':[[0,8,1983,380],[0,399,795,388]],
    'slide/push':[[0,51,1983,336],[0,415,783,367]]
  };
  function layout(key){
    let width=0,height=0;
    const parts=strips[key].map(([x,y,w,h],i)=>{
      const left=width+(i?4:0);
      width=left+w;height=Math.max(height,h);
      return {x,y,w,h,left}
    });
    return {parts,width,height}
  }
  const fragments=Object.fromEntries(Object.keys(strips).map(key=>[key,layout(key)]));
  const hall={props:'hall/props',booths:'hall/booths',Диваны:'hall/Диваны',
    npc:'characters/Гости/Патрули',Официант:'characters/Официант/Движение',
    Гопник:'characters/Гопник/Движение',Вонючка:'characters/Вонючка/Движение'};
  function url(key){
    if(!sizes[key]&&!fragments[key])throw Error('Нет уменьшенной копии '+key);
    return '../../assets/compact/'+key+'.webp'
  }
  // Округляем общую границу соседних кадров один раз для обеих сторон.
  function rect(key,x,y,w,h){
    if(fragments[key]){
      for(const p of fragments[key].parts){
        if(x>=p.x&&y>=p.y&&x+w<=p.x+p.w&&y+h<=p.y+p.h)return [p.left+x-p.x,y-p.y,w,h]
      }
      throw Error('Кадр за пределами вырезки '+key)
    }
    const [W,H,width]=sizes[key],height=Math.round(H*width/W);
    const left=Math.round(x*width/W),top=Math.round(y*height/H);
    return [left,top,Math.round((x+w)*width/W)-left,Math.round((y+h)*height/H)-top]
  }
  return {sizes,fragments,hall,url,rect}
})();
if(typeof module!=='undefined')module.exports=Compact;
