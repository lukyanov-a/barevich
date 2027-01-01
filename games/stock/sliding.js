'use strict';
const Sliding=(()=>{
  // Сосед или целый отрезок ряда сдвигается на одну клетку к пустой.
  function move(cells,index){
    if(!Number.isInteger(index)||index<0||index>=16||!cells[index])return null;
    const gap=cells.indexOf(0);
    if(gap<0)return null;
    const step=Math.sign(index-gap);
    let stride;
    if(Math.floor(index/4)===Math.floor(gap/4))stride=step;
    else if(index%4===gap%4)stride=4*step;
    else return null;
    const next=cells.slice();
    for(let i=gap;i!==index;i+=stride)next[i]=cells[i+stride];
    next[index]=0;
    return {cells:next,cost:(index-gap)/stride}
  }
  return {move}
})();
if(typeof module!=='undefined')module.exports=Sliding;
