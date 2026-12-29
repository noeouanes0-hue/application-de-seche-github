// Ce qui donne envie de revenir, sans hasard ni punition : tout est annoncé d’avance et rien ne se perd.
import * as C from './calc.js?v=10';
import { S } from './store.js?v=10';
import { $, $$, nf, df, ic, barre, toast, anime } from './ui.js?v=10';
import { Eau, gouttes, calme } from './water.js?v=10';

// nom, jours validés nécessaires, trois teintes de l’eau, couleur du texte posé dessus
export const FINITIONS=[['Origine',0,null],['Graphite',1,['#9a9da3','#6f737a','#2c2e32'],'#fff'],['Champagne',3,['#fff6e2','#ecd9b4','#b89f6f'],'#000'],['Cuivre',7,['#f0b48e','#b96a40','#54270f'],'#fff'],['Glacier',14,['#e4f6ff','#a9d8ee','#5c9cba'],'#000'],['Sapin',25,['#7fb79a','#2f6b50','#0d2b1e'],'#fff'],['Bordeaux',40,['#d98a98','#8a2338','#38070f'],'#fff'],['Nuit bleue',60,['#8ea6e8','#2f4aa3','#0b153f'],'#fff'],['Or massif',90,['#fff2bd','#e9bd4a','#946a10'],'#000']];

