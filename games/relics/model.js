'use strict';
const Relics=(()=>{
  // В клетке храним ступень артефакта. Пустая клетка — ноль.
  const goal=11;
  const opening=[6,5,4,0, 4,3,2,0, 5,4,1,1, 3,2,0,0];
  const directions=['left','up','right','down'];
  function spawn(s){
    function random(n){
      s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
      return Math.floor(s.seed*n/4294967296)
    }
    const empty=s.cells.map((v,i)=>v?-1:i).filter(i=>i>=0);
    const index=empty[random(empty.length)];
    s.cells[index]=random(10)===0?2:1;
    return index
  }
  function start(seed,first=false){
    const s={cells:first?opening.slice():Array(16).fill(0),seed:seed>>>0,score:0,turn:0,end:''};
    if(!first){spawn(s);spawn(s)}
    return s
  }
  function status(cells){
    if(cells.includes(goal))return 'won';
    if(cells.some((v,i)=>!v||v===cells[i+4]||(i%4!==3&&v===cells[i+1])))return '';
    return 'lost'
  }
  function slide(cells,direction){
    if(!directions.includes(direction))return null;
    const vertical=direction==='up'||direction==='down';
    const reverse=direction==='right'||direction==='down';
    const next=Array(16).fill(0),moves=[],merges=[];
    let points=0;
    for(let line=0;line<4;line++){
      const index=k=>{
        const offset=reverse?3-k:k;
        return vertical?4*offset+line:4*line+offset
      };
      const row=[0,1,2,3].map(index).filter(i=>cells[i]);
      // Читаем только исходную строку. Результат слияния в ней уже не участвует.
      for(let i=0,k=0;i<row.length;i++,k++){
        const to=index(k),from=row[i];
        next[to]=cells[from];moves.push({from,to});
        if(cells[from]===cells[row[i+1]]){
          moves.push({from:row[++i],to});
          merges.push(to);
          next[to]++;
          points+=2**next[to]
        }
      }
    }
    if(!moves.some(m=>m.from!==m.to))return null;
    return {next,moves,merges,points}
  }
  function step(s,direction){
    if(s.end)return null;
    const change=slide(s.cells,direction);
    if(!change)return null;
    const state={cells:change.next,seed:s.seed,turn:s.turn+1,score:s.score+change.points};
    const added=state.cells.includes(goal)?-1:spawn(state);
    state.end=status(state.cells);
    return {state,added,moves:change.moves,merges:change.merges}
  }
  return {start,status,step,slide,goal,directions}
})();
if(typeof module!=='undefined')module.exports=Relics;
