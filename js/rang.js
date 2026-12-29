// Rangs : l’XP vient de l’entraînement et de la récupération, jamais des calories ni du poids.
import { EXOS } from './data.js?v=10';
import * as C from './calc.js?v=10';
import { S } from './store.js?v=10';
import { $, $$, nf, ic, barre, compte, anime, toast } from './ui.js?v=10';
import { Eau, gouttes, calme } from './water.js?v=10';

export const RANGS=[['Fer',['#a3a9b1','#646b74','#2b2f35']],['Bronze',['#f3bd8b','#b86f35','#5a2f12']],['Argent',['#ffffff','#c3ccd6','#6c7785']],['Or',['#fff0a8','#f2b90f','#8a5a00']],['Platine',['#d9fff6','#6fd6c4','#1d6f68']],['Diamant',['#d7efff','#58b4ff','#1c4fa8']],['Maître',['#f3d4ff','#b45cff','#4c1291']],['Légende',['#ffd7c2','#ff4d2e','#7a0b1c']]];
const MAX=21, seuilXP=n=>Math.round(150*n**1.9/10)*10;
export function niveau(xp){ let n=0; while(n<MAX&&xp>=seuilXP(n+1)) n++; const r=Math.floor(n/3), a=seuilXP(n), b=n<MAX?seuilXP(n+1):null; return {n,r,div:r===7?'':['III','II','I'][n%3],nom:RANGS[r][0]+(r===7?'':' '+['III','II','I'][n%3]),part:b?(xp-a)/(b-a):1,reste:b?b-xp:0,xp}; }

// Repères de force : charge maximale estimée rapportée au poids de référence, développé couché = 1
const BASE=[.5,.7,.95,1.2,1.5,1.8,2.1];
const FAC={dc:1,squat:1.35,presse:2.4,goblet:.45,sdtr:1.2,hipthrust:1.7,sdtrh:.42,dch:.42,dinc:.37,chestpress:1,dm:.29,dmm:.75,tvert:.85,pullover:.35,rowing:.85,tirageh:.9,rowingh:.45,fentes:.28,bulgare:.3,legcurl:.6,legext:.8,elevlat:.13,elevpoulie:.13,oiseau:.13,facepull:.38,curl:.2,curlpoulie:.42,marteau:.22,triceps:.42,tricepsh:.32,mollets:1.2,molletsp:2,crunch:.65};
const REPS={pompes:[5,12,22,32,45,60,75],pompesd:[4,10,18,27,38,50,65],traction:[1,4,8,12,16,21,26],pike:[3,8,13,19,26,34,42],dips:[6,12,20,28,38,50,65],relevej:[6,11,16,22,29,37,45],planche:[20,45,75,120,170,230,300],chaise:[20,45,75,120,170,230,300]}, REPS0=[10,15,22,30,38,48,60];
const HALT=new Set(['dch','dinc','dm','sdtrh','fentes','bulgare','elevlat','oiseau','curl','marteau']);
const parReps=id=>EXOS[id]?.pc||REPS[id];
export function seuils(id,p,ref){ if(parReps(id)) return REPS[id]||REPS0; return FAC[id]?BASE.map(b=>b*FAC[id]*ref*(p.sexe==='f'?.62:1)):null; }
export const valeur=(id,s)=>parReps(id)?s.r:C.e1rm(s);
export function rangExo(v,s){ if(!s||!(v>0)) return null; let r=0; while(r<7&&v>=s[r]-1e-6) r++; const a=r?s[r-1]:0, b=s[r]; return {r,part:r===7?1:(v-a)/(b-a),but:b}; }

const lundi=d=>C.addDays(d,-C.dow(d));
const QUETES=[['series','Valide 45 séries',45],['record','Bats 2 records',2],['sommeil','Dors 7 h, 4 nuits',4],['eau','Atteins ta cible d’eau 5 jours',5],['prot','Atteins tes protéines 5 jours',5],['cardio','Fais 45 min de cardio',45],['volume','Soulève 10 tonnes',10],['exos','Entraîne 12 exercices différents',12]];

