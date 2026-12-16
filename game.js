import {keys,activities,domain,exercise} from './numeration.js';
import {setup,record,keepPrefs} from './players.js';
import {words,shuffle,spelling,hint} from './numbers.js';
import {unlock,say,stop} from './speech.js';

const $ = id=>document.getElementById(id);
const fmt = n=>String(n).replace(/(\d)(\d{3})$/, '$1 $2');
const on = (id,handler)=>$(id).onclick=handler;
const load = (key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const legacy=load('numberRange',null);
const defaults={
  level:2,min:legacy?.min??1,max:legacy?.max??10000,step:legacy?.onlyTens?10:1,
  voice:'siwis', rate:1, volume:load('ttsVolume',1), mute:false, praise:true,
  target:load('targetCorrect',10),delay:load('wrongExtraSec',3),repeat:load('repeatTraining',1)!==0
};
const prefs={...defaults};
function save(){
  keepPrefs(prefs);
  $('range').querySelector('span').textContent=rangeTitle(prefs.min,prefs.max,prefs.step);
  const silent=prefs.mute||!prefs.volume;
  $('sound').setAttribute('aria-label',silent?'Activer le son':'Couper le son');
  $('sound').querySelector('use').setAttribute('href',silent?'#silent':'#hear');
}
function rangeTitle(lo,hi,step) {
  return ({10:'Dizaines',100:'Centaines',1000:'Milliers'})[step] ||
    (lo===hi?'Nombre '+fmt(lo):'De '+fmt(lo)+' à '+fmt(hi));
}
setup(player=>{Object.assign(prefs,defaults,player.prefs);save()},start);
document.addEventListener('click',unlock,{capture:true});
document.querySelectorAll('button.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
on('sound',()=>{
  if (!prefs.volume) {prefs.volume=1;prefs.mute=false}
  else prefs.mute=!prefs.mute;
  stop();save();
  if (!prefs.mute) say(12,prefs);
});

const presets=[[1,100],[1,1000],[1,10000],[0,100],[101,999],[1000,9999],[10,100,10],[100,1000,100],[1000,10000,1000],[1,20],
 ...Array.from({length:10},(_,i)=>[i*10,i===9?100:i*10+9])];
function range(min,max,step=1){
  Object.assign(prefs,{min,max,step});
  $('ranges').close();save();
}
on('range',()=>{
  $('presets').replaceChildren();
  for(const [lo,hi,step=1] of presets){
    const b=document.createElement('button');
    b.textContent=step===1 ? fmt(lo)+' – '+fmt(hi):rangeTitle(lo,hi,step);
    if(prefs.min===lo && prefs.max===hi && prefs.step===step)b.className='chosen';
    b.onclick=()=>range(lo,hi,step);
    $('presets').append(b);
  }
  $('min').value=prefs.min;$('max').value=prefs.max;
  $('max').setCustomValidity('');
  $('ranges').showModal();$('ranges').scrollTop=0;
});
$('custom').oninput=()=>$('max').setCustomValidity('');
$('custom').onsubmit=e=>{
  e.preventDefault();
  if (+$('min').value>+$('max').value){
    $('max').setCustomValidity('La fin doit être supérieure ou égale au début.');
    $('max').reportValidity();return;
  }
  range(+$('min').value,+$('max').value);
};
function showValues(){
  $('speed').value=Number($('rate').value).toLocaleString('fr-FR')+'×';
  $('vol').value=Math.round($('volume').value*100)+' %';
}
function settings(){
  return {rate:+$('rate').value,volume:+$('volume').value,voice:$('voice').value,
    target:+$('target').value,delay:+$('delay').value,repeat:$('repeat').checked,praise:$('praise').checked};
}
on('settings',()=>{
  $('voice').length=2;
  for(const v of window.speechSynthesis?.getVoices()||[]){
    if(v.lang.startsWith('fr')) $('voice').add(new Option(v.name,'sys:'+v.name));
  }
  for(const k of ['voice','rate','volume','target','delay']) $(k).value=prefs[k];
  if(!$('voice').value)$('voice').value='siwis';
  for(const k of ['repeat','praise']) $(k).checked=prefs[k];
  showValues();
  $('options').showModal();
});
$('prefs').oninput=showValues;
$('prefs').onsubmit=e=>{
  e.preventDefault();
  const next=settings();
  if(next.volume!==prefs.volume)prefs.mute=false;
  Object.assign(prefs,next);save();$('options').close();
};
on('sample',()=>say(shuffle([71,80,143,2380,6971,10000])[0],settings()));
$('options').onclose=stop;

let problem, sequence;
function levelMenu(level){
  [...$('classes').children].forEach((btn,i)=>{
    btn.setAttribute('aria-pressed',String(level===i));
    btn.onclick=()=>levelMenu(i);
  });
  $('activities').replaceChildren();
  activities.forEach(([name,...examples],i)=>{
    const b=document.createElement('button');
    b.innerHTML='<b>'+name+'</b><small>'+examples[level]+'</small>';
    b.onclick=()=>{
      prefs.level=level;save();$('mathMenu').close();start('num'+level+i);
    };
    $('activities').append(b);
  });
}
on('math',()=>{levelMenu(prefs.level??2);$('mathMenu').showModal()});
const tasks={read:'Trouve le nombre en lettres.',write:'Trouve le nombre en chiffres.',spell:'Choisis la bonne orthographe.',train:'Écoute et répète.'};
let mode, pool, deck, current, right, goal, streak, width, attempts, success, errors;
let asked, locked, round=0, pos, running, review;
function screen(id){
  for(const key of ['game','home','finish'])$(key).hidden=key!==id;
  window.scrollTo(0,0);
}
function cancel(){
  ++round;stop();
}
function start(name,redo=null) {
  cancel(); mode=name;review=redo;
  const {min,max,step}=prefs;
  pool=redo || (keys[name]?domain(name):Array.from({length:Math.floor((max-min)/step)+1},(_,i)=>min+i*step));
  goal=redo?redo.length:prefs.target;
  asked=new Set();errors=new Set();streak=attempts=success=pos=0;width=2;deck=[];current=null;
  $('game').dataset.mode=mode;
  $('task').textContent=tasks[mode];
  const train=mode==='train';
  $('lesson').hidden=!train;
  $('feedback').hidden=$('choices').hidden=train;
  $('listen').hidden=!!keys[name];
  $('figure').hidden=true;
  $('game').classList.toggle('math',!!keys[name]);
  $('game').classList.remove('long');
  $('choices').className='';
  problem=null;
  screen('game');
  if(train){running=true;lesson()} else question();
}
document.querySelectorAll('[data-game]').forEach(btn=>btn.onclick=()=>start(btn.dataset.game));
function meter(count,total){
  $('score').textContent=fmt(count)+' / '+fmt(total);
  $('fill').style.width=(count/total*100)+'%';
}
function otherNumbers(n) {
  const values=new Set([n]);
  // Confusions de rang et nombres voisins, dans la plage choisie si possible.
  const offsets=shuffle([1,-1,10,-10,100,-100,1000,-1000,20,-20,11,-11]);
  const nearby=offsets.map(d=>n+d).filter(k=>pool.includes(k));
  if(nearby.length)values.add(nearby[0]);
  for(let i=0;i<20 && values.size<width;i++)values.add(pool[Math.floor(Math.random()*pool.length)]);
  if(values.size<width)for(const k of pool){values.add(k);if(values.size>=width)break}
  if(pool.length===1)for(const d of offsets)if(n+d>=0 && n+d<=10000){values.add(n+d);if(values.size>=width)break}
  return shuffle(values);
}
function question(){
  cancel();
  if (review ? attempts>=goal : success>=goal) return finish();
  if (!deck.length){
    deck=shuffle(pool);
    if(deck.length>1 && deck.at(-1)===current)deck.unshift(deck.pop());
  }
  current=deck.pop();
  locked=false;
  meter(review?attempts:success,goal);
  $('question').textContent=mode==='write'?words(current):fmt(current);
  $('feedback').textContent='';
  $('choices').replaceChildren();
  if(keys[mode])return mathQuestion();
  const label=mode==='write'?fmt:words;
  right=label(current);
  const choices=mode==='spell'?spelling(current):otherNumbers(current).map(label);
  $('game').classList.toggle('long',Math.max(...choices.map(x=>x.length))>24);
  for(const choice of choices){
    const btn=document.createElement('button');
    btn.textContent=choice;
    btn.onclick=()=>answer(btn);
    $('choices').append(btn);
  }
  if(mode==='spell')say(current,prefs);
}
function mathQuestion(){
  problem=exercise(mode,current);
  const {task,prompt,choices,sorted,ticks,k,pos}=problem;
  right=problem.right;
  $('task').textContent=task;
  $('question').textContent=prompt;
  if(pos!==undefined){
    let digit=0;
    $('question').innerHTML=[...prompt].map(c=>/\d/.test(c)&&digit++===pos?'<u>'+c+'</u>':c).join('');
  }
  $('figure').hidden=!ticks&&!sorted;
  $('figure').replaceChildren();
  if(ticks){
    const line=document.createElement('div');
    line.className='ruler';
    ticks.forEach((v,i)=>{
      const tick=document.createElement('span');
      tick.style.left=i*100/6+'%';
      if(i===k){tick.className='missing';tick.textContent='?'}
      else if(i===0||i===6)tick.textContent=fmt(v);
      line.append(tick);
    });
    $('figure').append(line);
  }
  sequence=[];
  if(sorted)$('figure').textContent=sorted.map(()=>'…').join('   ');
  $('choices').className=sorted?'sort':choices.every(x=>x.length<=6)?'short':'';
  for(const text of choices){
    const btn=document.createElement('button');
    btn.textContent=text;
    btn.onclick=()=>{
      if(locked)return;
      if(sorted && text===right){
        btn.disabled=true;
        sequence.push(text);
        $('figure').textContent=sorted.map((_,i)=>sequence[i]??'…').join('   ');
        if(sequence.length<sorted.length){right=sorted[sequence.length];return}
      }
      answer(btn);
    };
    $('choices').append(btn);
  }
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function answer(btn){
  if(locked)return;
  locked=true;attempts++;asked.add(current);
  const id=round;
  const correct=btn.textContent===right;
  for(const b of $('choices').children){
    if(b.textContent===right || (correct && problem?.sorted))b.classList.add('good');
    b.setAttribute('aria-disabled','true');
  }
  if(correct){
    success++;streak++;
    if(streak===2){width=Math.min(4,width+1);streak=0}
    $('feedback').textContent=shuffle(['Bien joué !','Bravo !','Très bien !'])[0];
    confetti(btn,12);
  }else{
    errors.add(current);
    streak=0;width=Math.max(2,width-1);
    btn.classList.add('bad');
    $('feedback').textContent=problem?problem.why:mode==='spell'?hint(current,btn.textContent):'La bonne réponse est en vert.';
  }
  meter(review?attempts:success,goal);
  const voice=correct?(prefs.praise?say(Math.floor(Math.random()*5),prefs,true):null):problem?null:say(current,prefs);
  await Promise.all([wait(correct?1050:prefs.delay*1000),voice]);
  if(id===round)question();
}
function confetti(el,count){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const r=el.getBoundingClientRect();
  for(let i=0;i<count;i++){
    const p=document.createElement('i');
    p.className='particle';
    const dx=(Math.random()-.5)*Math.min(490,innerWidth*.92);
    const dy=-30-Math.random()*160;
    const c=['#ffad2e','#32bc98','#ff83a6','#699df0'][i%4];
    p.style.cssText='--x:'+(r.x+r.width/2)+'px;--y:'+r.y+'px;--dx:'+dx+'px;--dy:'+dy+'px;--color:'+c;
    document.body.append(p);setTimeout(()=>p.remove(),950);
  }
}
async function lesson(){
  cancel();
  const id=round;
  if(pos>=pool.length)return finish();
  current=pool[pos];
  meter(pos+1,pool.length);
  $('question').textContent=fmt(current);
  $('word').textContent=words(current);
  $('play').textContent=running?'Pause':'Reprendre';
  $('prev').disabled=pos===0;
  $('cubes').replaceChildren();
  const digits=String(current);
  const labels=['unité','dizaine','centaine','millier','dizaine de milliers'];
  for(let j=0;j<digits.length;j++){
    const d=digits[j],cell=document.createElement('span');
    const label=labels[digits.length-1-j];
    cell.innerHTML='<b>'+d+'</b>'+label+(+d>1?'s':'');
    $('cubes').append(cell);
  }
  for(let k=0;k<(running && prefs.repeat?2:1);k++){
    await Promise.all([say(current,prefs),wait(1370)]);
    await wait(600);
    if(id!==round||!running)return;
  }
  pos++;lesson();
}
on('prev',()=>{pos=Math.max(0,pos-1);lesson()});
on('forward',()=>{pos++;lesson()});
on('play',()=>{
  running=!running;
  if(running)lesson();
  else{cancel();$('play').textContent='Reprendre'}
});
on('listen',()=>{
  if(prefs.mute || !prefs.volume){prefs.mute=false;prefs.volume=1; save()}
  if(mode==='train')lesson();
  else if(!locked)say(current,prefs);
});
function home(){cancel();mode=null;screen('home')}
on('leave',()=>{
  if(mode==='train')return home();
  if(locked){home();return}
  stop();$('quit').showModal();
});
on('exit',()=>{$('quit').close();home()});
function finish(){
  cancel();
  record(mode,success,attempts,errors,asked);
  screen('finish');
  $('result').textContent=mode==='train'?'Tu as parcouru '+fmt(pool.length)+' nombre'+(pool.length>1?'s':'')+' !':
    success+' bonne'+(success>1?'s':'')+' réponse'+(success>1?'s':'')+' sur '+attempts+'.';
  $('errors').replaceChildren();
  $('review').hidden=!errors.size;
  for(const n of errors){
    const b=document.createElement('button');
    if(keys[mode]){
      b.textContent=exercise(mode,n).why;b.disabled=true;
    }else b.innerHTML='<b>'+fmt(n)+'</b> '+words(n);
    b.onclick=()=>say(n,prefs);
    $('errors').append(b);
  }
  confetti($('result'),45);
  if(prefs.praise)say(5,prefs,true);
}
on('back',home);
on('review',()=>start(mode,[...errors]));
on('again',()=>start(mode,review));
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  if(mode==='train' && !$('game').hidden && running)$('play').click();
  else stop();
});
document.addEventListener('keydown',e=>{
  if(!$('game').hidden && !document.querySelector('dialog[open]')){
    if(mode!=='train' && /^[1-4]$/.test(e.key))$('choices').children[+e.key-1]?.click();
    if(e.key==='Escape')$('leave').click();
  }
});
