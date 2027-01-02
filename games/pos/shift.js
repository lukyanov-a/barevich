'use strict';
// Таймер действует только в смене «Пробивай давай!».
const CashShift=(()=>{
  const sizes=[1,2,2,3,3,4,4,5,5,6];
  const guests=['Виталя','Лена','Динарыч','Герман','Вова','Гостья','Толя','Байкер','Серёжа','Гостья в фиолетовом'];
  const kind={label:'Добряк',seconds:35},regular={label:'Обычный',seconds:25};
  const rush={label:'Торопыга',seconds:15},unsure={label:'Нерешительная',seconds:30,more:true};
  const traits={
    'Виталя':kind,'Лена':unsure,'Динарыч':regular,'Герман':rush,
    'Вова':{...unsure,label:'Нерешительный'},'Гостья':{...regular,label:'Обычная'},
    'Толя':kind,'Байкер':rush,'Серёжа':regular,'Гостья в фиолетовом':unsure
  };
  function create(goods,quick,hero,random=Math.random){
    const categories=Object.keys(goods);
    const pick=list=>list[Math.floor(random()*list.length)];
    function draw(list){return list.splice(Math.floor(random()*list.length),1)[0]}
    // У стойки девять гостей. Первый возвращается за десятым заказом.
    const first=hero==='Виталя'?'Толя':'Виталя';
    const queue=guests.filter(name=>name!==hero&&name!==first);
    const orders=sizes.map((size,index)=>{
      const guest=index&&queue.length?draw(queue):first;
      // Сначала быстрые клавиши, затем основное меню и дальние страницы.
      const groups=categories.slice(0,index<4?4:index<6?6:categories.length);
      const pool=groups.flatMap(group=>goods[group].map(([name])=>name));
      const names=new Set([pick(quick)]);
      if(index===1)names.add(pick(quick.filter(name=>!names.has(name))));
      if(index>=2)names.add(pick(goods['Закуски'].slice(index<4?0:8,index<4?8:24).filter(([name])=>!quick.includes(name)))[0]);
      if(index>=6)names.add(pick(goods[pick(groups.slice(6))])[0]);
      while(names.size<size)names.add(draw(pool));
      const items=Array.from(names,name=>[name,index===0?1:1+Math.floor(random()*(index<5?2:3))]);
      const extra=[3,6,9].includes(index);
      const more=[5,8,9].includes(index)||traits[guest].more;
      // Новая просьба возникает при наборе очередной строки, до оплаты.
      const visible=size-Number(extra);
      const ranks=Array.from({length:visible},(_,i)=>i+1);
      const events=[];
      if(extra)events.push({kind:'add',after:draw(ranks)});
      if(more)events.push({kind:'more',after:draw(ranks),amount:pick([1,2])});
      events.sort((a,b)=>a.after-b.after);
      return {guest,items,extra,events}
    });
    return {orders,index:0,served:0,hearts:3,score:0,streak:0,longest:0,revenue:0,last:0,...fresh()}
  }
  function fresh(){
    return {elapsed:0,mistake:false,added:false,edits:[]}
  }
  function upgrade(s,hero){
    // До таймера все прошедшие гости были обслужены.
    s.index??=s.served;
    s.elapsed??=0;
    s.edits??=s.added?[s.orders[s.index].items.length-1]:[];
    for(const [i,t] of s.orders.entries()){
      t.events??=t.extra?[{kind:'add',after:1}]:[];
      if(t.guest!==hero)continue;
      // В старой смене сохраняем чек, события и исходный лимит времени.
      const available=guests.filter(name=>name!==hero&&name!==s.orders[i-1]?.guest&&name!==s.orders[i+1]?.guest);
      t.seconds??=traits[hero].seconds;
      t.guest=available.find(name=>traits[name].seconds===t.seconds)??available[0]
    }
  }
  function wanted(s){
    const {items,extra}=s.orders[s.index];
    return extra&&!s.added?items.slice(0,-1):items
  }
  function limit(s){
    const t=s.orders[s.index];
    const initial=t.items.length-Number(t.extra);
    return 1000*((t.seconds??traits[t.guest].seconds)+5*(initial+s.edits.length))
  }
  function mood(s){
    return s.mistake?4:Math.min(4,Math.floor(5*s.elapsed/limit(s)))
  }
  function next(s){
    s.index++;
    Object.assign(s,fresh());
    if(!s.hearts)return 'lost';
    return s.index===s.orders.length?'won':'next'
  }
  function advance(s,ms){
    if(!s.hearts||s.index===s.orders.length)return;
    s.elapsed+=ms;
    if(s.elapsed<limit(s))return;
    s.hearts--;s.streak=0;s.last=0;
    return next(s)
  }
  function tips(s){
    return Math.round(50*(4-mood(s))/4)
  }
  function action(s,cart,name){
    const ticket=s.orders[s.index];
    const list=wanted(s);
    const index=list.findIndex(([key])=>key===name);
    if(index<0||cart.get(name)>list[index][1])return;
    const event=ticket.events[s.edits.length];
    if(!event||list.filter(([name])=>cart.has(name)).length<event.after)return;
    if(event.kind==='add')s.added=true;
    else ticket.items[index][1]+=event.amount;
    const row=event.kind==='add'?ticket.items.length-1:index;
    s.edits.push(row);
    return {row,kind:event.kind}
  }
  function pay(s,cart,prices){
    if(!s.hearts||s.index===s.orders.length||!cart.size)return;
    const {items}=s.orders[s.index];
    if(items.length!==cart.size||items.some(([name,n])=>cart.get(name)!==n)){
      s.hearts--;s.streak=0;s.mistake=true;
      return s.hearts?'wrong':'lost'
    }
    s.streak=s.mistake?0:s.streak+1;
    s.longest=Math.max(s.longest,s.streak);
    s.last=100+items.length*20+tips(s)+25*Math.max(0,Math.min(5,s.streak)-1);
    s.score+=s.last;
    s.revenue+=items.reduce((sum,[name,n])=>sum+prices.get(name)*n,0);
    s.served++;
    return next(s)
  }
  return {create,upgrade,limit,advance,wanted,tips,mood,action,pay,guests,traits}
})();
if(typeof module!=='undefined')module.exports=CashShift;
