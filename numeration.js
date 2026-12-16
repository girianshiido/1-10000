import {shuffle} from './numbers.js';
export const levels=['CP','CE1','CE2'];
export const activities=[
 ['Décomposer','47 = 40 + 7','635 = 600 + 30 + 5','4 635 = 4 000 + 600 + 30 + 5'],
 ['Recomposer','30 + 8','(5 × 100) + 2','(4 × 1 000) + (2 × 10) + 7'],
 ['Grouper','Dizaines et unités','Échanger 10 dizaines','Regrouper des centaines'],
 ['Chiffres et rangs','Où sont les dizaines ?','Quelle est la valeur du 3 ?','Chiffre ou nombre de dizaines ?'],
 ['Comparer','<   =   >','<   =   >','<   =   >'],
 ['Ranger','3 nombres','4 nombres','5 nombres'],
 ['Encadrer','Entre deux dizaines','Dizaines ou centaines','Jusqu’aux milliers'],
 ['Droite graduée','De 1 en 1','Pas de 1 ou 10','Pas de 1, 10, 100 ou 1 000']
];
export const keys=Object.fromEntries(levels.flatMap((level,l)=>activities.map(([name],i)=>['num'+l+i,level+' · '+name])));
export const fmt=n=>String(n).replace(/(\d)(\d{3})$/, '$1 $2');
const ranks=['unité','dizaine','centaine','millier'];
const parts=n=>Array.from(String(n), (d,i)=>[+d, String(n).length-1-i]).filter(([d])=>d);
const add=n=>parts(n).map(([d,r])=>fmt(d*10**r)).join(' + ')||'0';
const expanded=n=>parts(n).map(([d,r])=>r?'('+d+' × '+fmt(10**r)+')':String(d)).join(' + ');
const group=(d,r)=>fmt(d)+' '+ranks[r]+(d>1?'s':'');
export function domain(key){
  const level=+key[3],type=+key[4],max=10**(level+2);
  return Array.from({length:max},(_,i)=>i+1).filter(n=>{
    if(type<2)return parts(n).length>=2;
    if(type===2||type===3)return n>=10 && n<max;
    if(type===6)return n%max!==0 && n%10**(level+1)!==0;
    if(type===7)return n<max;
    return true;
  });
}
// Un nombre redonne le même exercice en révision, à l'ordre des choix près.
export function exercise(key,n){
  const level=+key[3],type=+key[4],max=10**(level+2);
  let seed=(n*2654435761+type*23+level)>>>0;
  const rand=size=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(size*seed/4294967296)};
  const pick=a=>a[rand(a.length)];
  const powers=Array.from({length:level+2},(_,i)=>10**i);
  function near(value,upper=max,count=3,lower=0){
    const set=new Set([value]);
    const deltas=powers.flatMap(x=>[x,-x,2*x,-2*x,9*x,-9*x]);
    while(set.size<count && deltas.length){
      const other=value+deltas.splice(rand(deltas.length),1)[0];
      if(other>=lower && other<=upper)set.add(other);
    }
    for(let d=1;set.size<count;d++){
      if(value+d<=upper)set.add(value+d);
      if(value-d>=lower)set.add(value-d);
    }
    return [...set];
  }
  const q=(task,prompt,values,why,extra={})=>({task,prompt,right:values[0],choices:shuffle(values),why,...extra});
  const digits=parts(n),total=fmt(n),sum=add(n),equation=total+' = '+sum;
  if(type===0){
    const wrong=new Set();
    for(const [d,r] of digits){
      for(const delta of [-1,1,-2,2]){
        const v=n+delta*10**r;
        if(d+delta>0 && d+delta<=9 && v<=max)wrong.add(add(v));
      }
    }
    const distractors=[...wrong];
    return q('Choisis la décomposition additive.',total,[sum,...Array.from({length:2},()=>distractors.splice(rand(distractors.length),1)[0])],equation);
  }
  if(type===1)return q('Quel nombre est décomposé ?',level && rand(2)?expanded(n):sum,near(n).map(fmt),equation);
  if(type===2){
    const r=level && n>=100?1+rand(Math.floor(Math.log10(n))-1):0;
    const listed=[];
    for(let i=0;i<r;i++){const d=Math.floor(n/10**i)%10;if(d)listed.push(group(d,i))}
    const high=Math.floor(n/10**r);
    const tens=level && n>=100?Math.max(0,Math.floor(high/10)-1-rand(3)):Math.floor(high/10);
    if(high%10 || tens*10!==high)listed.push(group(high-tens*10,r));
    if(tens)listed.push(group(tens,r+1));
    if(!level||rand(2))listed.reverse();
    return q('Combien en tout ?',listed.join(' + '),near(n).map(fmt),equation);
  }
  if(type===3){
    const r=1+rand(Math.floor(Math.log10(n))),unit=10**r,d=Math.floor(n/unit)%10;
    if(level && r<Math.floor(Math.log10(n)) && rand(2)){
      const answer=Math.floor(n/unit);
      return q('Combien de '+ranks[r]+'s complètes dans ce nombre ?',total,
        [fmt(answer),fmt(d),fmt(answer+1)],total+' = '+fmt(answer)+' × '+fmt(unit)+' + '+fmt(n%unit));
    }
    if(level && d && rand(2)){
      const pos=String(n).length-1-r;
      return q('Que vaut le chiffre souligné ?',total,near(d*unit,max).map(fmt),group(d,r)+' = '+fmt(d*unit),{pos});
    }
    return q('Quel est le chiffre des '+ranks[r]+'s ?',total,near(d,9).map(fmt),group(d,r)+' = '+fmt(d*unit));
  }
  if(type===4){
    const m=rand(5)?near(n)[1]:n,sign=n<m?'<':n>m?'>':'=';
    const rhs=level && m<max && rand(2)?add(m):fmt(m);
    return q('Choisis le signe qui convient.',total+'   ?   '+rhs,[sign,...['<','=','>'].filter(x=>x!==sign)],total+' '+sign+' '+fmt(m));
  }
  if(type===5){
    const asc=rand(2)===0,sorted=near(n,max,level+3).sort((a,b)=>asc?a-b:b-a).map(fmt);
    const result=q(asc?'Touche les nombres du plus petit au plus grand.':'Touche les nombres du plus grand au plus petit.','',sorted,sorted.join(asc?' < ':' > '),{sorted});
    if(result.choices.join()===sorted.join())result.choices.reverse();
    return result;
  }
  if(type===6){
    const unit=pick(powers.slice(1).filter(x=>n%x)),lo=n-n%unit;
    const pair=x=>fmt(x)+' < ? < '+fmt(x+unit);
    return q('Encadre entre deux '+ranks[Math.log10(unit)]+'s '+(unit===1000?'consécutifs.':'consécutives.'),total,
      near(lo/unit,max/unit-1).map(x=>pair(x*unit)),pair(lo).replace('?',total));
  }
  // Une graduation peut partir d'un nombre non multiple du pas.
  const step=pick(powers.filter(s=>s<=n && n+s<=max));
  const k=Math.min(Math.floor(n/step),Math.max(1+rand(5),6-Math.floor((max-n)/step)));
  const base=n-k*step;
  const ticks=Array.from({length:7},(_,i)=>base+i*step);
  const others=ticks.slice(1,6).filter(v=>v!==n);
  return q('Quel nombre manque sur la droite ?', '',[total,...Array.from({length:2},()=>fmt(others.splice(rand(others.length),1)[0]))],
    level ? fmt(base)+' + '+k+' × '+fmt(step)+' = '+total : fmt(base)+' + '+k+' = '+total,{ticks,k});
}