export default function elan(x){
  const auj=x.auj;
  function points(d){ const m=Object.fromEntries(x.missions(d).map(([k,,ok])=>[k,ok])), l=S.logs[d]||{}, prevu=S.profile.jours.includes(C.dow(d));
    return [[prevu?'Séance':'Repos',prevu?!!(l.seance||l.cardio?.length):true],['Protéines',!!m.prot],['Eau',!!m.eau],['Sommeil',!!m.sommeil]]; }
  // une journée compte si au moins trois points sur quatre sont remplis
  const valide=d=>!!S.logs[d]&&points(d).filter(q=>q[1]).length>=3, total=()=>Object.keys(S.logs).filter(d=>d<=auj()&&valide(d)).length;
  const jt=n=>`${n} jour${n>1?'s':''}`;

  function anneau(pts,cl=''){ const R=44, P=2*Math.PI*R, s=P/4, n=pts.filter(q=>q[1]).length;
    return `<svg class="anneau ${cl}${n===4?' plein':''}" viewBox="0 0 110 110" role="img" aria-label="${n} points sur 4">${pts.map(([,ok],i)=>`<circle cx="55" cy="55" r="${R}" class="fond" stroke-dasharray="${s-13} ${P}" transform="rotate(${i*90-81.5} 55 55)"/>${ok?`<circle cx="55" cy="55" r="${R}" class="trace" style="--i:${i};--l:${s-13}" stroke-dasharray="${s-13} ${P}" transform="rotate(${i*90-81.5} 55 55)"/>`:''}`).join('')}<text x="55" y="65" text-anchor="middle">${n}/4</text></svg>`; }
  function carte(){ const p=points(auj()), t=total(), n=FINITIONS.find(f=>f[1]>t), fait=p.filter(q=>q[1]).length>=3;
    return `<section><button class="plan carte-jour" data-a="elan">${anneau(p)}<span><b class="nom">${fait?'Journée validée':'Ta journée'}</b><span class="pts">${p.map(([q,ok])=>`<small class="${ok?'ok':''}">${ic(ok?'ok':'moins')}${q}</small>`).join('')}</span></span>${ic('d')}</button>${n?`<p class="s prochain">Finition ${n[0]} dans ${jt(n[1]-t)} validé${n[1]-t>1?'s':''}.</p>`:''}</section>`; }

  const pastille=(f,cl='')=>`<i class="pastille ${cl}" style="background:${f[2]?`linear-gradient(160deg,${f[2].join(',')})`:'linear-gradient(160deg,#fff,#dcdcdc,#8c8c8c)'}"></i>`;
  function feuille(){ const t=total(), a=S.finition||0, p=points(auj());
    x.ouvre('Ta journée',`<div class="centre">${anneau(p,'grand')}</div><p>Trois points sur quatre valident la journée. Le repos prévu compte comme un point.</p><p class="s" style="margin-top:.4rem">${jt(t)} validé${t>1?'s':''} au total. Ce nombre ne redescend jamais.</p>
    <h3 style="margin-top:1.75rem">Finitions de l’eau</h3><div class="finitions">${FINITIONS.map((f,i)=>`<button data-a="finition" data-v="${i}" aria-pressed="${i===a}" ${f[1]>t?'disabled':''}>${pastille(f)}<b>${f[0]}</b><small>${f[1]>t?`dans ${jt(f[1]-t)}`:i===a?'active':'débloquée'}</small></button>`).join('')}</div>`); }
  function teinte(){ const s=document.documentElement.style, f=FINITIONS[S.finition||0]; ['--eau-1','--eau-2','--eau-3','--dans-eau'].forEach((k,i)=>f?.[2]?s.setProperty(k,i<3?f[2][i]:f[3]):s.removeProperty(k)); }

  /* Médailles du mois : les séances prévues, avec une marge de 20 % pour la vraie vie */
  function mois(m){ const n=new Set(S.sessions.filter(s=>s.date.startsWith(m)).map(s=>s.date)).size, [a,b]=m.split('-').map(Number), jours=Array.from({length:new Date(a,b,0).getDate()},(_,i)=>`${m}-${String(i+1).padStart(2,'0')}`), but=Math.max(1,Math.round(jours.filter(d=>S.profile.jours.includes(C.dow(d))).length*.8)); return {m,n,but,ok:n>=but,reste:jours.filter(d=>d>=auj()&&S.profile.jours.includes(C.dow(d))&&!S.sessions.some(s=>s.date===d)).length}; }
  let uid=0;
  function piece({m,n,but,ok}){ const g='p'+(++uid), [a,b]=m.split('-').map(Number), nom=df(new Date(a,b-1,1),{month:'short'}).replace('.','').toUpperCase(), P=2*Math.PI*55;
    return `<svg class="piece ${ok?'ok':''}" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#9c9c9c"/><stop offset=".55" stop-color="#eee"/><stop offset="1" stop-color="#6b6b6b"/></linearGradient></defs><circle cx="60" cy="60" r="55" fill="none" stroke="var(--creux)" stroke-width="5"/><circle cx="60" cy="60" r="55" fill="none" stroke="var(--encre)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${P*Math.min(1,n/but)} ${P}" transform="rotate(-90 60 60)" ${n?'':'opacity="0"'}/><circle cx="60" cy="60" r="46" fill="${ok?`url(#${g})`:'var(--creux)'}"/>${ok?'<circle cx="60" cy="60" r="40" fill="none" stroke="#0004" stroke-width="1.5"/>':''}<text x="60" y="63" text-anchor="middle" fill="${ok?'#000':'var(--doux)'}" font-size="21">${nom}</text><text x="60" y="80" text-anchor="middle" fill="${ok?'#000':'var(--doux)'}" font-size="13">${a}</text></svg>`; }
  function sMois(){ const c=auj().slice(0,7), l=[...new Set([c,...S.sessions.map(s=>s.date.slice(0,7))])].sort().reverse().map(mois), a=l[0];
    return `<section><h2>Médailles du mois</h2><p class="s" style="margin:.3rem 0 1rem">${a.ok?'Médaille du mois gagnée. Le reste, c’est pour toi.':a.but-a.n>a.reste?'Trop juste pour ce mois-ci. Garde tes jours de repos, la prochaine médaille repart de zéro le 1er.':`Encore ${a.but-a.n} séance${a.but-a.n>1?'s':''} pour graver ce mois-ci.`}</p><div class="pieces">${l.filter((q,i)=>!i||q.ok).map(q=>`<div>${piece(q)}<small>${q.n} sur ${q.but}</small></div>`).join('')}</div></section>`; }

  /* Duel : le volume en direct face à la dernière séance du même nom */
  const vol=e=>e.reduce((a,q)=>a+q.sets.reduce((b,s)=>b+(s.ok===false?0:(+s.kg||0)*(+s.r||0)),0),0);
  const derniere=a=>[...S.sessions].reverse().find(s=>s.nom===a.nom&&s.volume>0);
  function duel(a){ const d=derniere(a); if(!d) return ''; const v=vol(a.exos), g=v>d.volume;
    return `<div class="duel ${g?'gagne':''}"><div><span>Aujourd’hui</span><b>${nf(v)} kg</b></div>${barre('duel'+a.t0,v,Math.max(d.volume,v))}<div><small>${g?`Dernière séance dépassée de ${nf(v-d.volume)} kg.`:`Dernière séance : ${nf(d.volume)} kg.`}</small></div></div>`; }
  function duelVerif(a){ const d=derniere(a); if(d&&!a.duel&&vol(a.exos)>d.volume){ a.duel=true; toast('Tu as dépassé ta dernière séance.'); navigator.vibrate?.([40,40,120]); return true; } }

  function presente(i){ const f=FINITIONS[i]; if($('#fete')) return; const el=document.createElement('div'); el.id='fete'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Nouvelle finition');
    el.innerHTML=`<div class="scene"><canvas></canvas></div><div class="bas-fete"><h2>${f[0]}</h2><p>Nouvelle finition, gagnée avec ${jt(f[1])} validé${f[1]>1?'s':''}.</p><button class="btn fort plein" data-oui>Utiliser cette finition</button><button class="btn plein" data-non>Plus tard</button></div>`; document.body.append(el);
    const e=new Eau($('canvas',el),{de:0,niveau:.72,amp:10}); e.c=f[2]; e.couleurs=()=>{}; const k=q=>{ if(q.key==='Escape') fin(); }, fin=()=>{ removeEventListener('keydown',k); el.classList.add('fin'); setTimeout(()=>el.remove(),350); }; addEventListener('keydown',k);
    $('[data-non]',el).onclick=fin; $('[data-oui]',el).onclick=()=>{ choisir(i); fin(); }; $('[data-oui]',el).focus({preventScroll:true}); }
  function choisir(i){ if(!FINITIONS[i]||FINITIONS[i][1]>total()) return; S.finition=i; teinte(); x.garde(); x.rendu(false); }

  let att; function verif(){ if(!S.profile) return; const t=total(), i=FINITIONS.findLastIndex(f=>f[1]<=t), v=valide(auj());
    if(S.finVu==null){ S.finVu=i; S.jourVu=v?auj():''; return; }
    if(v&&S.jourVu!==auj()){ S.jourVu=auj(); if(i<=S.finVu) setTimeout(()=>{ toast('Journée validée.'); const r=$('.anneau')?.getBoundingClientRect(); if(r) gouttes(r.left+r.width/2,r.top+r.height/2,40); navigator.vibrate?.([40,50,90]); },300); }
    if(i>S.finVu){ S.finVu=i; clearTimeout(att); const go=()=>{ if($('#fete')||$('#sheet').open||S.active){ att=setTimeout(go,900); return; } presente(i); }; att=setTimeout(go,700); } }
  return { A:{ elan:feuille, finition:v=>{ choisir(+v); feuille(); } }, carte, sMois, duel, duelVerif, teinte, verif, total, points };
}
