'use strict';
// Общая панель управления для паузы и итогов.
const GameMenu=(()=>{
function create(game,card,actions){
  const panel=document.createElement('dialog');
  panel.className='game-panel menu';
  panel.id='matchMenu';
  panel.setAttribute('aria-labelledby','pauseHeading');
  panel.innerHTML='<div class="game-info"><small></small><h1 class="pm-heading" id="pauseHeading"></h1></div>'+
    '<div class="pm-tools" role="group" aria-label="Управление игрой"></div>'+
    '<div class="pm-choices"></div>';
  document.body.append(panel);
  const [header,tools,choices]=panel.children;
  header.querySelector('small').textContent=card.name;
  let home;
  function close(){panel.close()}
  function resume(){
    close();
    if(!home)game.resume()
  }
  function button(group,id,text,fn,symbol=id){
    const b=document.createElement('button');
    b.className='pm-'+id;
    b.innerHTML=GameUI.icon(symbol);
    if(group===tools){
      b.setAttribute('aria-label',text);
      b.title=text
    }else b.append(text);
    b.onclick=fn;
    group.append(b);
    return b
  }
  const exit=button(tools,'toCollection','В меню',actions.exit,'home');
  const sound=button(tools,'sound','Звук',()=>{
    if(game.toggleSound)game.toggleSound();
    else Club.setSound(!Club.load().sound);
    syncSound()
  });
  function syncSound(){
    const on=game.sound?.()??Club.load().sound;
    sound.innerHTML=GameUI.icon(on?'sound':'muted');
    sound.title=on?'Выключить звук':'Включить звук';
    sound.setAttribute('aria-pressed',String(on))
  }
  const full=GameUI.fullscreenButton();
  if(full)tools.append(full);
  const help=button(tools,'help','Как играть',actions.help);
  help.setAttribute('aria-haspopup','dialog');
  // Одни и те же кнопки и обработчики в паузе и на экране итогов.
  function placeTools(before=choices){
    if(game.soundOnlyInPause){
      const paused=before===choices;
      tools.replaceChildren(...(paused?[exit,sound,full,help]:[exit,help]).filter(Boolean))
    }
    before.before(tools);
    syncSound()
  }
  // Вернуться из настроек без повторной остановки игры и пересоздания меню.
  function restore(){
    syncSound();
    panel.showModal();
    choices.querySelector('.pm-settings').focus()
  }
  function open(){
    if(game.ready?.()===false||document.querySelector('dialog[open]'))return;
    home=!!game.home?.();
    actions.cancelGesture();
    // Игра сама останавливает движение, завершает жесты и сохраняет партию.
    if(!home&&!game.freeze())return;
    header.querySelector('h1').textContent=home?'Меню':'Пауза';
    placeTools();
    choices.replaceChildren();
    button(choices,'changeHero','Сменить героя',actions.choose);
    if(!home&&game.settings)button(choices,'settings',game.settings.label,actions.settings);
    if(!home&&game.pauseLabel)button(choices,'settings',game.pauseLabel,()=>{
      close();
      game.openSettings(restore)
    });
    const extra=!home&&game.pauseAction?.();
    if(extra)button(choices,extra.id,extra.label,()=>{close();extra.run()},extra.icon).disabled=!!extra.disabled;
    if(!home)button(choices,'restartGame',game.restartLabel||'Заново',actions.restart,game.restartLabel?'swap':'restart');
    const primary=button(choices,'resume',home?'Назад':'Продолжить',resume,home?'back':'resume');
    panel.showModal();
    primary.focus({preventScroll:true});
    GameLoader.panel(panel);
    panel.scrollTop=0
  }
  panel.oncancel=e=>{e.preventDefault();resume()};
  function key(e){
    if(e.altKey||e.ctrlKey||e.metaKey)return false;
    if(!panel.open){
      if(e.key!=='Escape'||document.querySelector('dialog[open]'))return false;
      e.preventDefault();if(!e.repeat)open();
      return true
    }
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)resume()}
    const active=document.activeElement;
    const horizontal=['ArrowLeft','ArrowRight'].includes(e.key);
    if(horizontal&&tools.contains(active)){
      e.preventDefault();
      const items=[...tools.children],step=e.key==='ArrowRight'?1:-1;
      items[(items.indexOf(active)+step+items.length)%items.length].focus()
    }else if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const items=[sound,...choices.querySelectorAll('button:enabled')];
      const index=tools.contains(active)?0:items.indexOf(active);
      items[(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
    }
    return true
  }
  return {open,close,key,placeTools,visible:()=>panel.open}
}
return {create}
})();
