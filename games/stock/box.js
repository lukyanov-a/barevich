'use strict';
const Box=(()=>{
  const root=document.getElementById('box');
  const names=['','Чипсы','Фисташки','Рыба','Сухарики','Колбаски'];
  let bounds,state,change,enabled,open=[],path=[],pointer=null,wire,badge,lastX,lastY;
  const nodes=new Map();
  const closed=()=>path.length>=4&&path[0]===path.at(-1);

  function draw(){
    const first=path[0],last=path.at(-1);
    for(const item of open){
      const node=nodes.get(item.id);
      const selected=path.includes(item)||(closed()&&item.type===first.type);
      node.classList.toggle('picked',selected);
      node.setAttribute('aria-pressed',String(selected));
      node.classList.toggle('reachable',!!last&&!selected&&Snacks.canLink(last,item))
    }
    root.classList.toggle('tracing',!!first);
    wire.setAttribute('points',path.map(item=>item.x+','+item.y).join(' '));
    const hint=wire.nextElementSibling;
    hint.setAttribute('points',Snacks.canClose(path,first)?
      [last.x,last.y,first.x,first.y].join(' '):'');
    badge.hidden=!last;
    if(!last)return;
    badge.textContent=closed()?'Греби всё!':'×'+path.length;
    badge.style.left=(closed()?50:last.x)+'%';
    badge.style.top=(closed()?50:last.y+(last.y<22?13:-13))+'%'
  }
  function cancel(){
    const id=pointer;
    pointer=null;
    if(id!==null&&root.hasPointerCapture(id))root.releasePointerCapture(id);
    if(path.length){path=[];draw()}
  }
  function visit(item){
    if(!item||item===path.at(-1))return;
    if(item===path.at(-2))path.pop();
    else if(!path.length||Snacks.canClose(path,item)||
      (!closed()&&!path.includes(item)&&Snacks.canLink(path.at(-1),item)))path.push(item);
    else return;
    draw()
  }
  function submit(){
    const next=Snacks.collect(state,path.map(item=>item.id));
    cancel();
    if(!next)return;
    const removed=open.filter(item=>!next.items.some(other=>other.id===item.id));
    const old=removed.map(item=>nodes.get(item.id));
    change(next);
    if(!root.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(const node of old){
        node.disabled=true;
        node.classList.add('flying');
        root.append(node);
        node.addEventListener('animationend',()=>node.remove(),{once:true})
      }
    }
  }
  function hit(x,y){
    // У повёрнутых пачек концы выходят за половину ширины кнопки.
    let best,d=13;
    for(const item of open){
      const dist=Math.hypot(item.x-x,item.y-y);
      // Диагональ к началу может задеть край предыдущей пачки.
      if(path.length>=3&&item===path.at(-2)&&dist>8)continue;
      if(dist<d){best=item;d=dist}
    }
    return best
  }
  // При быстром свайпе между событиями могут оказаться целые пачки.
  function trace(e){
    const x=(e.clientX-bounds.left)*100/bounds.width,y=(e.clientY-bounds.top)*100/bounds.height;
    const dx=x-lastX,dy=y-lastY;
    const steps=Math.min(24,Math.ceil(Math.hypot(dx,dy)/6));
    for(let i=1;i<steps;i++)visit(hit(lastX+dx*i/steps,lastY+dy*i/steps));
    lastX=x;lastY=y;
    const item=hit(x,y);
    visit(item);
    return item
  }
  root.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||pointer!==null||!enabled?.())return;
    cancel();
    bounds=root.getBoundingClientRect();
    lastX=(e.clientX-bounds.left)*100/bounds.width;
    lastY=(e.clientY-bounds.top)*100/bounds.height;
    const item=hit(lastX,lastY);
    if(!item)return;
    e.preventDefault();
    pointer=e.pointerId;
    root.setPointerCapture(pointer);
    visit(item)
  };
  root.onpointermove=e=>{
    if(e.pointerId===pointer&&enabled())trace(e)
  };
  root.onpointerup=e=>{
    if(e.pointerId!==pointer)return;
    const r=bounds;
    if(!enabled()||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return cancel();
    const item=trace(e);
    // Не списываем первую пачку за неудачную попытку соединить пару.
    if(path.length===1&&item!==path[0])return cancel();
    submit()
  };
  root.onlostpointercapture=root.onpointercancel=e=>{
    if(e.pointerId===pointer)cancel()
  };
  root.onkeydown=e=>{
    if(pointer!==null||!enabled?.()||!['Space','Enter','Backspace'].includes(e.code))return;
    e.preventDefault();
    e.stopPropagation();
    if(e.repeat)return;
    if(e.code==='Backspace'){path.pop();draw();return}
    const item=open.find(item=>nodes.get(item.id)===e.target);
    if(e.code==='Space'||!path.length)visit(item);
    if(e.code==='Enter'&&path.length){submit();root.querySelector('button:enabled')?.focus()}
  };
  function render(next,onChange,canPlay){
    cancel();
    const continuing=state&&state.items.length>next.items.length;
    state=next;change=onChange;enabled=canPlay;
    open=Snacks.available(state);
    if(continuing){
      const ids=new Set(state.items.map(item=>item.id));
      for(const [id,node] of nodes){
        if(!ids.has(id)){node.remove();nodes.delete(id)}
      }
      for(const item of open)nodes.get(item.id).disabled=false;
      return
    }
    nodes.clear();
    root.innerHTML='<svg class="thread" viewBox="0 0 100 100" aria-hidden="true"><polyline/><polyline/></svg><span class="chainCount" hidden></span>';
    wire=root.querySelector('polyline');
    badge=root.querySelector('.chainCount');
    for(const item of state.items){
      const node=document.createElement('button');
      node.type='button';
      node.className='snack';
      node.dataset.id=item.id;
      node.dataset.type=item.type;
      node.disabled=!open.includes(item);
      node.style.left=item.x+'%';
      node.style.top=item.y+'%';
      node.style.rotate=item.angle+'deg';
      node.style.zIndex=String(10-item.layer);
      node.setAttribute('aria-label',names[item.type]);
      node.innerHTML=stockIcon(item.type);
      nodes.set(item.id,node);
      root.append(node)
    }
  }
  function clear(){
    cancel();
    root.replaceChildren();
    nodes.clear();open=[];
    state=wire=badge=change=enabled=bounds=null
  }
  window.addEventListener('resize',cancel);
  return {render,cancel,clear}
})();
