'use strict';
const Wash=(()=>{
  const cols=5,rows=4,jet=12,limit=8;
  const labels={glass:'Стакан',kiss:'Помада',mug:'Кружка',wine:'Тонкий бокал',foam:'Сухая пена',wet:'Размокшая пена',rinse:'Гейзер'};
  const x=i=>i%cols,y=i=>Math.floor(i/cols);
  const cell=i=>Number.isInteger(i)&&i>=0&&i<rows*cols;
  const distance=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
  const neighbors=(i,p)=>i!==jet&&(p===3?Math.max(Math.abs(x(i)-x(jet)),Math.abs(y(i)-y(jet)))===1:
    p===2&&distance(i,jet)===1);
  // Счётчик привязан к номеру подноса. В старых сохранениях его ещё нет.
  const interval=n=>n===10?3:n>=7?2:1;
  const remaining=s=>s.trays.length?(s.left??interval(s.trays.length)):0;
  const finalRinse=s=>!s.trays.length&&!s.end&&s.board.every(v=>!v||v==='mug'||v==='foam');
  function shortage(s){
    if(remaining(s)!==1)return 0;
    const free=s.board.length-1-s.board.filter(Boolean).length;
    return Math.max(0,s.trays[0].length-free)
  }
  function start(hero,random=Math.random){
    const board=[
      'mug',null,'glass','glass','kiss',
      'wine','glass','foam','glass',null,
      null,'glass',null,'glass','mug',
      null,'glass','glass','glass','wine'
    ];
    // Состав каждой партии известен заранее. После загрузки подносы остаются теми же.
    const trays=['ggk','wgg','gmf','kgg','gwf','gmg','kwg','gfg','gmk','gwg']
      .map(row=>Array.from(row,k=>({g:'glass',m:'mug',w:'wine',k:'kiss',f:'foam'})[k]));
    for(let i=trays.length-1;i>1;i--){
      const j=1+Math.floor(random()*i);
      [trays[i],trays[j]]=[trays[j],trays[i]]
    }
    return {hero,board,trays,left:interval(trays.length),delayUsed:false,pressure:3,
      score:0,turn:0,washed:0,broken:0,swapped:false,end:null}
  }
  function swap(s,a,b){
    if(s.end||s.swapped||!cell(a)||!cell(b)||a===jet||b===jet||!s.board[a]||s.board[a]===s.board[b])return false;
    [s.board[a],s.board[b]]=[s.board[b],s.board[a]];
    s.swapped=true;
    return true
  }
  // Луч вправо пересекает только вертикальные звенья замкнутой цепочки.
  function inside(i,path){
    let odd=false;
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j];
      if((y(a)>y(i))!==(y(b)>y(i))&&x(a)>x(i))odd=!odd
    }
    return odd
  }
  function preview(s,tool,path){
    if(s.end||!path.length||!path.every(cell))return null;
    const a=path[0],jetOn=tool==='jet',pump=tool==='pump';
    const hits=new Set(path),loop=!jetOn&&!pump&&path.length>=5&&path.at(-1)===a;
    if(pump){
      if(a!==jet||path.length!==1||s.pressure===3)return null
    }else if(jetOn){
      if(!s.pressure||!s.board[a]||path.length!==1)return null;
      if(['kiss','wet'].includes(s.board[a])||s.board[a]==='mug'&&s.pressure<3)return null;
      s.board.forEach((v,i)=>{if(v&&neighbors(i,s.pressure))hits.add(i)})
    }else{
      if(tool!=='sponge'||!s.board[a]||hits.size>limit||path.length!==hits.size+Number(loop)||
        path.some((v,i)=>i&&distance(v,path[i-1])!==1))return null;
      if(loop)s.board.forEach((v,i)=>{if(v&&inside(i,path))hits.add(i)})
    }
    const clean=[],breaks=[],soak=[],rub=[];
    for(const i of hits){
      const v=s.board[i];
      if(!v)continue;
      if(v==='wine'&&jetOn&&s.pressure===3)breaks.push(i);
      else if(v==='mug'){if(jetOn&&s.pressure===3)clean.push(i)}
      else if(v==='foam'){if(jetOn)soak.push(i)}
      else if(v==='kiss'){if(!jetOn)(loop?clean:rub).push(i)}
      else if(v!=='wet'||!jetOn)clean.push(i)
    }
    if(!pump&&!clean.length&&!breaks.length&&!soak.length&&!rub.length)return null;
    const count=clean.length;
    const gain=Math.max(-s.score,count*50+count*(count-1)*5+(loop?100:0)-breaks.length*100);
    const missing=Math.max(0,shortage(s)-clean.length-breaks.length);
    return {tool,path,loop,clean,breaks,soak,rub,hits:[...hits],power:s.pressure,gain,missing}
  }
  function play(s,tool,path,random=Math.random){
    const event=preview(s,tool,path);
    if(!event)return null;
    const {clean,breaks,soak,rub}=event;
    for(const i of [...clean,...breaks])s.board[i]=null;
    for(const i of [...soak,...rub])s.board[i]='wet';
    s.washed+=clean.length;s.broken+=breaks.length;
    s.score+=event.gain;
    s.pressure=tool==='jet'?0:Math.min(3,s.pressure+1);
    s.swapped=false;s.turn++;
    if(s.broken>=3){s.end='lost';return event}
    if(event.missing){
      if(s.delayUsed)s.end='lost';
      else{s.delayUsed=true;s.left=1}
      return event
    }
    if(s.trays.length){
      s.left=remaining(s)-1;
      if(s.left&&s.board.some(Boolean))return event;
      const free=s.board.flatMap((v,i)=>!v&&i!==jet?[i]:[]);
      for(const v of s.trays.shift()){
        const [i]=free.splice(Math.floor(random()*free.length),1);
        s.board[i]=v
      }
      s.left=s.trays.length?interval(s.trays.length):0
    }
    if(!s.board.some(Boolean))s.end='won';
    // В конце смены не требуем пустых ходов, если губке нечего мыть.
    else if(finalRinse(s))s.pressure=3;
    return event
  }
  return {start,swap,preview,play,remaining,shortage,finalRinse,cols,rows,jet,limit,labels,x,y,distance,neighbors}
})();
if(typeof module!=='undefined')module.exports=Wash;
