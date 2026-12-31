'use strict';
const $=id=>document.getElementById(id),W=Wash;
const canvas=$('scene'),scene=sinkScene(canvas),dialog=document.querySelector('dialog');
const tools=['sponge','jet','swap'],reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state,loaded=false,paused=false,coins=0,tool='sponge',source=-1,drag,cursor=0,keyboard=false;
let motion,frame,audio,preparing=false;
function clink(broken){
  if(!Club.load().sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const now=audio.currentTime;
  for(const frequency of broken?[440,820,3210]:[1260,2210]){
    const o=audio.createOscillator(),gain=audio.createGain();
    o.frequency.value=frequency;
    gain.gain.setValueAtTime(.035,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.23);
    o.connect(gain);gain.connect(audio.destination);o.start(now);o.stop(now+.24)
  }
}
function save(){
  const p=Club.load();
  if(state.end){
    const win=state.end==='won',score=state.score;
    coins=Club.settle(p,'wash',win,score,state.hero);
    p.last={id:'wash',win,score,coins};p.wash=null;Club.visit(p)
  }else p.wash=state;
  Club.save(p)
}
function action(){
  if(!drag||tool==='swap')return null;
  const {path,last}=drag;
  if(path[0]===W.jet)return last===W.jet?['pump',[W.jet]]:null;
  if(tool==='jet'||last===W.jet)return ['jet',[path[0]]];
  return last===path.at(-1)?['sponge',path]:null
}
function places(n){return n+(n===1?' место':' места')}
function warning(){
  const need=W.shortage(state);
  if(!need)return '';
  return (state.delayUsed?'Последний шанс! ':'Поднос на подходе! ')+'Освободи '+places(need)+' за ход'
}
function draw(){
  if(!loaded||preparing)return;
  const move=action();
  const preview=move&&W.preview(state,...move);
  scene.draw(state,{tool,source,path:drag?.path,cursor:keyboard?cursor:-1,preview,motion});
  if(drag&&tool!=='swap'){
    if(preview?.breaks.length)GameUI.prompt('Бой стекла! Уведи палец за край мойки для отмены');
    else if(preview?.missing)GameUI.prompt(state.delayUsed?
      'Проигрыш! Освободи ещё '+places(preview.missing)+' или уведи за край':
      'Освободи ещё '+places(preview.missing)+' или потрать отсрочку');
    else if(preview?.tool==='pump')GameUI.prompt('Напор +1 · Подкачка займёт ход');
    else if(preview)GameUI.prompt((preview.loop?'Контур! · ':'')+'Вымоешь '+preview.clean.length+' · +'+preview.gain+
      (preview.soak.length?' · Размокнет пена':'')+(preview.rub.length?' · Ещё раз губкой':''));
    else GameUI.prompt(advice(drag.path[0],move?.[0]))
  }
}
function advice(i,mode=tool){
  if(i===W.jet)return state.pressure===3?'Напор полный. Перетащи кружку на диск':'Нажми на диск для подкачки';
  if(mode==='jet'&&!state.pressure)return 'Восстанови напор губкой или нажми на диск';
  return {mug:'Кружке нужен гейзер с полным напором',foam:'Размочи пену гейзером',
    kiss:'Помаду смывает губка за два прохода',wet:'Теперь протри губкой'}[state.board[i]]||'Веди по соседним клеткам без диагоналей'
}
function hud(message,delayed=false){
  const n=state.trays.length,p=state.pressure;
  const left=W.remaining(state);
  const urgent=warning();
  const priority=urgent||(W.finalRinse(state)?'Полный напор! Перетащи посуду на диск':'');
  const hint=tool==='swap'?(source<0?'Выбери посуду для обмена':'Куда переставить?'):
    tool==='jet'?'Выбери посуду для гейзера. Красный знак — риск боя':
    !state.turn&&!state.swapped?'Перетащи левую верхнюю кружку на диск':
    !p?'Восстанови напор губкой или нажми на диск':'Веди губкой по соседним местам. Замкни контур!';
  GameUI.score({
    player:{label:'Чисто',detail:'Чисто '+state.washed,value:state.washed,max:45,segments:10},
    score:state.score,target:{name:'Напор',label:'Напор',value:p,max:3,detail:p+' / 3',icon:'dishes'},
    note:!state.end&&tool==='sponge'&&priority||message||hint
  });
  $('waiter').innerHTML=n?'Поднос '+(11-n)+'/10<br><b>'+left+(left===1?' ход':' хода')+'</b>':'Всё<br>принёс!';
  if(delayed)$('waiter').innerHTML='Подожду<br><b>1 ход!</b>';
  $('waiter').classList.toggle('urgent',!!urgent);
  $('damage').textContent=state.broken?'Бой '+state.broken+' / 3':'';
  for(const key of tools)$(key).setAttribute('aria-pressed',String(key===tool));
  $('swap').disabled=state.swapped;
  $('jet').disabled=!p;
  draw()
}
function panel(){
  $('heading').textContent=state.end==='won'?'До блеска!':state.broken>=3?'Третий бокал!':'Мойка полна!';
  $('summary').innerHTML=GameUI.result({score:state.score,coins,
    stats:[['Вымыто',state.washed],['Разбито',state.broken],['Ходы',state.turn]],
    note:state.end==='won'?'А это с летней веранды!':state.broken>=3?'Убирай тонкие бокалы до мощной струи.':
      'Поднос не поместился. Проведи губкой по нескольким стаканам за один ход.'});
  GameUI.actions($('choices'),[$('resume')],'result');
  dialog.showModal();$('resume').focus()
}
function finish(){
  cancelAnimationFrame(frame);
  const event=motion?.event;
  motion=null;
  if(state.end){hud(state.end==='won'?'Мойка пуста!':'Смена окончена');panel();return}
  if(!event)return;
  const text=event.breaks.length?'Разбито '+state.broken+' из 3!':event.soak.length?'Пена размокла. Протри губкой':
    event.rub.length?'Протри ещё раз по пузырькам':event.tool==='pump'?'Напор +1':
    (event.loop?'Контур! ':'')+'Вымыто за ход · '+event.clean.length+'   +'+event.gain;
  if(event.missing)hud('',true);
  else if(state.turn===1&&!event.soak.length)hud('Попробуй провести губкой по нескольким стаканам');
  else if(state.turn<=3&&state.board[0]==='mug'&&state.pressure===3)hud('Перетащи левую верхнюю кружку на диск');
  else hud(text+(state.trays.length?'':' · Разбери остаток'))
}
function animate(now){
  motion.t=Math.min(1,(now-motion.start)/motion.duration);
  if(motion.t>=1)return finish();
  draw();frame=requestAnimationFrame(animate)
}
function withSprites(begin){
  if(!scene.missing(state).length)return begin();
  preparing=true;
  return GameLoader.during(()=>scene.prepare(state),()=>{
    preparing=false;
    begin()
  },()=>withSprites(begin))
}
function play(move){
  const board=state.board.slice(),tray=state.trays[0];
  const event=move&&W.play(state,...move);
  if(!event){hud(advice(move[1][0],move[0]));return}
  tool='sponge';source=-1;
  save();clink(event.breaks.length);
  withSprites(()=>{
    motion={event,board,tray,start:performance.now(),duration:event.tool==='jet'?570:270,t:0};
    if(reduced.matches)finish();
    else frame=requestAnimationFrame(animate)
  })
}
function available(){
  return loaded&&!preparing&&!state.end&&!paused&&!motion&&!document.querySelector('dialog[open]')
}
function choose(key){
  if(motion&&!state.end)finish();
  if(!available()||$(key).disabled)return;
  tool=key;drag=null;source=-1;hud()
}
function begin(i,id){
  if(motion&&!state.end)finish();
  if(i<0||!available()||drag)return;
  cursor=i;
  if(tool==='swap'){
    if(source<0){
      if(state.board[i])source=i;
      hud();return
    }
    if(W.swap(state,source,i)){
      source=-1;tool='sponge';save();hud('Обмен готов. Теперь мой!')
    }else{source=-1;hud('Выбери два разных места без гейзера')}
    return
  }
  if(!state.board[i]&&i!==W.jet){hud('Начни со стакана');return}
  drag={id,path:[i],last:i};
  draw()
}
function extend(i){
  if(!drag||drag.last===i)return;
  drag.last=i;
  if(i>=0)cursor=i;
  const p=drag.path;
  if(tool==='sponge'&&i>=0&&p[0]!==W.jet){
    if(i===p.at(-2))p.pop();
    else if(p.length===1||p.at(-1)!==p[0]){
      // Быстрый жест может перескочить центр клетки между событиями указателя.
      const last=p.at(-1);
      if(W.x(last)===W.x(i)||W.y(last)===W.y(i)){
        const step=Math.sign(i-last)*(W.x(last)===W.x(i)?W.cols:1);
        for(let j=last+step;j!==i&&p.length<W.limit&&!p.includes(j);j+=step)p.push(j)
      }
      const close=i===p[0]&&p.length>=4;
      if(W.distance(p.at(-1),i)===1&&(close||(!p.includes(i)&&p.length<W.limit)))p.push(i)
    }
  }
  draw()
}
function release(i){
  extend(i);
  const move=action();
  const start=drag.path[0];
  drag=null;
  if(i<0||!move){hud('Ход отменён');return}
  cursor=start;
  play(move)
}
for(const key of tools)$(key).onclick=()=>choose(key);
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  keyboard=false;
  begin(scene.cell(e),e.pointerId);
  if(drag)canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId)extend(scene.cell(e))};
