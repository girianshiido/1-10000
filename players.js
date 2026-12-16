import {keys} from './numeration.js';
const $ = id=>document.getElementById(id);
const key='nombres.joueurs.v1';
let roster={active:null, players:[]};
try{roster=JSON.parse(localStorage.getItem(key))||roster}catch{}
const labels=[
  'Fille aux couettes brunes','Garçon aux cheveux crépus','Garçon roux à lunettes','Fille au carré noir',
  'Fille aux deux chignons','Garçon blond','Fille à lunettes','Garçon aux cheveux bouclés',
  'Fille aux tresses blondes','Garçon aux cheveux noirs','Fille aux boucles rousses','Garçon à casquette'
];
const titles={...keys,read:'Chiffres en lettres',write:'Lettres en chiffres',spell:'Orthographe'};
const src=n=>'avatars/'+n+'.webp';
export const active=()=>roster.players.find(p=>p.id===roster.active);
function persist(){
  try{localStorage.setItem(key,JSON.stringify(roster))}catch{$('storageWarning').hidden=false}
}
export function keepPrefs(prefs){
  if(!active())return;
  active().prefs={...prefs};
  persist();
}
export function record(mode,good,total,mistakes,asked){
  const player=active();
  if(!player || !titles[mode])return;
  const stat=player.stats[mode]??={good:0,total:0,missed:[]};
  stat.good+=good;stat.total+=total;
  const missed=new Set(stat.missed);
  for(const n of asked)missed.delete(n);
  for(const n of mistakes)missed.add(n);
  stat.missed=[...missed];
  persist();
}

export function setup(onSelect,onRevise){
  let edited=null;
  function show(view){
    const game=view==='menu';
    document.querySelector('.menu').hidden=!game;
    $('home').classList.toggle('choosing',!game);
    $('players').hidden=$('settings').hidden=$('sound').hidden=!game;
    $('account').hidden=game;
    for(const id of ['playerForm','roster','manage'])$(id).hidden=view!==id;
    window.scrollTo(0,0);
  }
  function choose(player){
    roster.active=player.id;
    $('players').querySelector('img').src=$('who').src=src(player.avatar);
    $('players').querySelector('span').textContent=player.name;
    $('players').setAttribute('aria-label',player.name+' · Joueurs');
    $('players').title=player.name+' · Changer de joueur';
    show('menu');
    onSelect(player);
    persist();
  }
  function edit(player=null){
    edited=player;
    show('playerForm');
    $('profileTitle').textContent=player?'Modifie ton profil':'Crée ton profil';
    $('continue').textContent=player?'Enregistrer':'Continuer';
    $('cancelEdit').hidden=!roster.players.length;
    $('firstName').value=player?.name||'';
    $('firstName').setCustomValidity('');
    const avatar=player?.avatar??0;
    $('portrait').src=src(avatar);
    $('avatars').replaceChildren();
    labels.forEach((text,i)=>{
      const label=document.createElement('label');
      const radio=document.createElement('input');
      radio.type='radio';radio.name='avatar';radio.value=i;radio.checked=i===avatar;
      const image=new Image();image.src=src(i);image.alt=text;
      radio.onchange=()=>$('portrait').src=image.src;
      label.append(radio,image);$('avatars').append(label);
    });
  }
  $('firstName').oninput=()=>$('firstName').setCustomValidity('');
  $('playerForm').onsubmit=e=>{
    e.preventDefault();
    const name=$('firstName').value.trim().replace(/\s+/g,' ');
    const avatar=Number(new FormData(e.target).get('avatar'));
    if(!name){
      $('firstName').setCustomValidity('Entre ton prénom.');
      $('firstName').reportValidity();return;
    }
    const p=edited||{id:crypto.randomUUID(),stats:{}};
    if(!edited)roster.players.push(p);
    Object.assign(p,{name,avatar});choose(p);
  };
  function list(){
    if(!roster.players.length)return edit();
    show('roster');
    $('portrait').src=src(active()?.avatar??roster.players[0].avatar);
    $('playerList').replaceChildren();
    for(const player of roster.players){
      const row=document.createElement('div'),select=document.createElement('button'),manage=document.createElement('button');
      const img=new Image();img.src=src(player.avatar);img.alt='';
      select.append(img,document.createTextNode(player.name));
      if(player===active())select.classList.add('current');
      select.onclick=()=>choose(player);
      manage.textContent='Gérer';manage.setAttribute('aria-label','Gérer le profil de '+player.name);
      manage.onclick=()=>details(player);
      row.append(select,manage);$('playerList').append(row);
    }
    $('return').hidden=!active();
  }
  function confirmAction(title,text,action){
    $('confirm').querySelector('h2').textContent=title;
    $('confirm').querySelector('p').textContent=text;
    $('approve').onclick=()=>{$('confirm').close();action()};
    $('confirm').showModal();
  }
  function details(p){
    show('manage');
    $('portrait').src=src(p.avatar);
    $('identity').textContent=p.name;
    $('stats').replaceChildren();
    for(const [id,title] of Object.entries(titles)){
      const stat=p.stats[id];
      if(keys[id] && !stat)continue;
      const row=document.createElement('div');
      row.textContent=title+' · '+(stat?stat.good+' / '+stat.total:'—');
      $('stats').append(row);
      if(stat?.missed.length){
        const revise=document.createElement('button');
        revise.textContent='Réviser ('+stat.missed.length+')';
        revise.onclick=()=>{choose(p);onRevise(id,stat.missed.slice())};
        $('stats').append(revise);
      }
    }
    $('edit').onclick=()=>edit(p);
    $('reset').onclick=()=>confirmAction('Effacer les résultats ?',p.name+' gardera son avatar et ses réglages. Ses scores et les nombres à réviser seront effacés.',()=>{
      p.stats={};persist();details(p);
    });
    $('delete').onclick=()=>confirmAction('Supprimer ce profil ?', 'Le profil de '+p.name+' et tous ses résultats seront définitivement effacés de cet appareil.',()=>{
      roster.players=roster.players.filter(x=>x!==p);
      if(roster.active===p.id)roster.active=null;
      persist();list();
    });
  }
  $('add').onclick=()=>edit();
  $('players').onclick=$('allPlayers').onclick=list;
  $('return').onclick=()=>choose(active());
  $('cancelEdit').onclick=()=>edited?details(edited):list();
  if(active())choose(active());else list();
}
