'use strict';
const Snacks=(()=>{
  const levels=5;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const step=22,jitter=2;
  // Пачки из открытого слоя можно соединить через любые другие закуски.
  const canLink=(a,b)=>a!==b&&a.type===b.type;
  // Возврат к первой пачке замыкает уже собранную цепь любой длины.
  const canClose=(path,item)=>path.length>=3&&item===path[0]&&item!==path.at(-1);

  // Первый слой повторяет пятиугольник из макета. Шестая пачка лежит за контуром.
  const firstLayer=[
    [19,36,2],[50,15,2],[81,36,2],[69,72,2],[31,72,2],[16,13,2],
    [83,14,5],[12,59,3],[47,40,1],[88,58,3],[12,84,4],
    [49,87,1],[88,84,5],[32,52,5],[66,51,4],[50,62,4]
  ];
  function start(seed,hero=0,level=1){
    const items=[];
    let value=seed>>>0;
    function random(){
      value=(Math.imul(value,1664525)+1013904223)>>>0;
      return value/4294967296
    }
    // Углубляем коробку. Между слоями сдвигаем центры на половину шага.
    const kinds=5;
    for(let layer=0;layer<=level;layer++){
      if(level===1&&!layer){
        for(const [x,y,type] of firstLayer)items.push({id:items.length,type,x,y,layer,angle:Math.floor(random()*35)-17});
        continue
      }
      const side=layer%2?3:4;
      const offset=level===1?1:Math.floor(random()*kinds);
      const types=Array.from({length:side*side},(_,i)=>1+(i+offset)%kinds);
      for(let i=types.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [types[i],types[j]]=[types[j],types[i]]
      }
      if(!layer){
        // Первая петля с дополнительной пачкой снаружи доступна при любом раскладе.
        const corner=[0,3,12,15][Math.floor(random()*4)];
        const group=[0,1,5,15].map(i=>corner^i);
        const type=1+offset;
        for(const index of group){
          const other=types.findIndex((t,i)=>t===type&&!group.includes(i));
          if(types[index]!==type&&other>=0)[types[index],types[other]]=[type,types[index]]
        }
      }
      const position=n=>50+(n-(side-1)/2)*step+(random()-.5)*2*jitter;
      types.forEach((type,i)=>items.push({
        id:items.length,type,layer,x:position(i%side),y:position(Math.floor(i/side)),
        angle:Math.floor(random()*47)-23
      }))
    }
    return {seed,hero,level,items,total:items.length,turn:0,loops:0,score:0,end:''}
  }
  function available(state){
    return state.items.filter(item=>!state.items.some(top=>top.layer<item.layer&&distance(top,item)<19))
  }
  function collect(state,path){
    if(state.end||!path.length)return null;
    const open=available(state);
    const loop=canClose(path.slice(0,-1),path.at(-1));
    const ids=loop?path.slice(0,-1):path;
    const chosen=new Set(ids);
    if(chosen.size!==ids.length)return null;
    const chain=ids.map(id=>open.find(item=>item.id===id));
    if(!chain.every((item,i)=>item&&(!i||canLink(item,chain[i-1]))))return null;
    // Бонус учитывает только доступные до начала хода пачки.
    if(loop)for(const item of open)if(item.type===chain[0].type)chosen.add(item.id);
    const items=state.items.filter(item=>!chosen.has(item.id));
    return {...state,items,turn:state.turn+1,score:state.score+10*chosen.size**2,
      loops:state.loops+Number(loop),end:items.length?'':'won'}
  }
  return {levels,start,available,canLink,canClose,collect}
})();
if(typeof module!=='undefined')module.exports=Snacks;