canvas.onpointerup=e=>{if(drag?.id===e.pointerId)release(scene.cell(e))};
// При отключённой анимации итоговое окно уже под пальцем в момент touchend.
canvas.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId){drag=null;hud()}
};
window.addEventListener('keydown',e=>{
  if(motion&&!state.end&&!e.repeat&&/^(Space|Arrow\w+|Digit[123])$/.test(e.code))finish();
  if(!available()||e.altKey||e.ctrlKey||e.metaKey||drag&&drag.id!=='key')return;
  const dir={ArrowUp:-5,ArrowDown:5,ArrowLeft:-1,ArrowRight:1}[e.code];
  const key=tools[Number(e.key)-1];
  if(!dir&&!key&&e.code!=='Space')return;
  e.preventDefault();keyboard=true;
  if(key){choose(key);return}
  if(dir){
    const i=cursor+dir;
    if(i>=0&&i<state.board.length&&W.distance(cursor,i)===1){
      cursor=i;
      if(drag)extend(i);
      else{
        draw();
        GameUI.prompt(i===W.jet?advice(i):state.board[i]?W.labels[state.board[i]]:'Свободное место')
      }
    }
  }else if(!e.repeat)begin(cursor,'key')
});
window.addEventListener('keyup',e=>{
  if(e.code==='Space'&&drag?.id==='key'&&available())release(cursor)
});
function init(fresh=false){
  dialog.close();
  const p=Club.load();
  state=(!fresh&&Club.resume(p,'wash'))||W.start(p.hero);
  coins=0;paused=false;cursor=0;keyboard=false;tool='sponge';source=-1;drag=null;
  GameUI.sync();
  if(loaded)withSprites(()=>hud())
}
function freeze(){
  drag=null;
  if(motion)finish();
  if(state.end)return false;
  paused=true;draw();return true
}
function resume(){paused=false;hud()}
function restart(){init(true);save()}
$('resume').onclick=restart;
dialog.oncancel=e=>e.preventDefault();
GameUI.mount({id:'wash',dialog,hero:()=>state?.hero??Club.load().hero,traits:()=>Club.perks.wash,
  ready:()=>loaded&&!preparing,freeze,resume,restart,change:restart,progress:()=>!state.end&&(state.turn>0||state.swapped)});
init();
function resize(){if(loaded){scene.resize();draw()}}
new ResizeObserver(resize).observe(canvas);
window.addEventListener('blur',()=>{if(loaded&&!state.end)GameUI.pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&loaded&&!state.end)GameUI.pause()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
GameLoader.run(scene.prepare(state),()=>{loaded=true;scene.resize();GameUI.sync();hud()});
