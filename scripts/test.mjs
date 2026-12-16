import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {words,spelling,clips} from '../numbers.js';

for(const [n,expected] of [
  [0,'zéro'],[71,'soixante-et-onze'],[80,'quatre-vingts'],[81,'quatre-vingt-un'],
  [91,'quatre-vingt-onze'],[200,'deux-cents'],[201,'deux-cent-un'],
  [380,'trois-cent-quatre-vingts'],[1001,'mille-un'],[2400,'deux-mille-quatre-cents'],
  [8081,'huit-mille-quatre-vingt-un'],[10000,'dix-mille']
])assert.equal(words(n),expected);
const all=new Set(Array.from({length:10001},(_,n)=>words(n)));
assert.equal(all.size,10001);
const voices=['siwis','tom'].map(v=>{
  const table=JSON.parse(readFileSync('audio/'+v+'.json'));
  const banks=Array.from({length:9},(_,i)=>readFileSync('audio/'+v+'-'+i+'.bin'));
  assert.equal(table.length,144);
  for(const [b,pos,size] of table) {
    assert.ok(size>0 && pos+size<=banks[b].length);
    assert.equal(banks[b].toString('ascii',pos,pos+3),'ID3');
  }
  return table;
});
for(let n=0;n<=10000;n++){
  for(let trial=0;trial<8;trial++){
    const choices=spelling(n);
    assert.equal(new Set(choices).size,3);
    assert.deepEqual(choices.filter(x=>all.has(x)),[words(n)]);
  }
  const parts=clips(n);
  for(const v of voices) assert.ok(parts.every(i=>v[i]));
  assert.equal(parts.map(i=>i<=100?i:i<=115?(i-106)*100:i<=125?(i-115)*1000:i<=134?(i-125)*100:(i-134)*1000).reduce((a,b)=>a+b),n);
}
console.log('10 001 nombres, graphies, propositions et séquences audio vérifiés.');
