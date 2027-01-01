'use strict';
const Dispatch=((sliding)=>{
  const door=13,goal=10;
  const capacity=hero=>hero===0?60:50;
  function pick(s,n){
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    return Math.floor(s.seed*n/4294967296)
  }
  const visible=hero=>hero===4?5:3;
  function resume(s,hero){
    const queue=s.orders.concat(s.reserve);
    const limit=visible(hero);
    // Если герой сменился перед бесплатным ходом, сохраним право на один сдвиг.
    const remaining=!s.end&&!s.remaining&&hero!==3?1:s.remaining;
    return {...s,hero,remaining,orders:queue.slice(0,limit),reserve:queue.slice(limit)}
  }
  // Каждая позиция очереди резервирует один экземпляр товара на складе.
  function fillOrders(s){
    const goods=s.cells.filter(Boolean);
    s.orders.push(...s.reserve);
    for(const order of s.orders)goods.splice(goods.indexOf(order),1);
    const limit=Math.min(5,goal-s.delivered);
    while(s.orders.length<limit){
      const other=goods.filter(id=>id!==s.orders.at(-1));
      const pool=other.length?other:goods;
      const id=pool[pick(s,pool.length)];
      s.orders.push(id);
      goods.splice(goods.indexOf(id),1)
    }
    s.reserve=s.orders.splice(visible(s.hero))
  }
  function delivery(s){return 1+pick(s,Math.min(5+s.delivered,8))}
  function incoming(s){return delivery({...s})}
  function start(seed,hero=0){
    const cells=Array.from({length:15},(_,i)=>1+i%5);
    const s={seed:seed>>>0,hero,cells,orders:[],reserve:[],score:0,turn:0,spent:0,
      delivered:0,remaining:capacity(hero),end:''};
    for(let i=cells.length-1;i>0;i--){
      const j=pick(s,i+1);
      [cells[i],cells[j]]=[cells[j],cells[i]]
    }
    // Первую выдачу всегда можно выполнить одним нажатием.
    cells.splice(door,0,0);
    s.orders.push(cells[[9,12,14][pick(s,3)]]);
    fillOrders(s);
    return s
  }
  function move(s,index){
    if(s.end)return null;
    const slide=sliding.move(s.cells,index);
    if(!slide)return null;
    const {cells,cost}=slide;
    const turn=s.turn+cost;
    const free=s.hero===3?Math.floor(turn/10)-Math.floor(s.turn/10):0;
    const remaining=s.remaining-cost+free;
    if(remaining<0)return null;
    const next={...s,cells,turn,remaining,spent:s.spent+cost,orders:s.orders.slice()};
    if(cells[door]===s.orders[0]){
      next.orders.shift();
      const arrival=delivery(next);
      next.delivered++;
      const quick=next.spent<=5;
      next.score+=100+(quick?50:0)+(s.hero===2?25:0);
      if(s.hero===6&&next.delivered%3===0)next.score+=100;
      // Прежнее сохранение может содержать запас сверх шкалы. Его можно доиграть.
      const refill=10+(s.hero===1?2:0)+(s.hero===5&&quick?3:0);
      next.remaining+=Math.min(refill,Math.max(0,capacity(s.hero)-remaining));
      next.spent=0;
      // Товар поступает в освободившуюся ячейку. У двери снова пусто.
      cells[index]=arrival;
      cells[door]=0;
      fillOrders(next);
      if(next.delivered===goal)next.end='won'
    }
    if(!next.remaining&&!(s.hero===3&&turn%10===9))next.end='lost';
    return next
  }
  return {start,move,resume,goal,door,incoming,capacity}
})(typeof module!=='undefined'?require('./sliding.js'):Sliding);
if(typeof module!=='undefined')module.exports=Dispatch;
