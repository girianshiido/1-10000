(()=>{
  const $=id=>document.getElementById(id);
  const install=$('install'),update=$('update');
  const display=matchMedia('(display-mode: standalone)');
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let promptInstall, registration, timer, applying=false;
  function notice(msg){
    $('toast').textContent=msg;$('toast').hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500);
  }
  function installed(){return display.matches || navigator.standalone || matchMedia('(display-mode: fullscreen)').matches}
  function showInstall(){install.hidden=!!installed()}
  showInstall();
  display.addEventListener?.('change',showInstall);
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();promptInstall=e;showInstall();
  });
  window.addEventListener('appinstalled',()=>{promptInstall=null;install.hidden=true;notice('Installation terminée.')});
  install.onclick=async()=>{
    if(promptInstall){
      const request=promptInstall;
      promptInstall=null;
      await request.prompt();
      if((await request.userChoice).outcome==='accepted')install.hidden=true;
      return;
    }
    $('info').querySelector('h2').textContent='Installer le jeu';
    $('info').querySelector('p').textContent=ios?
      'Dans Safari, touche Partager, puis « Sur l’écran d’accueil » et « Ajouter ».':
      'Ouvre le menu du navigateur et choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Si le jeu est déjà installé, ouvre-le depuis son icône.';
    $('info').showModal();
  };
  function ready(){
    update.classList.add('ready');
    update.title='Installer la nouvelle version';
    update.setAttribute('aria-label',update.title);
  }
  function activate(){
    if(!registration.waiting)return;
    applying=true;notice('Installation de la nouvelle version…');
    registration.waiting.postMessage('activate');
  }
  function watch(worker,manual=false){
    if(!worker)return;
    const change=()=>{
      if(worker.state==='installed' && navigator.serviceWorker.controller){
        ready();if(manual)activate();
      }
      if(worker.state==='redundant' && manual)notice('Mise à jour incomplète. Réessaie plus tard.');
    };
    worker.addEventListener('statechange',change);
    change();
  }
  update.onclick=async()=>{
    if(!registration){notice('Vérification indisponible. Vérifie ta connexion.');return}
    if(registration.waiting){activate();return}
    notice('Vérification en cours…');
    update.disabled=true;
    try{
      await registration.update();
      if(registration.waiting)activate();
      else if(registration.installing){watch(registration.installing,true);notice('Téléchargement en cours…')}
      else notice('Le jeu est à jour.');
    }catch{notice('Vérification impossible. Vérifie ta connexion.')}
    finally{update.disabled=false}
  };
  if(!('serviceWorker' in navigator))return;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(applying)location.reload();
  });
  navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).then(reg=>{
    registration=reg;
    if(reg.waiting)ready();
    watch(reg.installing);
    reg.addEventListener('updatefound',()=>watch(reg.installing));
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)reg.update().catch(()=>{});
    });
  }).catch(()=>notice('Le mode hors connexion est indisponible.'));
})();
