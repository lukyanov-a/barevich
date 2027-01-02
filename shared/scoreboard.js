'use strict';
// Общая геометрия табло совпадает с дуэлью. Игра передаёт значения из своей модели.
const Scoreboard=(()=>{
  // Одно сердце на жизнь. Тот же рисунок используем для урона на игровом поле.
  const heartUrl=new URL('../assets/heart.svg',document.currentScript.src).href;
  let heart;
  function heartImage(){
    return heart??=Object.assign(new Image(),{src:heartUrl})
  }
  function amount(value){
    const whole=Math.floor(value),fraction=['','¼','½','¾'][value%1*4];
    return whole===0&&fraction?fraction:whole+fraction
  }
  function lives(value,max,guard=false){
    heartImage();
    return {label:'Жизни',value,max,hearts:true,guard,detail:amount(value)+' / '+max}
  }
  function damage(ctx,loss,x,y,size,stroke=0){
    const width=ctx.measureText(loss).width;
    if(stroke)ctx.strokeText(loss,x-size/2,y);
    ctx.fillText(loss,x-size/2,y);
    if(heartImage().naturalWidth)ctx.drawImage(heart,x+width/2-size/2,y-size/2,size,size)
  }
  const symbols={
    receipt:'M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2zM9 9h6M9 14h6',
    goal:'M12 21a9 9 0 1 1 9-9 M12 17a5 5 0 1 1 5-5 M12 12 21 3 M16 8V4l3-3v4h4l-3 3z',
    beer:'M4 7h13v13H4z M17 9h3q2 0 2 2v4q0 2-2 2h-3 M8 10v7m5-7v7 M4 7a2 2 0 0 1 1-4q2-3 5-1 4-2 5 1a2 2 0 0 1 2 4',
    bottle:'M9 2h6m-5 0v5l-3 4v10h10V11l-3-4V2 M7 12h10M7 18h10',
    can:'M6 3h12l-1 2 1 2v11l-1 3H7l-1-3V7l1-2z M7 7h10M7 17h10M10 14l4-4',
    tray:'M2 17h20M4 17a8 8 0 1 1 16 0M12 9V5m-2 0h4M5 20h14',
    dishes:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 17a5 5 0 1 0 0-10 5 5 0 1 0 0 10',
    cup:'M7 3h10v6q0 7-5 7T7 9z M7 5H3q0 7 5 7m9-7h4q0 7-5 7 M12 16v5m-4 0h8'
  };
  function text(el,value){
    const str=String(value);
    if(el.textContent===str)return;
    el.textContent=str;
    if(el.tagName==='OUTPUT')el.toggleAttribute('data-long',str.length>=6);
    if(el.tagName==='EM')el.toggleAttribute('data-long',str.length>=8)
  }
  function meter(el,{value,max,label,segments=max,hearts=false,guard=false}){
    const desc=label+' · '+String(value).replace('.',',')+' / '+max+(guard?' · Щит':'');
    if(el.getAttribute('aria-label')===desc)return;
    el.classList.toggle('lives',hearts);
    el.classList.toggle('guard',!!guard);
    if(el.childElementCount!==segments){
      el.replaceChildren(...Array.from({length:segments},()=>document.createElement('i')))
    }
    const fill=value*segments/max;
    el.setAttribute('aria-label',desc);
    for(let i=0;i<segments;i++){
      const part=Math.max(0,Math.min(1,fill-i)),cell=el.children[i];
      cell.classList.toggle('on',part>0);
      cell.style.setProperty('--fill',100*part+'%')
    }
  }
  function create(portrait){
    const status=document.createElement('div');
    status.className='match-status';
    status.innerHTML='<p class="skill"></p><div id="match" hidden>'+
      '<div class="team" id="hero"><div class="face" aria-hidden="true"></div>'+
      '<div class="team-line"><span></span><em></em></div><div class="bar" role="img"></div></div>'+
      '<div class="score"><output></output><small></small></div>'+
      '<div class="team blue"><div class="face" aria-hidden="true"></div>'+
      '<div class="team-line"><span></span><em></em></div><div class="bar" role="img"></div></div>'+
      '<div id="round" role="status"></div></div>';
    const [skill,match]=status.children,[left,center,right,round]=match.children;
    const face=right.firstChild;
    const playerName=left.querySelector('span'),playerStat=left.querySelector('em');
    const targetName=right.querySelector('span'),targetStat=right.querySelector('em');
    let badge;
    function sync(game){
      const id=game.hero(),name=Club.heroes[id];
      match.hidden=game.ready?.()===false||!!game.home?.();
      skill.hidden=!match.hidden;
      text(skill,game.traits?name+' · '+game.traits()[id]:name);
      text(playerName,name);
      left.firstChild.replaceChildren(portrait(id))
    }
    function prompt(message){
      text(round,message)
    }
    function update({player,score,caption='Очки',target,note}){
      text(center.firstChild,score);
      text(center.lastChild,caption);
      text(playerStat,player.detail??'');
      text(targetName,target.name);
      text(targetStat,target.detail??'');
      meter(left.lastChild,player);
      meter(right.lastChild,target);
      if(note!==undefined)prompt(note);
      const key=target.rival??target.icon;
      if(key!==badge){
        badge=key;
        if(target.rival!=null){
          const image=portrait(key);
          image.classList.toggle('mirror',key!==1);
          face.replaceChildren(image)
        }else{
          face.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[key]+'"/></svg>'
        }
      }
    }
    return {status,sync,update,prompt}
  }
  return {create,lives,amount,damage,get heart(){return heartImage()}}
})();