export function calcul(p,ref,missions,auj){
  const best={}, sem={}, W=d=>sem[lundi(d)]??={seances:new Set(),series:0,record:0,sommeil:0,eau:0,prot:0,cardio:0,volume:0,exos:new Set()}, lifts={}; let xp=0, rec=0;
  const jours={};
  for(const s of [...S.sessions].sort((a,b)=>a.date.localeCompare(b.date))){ const w=W(s.date), j=jours[s.date]??={n:0,series:0};
    if(!j.n++) xp+=100; w.seances.add(s.date); w.volume+=s.volume/1000;
    for(const e of s.exos){ const sl=seuils(e.id,p,ref), v=Math.max(0,...e.sets.map(q=>valeur(e.id,q)).filter(v=>!sl||v<=sl[6]*1.6)); w.exos.add(e.id); w.series+=e.sets.length; const ok=Math.max(0,Math.min(e.sets.length,25-j.series)); j.series+=ok; xp+=ok*10; if(!v) continue;
      const av=best[e.id], ra=av?rangExo(av,sl)?.r??0:0; if(av&&v>av+.01){ xp+=75; rec++; w.record++; } if(!av||v>av) best[e.id]=v;
      const rn=rangExo(best[e.id],sl)?.r??0; if(rn>ra) xp+=100*(av?rn-ra:1); lifts[e.id]={id:e.id,nom:EXOS[e.id]?.nom||e.nom,v:best[e.id],s:sl,...rangExo(best[e.id],sl)}; } }
  for(const [d,l] of Object.entries(S.logs)){ if(d>auj) continue; const m=missions(d), w=W(d); for(const [k,,ok] of m){ if(!ok) continue; if(['prot','eau','pas','sommeil'].includes(k)) xp+=10; if(k in w&&typeof w[k]==='number') w[k]++; } const c=(l.cardio||[]).reduce((a,q)=>a+q.min,0); w.cardio+=c; xp+=Math.min(60,c)*2; }
  let combo=0, prec=null; for(const k of Object.keys(sem).sort()){ const w=sem[k], ok=w.seances.size>=p.jours.length; if(prec!==C.addDays(k,-7)) combo=0; if(ok){ xp+=200+50*Math.min(6,combo); combo++; } else if(k!==lundi(auj)) combo=0; prec=k; xp+=150*quetes(k,w,p).filter(q=>q.ok).length; }
  if(prec&&prec<C.addDays(lundi(auj),-7)) combo=0;
  return { xp, rec, combo, lifts:Object.values(lifts), quetes:quetes(lundi(auj),sem[lundi(auj)]||W(auj),p) };
}
function quetes(k,w,p){ const n=Math.floor(C.diffDays('2024-01-01',k)/7), ch=[0,3].map(i=>QUETES[(n*3+i)%QUETES.length]), v=q=>w[q] instanceof Set?w[q].size:w[q];
  return [['seances',`Fais tes ${p.jours.length} séances`,p.jours.length],...ch].map(([id,t,m])=>({id,t,m,v:Math.min(m,v(id)),ok:v(id)>=m})); }

let uid=0;
export function medaille(r,div='',cl=''){ const [a,b,c]=RANGS[r][1], g='m'+(++uid), n=div==='I'?3:div==='II'?2:div==='III'?1:0;
  const aile=r>=3?`<path d="M31 44C16 40 7 30 4 17c12 3 21 8 28 17Zm0 15C18 58 9 51 4 40c11 1 20 4 27 9Zm2 14c-10 1-18-3-23-11 9-1 16 1 22 4Z" fill="url(#${g})" stroke="${c}" stroke-width="1.2"/>`:'';
  return `<svg class="medaille ${cl}" viewBox="0 0 120 124" role="img" aria-label="Rang ${RANGS[r][0]} ${div}"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset=".55" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="${g}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></linearGradient><clipPath id="${g}c"><path d="M60 14 92 26v32c0 20-13 34-32 42C41 92 28 78 28 58V26Z"/></clipPath></defs>${aile}${aile?`<g transform="matrix(-1 0 0 1 120 0)">${aile}</g>`:''}${r>=6?`<path d="M42 14 38 1l12 6L60-1l10 8 12-6-4 13Z" fill="url(#${g})" stroke="${c}" stroke-width="1.2"/>`:''}<path d="M60 14 92 26v32c0 20-13 34-32 42C41 92 28 78 28 58V26Z" fill="url(#${g})" stroke="${c}" stroke-width="1.5"/><path d="M60 23 84 32v26c0 15-9 26-24 33-15-7-24-18-24-33V32Z" fill="url(#${g}b)"/><path d="M60 34s14 14.5 14 25a14 14 0 0 1-28 0c0-10.5 14-25 14-25Z" fill="url(#${g})"/>${r>=5?`<path d="m60 49 6 9-6 9-6-9Z" fill="${c}"/>`:''}<g clip-path="url(#${g}c)"><path class="reflet" d="M-10 0H8L-22 124h-18Z" fill="#fff" opacity=".55"/></g>${Array.from({length:n},(_,i)=>`<path d="m${60+(i-(n-1)/2)*15} 105 5.5 6.5-5.5 6.5-5.5-6.5Z" fill="url(#${g})" stroke="${c}"/>`).join('')}</svg>`; }

