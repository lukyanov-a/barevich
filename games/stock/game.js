'use strict';
const by=id=>document.getElementById(id);
const store=by('store'),board=by('board'),task=by('task'),box=by('box'),dialog=store.querySelector('dialog');
const modes=['dispatch','inventory','snacks'],models=[Dispatch,Inventory,Snacks];
const options=Catalog.find(c=>c.id==='stock').modes.options();
const goods=['Пусто','Пиво','Кега','Фисташки','Рыба','Чипсы','Сухарики','Колбаски','Бокал'];
const snacks=['','Чипсы','Фисташки','Рыба','Сухарики','Колбаски'];
const art={},profile=Club.load(),pickedMode=GameUI.launchMode('stock');
const saved=pickedMode==null?Club.resume(profile,'stock'):null;
const levelFor=i=>Club.load().stockLevels?.[i]||1;
const fresh=(i,level=levelFor(i),hero=Club.load().hero)=>models[i].start(Math.floor(Math.random()*4294967296),hero,level);
let mode=pickedMode??saved?.mode??profile.stockMode??0;
let state=saved?.state?mode===0?Dispatch.resume(saved.state,profile.hero):{...saved.state,hero:profile.hero}:fresh(mode);
let ready=false,paused=false,busy=false,audio;
const enabled=()=>ready&&!busy&&!paused&&!state.end&&!document.querySelector('dialog[open]');
const tileKey=n=>n===6?'snack4':n===7?'snack5':n===8?'glass':'tile'+n;
const sprite=key=>GameSprites.url(key==='glass'?'slide/glass-0':'stock/'+key);
function filesFor(i,s){
  const files={scene:'../../assets/stock/'+modes[i]+'.webp'};
  const keys=i===2?s.items.map(item=>'snack'+item.type):s.cells.map(tileKey);
  for(const key of new Set(keys))files[key]=sprite(key);
  return files
}
function sound(freq){
  if(!Club.load().sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  tone.type='triangle';tone.frequency.value=freq;
  tone.frequency.exponentialRampToValueAtTime(freq*.65,t+.1);
  gain.gain.value=.075;gain.gain.exponentialRampToValueAtTime(.0001,t+.14);
  tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(t+.15)
}
const recordKey=()=>modes[mode]+(state.level||'');
function save(finished=false){
  const p=Club.load();
  p.stock={mode,state,hero:state.hero};
  p.stockMode=mode;
  p.stockLevels??={};
  if(mode)p.stockLevels[mode]=state.level;
  if(finished){
    const win=state.end==='won',score=state.score;
    p.stockBest??={};
    p.stockBest[recordKey()]=Math.max(p.stockBest[recordKey()]||0,score);
    const coins=Club.settle(p,'stock',win,score,state.hero);
    p.last={id:'stock',score,win,coins};
    if(win&&mode&&state.level<models[mode].levels)p.stockLevels[mode]=state.level+1;
    Club.visit(p)
  }
  Club.save(p)
}
function stockIcon(type){
  return '<img class="packet" alt="" draggable="false" src="'+art['snack'+type].src+'">'
}
function tile(type){
  return '<img class="tile t'+type+'" alt="" draggable="false" src="'+art[tileKey(type)].src+'">'
}
function drawBoard(from){
  const gap=state.cells.indexOf(0);
  for(const [index,n] of state.cells.entries()){
    const item=board.children[index];
    const hit=!!n&&(mode?n===state.target[index]:n===state.orders[0]);
    item.className=hit?(mode?'placed':'wanted'):'';
    item.disabled=!n;
    item.setAttribute('aria-label',goods[n]+(hit?mode?' на месте':' к выдаче':'')+', ряд '+(1+(index>>2))+', столбец '+(1+index%4));
    if(item.dataset.type!==String(n)){item.dataset.type=n;item.innerHTML=tile(n)}
  }
  if(from==null||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(from===gap){
    board.children[gap].animate([{filter:'brightness(3)'},{filter:'none'}],{duration:230});
    return
  }
  const step=Math.sign(gap-from)*(from%4===gap%4?4:1);
  for(let i=from;i!==gap;i+=step){
    const transform='translate('+((i+step)%4-i%4)*100+'%,'+(((i+step)>>2)-(i>>2))*100+'%)';
    board.children[i].firstChild.animate([{transform},{transform:'none'}],{duration:135,easing:'ease-out'})
  }
}
function rating(){return state.turn<=state.par?3:state.turn<=state.par*2?2:1}
function drawTask(){
  if(!mode){
    const [order,...next]=state.orders;
    task.innerHTML=order?'<div id="order">'+tile(order)+'<b>'+goods[order]+'</b></div>'+
      '<div id="queue" aria-label="Дальше '+next.map(n=>goods[n]).join(', ')+'">'+next.map(tile).join('<span>›</span>')+'</div>':'';
  }else if(mode===1){
    const stars=rating();
    task.innerHTML='<div id="plan" aria-label="Образец. '+state.target.map(n=>goods[n]).join(', ')+'">'+state.target.map(tile).join('')+
      '</div><b id="level">'+state.level+'</b><i id="rating" data-stars="'+stars+'"></i>'
  }else{
    task.innerHTML=snacks.slice(1).map((name,i)=>{
      const count=state.items.filter(item=>item.type===i+1).length;
      return '<b class="amount" aria-label="'+name+' · '+count+'">'+count+'</b>'
    }).join('')
  }
}
function hud(){
  const target=!mode?['Заказы',state.delivered,10]:mode===1?['На месте',state.matched,15]:['Разобрано',state.total-state.items.length,state.total];
  const [name,value,max]=target;
  const limit=mode===1?state.par:mode===2?state.total:Dispatch.capacity(state.hero);
  const moves=mode?state.turn:!state.end&&!state.remaining?1:state.remaining;
  const unit=moves%100>=11&&moves%100<=14?'ходов':moves%10===1?'ход':moves%10>=2&&moves%10<=4?'хода':'ходов';
  GameUI.score({
    score:state.score,player:{label:mode?'Сделано ходов':'Осталось ходов',value:moves,max:limit,segments:8,
      detail:mode===1?moves+' / '+limit:moves+' '+unit},
    target:{name,icon:'cup',label:name,value,max,segments:8,detail:mode===2?Math.floor(value*100/max)+'%':value+' / '+max}
  })
}
function render(from,delivered=false){
  if(mode===2){
    const files=filesFor(mode,state);
    for(const key of Object.keys(art))if(!files[key])delete art[key];
    Box.render(state,accept,enabled)
  }else drawBoard(from);
  hud();
  if(from==null||delivered)drawTask();
  else if(mode===1)by('rating').dataset.stars=rating();
  // До следующей выдачи состав поставки не меняется.
  if(!mode){
    const key=tileKey(Dispatch.incoming(state));
    GameLoader.prefetch(!state.end&&!art[key]?[sprite(key)]:[])
  }
}
function panel(){
  const won=state.end==='won',next=won&&mode&&state.level<models[mode].levels;
  by('outcome').textContent=!won?'Ходы закончились':['Все заказы выданы','Склад в порядке','Коробка пуста'][mode];
  const stats=!mode?['Заказы',state.delivered+' / 10']:mode===1?['Шишки хмеля',state.stars+' / 3']:['Замкнутые цепи',state.loops];
  by('totals').innerHTML=GameUI.result({score:state.score,record:Club.load().stockBest?.[recordKey()]??state.score,
    stats:[['Ходы',state.turn],stats],note:mode?options[mode][0]+' · Уровень '+state.level:''});
  const actions=[['Ещё раз',restart,'restart']];
  if(won&&mode&&!next)actions.push(['С первого уровня',()=>start(mode,1),'first']);
  if(next)actions.unshift(['Дальше',()=>start(mode,state.level+1),'next']);
  GameUI.actions(by('choices'),actions,'result');
  if(!dialog.open)dialog.showModal();
  by('choices').firstChild.focus()
}
function accept(next){
  const delivered=next.delivered>state.delivered;
  const from=mode===2?null:state.cells.indexOf(0);
  const apply=()=>{
    busy=false;
    const loop=next.loops>state.loops;
    state=next;
    save(!!state.end);
    render(from,delivered);
    sound(state.end==='lost'?100:delivered||loop||state.end?850:295);
    if(state.end)panel()
  };
  if(delivered){
    busy=true;
    GameLoader.during(()=>GameLoader.bundle(art,filesFor(mode,next)),apply,()=>accept(next))
  }else apply()
}
function move(index){
  if(!enabled()||mode===2)return;
  const next=models[mode].move(state,index);
  if(next)accept(next);
  else sound(115)
}
function begin(i,next){
  dialog.close();
  mode=i;state=next;paused=false;
  setup();save()
}
function start(i,level){
  GameLoader.prefetch([]);
  const next=fresh(i,level);
  GameLoader.change((_,stage)=>GameLoader.bundle(art,filesFor(i,next),stage),i,()=>begin(i,next))
}
function restart(){start(mode,state.level)}
function setup(){
  Box.clear();
  board.replaceChildren();
  store.dataset.mode=modes[mode];
  art.scene.alt='';
  art.scene.id='backdrop';
  const old=by('backdrop');
  if(!old)store.prepend(art.scene);
  else if(old!==art.scene)old.replaceWith(art.scene);
  by('mode').setAttribute('aria-label',options[mode][0]+'. Выбрать режим');
  board.hidden=mode===2;box.hidden=mode!==2;
  if(!board.hidden)for(let i=0;i<16;i++){
    const b=document.createElement('button');
    b.onclick=()=>move(i);
    board.append(b)
  }
  GameUI.sync();render();
  if(state.end)panel()
}
GameUI.mount({
  id:'stock',dialog,ready:()=>ready&&!busy,hero:()=>state.hero,traits:()=>Club.perks.stock,
  progress:()=>!state.end&&state.turn>0,freeze(){if(busy)return false;Box.cancel();paused=true;return true},
  resume(){paused=false},restart,
  async prepareHero(hero,stage){
    const next=fresh(mode,state.level,hero);
    await GameLoader.bundle(art,filesFor(mode,next),stage);
    stage(()=>{state=next})
  },
  change:()=>begin(mode,state),
  settings:{label:'Выбрать режим',options:()=>options,current:()=>mode,apply:i=>start(i)}
});
by('mode').onclick=()=>{if(enabled()){Box.cancel();GameUI.settings()}};
dialog.oncancel=e=>e.preventDefault();
function direction(x,y,index){
  if(!enabled()||mode===2)return;
  const gap=state.cells.indexOf(0);
  const i=index??gap-x-4*y;
  if(i<0||i>15||Math.sign(gap%4-i%4)!==x||Math.sign((gap>>2)-(i>>2))!==y)return;
  move(i)
}
let swiped;
GameUI.swipe(board,{
  accept(e){swiped=Array.prototype.indexOf.call(board.children,e.target.closest('button'));return enabled()&&swiped>=0},
  swipe:(x,y)=>direction(x,y,swiped)
});
document.addEventListener('keydown',e=>{
  if(!enabled()||mode===2||e.altKey||e.ctrlKey||e.metaKey)return;
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
    KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}[e.code];
  if(delta){e.preventDefault();direction(...delta)}
});
window.addEventListener('blur',Box.cancel);
GameLoader.run(GameLoader.bundle(art,filesFor(mode,state)),()=>{
  ready=true;setup();if(!saved)save()
});
