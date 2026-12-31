'use strict';
const by=id=>document.getElementById(id);
const scene=by('scene'),dialog=document.querySelector('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const names=['пусто',...Catalog.find(card=>card.id==='relics').artifacts];
const seed=()=>Math.floor(Math.random()*4294967296);
const profile=Club.load();
const saved=profile.relics;
let state=saved?.state??Relics.start(seed(),true),previous=saved?.previous??null;
let heroId=profile.hero;
let enabled=false,mode='',pointer=null,frame=0,audio,sound=profile.sound;
function toggleSound(){
  sound=!sound;Club.setSound(sound);effect(450)
}
function effect(freq){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  o.type='triangle';o.frequency.setValueAtTime(freq,t);
  o.frequency.exponentialRampToValueAtTime(freq*.45,t+.09);
  v.gain.setValueAtTime(.09,t);v.gain.exponentialRampToValueAtTime(.0001,t+.14);
  o.connect(v);v.connect(audio.destination);o.start();o.stop(t+.15)
}
function describe(){
  const free=state.cells.filter(n=>!n).length,tier=Math.max(...state.cells);
  GameUI.score({
    player:{label:'Свободные клетки',detail:free+' / 16',value:free,max:16,segments:8},score:state.score,
    target:{name:'Ступень',detail:tier+' / '+Relics.goal,icon:'cup',label:'Ступень',value:tier,max:Relics.goal}
  });
  const rows=[];
  for(let i=0;i<16;i+=4)rows.push(state.cells.slice(i,i+4).map(n=>names[n]).join(', '));
  scene.setAttribute('aria-label',rows.join('. '));
  by('announcement').textContent=rows.join('. ')
}
function save(finished=false){
  const p=Club.load();
  p.relics={state,previous,hero:heroId};
  if(finished){
    const win=state.end==='won';
    const coins=Club.settle(p,'relics',win,state.score,heroId);
    p.last={id:'relics',win,coins,score:state.score};
    Club.visit(p)
  }
  Club.save(p);
  describe()
}
function overlay(next){
  cancelAnimationFrame(frame);Art.frame(state);
  mode=next;pointer=null;
  if(!mode){dialog.close();return}
  const heading=({lost:'Ходы закончились',won:'Золотая кружка собрана',pause:'Пауза'})[mode];
  dialog.setAttribute('aria-label',heading);
  dialog.querySelector('h2').textContent=heading;
  by('totals').hidden=!state.end;
  if(state.end)by('totals').innerHTML=GameUI.result({score:state.score,record:Club.load().best.relics??0,
    stats:[['Ходы',state.turn],['Ступень',Math.max(...state.cells)+' / '+Relics.goal]]});
  Art.guide(mode,state,by('guide'));
  GameUI.actions(by('choices'),[state.end?['Ещё раз',restart,'restart']:['Продолжить',resume,'resume']],state.end?'result':'pause');
  if(!dialog.open)dialog.showModal();
  by('choices').firstChild.focus()
}
function puzzleTalk(step){
  const hero=Club.heroes[heroId];
  const tier=Math.max(0,...step.merges.map(i=>state.cells[i]));
  if(tier===10)GameUI.say([hero,'Я хотел кружку. Зачем мне завод?'],['Баревич','Осталось построить второй.']);
  else if(step.merges.length>=2){
    const line=['Я просто скатерть потянул.','Считай по парам. Как носки.','Свадьба! И ещё одна!','Я думал, у меня двоится.'][heroId%4];
    GameUI.say([hero,line,'Оптом дешевле!','Случайно. Но повторю за деньги.']);
  }else if(state.cells.filter(v=>!v).length===1)GameUI.aside(['Баревич','Один столик остался. Бронь на пробку.']);
  else if(tier===6)GameUI.aside([hero,'Из двух кружек бочка?'],['Баревич','Пена.']);
  else if(tier===3)GameUI.aside([hero,'Открывалка есть. Осталось найти смысл.','Есть чем открыть! Теперь бы что.']);
}
function move(direction){
  if(!enabled||mode||state.end)return;
  const step=Relics.step(state,direction);
  if(!step){effect(90);return}
  const old=state.cells;
  previous=step.state.end?null:state;state=step.state;
  save(!!state.end);
  if(!state.end)puzzleTalk(step);
  if(step.merges.length>=2)GameUI.surprise();
  effect(step.merges.length?790:230);
  cancelAnimationFrame(frame);
  const start=performance.now();
  let settled=false;
  function paint(now){
    const dt=Math.max(0,now-start);
    if(!reduced.matches&&dt<360)Art.frame(state,{...step,old},dt);
    else if(!settled){Art.frame(state);settled=true}
    if(dt<(state.end?700:reduced.matches?0:360))frame=requestAnimationFrame(paint);
    else if(state.end)overlay(state.end)
  }
  paint(start)
}
function undo(){
  if(!enabled||!previous||state.end||mode)return;
  cancelAnimationFrame(frame);
  state=previous;previous=null;save();Art.frame(state);effect(340);
  GameUI.say([Club.heroes[heroId],'Сотрите это с камер.','Вчера бы такую кнопку.','А с тостом так можно?'])
}
function pause(){if(enabled&&!state.end)overlay('pause')}
function resume(){overlay('')}
function restart(){
  heroId=Club.load().hero;
  state=Relics.start(seed());previous=null;save();resume();GameUI.sync();effect(500)
}
GameUI.mount({
  toggleSound,soundOnlyInPause:true,
  id:'relics',dialog,ready:()=>enabled,
  pauseAction:()=>({id:'undo',label:'Отменить ход',disabled:!previous,run(){resume();undo()}}),
  ruleIcon(row,key){
    if(key!=='chain')return;
    const diagram=by('guide').cloneNode();
    diagram.removeAttribute('id');
    Art.guide('pause',state,diagram);
    row.classList.add('relic-chain');row.append(diagram)
  },
  hero:()=>heroId,traits:()=>Club.perks.relics,progress:()=>!state.end&&!!state.turn,
  pause,freeze:()=>{pause();return dialog.open},resume,restart,change:restart
});
dialog.oncancel=e=>{e.preventDefault();if(!state.end)overlay('')};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
document.addEventListener('keydown',e=>{
  if(!enabled||mode||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  if(keys[e.code]){e.preventDefault();move(keys[e.code])}
  else if(e.code==='Escape'&&!state.end){e.preventDefault();overlay('pause')}
  else if(e.code==='KeyZ')undo()
});
const field=document.querySelector('main');
field.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||mode||!enabled||state.end)return;
  if(e.target!==scene&&e.target!==field)return;
  field.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
};
field.onpointercancel=e=>{if(pointer?.id===e.pointerId)pointer=null};
field.onpointerup=e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y;pointer=null;
  if(Math.max(Math.abs(x),Math.abs(y))<18)return;
  move(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up')
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
GameLoader.run(Art.ready,()=>{
  enabled=true;GameUI.sync();describe();Art.frame(state);
  if(state.end)overlay(state.end)
});