export default function rang(x){
  const ref=()=>Math.min(x.depart(),C.poidsImc(27,S.profile.taille)), etat=()=>calcul(S.profile,ref(),x.missions,x.auj());
  const couleur=r=>`--r1:${RANGS[r][1][0]};--r2:${RANGS[r][1][1]};--r3:${RANGS[r][1][2]}`;
  const fmt=(id,v)=>parReps(id)?`${nf(v)} ${['planche','chaise'].includes(id)?'s':'répétitions'}`:`${nf(v,1)} kg`;
  // charge à viser pour passer au rang suivant, sur une série de n répétitions
  const vise=(id,but,n=8)=>parReps(id)?`${Math.ceil(but)} ${['planche','chaise'].includes(id)?'secondes':'répétitions'}`:`${nf(Math.ceil(but/(1+n/30)/(HALT.has(id)?1:2.5))*(HALT.has(id)?1:2.5),1).replace(',0','')} kg × ${n}`;

  /* sons : petites notes synthétisées */
  let ac; const note=(f,t=0,d=.25,v=.09,type='triangle')=>{ if(S.sons===false) return; try{ ac??=new AudioContext(); ac.resume?.(); const o=ac.createOscillator(), g=ac.createGain(), z=ac.currentTime+t; o.type=type; o.frequency.value=f; g.gain.setValueAtTime(0.0001,z); g.gain.exponentialRampToValueAtTime(v,z+.015); g.gain.exponentialRampToValueAtTime(.0001,z+d); o.connect(g).connect(ac.destination); o.start(z); o.stop(z+d+.05); }catch{} };
  const fanfare=()=>[523,659,784,1047,1319].forEach((f,i)=>{ note(f,i*.1,.9-i*.08,.1); note(f/2,i*.1,.9,.05,'sine'); });

  function carte(){ const e=etat(), n=niveau(e.xp); return `<section><button class="plan carte-rang" style="${couleur(n.r)}" data-a="rangs">${medaille(n.r,n.div)}<span><small>Ton rang</small><b class="nom">${n.nom}</b>${barre('xp'+n.n,n.part*100,100,'metal')}<small>${n.reste?`encore ${nf(n.reste)} XP`:'rang maximal'}${e.combo>1?`, combo ${e.combo} semaines`:''}</small></span>${ic('d')}</button></section>`; }
  function sRang(){ const e=etat(), n=niveau(e.xp), L=e.lifts.filter(l=>l.s).sort((a,b)=>b.r+b.part-a.r-a.part), pr=L.filter(l=>l.r<7).sort((a,b)=>b.part-a.part)[0];
    return `<div class="duo"><div><div class="heros" style="${couleur(n.r)}"><canvas id="metal"></canvas><div>${medaille(n.r,n.div,'grande')}<h2>${n.nom}</h2><p>${nf(e.xp)} XP</p></div></div><div style="${couleur(n.r)};margin-top:1rem">${barre('xpg'+n.n,n.part*100,100,'metal')}<p class="s" style="margin-top:.4rem">${n.reste?`Encore ${nf(n.reste)} XP pour ${niveau(seuilXP(n.n+1)).nom}.`:'Tu es au sommet. Il ne reste que tes records.'}</p></div>
    <section><div class="titre"><h2>Quêtes de la semaine</h2><small>+150 XP chacune</small></div><ul class="quetes">${e.quetes.map(q=>`<li class="${q.ok?'ok':''}"><span class="case" aria-pressed="${q.ok}">${ic('ok')}</span><div><b>${q.t}</b>${barre('q-'+q.id,q.v,q.m)}<small>${nf(q.v,q.id==='volume'&&q.v%1?1:0)} sur ${q.m}</small></div></li>`).join('')}</ul></section></div>
    <div><section><h2>Rang par exercice</h2>${pr?`<div class="plan proche" style="${couleur(Math.min(7,pr.r+1))}">${medaille(pr.r+1)}<div><b>${pr.nom} : ${RANGS[pr.r+1][0]} est tout près</b><br><small>Il te faut ${vise(pr.id,pr.but)}, avec une technique propre.</small></div></div>`:''}${L.length?`<ul class="lignes">${L.map(l=>`<li><div class="lift" style="${couleur(l.r)}">${medaille(l.r)}<span><b>${l.nom}</b><br><small>${RANGS[l.r][0]}, ${fmt(l.id,l.v)}${l.r<7?`. Pour ${RANGS[l.r+1][0]} : ${vise(l.id,l.but)}`:''}</small>${barre('l-'+l.id+l.r,l.part*100,100,'metal')}</span></div></li>`).join('')}</ul>`:'<p class="s" style="margin-top:.5rem">Termine une séance avec tes charges : chaque exercice aura sa médaille.</p>'}</section>
    ${x.mois()}
    <section><h2>Tous les rangs</h2><div class="echelle">${RANGS.map((r,i)=>`<div class="${i>n.r?'loin':''} ${i===n.r?'ici':''}">${medaille(i)}<b>${r[0]}</b><small>${nf(seuilXP(i*3))}</small></div>`).join('')}</div></section>
    <section><h2>Gagner de l’XP</h2><dl style="margin-top:.75rem"><dt>Séance terminée</dt><dd>+100</dd><dt>Série validée</dt><dd>+10</dd><dt>Record battu</dt><dd>+75</dd><dt>Nouveau rang sur un exercice</dt><dd>+100</dd><dt>Semaine complète</dt><dd>+200 et combo</dd><dt>Protéines, eau, pas, sommeil</dt><dd>+10 chacun</dd><dt>Cardio</dt><dd>+2 par minute</dd></dl><p class="s" style="margin-top:.75rem">Manger moins ou perdre plus vite ne rapporte rien. Un jour de repos ne te fait rien perdre. Les rangs d’exercice sont des repères faits pour l’appli ; avec des haltères, note le poids d’un seul.</p></section></div></div>`; }
  function apres(){ const c=$('#metal'); if(c){ const n=niveau(etat().xp), e=new Eau(c,{cle:'metal',niveau:.12+n.part*.5,amp:7}); e.c=RANGS[n.r][1]; e.couleurs=()=>{}; } }

  function flotte(el,t,fort){ const r=el.getBoundingClientRect(), f=document.createElement('b'); f.className='flotte'+(fort?' fort':''); f.textContent=t; f.style.left=Math.min(innerWidth-70,r.left+r.width/2)+'px'; f.style.top=r.top+'px'; document.body.append(f); setTimeout(()=>f.remove(),1300); }
  function serie(ex,s,el){ const v=valeur(ex.id,s), av=Math.max(0,...S.sessions.flatMap(q=>q.exos.filter(e=>e.id===ex.id).flatMap(e=>e.sets.map(z=>valeur(ex.id,z))))), sl=seuils(ex.id,S.profile,ref()), dej=Math.max(av,...ex.sets.filter(q=>q!==s&&q.ok).map(q=>valeur(ex.id,q))), a=rangExo(dej,sl)?.r??0, b=rangExo(v,sl)?.r??0;
    if(av&&b>a&&v>dej){ flotte(el,RANGS[b][0],1); toast(`${ex.nom} passe ${RANGS[b][0]} !`); gouttes(innerWidth/2,innerHeight*.4,70); navigator.vibrate?.([60,40,60,40,160]); fanfare(); }
    else if(av&&v>dej+.01){ flotte(el,'Record +75',1); toast(`Record battu : ${ex.nom}`); navigator.vibrate?.([50,40,90]); [659,880,1175].forEach((f,i)=>note(f,i*.08,.5)); }
    else { flotte(el,'+10 XP'); note(620+40*ex.sets.filter(q=>q.ok).length,0,.18,.06); navigator.vibrate?.(20); } }
  function objectif(ex){ const sl=seuils(ex.id,S.profile,ref()); if(!sl) return ''; const v=Math.max(0,...S.sessions.flatMap(q=>q.exos.filter(e=>e.id===ex.id).flatMap(e=>e.sets.map(z=>valeur(ex.id,z))))), r=rangExo(v||.001,sl); if(r.r===7) return `<div class="but-exo" style="${couleur(7)}">${medaille(7)}<small>Légende. Il n’y a plus rien au-dessus.</small></div>`; return `<div class="but-exo" style="${couleur(r.r+1)}">${medaille(r.r+1)}<small>${v?'':'Vise juste une charge que tu maîtrises. '}Pour ${RANGS[r.r+1][0]} : <b>${vise(ex.id,r.but)}</b></small></div>`; }

  /* --- Écran de fin de séance et montée de rang --- */
  function fete(av,ap,titre,lignes){ const A=niveau(av.xp), B=niveau(ap.xp), monte=B.n>A.n; S.rangVu=B.n; $('#fete')?.remove();
    const el=document.createElement('div'); el.id='fete'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label',titre); el.style.cssText=couleur(A.r);
    el.innerHTML=`<div class="scene"><canvas></canvas><div class="rayons"></div><div class="m">${medaille(A.r,A.div,'grande')}</div></div><div class="bas-fete"><h2 aria-live="polite">${titre}</h2><p class="xp"><span>0</span> XP</p><div class="barre metal"><i style="width:${A.part*100}%"></i></div><p class="s reste">${A.nom}</p><ul>${lignes.map(([t,g],i)=>`<li style="--i:${i}"><span>${t}</span><b>${g}</b></li>`).join('')}</ul><button class="btn fort plein">Continuer</button></div>`;
    document.body.append(el); const eau=new Eau($('canvas',el),{de:.1+A.part*.5,niveau:.1+A.part*.5,amp:8}); eau.c=RANGS[A.r][1]; eau.couleurs=()=>{};
    const ferme=()=>{ el.classList.add('fin'); setTimeout(()=>el.remove(),350); removeEventListener('keydown',k); }, k=e=>{ if(e.key==='Escape') ferme(); }; addEventListener('keydown',k); $('.btn',el).onclick=ferme; $('.btn',el).focus({preventScroll:true});
    const g=ap.xp-av.xp, fin=()=>{ $('.xp span',el).textContent='+'+nf(g); $('.barre i',el).style.width=B.part*100+'%'; $('.reste',el).textContent=B.reste?`${B.nom}, encore ${nf(B.reste)} XP`:B.nom; };
    const revele=()=>{ el.style.cssText=couleur(B.r); el.classList.add('monte'); $('.m',el).innerHTML=medaille(B.r,B.div,'grande'); $('h2',el).textContent=B.r>A.r?`Tu passes ${RANGS[B.r][0]} !`:B.nom; eau.c=RANGS[B.r][1]; };
    if(calme.matches){ fin(); if(monte) revele(); return; }
    lignes.forEach((_,i)=>note(440*2**(i/6),.35+i*.16,.2,.05)); const t0=performance.now()+300, D=1100+lignes.length*120;
    (function f(t){ if(!el.isConnected) return; const q=Math.min(1,Math.max(0,(t-t0)/D)), z=1-(1-q)**3; $('.xp span',el).textContent='+'+nf(g*z); const n=niveau(av.xp+g*z); $('.barre i',el).style.width=(monte?Math.min(1,A.part+(1-A.part)*z):n.part)*100+'%'; eau.cible=.1+(monte?A.part+(1.05-A.part)*z:n.part)*(monte?.95:.5); if(q<1) return requestAnimationFrame(f);
      if(!monte){ fin(); eau.remue(20); navigator.vibrate?.(40); return; }
      setTimeout(()=>{ if(!el.isConnected) return; revele(); fin(); eau.vers(.1+B.part*.5); fanfare(); navigator.vibrate?.([80,50,80,50,250]); gouttes(innerWidth/2,innerHeight*.28,110); },250); })(performance.now()); }
  function apresSeance(av,s){ const ap=etat(), ns=Math.min(25,s.exos.reduce((a,e)=>a+e.sets.length,0)), rec=ap.rec-av.rec, l=[['Volume soulevé',`${nf(s.volume)} kg`],['Séance terminée','+100'],[`${ns} série${ns>1?'s':''}`,'+'+ns*10]]; if(rec) l.push([`${rec} record${rec>1?'s':''}`,'+'+rec*75]);
    for(const a of ap.lifts){ const b=av.lifts.find(q=>q.id===a.id); if(a.s&&a.r>(b?.r??0)) l.push([`${a.nom} : ${RANGS[a.r][0]}`,'+'+100*(b?a.r-b.r:1)]); } ap.quetes.forEach((q,i)=>{ if(q.ok&&!av.quetes[i].ok) l.push([`Quête : ${q.t.toLowerCase()}`,'+150']); }); if(ap.combo>av.combo) l.push(['Semaine complète','+'+(200+50*Math.min(6,ap.combo-1))]); if(l[1]&&ap.xp-av.xp<100) l.splice(1,1); fete(av,ap,'Séance terminée',l); }
  // montée de rang gagnée hors séance (missions, quêtes)
  let att; function verif(){ if(!S.profile) return; const e=etat(), n=niveau(e.xp).n; if(S.rangVu==null||n<S.rangVu){ S.rangVu=n; return; } if(n>S.rangVu){ const a={xp:seuilXP(n)-1}; S.rangVu=n; clearTimeout(att); att=setTimeout(()=>{ document.querySelector('#sheet').close?.(); fete(a,e,'Rang débloqué',[['Total',nf(e.xp)+' XP']]); },600); } }
  return { carte, sRang, apres, serie, objectif, apresSeance, etat, verif };
}
