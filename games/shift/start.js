function loadGuests(images,names){
  const files={};
  for(const name of names){
    const actions=GuestSprites.poses[name].length===5?['idle','moods','drink']:['moods','drink'];
    for(const action of actions){
      const key=GuestSprites.key(name,action);
      files[key]=GuestSprites.url(key)
    }
  }
  return GameLoader.bundle(images,files)
}
const bartenderArt={};
async function loadBartender(i,stage){
  const name=Club.heroes[i],files={};
  for(const id of [pourPose[name][0],walkPoses[name][0]])files[id]=$(id).dataset.src;
  const previous=stage&&Club.heroes[Club.load().hero];
  const images={};
  await Promise.all([GameLoader.bundle(bartenderArt,files,stage),
    previous&&previous!==name&&loadGuests(images,[previous])]);
  if(previous&&previous!==name){
    const guest=makeGuest(previous,images);
    await prepareHits({[previous]:guest});
    stage(()=>{
      guestArt[previous]=guest.frames;
      drinkArt[previous]=guest.drinks;
      for(const frame of guestArt[name])GameLoader.releaseCanvas(frame);
      for(const drink of drinkArt[name])drink.release();
      delete guestArt[name];
      delete drinkArt[name]
    })
  }
}
async function init(){
  const hero=Club.load().hero;
  chosen=roster.indexOf(Club.heroes[hero]);
  const images={};
  const names=patrons.filter(name=>name!==Club.heroes[hero]);
  await Promise.all([loadGuests(images,names),GameUI.surpriseReady,GameUI.loadGuestReactions(),
    ...Array.from(document.querySelectorAll('img[src]:not([loading="lazy"])'),GameLoader.decode),
    loadBartender(hero)]);
  prepareRoom(images,names);
  await prepareHits();
  // Гости, эмоции и мебель уже отрисованы. Зал нужен при открытии двери.
  fixtures.removeAttribute('src');
  GameLoader.releaseCanvas($('pub'));
  GameLoader.releaseCanvas($('cast'));
}
GameLoader.run(init(),()=>{
  $('start').disabled=false;
  begin(false,Club.load().shift)
});
