'use strict';
function roomBearing(from,to){
  const dx=to%15-from%15,dy=Math.floor(to/15)-Math.floor(from/15);
  return from===to?'':'→↘↓↙←↖↑↗'[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
}
// Обе карты имеют 15 × 9 клеток. Координаты камеры заданы в единицах карты.
function roomCamera(canvas){
  const context=canvas.getContext('2d');
  let w,h;
  const view={x:0,y:0,width:1,height:1,scale:1,resize,follow,point};
  function resize(width,height){
    w=width;h=height;
    const box=canvas.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const pixel=Math.min(3,Math.max(1.5,devicePixelRatio));
    canvas.width=Math.round(box.width*pixel);
    canvas.height=Math.round(box.height*pixel);
    context.imageSmoothingQuality='high';
    // Около девяти столбцов. На широком экране оставляем место для четырёх рядов.
    const scale=Math.max(box.height/380,box.width/w,Math.min(box.width/864,box.height/290));
    view.scale=scale;
    view.width=box.width/scale;
    view.height=box.height/scale
  }
  function follow(x,y){
    view.x=Math.max(0,Math.min(w-view.width,x-view.width/2));
    view.y=Math.max(0,Math.min(h-view.height,y-view.height*.6));
    const sx=canvas.width/view.width,sy=canvas.height/view.height;
    context.setTransform(sx,0,0,sy,-view.x*sx,-view.y*sy)
  }
  function point(e){
    const box=canvas.getBoundingClientRect();
    return {x:view.x+(e.clientX-box.left)*view.width/box.width,
      y:view.y+(e.clientY-box.top)*view.height/box.height}
  }
  return view
}
