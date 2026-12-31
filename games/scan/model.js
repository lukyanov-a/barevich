'use strict';

function makeAssortment(pick,saved) {
  function create() {
    const picture = pick(0,1);
    const rally = 2;
    const first = pick(0,1) ? picture : rally;
    const other = first === rally ? picture : rally;
    const available = Array.from({length:20},(_,i)=>i);
    const products = [];
    // В первом заказе игрок знакомится со всеми тремя видами тары.
    for (const [can,bottle] of [[first,other],[other,first]]) {
      for (const [vessel,design] of [[0,can],[2,bottle],[1,can]]) {
        const [style] = available.splice(pick(0,available.length-1),1);
        // Первый заказ показывает верх банки, крышку бутылки и бок этикетки.
        const topQR = products.length < 3 ? vessel !== 1 : vessel === 1;
        products.push({style,design,vessel,topQR});
      }
    }
    return {picture,products};
  }
  const {picture,products}=saved || create();
  let queue=saved ? saved.queue.map(i=>products[i]) : products.slice();
  let previous=saved && products[saved.previous];
  function next() {
    if (!queue.length) {
      queue = products.slice();
      for (let i=queue.length-1;i>0;i--) {
        const j = pick(0,i);
        [queue[i],queue[j]] = [queue[j],queue[i]];
      }
      if (queue[0] === previous) [queue[0],queue[1]] = [queue[1],queue[0]];
    }
    previous = queue.shift();
    return previous;
  }
  function snapshot() {
    return {picture,products,queue:queue.map(p=>products.indexOf(p)),previous:products.indexOf(previous)};
  }
  return {products,next,picture,snapshot};
}

const Scan = {
  makeAssortment,
  guests(hero) {
    return ['Вова','Лена','Динарыч','Серёжа','Виталя'].filter(name=>name!==hero).slice(0,4);
  },
  price(misses) { return Math.max(40,100-20*misses); },
  bonus(size) { return size===3 ? 60 : size===2 ? 25 : 0; },
  patience(order,pick) { return pick(order===0?5:3,7); },
  tempo(served) { return 1+.03*Math.min(served,6); },
  graceMs:50,
  // До предупреждения возвращаем −1, затем число потраченных за ожидание попыток.
  waiting(seconds) { return Math.max(-1,Math.floor((seconds+1e-8-6)/3)); },
  frameScale(aspect,top,bottleScale) {
    const wide=Math.max(0,Math.min(1,(aspect-4/3)/(16/9-4/3)));
    // На низких экранах табло уменьшает бутылку. Сохраняем запас вокруг кода.
    const compact=Math.max(0,.60-bottleScale);
    return 1+wide*(top ? .025 : .05)+compact*(top ? 1 : 2);
  },
  won(served) { return served>=3; }
};
if(typeof module!=='undefined')module.exports=Scan;
