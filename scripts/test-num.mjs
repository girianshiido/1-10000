import {keys,domain,exercise} from '../numeration.js';
import assert from 'node:assert/strict';
let count=0;
for(const key of Object.keys(keys)){
 const max=10**(+key[3]+2);
 for(const n of domain(key)){
  const q=exercise(key,n);
  const {choices,right,ticks,k,sorted}=q;
  assert.ok(choices.includes(right)&&new Set(choices).size===choices.length&&choices.every(x=>typeof x==='string' && !x.includes('undefined')),key+' '+n);
  if(ticks)assert.ok(k>0&&k<6&&ticks[k]===n&&ticks[0]>=0&&ticks[6]<=max);
  if(sorted)assert.equal(sorted.length,+key[3]+3);
  const val=s=>Number(s.replaceAll(' ',''));
  if(key.endsWith('0'))assert.equal(right.split(' + ').reduce((a,t)=>a+val(t),0),n);
  if(key.endsWith('2'))assert.equal(q.prompt.split(' + ').reduce((a,t)=>{const [d,u]=t.split(' ');return a+val(d)*({u:1,d:10,c:100,m:1000})[u[0]]},0),n);
  if(key.endsWith('6'))assert.deepEqual(choices.filter(x=>{const [lo,hi]=x.split(' < ? < ').map(val);return lo<n&&n<hi}),[right]);
  count++;
 }
}
console.log(count,'exercices vérifiés');
