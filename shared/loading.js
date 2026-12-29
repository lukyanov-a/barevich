'use strict';
// Подключаем до разметки игры. Отсчёт и движение начинаются после загрузки.
const GameLoader=(()=>{
  const screen=document.createElement('div');
  screen.id='gameLoader';
  screen.setAttribute('role','status');
  screen.textContent='Загрузка…';
  document.body.append(screen);
  const minimum=new Promise(resolve=>setTimeout(resolve,350));
  function block(e){
    if(screen.hidden)return;
    e.stopImmediatePropagation();
    if(!screen.classList.contains('failed'))e.preventDefault()
  }
  window.addEventListener('keydown',block,true);
  function failed(error){
    console.error(error);
    screen.classList.add('failed');
    screen.textContent='Не удалось загрузить игру';
    const retry=document.createElement('button'),back=document.createElement('a');
    retry.textContent='Повторить';
    retry.onclick=()=>location.reload();
    back.href='../../index.html';
    back.textContent='В меню';
    screen.append(retry,back);
    retry.focus()
  }
  async function run(assets,begin){
    try{
      const [data]=await Promise.all([assets,minimum,GameUI.surpriseReady]);
      await new Promise(resolve=>requestAnimationFrame(resolve));
      begin(data);
      screen.hidden=true;
      window.removeEventListener('keydown',block,true)
    }catch(error){failed(error)}
  }
  return {run}
})();
