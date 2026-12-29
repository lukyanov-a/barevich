'use strict';
// Крупная копия управления под широким полем в портретной ориентации.
(()=>{
  const get=id=>document.getElementById(id);
  const maze=!!get('bar');
  const top=document.createElement('aside'),bottom=document.createElement('aside');
  top.id='compact';bottom.id='pad';
  top.innerHTML='<b></b>';
  document.body.append(top,bottom);
  const watch=(source,task)=>{
    new MutationObserver(task).observe(source,{childList:true,subtree:true,attributes:true,characterData:true});
    task()
  };
  function pad(){
    bottom.className=maze?'mazePad':'tapPad';
    function add(label,play){
      const b=document.createElement('button');b.textContent=label;b.onclick=play;bottom.append(b);
      return b
    }
    const copy=(title,id)=>add(title,()=>get(id).click());
    if(maze){
      for(const [key,dir] of [['←',-1],['↑',-15],['↓',15],['→',1]])add(key,()=>manual(dir));
      copy('Выпить','beer');copy('Спринт','run');copy('Ждать','wait')
    }else{
      const keys=[...get('zones').children];
      for(const [i,name] of ['↖ Верхний','Верхний ↗','↙ Нижний','Нижний ↘'].entries()){
        add(name,()=>keys[i].click())
      }
    }
  }
  pad();
  watch(maze?get('status'):get('round'),()=>{
    top.querySelector('b').textContent=maze?get('status').textContent:get('round').textContent
  });
})();
