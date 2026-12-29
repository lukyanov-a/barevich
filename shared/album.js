'use strict';
// Независимые ключи позволяют одновременно играть в разных вкладках.
const Album=(()=>{
  const awards=[
    ['maze','Тайник','Найди подставку в лабиринте и доставь заказ.','За этим столом до сих пор ждут сдачу.','◆','#1a7174'],
    ['shift','Чистая смена','Закрой три волны «Ночной смены» с пятью жизнями.','Баревич дважды пересчитал посуду. Всё на месте!','✦','#a23820'],
    ['taps','Тридцать','Подай 30 бутылок подряд без опозданий в «Четырёх кранах».','Эту партию разлили без единого звона стекла.','30','#69388a'],
    ['critic','Выбор критика','Налей критику точно по метке в последнем заказе.','Даже под лупой придраться не к чему.','★','#26542e'],
    ['hoppd','Знаток','Отметь в Hoppd все пять сортов за хорошие подачи.','Пять сортов, одна стойка и ни одной пустой страницы.','H','#894617']
  ];
  const memory=new Set();
  let persistent=true;
  const key=id=>globalThis.Club?.key('barevich.album.1.'+id)??'barevich.album.1.'+id;
  function has(id){
    if(memory.has(id))return true;
    if(typeof window==='undefined')return false;
    try{return localStorage.getItem(key(id))==='1'}catch{persistent=false;return false}
  }
  function mark(id){
    if(has(id))return false;
    memory.add(id);
    if(typeof window==='undefined')return true;
    try{localStorage.setItem(key(id),'1')}catch{persistent=false}
    return true;
  }
  function award(id){
    const card=awards.find(a=>a[0]===id);
    return card&&mark(id)?'Бирдекель «'+card[1]+'»':'';
  }
  function checkin(beer){
    const fresh=mark('beer'+beer);
    if(fresh&&globalThis.Club){
      const p=Club.load();
      if(!(beer in p.book)){Club.stamp(p,beer);Club.save(p)}
    }
    const reward=[0,1,2,3,4].every(n=>has('beer'+n))?award('hoppd'):'';
    return reward||(fresh?'Новый сорт в Hoppd':'');
  }
  function complete(){return awards.every(([id])=>has(id))}
  return {awards,has,award,checkin,complete,get persistent(){return persistent}};
})();
if(typeof module!=='undefined')module.exports=Album;
if(typeof document!=='undefined'&&document.getElementById('home')){
  globalThis.BarevichAlbum=Album;
  const homeScreen=document.getElementById('home');
  const topBar=homeScreen.querySelector('.top');
  if(topBar){
    const link=document.createElement('a');
    link.href='../Идеальный-налив/Баревич.html#album';
    link.textContent='Альбом';
    link.style.cssText='color:#ffdc91;background:#21100de8;border:2px solid #995a31;border-radius:12px;text-decoration:none;font-weight:bold;font-size:3.5cqw;padding:2cqw 3cqw';
    topBar.querySelector('.sound').before(link);
  }
}
