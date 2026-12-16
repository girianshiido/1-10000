const units = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' ');
const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

// Orthographe rectifiée de 1990. La graphie traditionnelle avec espaces autour
// de « et » ne figure jamais parmi les mauvaises réponses.
export function words(n) {
  if (n <= 16) return units[n];
  if (n < 20) return 'dix-' + units[n-10];
  if (n < 70) return tens[Math.floor(n/10)] + (n%10 === 1 ? '-et-un' : n%10 ? '-' + units[n%10] : '');
  if (n < 80) return n === 71 ? 'soixante-et-onze' : 'soixante-' + words(n-60);
  if (n === 80) return 'quatre-vingts';
  if (n < 100) return 'quatre-vingt-' + words(n-80);
  if (n < 1000) {
    const h = Math.floor(n/100);
    return (h > 1 ? units[h]+'-' : '') + 'cent' + (n%100 ? '-'+words(n%100) : h > 1 ? 's' : '');
  }
  const k = Math.floor(n/1000);
  return (k > 1 ? units[k]+'-' : '') + 'mille' + (n%1000 ? '-'+words(n%1000) : '');
}

const traps = {
  zéro:['zero','zérro'], un:['hun','uns'], deux:['deu','deus'], trois:['troi','troix'],
  quatre:['catre','quatres'], cinq:['cink','cinque'], six:['sis','sixe'], sept:['set','septe'],
  huit:['hui','huite'], neuf:['neufe','neuph'], dix:['dis','dixe'], onze:['onzes','onse'],
  douze:['douzes','douse'], treize:['trèze','treise'], quatorze:['quatorse','catorze'],
  quinze:['quinse','quainze'], seize:['sèze','seise'], vingt:['vin','vint','ving','vingts'],
  trente:['trante','trent'], quarante:['quarente','carante'], cinquante:['cinquente','cinquantes'],
  soixante:['soixente','soissante'], cent:['sent','cents','cen'], cents:['cent','sents'], mille:['milles','mile'], vingts:['vingt','vints']
};
export function shuffle(items) {
  const shuffled = [...items];
  for (let i=shuffled.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
  }
  return shuffled;
}

export function spelling(n) {
  const right = words(n);
  const variants = new Set();
  const tokens = right.split('-');
  const end = n%100;
  const h = Math.floor(n/100)%10;
  if (end === 80) variants.add(right.replace('vingts','vingt'));
  if (end > 80) variants.add(right.replace('vingt-', 'vingts-'));
  if (end === 81 || end === 91) variants.add(right.replace('vingt-', 'vingt-et-'));
  if (right.includes('-et-')) variants.add(right.replace('-et-', '-'));
  if (h>1) variants.add(right.replace(/cents?/,end===0?'cent':'cents'));
  if (n>=1000) variants.add(right.replace('mille','milles'));
  const common = shuffle(variants);
  for (const i of shuffle(tokens.keys())) {
    if (!traps[tokens[i]]) continue;
    for (const variant of shuffle(traps[tokens[i]])) {
      const copy = [...tokens];
      copy[i] = variant;
      variants.add(copy.join('-'));
    }
  }
  // Varier les erreurs pour éviter que la même paire d'accords suffise à gagner.
  const choices = common.length
    ? [common[0], ...shuffle([...variants].filter(x=>x!==common[0]))]
    : shuffle(variants);
  return shuffle([right,...choices.slice(0,2)]);
}
export function hint(n, wrong) {
  const tokens = words(n).split('-');
  const diff = (token) => tokens.includes(token) && !wrong.split('-').includes(token);
  if (diff('mille')) return '« mille » ne prend jamais de s.';
  if (diff('cents')) return 'En fin de nombre, « cent » multiplié prend un s.';
  if (diff('cent')) return n%100 ? 'Un nombre suit « cent », qui reste sans s.' : 'Un seul « cent » s’écrit sans s.';
  if (diff('vingts')) return 'Quand le nombre finit par 80, « vingt » prend un s.';
  if (n%100>80 && wrong.includes('vingts')) return 'Un nombre suit « vingt », qui reste sans s.';
  if (wrong.includes('-vingt-et-')) return 'Ici, on ne met pas « et » après « vingt ».';
  if (diff('et')) return n%100===71 ? 'Pense au « et » entre « soixante » et « onze ».' : 'Pense au « et » devant « un ».';
  const tricky = tokens.find((t,i)=>t!==wrong.split('-')[i]);
  return tricky ? 'Retiens l’écriture de « '+tricky+' ».' : 'Regarde bien le mot en vert.';
}

export function clips(n) {
  if (n<=100) return [n];
  const parts = [];
  if (n>=1000) parts.push((n%1000 ? 134 : 115)+Math.floor(n/1000));
  const hundreds = Math.floor(n/100)%10;
  if (hundreds) parts.push((n%100 ? 125 : 106)+hundreds);
  if (n%100) parts.push(n%100);
  return parts;
}
