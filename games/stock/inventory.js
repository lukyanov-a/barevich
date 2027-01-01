'use strict';
const Inventory=(()=>{
  const sliding=typeof module==='undefined'?Sliding:require('./sliding.js');
  // Каждая цифра задаёт вид товара. Ноль оставляет место для сдвига.
  const plans=[
    ['1111','2222','1111','3330'],
    ['1111','2222','3333','4440'],
    ['1122','1122','3344','3340'],
    ['1234','1234','1234','1250'],
    ['1112','4552','4662','4330'],
    ['1223','4143','5657','6670'],
    ['1234','5678','8765','4320']
  ];
  function matches(cells,target){
    return cells.filter((v,i)=>v&&v===target[i]).length
  }
  function start(seed,hero,level=1){
    if(!Number.isInteger(level)||level<1||level>plans.length)level=1;
    const target=Array.from(plans[level-1].join(''),Number);
    const par=4*level;
    let cells=target,matched=15;
    // У каждой раскладки есть обратный путь не длиннее par.
    // Из нескольких вариантов берём тот, где меньше совпадений с образцом.
    const minDisplaced=[3,4,5,7,8,10,12][level-1];
    for(let trial=0;trial<32;trial++){
      let board=target;
      const seen=new Set([board.join('')]);
      for(let step=0;step<par;step++){
        const hole=board.indexOf(0);
        const choices=[hole-4,hole+4,hole-1,hole+1]
          .map(i=>sliding.move(board,i))
          .filter(m=>m?.cost===1&&!seen.has(m.cells.join('')));
        if(!choices.length)break;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        board=choices[Math.floor(seed*choices.length/4294967296)].cells;
        seen.add(board.join(''))
      }
      const count=matches(board,target);
      if(count<matched){cells=board;matched=count}
      if(trial>=3&&15-matched>=minDisplaced)break;
    }
    return {cells,target,level,hero,matched,par,turn:0,score:0,stars:0,end:''}
  }
  function move(s,index){
    if(s.end)return null;
    const change=sliding.move(s.cells,index);
    if(!change)return null;
    const {cells,cost}=change;
    const turn=s.turn+cost,matched=matches(cells,s.target);
    if(matched<15)return {...s,cells,turn,matched};
    const stars=turn<=s.par?3:turn<=s.par*2?2:1;
    const score=100*s.level+200*stars;
    return {...s,cells,turn,matched,stars,score,end:'won'}
  }
  return {levels:plans.length,start,move}
})();
if(typeof module!=='undefined')module.exports=Inventory;
