const angerSheets=[$('anger1'),$('anger2'),$('anger3')];
async function loadBartender(i){
  const name=Club.heroes[i];
  await Promise.all([pourPose[name][0],walkPoses[name][0]].map(id=>{
    const img=$(id);
    if(img.src)return;
    img.src=img.dataset.src;
    return GameLoader.decode(img)
  }))
}
async function init(){
  const hero=Club.load().hero;
  chosen=roster.indexOf(Club.heroes[hero]);
  await Promise.all([GameUI.surpriseReady,GameUI.loadGuestReactions(),
    ...Array.from(document.querySelectorAll('img[src]:not([loading="lazy"])'),GameLoader.decode),
    loadBartender(hero)]);
  prepareRoom();
  await prepareHits();
}
GameLoader.run(init(),()=>{
  $('start').disabled=false;
  begin()
});
