'use strict';
let request=[];
const colors=['gold','green','blue','pink','purple','gray'];
const icons=[
  'M4 5h12v16H4z M16 8h3q2 0 2 2v5q0 2-2 2h-3 M8 10v7m4-7v7 M4 5q0-4 4-2 3-4 6 0 3-1 2 2',
  'M2 12h20l-4 8H6z M5 12V8l5-3 3 4 5-6 3 3-2 6 M10 12l3-3',
  'M5 8h14l-2 13H7z M12 11l3-9h5 M4 8h16',
  'M3 9a9 6 0 0 1 18 0H3z M2 13h20 M3 17h18l-2 4H5z',
  'M3 8h14v5a7 6 0 0 1-14 0z M17 9h2a3 3 0 0 1 0 6h-2 M3 22h16 M7 2l1 3m4-3 1 3',
  'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 5l9 5'
];
const $=id=>document.getElementById(id);
let group='',page=0,homePage=0,selected=null;
const order=new Map();
const itemCount=items=>Array.from(items,([,n])=>n).reduce((a,b)=>a+b,0);
const sum=()=>Array.from(order,([name,n])=>n*prices.get(name)).reduce((a,b)=>a+b,0);
function button(name,css,action){
  const key=document.createElement('button');
  key.className=css;
  key.textContent=name;
  key.onclick=action;
  return key
}
function showRequest(items){
  request=items;
  $('request').replaceChildren(...request.map(([name,n])=>{
    const row=document.createElement('li');
    const label=document.createElement('span'),count=document.createElement('b');
    label.textContent=name;count.textContent='×'+n;
    row.append(label,count);
    return row
  }))
}
function catalog(){
  const home=!group,items=home?Object.keys(goods):goods[group],size=home?6:8;
  const pages=Math.ceil(items.length/size);
  $('title').textContent=group||'Главное меню';
  $('catalogBack').hidden=$('root').hidden=home;
  $('prev').disabled=!page;$('next').disabled=page===pages-1;
  $('counter').textContent=(page+1)+' / '+pages;
  const keys=$('keys');
  keys.className=home?'categories':'';
  keys.replaceChildren();
  items.slice(page*size,(page+1)*size).forEach((item,i)=>{
    if(home){
      const key=button(item,'group '+colors[i],()=>{
        homePage=page;group=item;page=0;catalog()
      });
      if(page===0)key.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>');
      keys.append(key)
    }else keys.append(product(item[0],colors[i<4?2:0]))
  });
  if(home)for(const name of quick)keys.append(product(name,'quick gray'))
}
function product(name,css){
  const key=button(name,css,()=>{
    if(order.get(name)===99)return;
    order.set(name,(order.get(name)||0)+1);
    selected=name;refresh();step(name)
  });
  const price=document.createElement('span');
  price.textContent=prices.get(name)+' ₽';
  key.append(price);key.dataset.product=name;
  markProduct(key);
  return key
}
function markProduct(key){
  const name=key.dataset.product,n=order.get(name);
  if(n)key.lastChild.dataset.count=n;
  else delete key.lastChild.dataset.count;
  key.setAttribute('aria-pressed',String(name===selected))
}
function refresh(){
  const units=itemCount(order);
  $('units').textContent=units;
  $('pay').disabled=!units||blocked;
  $('total').textContent=sum()+' ₽';
  $('receipt').setAttribute('aria-label','Открыть чек. Товаров: '+units+'. Сумма: '+$('total').textContent);
  for(const key of $('keys').querySelectorAll('[data-product]'))markProduct(key);
  if(!$('drawer').inert)renderReceipt()
}
function renderReceipt(){
  $('subtotal').textContent=$('total').textContent;
  $('positions').textContent=order.size?order.size+' поз.':'';
  const list=$('lines'),scroll=list.scrollTop;
  list.replaceChildren();
  for(const [name,n] of order){
    const row=button('','line',event=>{
      selected=name;refresh();
      if(!event.detail)list.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    });
    const label=document.createElement('b'),count=document.createElement('span'),price=document.createElement('span');
    label.textContent=name;count.textContent='×'+n;price.textContent=prices.get(name)*n+' ₽';
    row.append(label,count,price);
    row.setAttribute('aria-pressed',String(name===selected));
    list.append(row)
  }
  list.scrollTop=scroll;
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  const amount=order.get(selected)||0;
  $('quantity').textContent=amount||'–';
  $('minus').disabled=amount<2;$('plus').disabled=!amount||amount===99;
  $('remove').disabled=!amount;
}
function toggleReceipt(open){
  $('receipt').setAttribute('aria-expanded',String(open));
  $('drawer').classList.add('animated');
  $('drawer').inert=!open;
  $('catalog').inert=open;
  if(open)renderReceipt();
  $(open?'close':'receipt').focus({preventScroll:true})
}
$('receipt').onclick=()=>toggleReceipt(true);
$('close').onclick=()=>toggleReceipt(false);
$('drawer').onclick=e=>{if(e.target===$('drawer'))toggleReceipt(false)};

// Смахивание не должно нажать кнопку, с которой начался жест.
const screenBox=$('screen');
let swipe=null,swiped=false;
screenBox.addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return;
  swiped=false;
  const open=!$('drawer').inert;
  const edge=screenBox.getBoundingClientRect().right-e.clientX;
  if(e.pointerType==='touch'&&(open||edge<=44||e.target.closest('#receipt'))){
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY,open}
  }
});
matchMedia('(orientation: portrait)').addEventListener('change',()=>{swipe=null});
screenBox.addEventListener('pointercancel',()=>{swipe=null});
screenBox.addEventListener('pointerup',e=>{
  if(swipe?.id!==e.pointerId)return;
  const {x,y,open}=swipe;
  swipe=null;
  const distance=(e.clientX-x)*(open?1:-1);
  if(distance>=48&&distance>Math.abs(e.clientY-y)*1.5){
    swiped=true;toggleReceipt(!open)
  }
});
screenBox.addEventListener('click',e=>{
  if(swiped&&e.detail){e.stopPropagation();swiped=false}
},true);
function home(index){group='';page=index;catalog()}
$('prev').onclick=()=>{page--;catalog()};
$('next').onclick=()=>{page++;catalog()};
$('catalogBack').onclick=()=>{home(homePage)};
$('root').onclick=()=>{home(0)};
$('minus').onclick=()=>{order.set(selected,order.get(selected)-1);refresh();step()};
$('plus').onclick=()=>{order.set(selected,order.get(selected)+1);refresh();step(selected)};
$('remove').onclick=()=>{
  order.delete(selected);
  selected=Array.from(order.keys()).at(-1);refresh();step()
};
// Закрываем чек до общей обработки Esc в меню паузы.
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('drawer').inert&&!document.querySelector('dialog[open]')&&
     !document.fullscreenElement&&!document.webkitFullscreenElement){
    e.preventDefault();e.stopImmediatePropagation();
    toggleReceipt(false)
  }
},true);
