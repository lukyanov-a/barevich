'use strict';
// Один шаг симуляции равен 10 см при пустой шкале. Дистанции храним в сантиметрах.
const Run=(()=>{
  // Лена подбирает соседние банки, Герман получает щит, Толя — запасную жизнь.
  const style=(typeof module==='undefined'?Club:require('../../shared/club.js')).coaster.style;
  const traits=(typeof module==='undefined'?Club:require('../../shared/club.js')).perks.junk;
  const maxHp=hero=>style[hero]===0?4:3;
  const jump=84,slide=78;
  const blocks={keg:'кег',gopnik:'Гопника',squat:'Гопника',stink:'Вонючку',lying:'Вонючку'};
  const attackByNPC={gopnik:'seeds',squat:'seeds',stink:'odor',lying:'odor'};
  const attacks={
    seeds:{name:'Гопник',damage:.25,message:'Гопник плюнул семечками · −¼ жизни'},
    odor:{name:'Вонючка',damage:.5,message:'Запах Вонючки · −½ жизни'}
  };
  const variants=['keg',...Object.keys(attackByNPC)];
  const clear=v=>['','can','meat','bottle','Кружка','Мясо','Пиво'].includes(v);
  // Отдельная последовательность не меняет расстояния и состав груза.
  function blockPicker(seed){
    const dice={seed:seed^0x9e3779b9};
    return (cells,allowAttack=true)=>{
      const side=cells[0]==='keg'?0:2,far=2-side;
      // Атака занимает середину. Предмет из неё можно перенести на пустой край.
      const middleFree=!cells[1]||cells[1]==='keg'||!cells[far]&&clear(cells[1]);
      if(allowAttack&&cells[side]==='keg'&&clear(cells[far])&&middleFree){
        const npc=variants[random(dice,variants.length)];
        if(attackByNPC[npc]){
          const row=['',attackByNPC[npc],''];
          row[side]=npc;
          row[far]=cells[1]==='keg'?cells[far]:cells[far]||cells[1];
          return row
        }
      }
      return cells
    }
  }
  function random(s,n){
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    return Math.floor(s.seed*n/4294967296)
  }
  function road(s){
    const rows=[],block=blockPicker(s.seed);
    let z=s.z;
    function put(gap,cells){
      rows.push({at:z+=gap*100,cells:block(cells)})
    }
    if(!s.round){
      put(16,['','can','']);
      put(17,['bar','bar','bar']);
      put(17,['pipe','pipe','pipe']);
      put(16,['can','keg','bottle']);
      put(15,['','meat','keg']);
    }
    const count=26+Math.min(s.round,3)*2;
    let lane=random(s,3);
    for(let i=0;i<count;i++){
      const gap=Math.max(11,15-Math.floor(i/8)-s.round)+random(s,3);
      lane=(lane+1+random(s,2))%3;
      const side=(lane+1+random(s,2))%3,other=3-lane-side;
      const cells=['','',''];
      const phase=i%8;
      if(phase===1||phase===5){
        cells[lane]='can';cells[side]='keg';
        if(s.round||i>7)cells[other]=random(s,2)?'bar':'pipe';
      }else if(phase===3||phase===7){
        cells.fill(phase===3?'bar':'pipe');
        if(s.round||i>=8)cells[lane]='keg';
      }else if(phase===0){
        cells[lane]='meat';cells[side]='bottle';cells[other]='keg';
      }else if(phase===6){
        cells[lane]='bar';cells[side]='pipe';cells[other]='keg'
      }else{
        cells.fill('keg');cells[lane]=random(s,2)?'bottle':'';
      }
      put(gap,cells)
    }
    put(32,['truck','truck','truck']);
    s.rows=rows;s.index=0;s.finish=z;s.cans=0;s.pint=false;s.origin=s.z;
  }
  function create(seed,hero=0,passed=0){
    const s={seed,hero,assist:Math.min(1,.3+passed*.1),hp:maxHp(hero),guard:style[hero]===1,
      lane:1,x:1,z:0,round:0,hop:0,urge:0,charge:0,dash:0,score:0,chain:0,stun:0,
      jump:0,slide:0,mode:'ready',note:'',flash:0,step:0};
    road(s);return s
  }
  const pace=s=>10+s.urge/10;
  const near=s=>s.rows[s.index];
  const distance=s=>near(s).at-s.z;
  const truck=s=>near(s).cells[0]==='truck';
  const prompt=s=>truck(s)&&distance(s)<=2200;
  const position=s=>Math.round(s.x);
  const height=s=>4*(s.jump/jump)*(1-s.jump/jump);
  function note(s,text,kind='good'){
    s.note=text;s.kind=kind;s.flash=60;
  }
  function earn(s,n){s.score+=Math.round(n*(style[s.hero]===2?1.25:1))}
  function action(s,a){
    if(s.mode!=='run'||s.stun)return;
    if(a==='left'||a==='right')s.lane=Math.max(0,Math.min(2,s.lane+(a==='left'?-1:1)));
    if(a==='jump'&&!s.jump&&s.slide<=slide/2){s.slide=0;s.jump=jump}
    if(a==='slide'&&!s.slide){s.jump=0;s.slide=slide}
    if(a==='dash'&&s.charge&&!s.dash&&!truck(s)){
      s.charge--;s.dash=1400;note(s,'Напролом!')
    }
    if(a==='pint'&&prompt(s)&&s.cans>=3&&!s.pint){
      s.pint=true;s.swerve=distance(s);note(s,'Пинта открыта!')
    }
  }
  function finish(s,reason){
    s.mode='end';s.reason=reason;
  }
  function resolve(s){
    const cells=near(s).cells;
    const item=cells[position(s)];
    if(truck(s)){
      if(s.cans<3)return finish(s,'У фуры не хватило банок');
      if(!s.pint)return finish(s,'Не открыта пинта');
      earn(s,300+s.cans*50+s.hp*25);s.round++;s.mode='gate';return
    }
    const attack=attacks[item];
    const crash=attack||blocks[item]||(item==='bar'&&height(s)<.35)||(item==='pipe'&&!s.slide);
    if(crash&&!s.dash){
      s.chain=0;
      if(s.guard){s.guard=false;note(s,'Щит спас!')}
      else{
        s.hp=Math.max(0,s.hp-(attack?.damage??1));
        if(!attack)s.stun=24;
        if(item==='seeds')s.spitHit=s.step;
        const reason=attack?.message??(blocks[item]?'Обойди '+blocks[item]:
          {bar:'Перепрыгни стойку',pipe:'Под трубой нужен подкат'}[item]);
        note(s,reason,'bad');
        if(!s.hp)return finish(s,reason)
      }
    }else if(blocks[item]||item==='bar'||item==='pipe'){
      s.chain=Math.min(5,s.chain+1);
      earn(s,20*s.chain);note(s,(s.dash?'Пробито':'Чисто')+' ×'+s.chain)
    }else earn(s,10);
    if(item==='can'||(style[s.hero]===3&&cells.includes('can')&&Math.abs(cells.indexOf('can')-position(s))===1)){
      s.cans++;s.hop=Math.min(100,s.hop+20);earn(s,90);s.pickup=s.step;
      if(!attack||s.dash)note(s,s.cans<3?'Банка · '+s.cans+'/3':s.cans===3?'Груз собран!':'Ещё банка · +'+(style[s.hero]===2?113:90))
    }else if(item==='meat'){
      s.charge=1;s.hop=Math.max(0,s.hop-20);earn(s,40);note(s,'Джерки · рывок готов')
    }else if(item==='bottle'){
      s.urge=Math.min(100,s.urge+10);s.hop=Math.min(100,s.hop+5);earn(s,80);note(s,'Скорость +10%')
    }
    s.index++
  }
  function tick(s){
    if(s.mode!=='run')return;
    if(s.stun){s.stun--;return}
    const speed=pace(s);
    s.step++;
    const dx=s.lane-s.x,rate=1/(14+s.hop*.05*s.assist);
    s.x+=Math.sign(dx)*Math.min(Math.abs(dx),rate);
    for(const k of ['jump','slide','flash'])if(s[k])s[k]--;
    s.z+=speed;
    if(s.z>=near(s).at)resolve(s);
    s.dash=Math.max(0,s.dash-speed)
  }
  function go(s){
    if(s.mode==='gate'){
      s.hop=0;s.urge=0;s.hp=Math.min(maxHp(s.hero),s.hp+1);
      s.flash=s.jump=s.slide=s.dash=0;road(s)
    }else if(!['ready','pause'].includes(s.mode))return;
    s.mode='run'
  }
  return {create,tick,action,go,finish,pace,near,distance,position,height,truck,prompt,traits,blocks,blockPicker,attackByNPC,attacks,maxHp,clear}
})();
if(typeof module!=='undefined')module.exports=Run;
