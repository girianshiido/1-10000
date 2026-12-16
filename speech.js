import {clips,words} from './numbers.js';

const files = new Map(), decoded = new Map();
let ctx, source, serial = 0;
const hear = document.getElementById('listen');
const praiseWords = ['Bravo !','Très bien !','Super !','Parfait !','Bien joué !','Félicitations !'];
export function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!ctx) ctx = new Audio();
  if (ctx.state !== 'running') ctx.resume().catch(()=>{});
}
function file(path) {
  if (!files.has(path)) {
    const data = fetch('./audio/'+path).then(r=>{
      if(!r.ok) throw Error(path);
      return path.endsWith('json') ? r.json() : r.arrayBuffer();
    }).catch(e=>{files.delete(path); throw e});
    files.set(path,data);
  }
  return files.get(path);
}
async function clip(name,i) {
  const key=name+':'+i;
  if (decoded.has(key)) return decoded.get(key);
  const [bank,offset,len] = (await file(name+'.json'))[i];
  const bytes = await file(name+'-'+bank+'.bin');
  const pcm = await ctx.decodeAudioData(bytes.slice(offset,offset+len));
  // Retirer le délai de l'encodeur MP3 et les silences aux raccords.
  const data = pcm.getChannelData(0);
  let a=0, b=data.length;
  while (a<b && Math.abs(data[a])<.004) a++;
  while (b>a && Math.abs(data[b-1])<.004) b--;
  const buf = data.slice(Math.max(0,a-Math.round(.043*ctx.sampleRate)),b+Math.round(.065*ctx.sampleRate));
  if (decoded.size>=48) decoded.delete(decoded.keys().next().value);
  decoded.set(key,buf);
  return buf;
}
export function stop() {
  serial++;
  if(source) {source.stop(); source=null}
  window.speechSynthesis?.cancel();
  hear.classList.remove('talking');
}
function systemVoice(text,prefs,id) {
  if (!window.speechSynthesis) return Promise.resolve();
  return new Promise(resolve=>{
    const u = new SpeechSynthesisUtterance(text);
    u.lang='fr-FR'; u.volume=prefs.volume; u.rate=prefs.rate;
    u.voice=speechSynthesis.getVoices().find(v=>v.name===prefs.voice.slice(4)) || null;
    const timeout=setTimeout(()=>{if(id===serial) speechSynthesis.cancel();resolve()},8000);
    u.onend=u.onerror=()=>{clearTimeout(timeout);resolve()};
    speechSynthesis.speak(u);
  });
}
export async function say(n,prefs,praise=false) {
  stop();
  if (prefs.mute || !prefs.volume) return;
  const id = serial;
  const text = praise ? praiseWords[n] : words(n).replaceAll('-',' ');
  if (!praise) hear.classList.add('talking');
  try {
    if (prefs.voice.startsWith('sys:') || !ctx) {
      await systemVoice(text,prefs,id);
      return;
    }
    const parts = await Promise.all((praise?[101+n]:clips(n)).map(i=>clip(prefs.voice,i)));
    if (serial!==id) return;
    const buffer=ctx.createBuffer(1,parts.reduce((s,p)=>s+p.length,0),ctx.sampleRate);
    let at=0;
    for(const piece of parts){buffer.copyToChannel(piece,0,at); at+=piece.length}
    const node=source=ctx.createBufferSource(), gain=ctx.createGain();
    node.buffer=buffer;
    node.playbackRate.value=prefs.rate;
    gain.gain.value=prefs.volume;
    node.connect(gain);gain.connect(ctx.destination);
    await new Promise(resolve=>{
      const timeout=setTimeout(resolve,1500+buffer.duration*1000/prefs.rate);
      node.onended=()=>{clearTimeout(timeout);resolve()};
      node.start();
    });
  } catch {
    if(serial===id) await systemVoice(text,prefs,id);
  } finally {
    if(serial===id){hear.classList.remove('talking');source=null}
  }
}
