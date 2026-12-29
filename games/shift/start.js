const angerSheets=[$('anger1'),$('anger2'),$('anger3')];
async function init(){
  await GameUI.surpriseReady;
  await Promise.all([$('waiterMood').firstElementChild.decode(),$('waiterFaces').decode(),
    $('pubDoor').decode(),...Object.keys(hecklers).map(name=>$(name).decode())]);
  await Promise.all([$('tavern').decode(),$('waiter').decode(),$('hall').decode(),$('spout').decode(),$('bartenders').decode(),$('drinkSheet').decode(),$('vovaGuest').decode(),$('duoGuest').decode(),$('duoPour').decode(),...['cast4','guests0','guests2','pour0','pour2','walkLena','walkTolya','walkDuo','walkVova'].map(id=>$(id).decode()),...angerSheets.map(image=>image.decode())]);
  background();
  for(const [name,id] of Object.entries(portraits)){
    await $(id).decode();art[name]=$(id)
  }
  preparePortraits();
  chosen=roster.indexOf(Club.heroes[Club.load().hero]);
  cast();
  prepareRoom();
  await prepareHits();
}
GameLoader.run(init(),()=>{
  $('start').disabled=false;
  begin()
});
