import { FOODS, SLOTS, SPLITS } from './data.js?v=10';
import * as C from './calc.js?v=10';
import { S, save, jour, photos, reduire, exporter, importer, effacer } from './store.js?v=10';
import { Eau, gouttes, calme } from './water.js?v=10';
import { $, $$, esc, nf, num, df, ic, barre, compte, anime, toast, ouvre, ferme, sheet, graphe } from './ui.js?v=10';
import { discuter, analyserPhoto, fournisseur, nomIA } from './ia.js?v=10';
import plus from './plus.js?v=10';
import AUTRES from './aliments.js?v=10';
import rang from './rang.js?v=10';
import elan from './elan.js?v=10';

const JOURS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const TABS={ jour:'Aujourd’hui', repas:'Repas', seance:'Séances', suivi:'Suivi', coach:'Coach' };
const app=$('#app');
let tab='jour', dRepas=C.iso(), sousSuivi='poids', eauJauge, eauVerre, imgs=[], attente=false, brouillon=null, selFood=null, sheetVue='';
const auj=()=>C.iso();
const poids=()=>C.poidsMoyen(S.logs,auj(),S.profile.poids);
const dernier=()=>C.pesees(S.logs).at(-1)?.w??S.profile.poids;
const cible=()=>C.plan(S.profile,poids());
const jx=d=>C.diffDays('1970-01-01',d);
const quand=d=>d===auj()?'Aujourd’hui':d===C.addDays(auj(),-1)?'Hier':d===C.addDays(auj(),1)?'Demain':df(C.parse(d),{weekday:'long',day:'numeric',month:'long'});
let P, R, L, enSeance=false;
const garde=()=>{ const l=S.logs[auj()]; if(l&&S.profile){ const c=cible(); l.cib={kcal:c.kcal,prot:c.prot,eau:c.eau,pas:c.pas}; } P?.verif(); if(!enSeance){ R?.verif(); L?.verif(); } if(!save()) toast('Stockage plein : la dernière saisie n’est pas enregistrée.'); };
function theme(){ const n=S.theme==='nuit'||(S.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.t=n?'nuit':'jour'; L?.teinte(); $('meta[name=theme-color]').content=n?'#000000':'#ffffff'; eauJauge?.couleurs(); eauVerre?.couleurs(); }

/* ---------- Animation d’entrée : l’écran est plein d’eau, le niveau descend ---------- */
function intro(){
  const el=$('#intro'); if(calme.matches){ el.remove(); return; }
  const mot=(x,w,h,col)=>{ x.fillStyle=col; x.textAlign='center'; x.textBaseline='middle'; x.font=`700 ${Math.min(w*.2,130)}px Familjen, sans-serif`; try{x.letterSpacing='-3px';}catch{} x.fillText('Étiage',w/2,h*.46); };
  const e=new Eau($('canvas',el),{de:1.08,niveau:1.08,amp:9,paint:mot}); e.n=1.08; e.v=0;
  const fin=()=>{ el.classList.add('fin'); setTimeout(()=>el.remove(),460); };
  el.style.background='var(--fond)';
  setTimeout(()=>e.vers(-.06),650); setTimeout(()=>{el.style.background='transparent';fin();},1900); el.onclick=fin;
}

/* ---------- Premier lancement ---------- */
const DEF={ sexe:'h', age:'', taille:'', poids:'', gras:'', objectif:'', activite:'assis', rythme:'normal', jours:[0,2,4], niveau:'debutant', lieu:'salle', regime:'omni', sansLactose:false };
let ob=null;
const radio=(nom,opts,val,cl='')=>`<div class="choix ${cl}">${opts.map(([v,t])=>`<label><input type="radio" name="${nom}" value="${v}" ${String(v)===String(val)?'checked':''}><span>${t}</span></label>`).join('')}</div>`;
const champ=(nom,lab,val,unite,extra='')=>`<label class="champ">${lab}<div class="saisie"><input name="${nom}" inputmode="decimal" autocomplete="off" value="${esc(String(val??'').replace('.',','))}" ${extra}>${unite?`<span>${unite}</span>`:''}</div></label>`;
const kilosDe=p=>p.kilos??(S.profile&&p.poids>p.objectif?Math.round((p.poids-p.objectif)*10)/10:''), dureeDe=p=>p.semaines??(p.fin?Math.max(1,Math.ceil(C.diffDays(auj(),p.fin)/7)):'');
const ETAPES=[
 { t:'Combien veux-tu perdre ?', s:'Et en combien de temps ? L’appli calcule tout le reste.',
   h:p=>`<div class="but-saisie">${champ('kilos','Je veux perdre',kilosDe(p),'kg','placeholder="8"')}${champ('semaines','En',dureeDe(p),'semaines','placeholder="12"')}</div>`,
   v:p=>{ const k=num(p.kilos), n=Math.round(num(p.semaines)||0); if(!(k>0&&k<=150)) return 'Indique combien de kilos tu veux perdre.'; if(!(n>=1&&n<=104)) return 'Indique une durée entre 1 et 104 semaines.'; p.kilos=k; p.semaines=n; } },
 { t:'Parle-moi de toi', s:'Ces chiffres servent à calculer ton métabolisme de base (BMR). Tout reste sur ton appareil.',
   h:p=>`<fieldset><legend>Sexe (pour la formule du métabolisme)</legend>${radio('sexe',[['h','Homme'],['f','Femme']],p.sexe)}</fieldset><div class="grille2">${champ('age','Âge',p.age,'ans')}${champ('taille','Taille',p.taille,'cm')}${champ('poids','Poids',p.poids,'kg')}${champ('gras','Masse grasse <small>si connue</small>',p.gras,'%')}</div>`,
   v:p=>{ p.age=num(p.age);p.taille=num(p.taille);p.poids=num(p.poids);p.gras=num(p.gras)||''; if(p.taille&&p.taille<3) p.taille=Math.round(p.taille*100);
     if(!(p.age>=13&&p.age<=95)) return 'Indique un âge entre 13 et 95 ans.'; if(!(p.taille>=130&&p.taille<=230)) return 'Indique une taille entre 130 et 230 cm.'; if(!(p.poids>=35&&p.poids<=300)) return 'Indique un poids entre 35 et 300 kg.'; if(p.gras&&!(p.gras>=4&&p.gras<=60)) return 'La masse grasse doit être entre 4 et 60 %, ou vide.';
     if(!p.objectif||p.objectif>=p.poids) p.objectif=C.eligible(p,p.poids)?Math.max(Math.ceil(C.poidsImc(18.5,p.taille)*10)/10,Math.round(p.poids*.92)):p.poids; } },
 { t:p=>C.eligible(p,p.poids)?'Choisis ton déficit':'Ton quotidien', s:p=>C.eligible(p,p.poids)?'Plus tu vas vite, moins tu manges. Change les chiffres ou touche un rythme.':'',
   h:p=>`${C.eligible(p,p.poids)?`<div class="grille2">${champ('kilos','Je veux perdre',kilosDe(p),'kg')}${champ('semaines','En',dureeDe(p),'semaines')}</div><div class="rythmes" id="rythmes"></div><div id="verdict" class="plan" aria-live="polite"></div>`:`<div class="plan conseil"><h3>Pas de déficit pour toi</h3><p>${p.age<18?'Avant 18 ans, ton corps construit encore ses os et ses muscles.':'Ton poids est déjà bas pour ta taille.'} L’appli te propose un programme de maintien, sans restriction. Pour perdre du poids, parles-en à un médecin.</p></div>`}<fieldset><legend>Tes journées, hors sport</legend>${radio('activite',Object.entries(C.ACTIVITES).map(([k,v])=>[k,v[0]]),p.activite)}</fieldset>`,
   v:p=>{ if(!C.eligible(p,p.poids)){p.objectif=p.poids;delete p.fin;return;} const er=objectif(p); if(er) return er; const x=C.plan(p,p.poids); p.rythme=C.intensite(x.perte,p.poids); } },
 { t:'Tes séances', s:'La musculation garde ton muscle pendant que le gras part.',
   h:p=>`<fieldset><legend>Jours d’entraînement (1 à 6)</legend><div class="choix jours">${JOURS.map((j,i)=>`<label><input type="checkbox" name="jours" value="${i}" ${p.jours.includes(i)?'checked':''} aria-label="${j}"><span>${j.slice(0,3)}</span></label>`).join('')}</div></fieldset><fieldset><legend>Niveau</legend>${radio('niveau',[['debutant','Débutant'],['intermediaire','Intermédiaire'],['avance','Avancé']],p.niveau)}</fieldset><fieldset><legend>Lieu</legend>${radio('lieu',[['salle','Salle de sport'],['maison','Maison, haltères']],p.lieu)}</fieldset>`,
   v:p=>{ if(!p.jours.length||p.jours.length>6) return 'Choisis entre 1 et 6 jours. Garde au moins un jour de repos.'; } },
 { t:'Dans l’assiette', s:'Les menus et la liste de courses suivront ces choix.',
   h:p=>`<fieldset><legend>Ton régime</legend>${radio('regime',[['omni','Je mange de tout'],['sansporc','Sans porc'],['vege','Végétarien'],['vegan','Végan']],p.regime)}</fieldset><fieldset><legend>Lactose</legend>${radio('sansLactose',[[false,'Avec laitages'],[true,'Sans laitages']],p.sansLactose)}</fieldset>` },
];
function lire(p,f){ const d=new FormData(f); for(const [k,v] of d) if(k!=='jours') p[k]=v; if($('[name=jours]',f)) p.jours=d.getAll('jours').map(Number); if('sansLactose' in p) p.sansLactose=String(p.sansLactose)==='true';  if(S.profile?.ajust){ if(p.activite===S.profile.activite) p.ajust=S.profile.ajust; else delete p.ajust; } }
let eauDebut;
function objectif(p){ const k=num(p.kilos), n=Math.round(num(p.semaines)||0), max=Math.floor((p.poids-C.poidsImc(18.5,p.taille))*10)/10;
  if(!(k>0)) return 'Indique combien de kilos tu veux perdre.'; if(k>max) return `Pour ta taille, tu peux perdre ${nf(max,1)} kg au maximum.`; if(!(n>=1&&n<=104)) return 'Indique une durée entre 1 et 104 semaines.';
  p.kilos=k; p.semaines=n; p.objectif=Math.round((p.poids-k)*10)/10; p.fin=C.echeance(n); }
function verdict(){ const el=$('#verdict'); if(!el) return; const p={...ob.p}; lire(p,$('form')); const er=objectif(p); if(er){ el.innerHTML=`<p>${er}</p>`; $('#rythmes').innerHTML=''; return; }
  const mini=C.semainesMin(p,p.poids), opts=mini?[['Tranquille',.0035],['Normal',.0055],['Intense',1]].map(([n,t])=>[n,Math.min(104,Math.max(mini,Math.ceil(p.kilos/(t*p.poids))))]):[];
  $('#rythmes').innerHTML=opts.map(([n,w])=>`<button type="button" data-a="ob-duree" data-v="${w}" aria-pressed="${w===p.semaines}"><b>${n}</b><span>${nf(C.plan({...p,fin:C.echeance(w)},p.poids).deficit)} kcal en moins</span><small>${w} semaines</small></button>`).join('');
  const x=C.plan(p,p.poids), ok=C.tient(p,p.poids,p.semaines), min=ok?0:mini, pr=C.projection(p,p.poids,p.semaines), fait=p.poids-pr.pts.at(-1);
  el.innerHTML=`<h3>${ok?{simple:'Rythme simple',normal:'Rythme soutenu',agressif:'Sèche intense'}[C.intensite(x.perte,p.poids)]:'Trop court pour perdre du gras'}</h3>${ok?'':`<p style="margin:.4rem 0 .8rem">En ${p.semaines} semaine${p.semaines>1?'s':''}, tu peux perdre environ ${nf(fait,1)} kg à fond. Au-delà, ce serait de l’eau et du muscle.${min?` Pour ${nf(p.kilos,1)} kg, il faut ${min} semaines.`:''}</p>${min?`<button type="button" class="btn fort plein" data-a="ob-duree" data-v="${min}">Passer à ${min} semaines</button>`:''}`}<dl style="margin-top:.9rem"><dt>Déficit</dt><dd>${nf(x.deficit)} kcal / jour</dd><dt>À manger</dt><dd>${nf(x.kcal)} kcal / jour</dd><dt>À marcher</dt><dd>${nf(x.pas)} pas / jour</dd><dt>Perte prévue</dt><dd>${nf(x.perte,1)} kg / semaine</dd></dl>`; }
function debut(){
  if(!ob) ob={i:0,p:{...DEF,...(S.profile||{}),...(S.profile?{poids:dernier()}:{})}};
  const {i,p}=ob, e=ETAPES[i];
  if(!$('.debut')){ app.innerHTML=`<div class="debut"><canvas class="fond-eau" aria-hidden="true"></canvas><div id="etape"></div></div>`; eauDebut=new Eau($('.fond-eau'),{cle:'debut',niveau:.8,amp:9}); }
  eauDebut.vers(.62-i*.11);
  $('#etape').innerHTML=`<div class="entre-deux"><small>Étape ${i+1} sur ${ETAPES.length}</small>${S.profile?`<button class="lien" data-a="ob-annule">Annuler</button>`:''}</div>${barre('ob',i+1,ETAPES.length)}<form class="entre" novalidate><div><h1>${typeof e.t==='function'?e.t(p):e.t}</h1><p class="s" style="margin-top:.5rem">${typeof e.s==='function'?e.s(p):e.s}</p></div>${e.h(p)}<p class="erreur" role="alert"></p><div class="bas">${i?`<button type="button" class="btn" data-a="ob-retour">Retour</button>`:''}<button class="btn fort">${i===ETAPES.length-1?'Calculer mon programme':'Continuer'}</button></div></form>`;
  $('#etape').style.cssText='flex:1;display:flex;flex-direction:column;gap:.6rem'; anime(); scrollTo(0,0); verdict(); $('form').oninput=verdict;
  $('form').onsubmit=ev=>{ ev.preventDefault(); lire(p,ev.target); const er=e.v?.(p); if(er){ $('.erreur').textContent=er; eauDebut.remue(); return; }
    do ob.i++; while(ETAPES[ob.i]?.si&&!ETAPES[ob.i].si(p)); ob.i<ETAPES.length?debut():resultat(); };
}
function resultat(){
  const p=ob.p, x=C.plan(p,p.poids), pr=C.projection(p,p.poids); eauDebut.vers(.3); eauDebut.remue(26);
  $('#etape').innerHTML=`<div class="entre" style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:1.25rem"><h1 style="text-align:center">${x.maintien?'Ton programme de maintien':'Ton programme est prêt'}</h1><div class="resume"><span class="gros">${compte('r-kcal',x.kcal)}</span><p>kcal par jour</p></div><dl class="plan"><dt>Métabolisme de base (BMR)</dt><dd>${compte('r-b',x.bmr)} kcal</dd><dt>Dépense totale estimée</dt><dd>${compte('r-t',x.tdee)} kcal</dd><dt>Déficit</dt><dd>${compte('r-d',x.deficit)} kcal</dd><dt>Marche</dt><dd>${compte('r-m',x.pas)} pas</dd><dt>Protéines</dt><dd>${compte('r-p',x.prot)} g</dd><dt>Glucides</dt><dd>${compte('r-g',x.glu)} g</dd><dt>Lipides</dt><dd>${compte('r-l',x.lip)} g</dd>${pr.semaines?`<dt>${nf(p.objectif,1)} kg vers le</dt><dd>${df(C.parse(C.addDays(auj(),pr.semaines*7)),{day:'numeric',month:'long',year:'numeric'})}</dd>`:''}</dl><p class="s">Ces chiffres sont des estimations. En cas de grossesse, de maladie, de traitement ou d’antécédent de trouble alimentaire, vois un médecin avant de commencer.</p><button class="btn fort plein" data-a="ob-fin">C’est parti</button></div>`; anime();
}

/* ---------- Cadre et navigation ---------- */
function cadre(){ app.innerHTML=`<nav class="onglets" aria-label="Navigation"><div class="marque">Étiage</div>${Object.entries(TABS).map(([k,t])=>`<button data-a="tab" data-v="${k}">${ic(k)}<span>${t}</span></button>`).join('')}</nav><main class="cadre" id="vue"></main>`; }
const entete=(t,s)=>`<header class="haut"><div><h1>${t}</h1>${s?`<p>${s}</p>`:''}</div><button class="rond" data-a="reglages" aria-label="Réglages">${ic('reglages')}</button></header>`;
const VUES={jour:vJour,repas:vRepas,seance:vSeance,suivi:vSuivi,coach:vCoach};
function rendu(entre){
  if(!S.profile) return debut(); if(!$('#vue')) cadre();
  const v=$('#vue'), y=scrollY; v.innerHTML=`<div class="${entre?'entre':''}">${VUES[tab]()}</div>`;
  $$('.onglets button').forEach(b=>b.dataset.v===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  apres(); anime(v); if(entre!==undefined) scrollTo(0,entre?0:y);
}
function aller(t){ if(t===tab) return scrollTo({top:0,behavior:'smooth'}); const k=Object.keys(TABS); document.documentElement.style.setProperty('--sens',k.indexOf(t)>k.indexOf(tab)?1:-1); tab=t; if(document.startViewTransition&&!calme.matches) document.startViewTransition(()=>rendu(true)); else rendu(true); }
function apres(){
  const j=$('#jauge'); if(j){ eauJauge=new Eau(j,{cle:'jauge',niveau:niveauJauge(),amp:6,paint:peintJauge}); }
  const v=$('#verre'); if(v) eauVerre=new Eau(v,{cle:'verre',niveau:Math.min(.95,(S.logs[auj()]?.eau||0)/cible().eau*.92),amp:1.5});
  $$('[data-g]').forEach(e=>GRAPHES[e.dataset.g]?.(e));
  R.apres();
  const sg=$('.segments'); if(sg){ const a=$('[aria-selected=true]',sg); sg.scrollLeft=a.offsetLeft-(sg.clientWidth-a.offsetWidth)/2; }
  if(tab==='suivi'&&sousSuivi==='photos') vPhotos();
}

/* ---------- Aujourd’hui ---------- */
const depart=()=>S.profile.depart||S.profile.poids;
const part=()=>{ const a=depart(), b=S.profile.objectif; return a<=b?0:C.clamp((dernier()-b)/(a-b),0,1); };
const niveauJauge=()=>.3+part()*.5;
function peintJauge(x,w,h,col){
  const p=S.profile, a=depart(), b=p.objectif, m=cible().maintien&&a<=b;
  x.fillStyle=x.strokeStyle=col; x.lineCap='round'; x.textBaseline='middle'; x.textAlign='right';
  if(!m){ const n=Math.min(24,Math.max(6,Math.round((a-b)*2))); for(let i=0;i<=n;i++){ const y=h*(.2+.5*i/n), g=i===0||i===n||i===n/2; x.lineWidth=g?2.5:1.5; x.globalAlpha=g?1:.5; x.beginPath(); x.moveTo(w-18,y); x.lineTo(w-18-(g?26:13),y); x.stroke(); } x.globalAlpha=1;
    x.font='600 14px Figtree'; x.fillText(`départ ${nf(a,1)}`,w-52,h*.2); x.fillText(`objectif ${nf(b,1)}`,w-52,h*.7-20); }
  x.textAlign='left'; x.font=`700 ${Math.min(92,w*.235)}px Familjen`; try{x.letterSpacing='-3px';}catch{} x.fillText(nf(dernier(),1),20,h*.43); const l=x.measureText(nf(dernier(),1)).width; try{x.letterSpacing='0px';}catch{}
  x.font='600 20px Figtree'; x.fillText('kg',26+l,h*.43+Math.min(26,w*.065));
  x.font='600 17px Figtree'; const r=dernier()-b; x.fillText(m?'Objectif : maintien':r<=0?'Objectif atteint':`encore ${nf(r,1)} kg`,22,h*.43+Math.min(68,w*.17));
}
function semaine(){ const l=C.addDays(auj(),-C.dow(auj())); return `<ul class="semaine">${JOURS.map((j,i)=>{ const d=C.addDays(l,i), f=S.logs[d]?.seance, p=S.profile.jours.includes(i); return `<li class="${d===auj()?'auj':''}"><span>${j.slice(0,3)}</span><b>${C.parse(d).getDate()}</b><i class="${f?'fait':p?'prevu':''}"></i><span class="sr">${f?'séance faite':p?'séance prévue':'repos'}</span></li>`; }).join('')}</ul>`; }
const macro=(n,v,m,c)=>`<div><b>${n}</b>${barre('m-'+n,v,m,'').replace('class="barre','style="--c:'+c+'" class="barre')}<small>${nf(v)} / ${nf(m)} g</small></div>`;
const macrosBloc=(t,c)=>`<div class="macros">${macro('Protéines',t.p,c.prot,'var(--lien)')}${macro('Glucides',t.g,c.glu,'var(--glu)')}${macro('Lipides',t.l,c.lip,'var(--lip)')}</div>`;
function vJour(){
  const c=cible(), l=S.logs[auj()]||{}, t=C.totalJour(l), r=c.kcal-t.k, se=C.seance(auj(),S.profile,S.exoSwaps), sr=C.serie(S.logs,auj()), a=analyses()[0];
  return `${entete(df(new Date(),{weekday:'long',day:'numeric',month:'long'}).replace(/^./,x=>x.toUpperCase()),[S.profile.fin&&!c.maintien?`J-${Math.max(0,C.diffDays(auj(),S.profile.fin))}`:'',sr>1?`${sr} jours de suivi d’affilée`:''].filter(Boolean).join(', '))}
  <div class="duo"><div><div class="jauge"><canvas id="jauge" role="img" aria-label="Poids ${nf(dernier(),1)} kg, objectif ${nf(S.profile.objectif,1)} kg"></canvas><div class="rang"><button class="btn fort" data-a="peser">${l.w?'Ma pesée':'Me peser'}</button><button class="btn verre" data-a="tab" data-v="suivi">Ma courbe</button></div></div>
  ${L.carte()}${R.carte()}
  <section>${semaine()}</section></div>
  <div><section><div class="entre-deux"><div><span class="gros">${compte('reste',Math.abs(Math.round(r)))}</span><p class="s">kcal ${r>=0?'restantes':'au-dessus de la cible'} sur ${nf(c.kcal)}</p></div><button class="btn" data-a="tab" data-v="repas">Mes repas</button></div><div style="margin-top:.9rem">${barre('kcal',t.k,c.kcal)}</div>${macrosBloc(t,c)}</section>
  <section><button class="plan appel" data-a="${se?'ouvre-seance':'tab'}" data-v="seance"><span><h3>${l.seance?'Séance faite':S.active?`En cours : ${esc(S.active.nom)}`:se?se.nom:'Jour de repos'}</h3><small>${l.seance?'Bien joué. Mange tes protéines et dors.':se?`${se.focus}, ${se.exos.length} exercices, environ ${se.duree} min`:`Marche ${nf(c.pas)} pas et récupère.`}</small></span>${ic('d')}</button></section>
  ${P.blocMissions()}
  <section class="plan"><div class="mesure"><div class="verre-eau"><canvas id="verre"></canvas></div><div><b>Eau</b><br><small>${nf((l.eau||0)/1000,2)} L sur ${nf(c.eau/1000,2)} L</small></div><div class="rang" style="flex-wrap:nowrap"><button class="rond" data-a="eau" data-v="-250" aria-label="Retirer un verre">${ic('moins')}</button><button class="rond" data-a="eau" data-v="250" aria-label="Ajouter un verre de 25 cl">${ic('plus')}</button></div></div>
  <div class="mesure">${ic('pas')}<div><b>Pas</b><br><small>${nf(l.pas||0)} sur ${nf(c.pas)}</small>${barre('pas',l.pas||0,c.pas).replace(' trop','')}</div><button class="btn" data-a="saisir" data-v="pas">Noter</button></div>
  <div class="mesure">${ic('nuit')}<div><b>Sommeil</b><br><small>${l.sommeil?`${nf(l.sommeil,1)} h sur 8 h`:'Pas encore noté'}</small>${barre('som',l.sommeil||0,8).replace(' trop','')}</div><button class="btn" data-a="saisir" data-v="sommeil">Noter</button></div></section>
  <section><button class="plan conseil appel" data-a="tab" data-v="coach"><span><h3>${a.t}</h3><small>${a.x}</small></span>${ic('d')}</button></section></div></div>`;
}

/* ---------- Repas ---------- */
const menuDe=d=>C.menu(d,S.profile,cible(),S.swaps[d]||{});
function vRepas(){
  const c=cible(), l=S.logs[dRepas]||{}, t=C.totalJour(l), m=menuDe(dRepas), faits=new Set((l.foods||[]).filter(f=>f.slot).map(f=>f.slot)), libres=(l.foods||[]).map((f,i)=>({...f,i})).filter(f=>!f.slot);
  return `${entete('Repas',`Cible ${nf(c.kcal)} kcal, ${c.prot} g de protéines`)}
  <div class="entre-deux"><button class="rond" data-a="jour-repas" data-v="-1" aria-label="Jour précédent">${ic('g')}</button><h2>${quand(dRepas).replace(/^./,x=>x.toUpperCase())}</h2><button class="rond" data-a="jour-repas" data-v="1" aria-label="Jour suivant">${ic('d')}</button></div>
  <div class="bloc" style="margin-top:1.25rem"><div class="entre-deux" style="margin-bottom:.5rem"><b>${compte('mange',Math.round(t.k))} kcal mangées</b><small>${t.k>c.kcal?`${nf(t.k-c.kcal)} au-dessus`:`reste ${nf(c.kcal-t.k)}`}</small></div>${barre('kcal2',t.k,c.kcal)}${macrosBloc(t,c)}</div>
  <div class="bloc rang"><button class="btn fort" data-a="aliment">${ic('plus')}Ajouter</button><button class="btn" data-a="code">${ic('code')}Scanner</button><button class="btn" data-a="photo-repas">${ic('photo')}Photo</button><button class="btn" data-a="hier">Copier la veille</button><button class="btn" data-a="courses">${ic('liste')}Courses</button></div>
  ${libres.length?`<section><h2>Ajouts du jour</h2><ul class="lignes">${libres.map(f=>`<li><span>${esc(f.n)}<br><small>${nf(f.gr)} g, ${nf(f.p)} g de protéines</small></span><b>${nf(f.k)} kcal</b><button class="rond nu" data-a="suppr-aliment" data-v="${f.i}" aria-label="Supprimer ${esc(f.n)}">${ic('poubelle')}</button></li>`).join('')}</ul></section>`:''}
  <section><h2 style="margin-bottom:.75rem">Menu proposé</h2>${m.map(r=>{ const f=(l.foods||[]).find(x=>x.slot===r.slot); const n=f?.repas||r; return `<article class="plan repas ${f?'mange':''}"><div class="entre-deux"><div><small>${SLOTS[r.slot].nom}</small><h3>${esc(n.nom)}</h3></div><button class="case" data-a="mange" data-v="${r.slot}" aria-pressed="${!!f}" aria-label="${SLOTS[r.slot].nom} mangé">${ic('ok')}</button></div><ul>${n.ing.map(i=>`<li><span>${FOODS[i.f]?.nom}</span><b>${qte(i)}</b></li>`).join('')}</ul><p class="s">${esc(n.prep)}</p><div class="entre-deux" style="margin-top:.4rem"><small><b>${nf(n.t.k)} kcal</b>, P ${nf(n.t.p)} G ${nf(n.t.g)} L ${nf(n.t.l)}</small>${!f&&r.nb>1?`<button class="btn" data-a="change-repas" data-v="${r.slot}">${ic('swap')}Changer</button>`:''}</div></article>`; }).join('')}</section>`;
}
function qte(i){ const f=FOODS[i.f]; if(!f) return ''; if(f.u){ const n=i.g/f.u; if(Number.isInteger(n*2)) return `${nf(n,n%1?1:0)} ${i.f==='paincomplet'?'tr. ':''}(${nf(i.g)} g)`; } return `${nf(i.g)} g`; }
const plat=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase().replace(/[^a-z0-9%]+/g,' ').trim(), racine=m=>m.length>3?m.replace(/[sx]$/,''):m;
const ligneAliment=f=>`<button data-a="choix-aliment" data-v="${esc(f.id)}"><span>${esc(f.nom)}</span><small>${nf(f.k)} kcal / 100 g</small></button>`;
// chaque mot tapé doit être retrouvé, sans tenir compte de l’ordre, des accents ni du pluriel
function cherche(q=''){ const ms=plat(q).split(' ').filter(Boolean).map(racine), tout=[...(S.perso||[]),...Object.values(FOODS),...AUTRES];
  const r=ms.length?tout.map(f=>{ const n=plat(f.nom), t=n+' '+(f.mots||''); return {f,s:ms.every(m=>t.includes(m))?(n.startsWith(ms[0])?0:(' '+n).includes(' '+ms[0])?1:2)+n.length/1000:9}; }).filter(z=>z.s<9).sort((a,b)=>a.s-b.s).map(z=>z.f):tout, l=r.slice(0,80);
  return (l.length?l.map(ligneAliment).join('')+(r.length>80?'<p class="s" style="padding:1rem 0">Tape un nom pour voir la suite.</p>':''):'<p class="s" style="padding:1rem 0">Pas dans la liste de base. Cherche-le en ligne ou saisis-le à la main.</p>')+(ms.length&&q.trim().length>2?`<button class="ligne-web" data-a="aliment-web"><span><b>Chercher « ${esc(q.trim().slice(0,40))} » en ligne</b><br><small>Produits de marque, Open Food Facts</small></span>${ic('cherche')}</button>`:''); }
function feuilleAliment(){ ouvre('Ajouter un aliment',`<label class="champ">Rechercher<div class="saisie">${ic('cherche')}<input id="q" autocomplete="off" placeholder="poulet, riz, kinder" enterkeyhint="search" style="padding-left:.6rem"></div></label>${(l=>l.length?`<div><b>Récents</b><div class="rang" style="margin-top:.4rem">${l.map((f,i)=>`<button class="puce" data-a="recent" data-v="${i}">${esc(f.n)}, ${nf(f.gr)} g</button>`).join('')}</div></div>`:'')(P.recents())}<div class="resultats">${cherche()}</div><div class="rang"><button class="btn" data-a="code">Code-barres</button><button class="btn" data-a="aliment-libre">Saisir à la main</button></div>`); $('#q').oninput=e=>$('.resultats').innerHTML=cherche(e.target.value); }
function feuilleQte(id){ selFood=FOODS[id]||(S.perso||[]).find(f=>f.id===id)||AUTRES.find(f=>f.id===id); if(!selFood) return; ouvre(esc(selFood.nom),`<form data-f="aliment">${champ('gr','Quantité',selFood.portion,'g','autofocus')}<p id="apercu" style="margin:1rem 0"></p><button class="btn fort plein">Ajouter à ma journée</button></form>`); const u=()=>{ const m=C.macros(selFood,num($('[name=gr]',sheet).value)||0); $('#apercu').innerHTML=`<b>${nf(m.k)} kcal</b>, protéines ${nf(m.p)} g, glucides ${nf(m.g)} g, lipides ${nf(m.l)} g`; }; $('[name=gr]',sheet).oninput=u; u(); }
function ajoute(...f){ (jour(dRepas).foods??=[]).push(...f); garde(); }
function feuilleCourses(){ const c=C.courses(auj(),7,S.profile,cible(),S.swaps); ouvre('Courses pour 7 jours',`<p class="s">Quantités calculées sur tes menus, d’aujourd’hui à dans six jours.</p><div class="liste-courses">${Object.entries(c).map(([r,l])=>`<h3 style="margin:1rem 0 .25rem">${r}</h3>${l.sort((a,b)=>b.g-a.g).map(x=>`<label><input type="checkbox" data-course="${x.f}" ${S.shop[x.f]?'checked':''}><span>${FOODS[x.f].nom}</span><b>${x.g>=1000?nf(x.g/1000,1)+' kg':nf(Math.ceil(x.g/10)*10)+' g'}</b></label>`).join('')}`).join('')}</div><div class="rang"><button class="btn" data-a="copie-courses">Copier la liste</button><button class="btn" data-a="vide-courses">Tout décocher</button></div>`); }
function feuilleEstimation(){ const b=brouillon; ouvre('Photo du repas',`<img class="pleine" src="${b.src}" alt="Photo du repas à analyser">${b.res?`<p class="s">${esc(b.res.remarque)}</p>${b.res.aliments.length?`<ul class="lignes">${b.res.aliments.map((a,i)=>`<li><span>${esc(a.nom)}<br><small>${nf(a.grammes)} g, P ${nf(a.proteines)} G ${nf(a.glucides)} L ${nf(a.lipides)}</small></span><b>${nf(a.kcal)} kcal</b><button class="rond nu" data-a="retire-estime" data-v="${i}" aria-label="Retirer ${esc(a.nom)}">${ic('x')}</button></li>`).join('')}</ul><button class="btn fort plein" data-a="valide-estime">Ajouter ${nf(b.res.aliments.reduce((x,a)=>x+a.kcal,0))} kcal à ma journée</button>`:'<p>Aucun aliment reconnu. Essaie avec une photo prise du dessus.</p>'}`:b.charge?'<div class="attend" role="status" aria-label="Analyse en cours"><i></i><i></i><i></i></div>':`<label class="champ">Précision <small>facultatif</small><div class="saisie"><input id="note" placeholder="cuit au beurre, 200 g de riz"></div></label>${b.err?`<p class="erreur" role="alert">${esc(b.err)}</p>`:''}<button class="btn fort plein" data-a="analyse-repas">Estimer les calories</button><p class="s">La photo est envoyée à ${fournisseur()==='groq'?'Groq':'Anthropic'}. L’estimation se trompe souvent de 20 % ou plus sur les plats en sauce.</p>`}`); }

/* ---------- Séances ---------- */
function vSeance(){
  if(S.active) return vActive();
  const p=S.profile, js=[...p.jours].sort(), l=C.addDays(auj(),-C.dow(auj())), h=[...S.sessions].reverse().slice(0,6);
  return `${entete('Séances',`${js.length} par semaine, ${p.lieu==='salle'?'en salle':'à la maison'}`)}<div class="duo"><div><div class="jours-seance">${JOURS.map((j,d)=>{ const i=js.indexOf(d), s=i>=0?C.construire(js.length,i,p,S.exoSwaps):null, f=S.logs[C.addDays(l,d)]?.seance; return s?`<button data-a="ouvre-seance" data-v="${i}" class="${d===C.dow(auj())?'auj':''}"><b>${j.slice(0,3)}</b><span><b>${s.nom}</b><br><small>${s.focus}</small></span>${f?`<span class="case" aria-pressed="true" aria-label="Faite">${ic('ok')}</span>`:ic('d')}</button>`:`<div class="s" style="padding:.35rem 1rem">${j} : repos, ${nf(cible().pas)} pas</div>`; }).join('')}</div></div>
  <div><section><h2>Cardio de la semaine</h2><p style="margin-top:.5rem">${{simple:'La marche suffit. Ajoute une sortie plaisir si tu en as envie.',normal:'Deux fois 25 minutes à allure où tu peux parler, après la musculation ou un jour de repos.',agressif:'Trois fois 25 minutes à allure où tu peux parler. Garde l’intensité pour les charges, pas pour le cardio.'}[p.rythme]}</p>${P.blocCardio()}</section>
  <section><h2>Outils</h2><div class="rang" style="margin-top:.75rem"><button class="btn" data-a="seance-libre">Séance libre</button><button class="btn" data-a="biblio">Exercices</button><button class="btn" data-a="disques">Disques</button><button class="btn" data-a="rappels">Rappels</button></div></section>
  <section><h2>Dernières séances</h2>${h.length?`<ul class="lignes">${h.map(s=>`<li><span><b>${esc(s.nom)}</b><br><small>${quand(s.date)}, ${s.min} min</small></span><b>${nf(s.volume)} kg</b></li>`).join('')}</ul>`:'<p class="s" style="margin-top:.5rem">Tes séances terminées s’afficheront ici, avec la durée et le volume soulevé.</p>'}</section></div></div>`;
}
function feuilleSeance(i){ const n=S.profile.jours.length, s=C.construire(n,i,S.profile,S.exoSwaps); sheetVue=i; ouvre(s.nom,`<p class="s">${s.focus}, environ ${s.duree} min. Échauffe-toi 5 min, puis fais deux séries légères du premier exercice.</p><ul class="lignes">${s.exos.map(e=>`<li><span><b>${e.nom}</b><br><small>${e.series} × ${e.reps.join(' à ')}${e.temps?' s':''}, ${e.muscle}</small></span>${e.choix>1?`<button class="rond nu" data-a="change-exo" data-v="${e.cle}" aria-label="Remplacer ${e.nom}">${ic('swap')}</button>`:''}</li>`).join('')}</ul><button class="btn fort plein" data-a="demarre" data-v="${i}">Commencer la séance</button>`); }
function demarre(i){ const s=C.construire(S.profile.jours.length,i,S.profile,S.exoSwaps); S.active={date:auj(),nom:s.nom,t0:Date.now(),exos:s.exos.map(e=>{ const pf=C.dernierePerf(S.sessions,e.id), co=C.conseilCharge(pf,e); return {...e,conseil:co?.txt||'',avant:pf?pf.sets.map(x=>`${x.kg?nf(x.kg,x.kg%1?1:0)+' kg × ':''}${x.r}`).join(', '):'',sets:Array.from({length:e.series},()=>({kg:co?.kg||'',r:'',ok:false}))}; })}; garde(); ferme(); if(tab==='seance') rendu(true); else aller('seance'); }
function vActive(){ const a=S.active, n=a.exos.flatMap(e=>e.sets), ok=n.filter(s=>s.ok).length;
  return `${entete(esc(a.nom),`<span id="duree"></span>${ok} série${ok>1?'s':''} sur ${n.length}`)}${barre('sets',ok,n.length)}${L.duel(a)}<div>${a.exos.map((e,i)=>`<article class="exo"><h2>${e.nom}</h2><p class="s">${e.series} × ${e.reps.join(' à ')}${e.temps?' secondes':' répétitions'}, repos ${e.repos} s</p><p style="margin-top:.35rem">${e.cue}</p>${R.objectif(e)}${e.avant?`<p class="s">La dernière fois : ${e.avant}. <b>${e.conseil}</b></p>`:''}${e.sets.map((s,k)=>`<div class="serie ${s.ok?'ok':''}"><span>${k+1}</span><div class="saisie"><input inputmode="decimal" data-set="${i}.${k}.kg" value="${String(s.kg??'').replace('.',',')}" placeholder="${e.pc?'lest':'charge'}" aria-label="${e.nom}, série ${k+1}, charge"><span>kg</span></div><div class="saisie"><input inputmode="numeric" data-set="${i}.${k}.r" value="${s.r??''}" placeholder="${e.reps[1]}" aria-label="${e.nom}, série ${k+1}, ${e.temps?'secondes':'répétitions'}"><span>${e.temps?'s':'reps'}</span></div><button class="case" data-a="serie" data-v="${i}.${k}" aria-pressed="${s.ok}" aria-label="Valider la série ${k+1}">${ic('ok')}</button></div>`).join('')}<button class="lien" data-a="plus-serie" data-v="${i}">Ajouter une série</button></article>`).join('')}</div><div class="rang bloc"><button class="btn" data-a="biblio">${ic('plus')}Ajouter un exercice</button><button class="btn" data-a="disques">Disques</button></div><div class="rang bloc"><button class="btn fort" style="flex:1" data-a="finir">Terminer la séance</button><button class="btn danger" data-a="abandon">Abandonner</button></div>`; }
let minuteur, eauRepos;
function repos(s){ clearInterval(minuteur); const el=$('#repos'), fin={t:Date.now()+s*1000,total:s*1000}; el.hidden=false;
  el.innerHTML=`<canvas role="timer" aria-label="Temps de repos"></canvas><div class="rang"><button class="btn" data-a="repos-plus">+15 s</button><button class="btn" data-a="repos-stop">Passer</button></div>`;
  const reste=()=>Math.max(0,fin.t-Date.now()); eauRepos=new Eau($('canvas',el),{de:.95,niveau:.95,amp:3,paint:(x,w,h,col,e)=>{ x.fillStyle=col; x.textBaseline='middle'; x.font='700 34px Familjen'; const r=Math.ceil(reste()/1000); x.fillText(`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`,20,h/2+1); x.font='600 14px Figtree'; x.fillText('repos',92,h/2+3); }});
  el._fin=fin; minuteur=setInterval(()=>{ const r=reste(); eauRepos.cible=.95*r/fin.total; if(calme.matches){eauRepos.n=eauRepos.cible;eauRepos.dessine();} if(!r){ finRepos(); navigator.vibrate?.([120,60,120]); bip(); toast('Repos terminé, série suivante.'); } },250); }
function finRepos(){ clearInterval(minuteur); const e=$('#repos'); e.hidden=true; e.innerHTML=''; }
let audio; function bip(){ if(S.sons===false) return; try{ audio??=new AudioContext(); const o=audio.createOscillator(), g=audio.createGain(); o.frequency.value=660; g.gain.setValueAtTime(.15,audio.currentTime); g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.5); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime+.5); }catch{} }
function finir(){ const a=S.active, sets=a.exos.flatMap(e=>e.sets.filter(s=>s.ok)); if(!sets.length) return toast('Valide au moins une série avant de terminer.');
  const av=R.etat();
  const s={date:a.date,nom:a.nom,min:Math.max(1,Math.round((Date.now()-a.t0)/6e4)),volume:Math.round(a.exos.filter(e=>!e.temps).flatMap(e=>e.sets.filter(x=>x.ok)).reduce((x,y)=>x+(y.kg||0)*y.r,0)),exos:a.exos.map(e=>({id:e.id,nom:e.nom,temps:e.temps,sets:e.sets.filter(x=>x.ok)})).filter(e=>e.sets.length)};
  enSeance=true; S.sessions.push(s); jour(a.date).seance=true; S.active=null; garde(); enSeance=false; finRepos(); rendu(true); R.apresSeance(av,s); save(); }

/* ---------- Suivi ---------- */
const MENS={ taille:'Tour de taille', cou:'Cou', hanches:'Hanches', poitrine:'Poitrine', bras:'Bras', cuisse:'Cuisse' };
let mens='taille', exoF=null;
const vide=(t,x,b='')=>`<div class="vide"><h3>${t}</h3><p>${x}</p>${b}</div>`;
function vSuivi(){ const seg={rang:'Rangs',poids:'Poids',route:'Feuille de route',calendrier:'Calendrier',bilan:'Bilan',photos:'Photos',mesures:'Mensurations',nutrition:'Nutrition',force:'Force',succes:'Succès'};
  return `${entete('Suivi')}<div class="segments" role="tablist">${Object.entries(seg).map(([k,t])=>`<button role="tab" aria-selected="${k===sousSuivi}" data-a="sous" data-v="${k}">${t}</button>`).join('')}</div><div id="sous">${{poids:sPoids,photos:()=>'<div id="photos"></div>',mesures:sMesures,nutrition:sNutrition,force:sForce,rang:R.sRang,...P.SOUS}[sousSuivi]()}</div>`; }
function sPoids(){ const l=C.pesees(S.logs), p=S.profile, pe=C.pente(S.logs,auj()), pr=C.projection(p,poids()), i=C.imc(dernier(),p.taille);
  return `<div class="duo"><div class="plan"><div class="graphe" data-g="poids"></div><p class="s" style="margin-top:.75rem">Les points sont tes pesées, la ligne pleine ta tendance, les pointillés la prévision.</p></div><div><section><dl><dt>Perdu depuis le départ</dt><dd>${nf(depart()-dernier(),1)} kg</dd><dt>Rythme réel</dt><dd>${pe===null?'4 pesées sur 7 jours min.':`${pe>0?'+':''}${nf(pe,2)} kg / sem.`}</dd><dt>Rythme prévu</dt><dd>${nf(-cible().perte,2)} kg / sem.</dd><dt>IMC</dt><dd>${nf(i,1)}</dd>${pr.semaines?`<dt>Objectif estimé</dt><dd>${df(C.parse(C.addDays(auj(),pr.semaines*7)),{day:'numeric',month:'long',year:'numeric'})}</dd>`:''}</dl></section><section><button class="btn fort plein" data-a="peser">Me peser</button><ul class="lignes" style="margin-top:.75rem">${l.slice(-7).reverse().map(x=>`<li><span>${quand(x.d)}</span><b>${nf(x.w,1)} kg</b><button class="rond nu" data-a="suppr-poids" data-v="${x.d}" aria-label="Supprimer la pesée">${ic('poubelle')}</button></li>`).join('')}</ul></section></div></div>`; }
function sMesures(){ const d=Object.keys(S.logs).filter(k=>S.logs[k].mens).sort(), a=S.logs[d[0]]?.mens, b=S.logs[d.at(-1)]?.mens; const btn='<button class="btn fort" data-a="mesurer">Noter mes mensurations</button>';
  if(!d.length) return vide('Le mètre ruban voit ce que la balance rate','Mesure-toi une fois par semaine, le matin, au même endroit. Le tour de taille est le meilleur indicateur de gras perdu.',btn);
  return `<div class="duo"><div class="plan"><div class="choix" style="margin-bottom:1rem">${Object.entries(MENS).map(([k,t])=>`<label><input type="radio" name="mens" value="${k}" ${k===mens?'checked':''}><span>${t}</span></label>`).join('')}</div><div class="graphe" data-g="mens"></div></div><div><section><dl>${Object.entries(MENS).filter(([k])=>b[k]).map(([k,t])=>`<dt>${t}</dt><dd>${nf(b[k],1)} cm${a[k]&&d.length>1?` (${b[k]-a[k]>0?'+':''}${nf(b[k]-a[k],1)})`:''}</dd>`).join('')}${(g=>g?`<dt>Masse grasse estimée</dt><dd>${nf(g,1)} %</dd><dt>Masse maigre estimée</dt><dd>${nf(dernier()*(1-g/100),1)} kg</dd>`:'')(P.composition(b))}</dl>${P.composition(b)?'<p class="s" style="margin-top:.6rem">Méthode du mètre ruban, à 3 ou 4 points près. Suis surtout l’évolution.</p>':`<p class="s" style="margin-top:.6rem">Ajoute ${S.profile.sexe==='h'?'taille et cou':'taille, hanches et cou'} pour estimer ta masse grasse.</p>`}</section><section>${btn}</section></div></div>`; }
function sNutrition(){ const l=[]; for(let i=13;i>=0;i--){const d=C.addDays(auj(),-i), t=C.totalJour(S.logs[d]); if(t.k) l.push({d,...t});} if(!l.length) return vide('Aucun repas noté','Coche tes repas du menu ou ajoute tes aliments : tes calories des 14 derniers jours s’afficheront ici.','<button class="btn fort" data-a="tab" data-v="repas">Noter un repas</button>');
  const m=k=>l.reduce((a,x)=>a+x[k],0)/l.length, c=cible(), r=C.tdeeReel(S.logs,auj());
  return `<div class="duo"><div class="plan"><h2>Calories, 14 derniers jours</h2><div class="graphe" data-g="kcal" style="margin-top:1rem"></div></div><div><section><dl><dt>Moyenne par jour noté</dt><dd>${nf(m('k'))} kcal</dd><dt>Protéines en moyenne</dt><dd>${nf(m('p'))} g sur ${c.prot}</dd><dt>Jours dans la cible</dt><dd>${l.filter(x=>x.k<=c.kcal*1.05).length} sur ${l.length}</dd><dt>Dépense mesurée</dt><dd>${r?`${nf(r)} kcal`:'10 jours notés min.'}</dd></dl></section></div></div>`; }
function sForce(){ const ids={}; S.sessions.forEach(s=>s.exos.filter(e=>!e.temps&&e.sets.some(x=>x.kg)).forEach(e=>(ids[e.id]??={nom:e.nom,l:[]}).l.push({d:s.date,v:Math.max(...e.sets.map(C.e1rm))}))); const k=Object.keys(ids); if(!k.length) return vide('Tes charges raconteront la suite','Termine une séance en notant tes charges : tu verras si ta force tient pendant la sèche. C’est le signe que tu gardes ton muscle.','<button class="btn fort" data-a="tab" data-v="seance">Voir mes séances</button>');
  if(!ids[exoF]) exoF=k.sort((a,b)=>ids[b].l.length-ids[a].l.length)[0]; sForce.l=ids[exoF].l;
  return `<div class="duo"><div class="plan"><label class="champ">Exercice<div class="saisie"><select id="exoF">${k.map(i=>`<option value="${i}" ${i===exoF?'selected':''}>${ids[i].nom}</option>`).join('')}</select></div></label><div class="graphe" data-g="force" style="margin-top:1rem"></div><p class="s">Charge maximale estimée sur une répétition.</p></div><div><section><h2>Records</h2><dl style="margin-top:.75rem">${k.map(i=>`<dt>${ids[i].nom}</dt><dd>${nf(Math.max(...ids[i].l.map(x=>x.v)),1)} kg</dd>`).join('')}</dl></section></div></div>`; }
const GRAPHES={
 poids:e=>{ const l=C.pesees(S.logs); let av; const t=C.lissage(l.map(x=>{const g=av?C.diffDays(av,x.d):1; av=x.d; return {...x,gap:g};})), pr=C.projection(S.profile,t.at(-1)?.w??poids()).pts.slice(0,9); const d0=l.at(-1)?.d??auj(); graphe(e,{pts:l.map(x=>({x:jx(x.d),y:x.w})),trend:t.map(x=>({x:jx(x.d),y:x.w})),prev:pr.map((y,i)=>({x:jx(d0)+i*7,y})),but:S.profile.objectif,unite:'kg',label:`Courbe de poids, ${l.length} pesées, dernière ${nf(dernier(),1)} kg`}); },
 mens:e=>{ const l=Object.keys(S.logs).filter(d=>S.logs[d].mens?.[mens]).sort().map(d=>({x:jx(d),y:S.logs[d].mens[mens]})); l.length?graphe(e,{pts:l,unite:'cm',label:`Évolution : ${MENS[mens]}`}):e.innerHTML='<p class="s">Pas encore de valeur pour cette mesure.</p>'; },
 kcal:e=>{ const l=[]; for(let i=13;i>=0;i--){const d=C.addDays(auj(),-i);l.push({x:jx(d),y:Math.round(C.totalJour(S.logs[d]).k)});} graphe(e,{pts:l,barres:true,cible:cible().kcal,unite:'kcal',label:'Calories par jour sur 14 jours'}); },
 force:e=>graphe(e,{pts:sForce.l.map(x=>({x:jx(x.d),y:x.v})),unite:'kg',label:'Force estimée'}),
};
/* Photos */
let cmp=[null,null], vuePh='face';
async function vPhotos(){ const el=$('#photos'); try{ imgs=await photos.tout(); }catch{ el.innerHTML=vide('Photos indisponibles','Ton navigateur bloque le stockage local. Quitte la navigation privée puis réessaie.'); return; } if(!el.isConnected) return;
  const l=imgs.filter(p=>p.vue===vuePh), q=id=>l.find(p=>p.id===id), a=q(cmp[0])||l[0], b=q(cmp[1])||l.at(-1); const dt=p=>df(C.parse(p.date),{day:'numeric',month:'short'})+(p.kg?`, ${nf(p.kg,1)} kg`:'');
  const opt=s=>l.map(p=>`<option value="${p.id}" ${p.id===s.id?'selected':''}>${df(C.parse(p.date),{day:'numeric',month:'short',year:'2-digit'})}</option>`).join('');
  el.innerHTML=`<div class="rang" style="margin-bottom:1rem"><div style="flex:1">${radio('vuePh',[['face','Face'],['profil','Profil'],['dos','Dos']],vuePh)}</div><button class="btn fort" data-a="photo-corps">${ic('photo')}Ajouter</button></div>${!l.length?vide(`Aucune photo de ${vuePh}`,'Une photo par semaine, même lumière, même distance. Avec deux photos, tu pourras les comparer en glissant le doigt.'):`<div class="duo"><div>${l.length>1?`<div class="compare"><img src="${a.src}" alt="Photo du ${dt(a)}"><img class="apres" src="${b.src}" alt="Photo du ${dt(b)}"><span>${dt(a)}</span><span>${dt(b)}</span><input type="range" min="0" max="100" value="50" aria-label="Position de la comparaison"></div><div class="grille2" style="margin-top:.75rem"><label class="champ">Avant<div class="saisie"><select data-cmp="0">${opt(a)}</select></div></label><label class="champ">Après<div class="saisie"><select data-cmp="1">${opt(b)}</select></div></label></div>`:'<p class="s">Ajoute une deuxième photo pour débloquer la comparaison.</p>'}</div><div><section><h2 style="margin-bottom:.75rem">Toutes les photos</h2><div class="vignettes">${[...l].reverse().map(p=>`<button data-a="voir-photo" data-v="${p.id}" aria-label="Voir la photo du ${dt(p)}"><img src="${p.src}" alt=""><span>${dt(p)}</span></button>`).join('')}</div></section></div></div>`}<p class="s" style="margin-top:1rem">Tes photos de progression restent sur cet appareil. Elles ne sont jamais envoyées à l’IA.</p>`; }

/* ---------- Coach : analyse locale puis Claude ---------- */
function analyses(){
  const c=cible(), p=S.profile, l=C.pesees(S.logs), pe=C.pente(S.logs,auj()), r=[], j7=Array.from({length:7},(_,i)=>S.logs[C.addDays(auj(),-1-i)]), man=j7.map(C.totalJour).filter(t=>t.k>0), moy=(a,k)=>a.reduce((x,t)=>x+t[k],0)/a.length;
  if(c.maintien) r.push({t:'Tu es en maintien',x:`Vise ${nf(c.kcal)} kcal par jour et progresse sur tes charges.`});
  if(pe!==null&&!c.maintien){ const v=-pe, max=poids()*.01;
    if(v>max*1.1) r.push({t:'Tu perds trop vite',x:`${nf(v,1)} kg par semaine, au-delà de 1 % de ton poids. Remonte de 150 kcal pour protéger ton muscle.`});
    else if(v<.1) r.push({t:'Ta tendance est plate',x:man.length<5?'Note tous tes repas pendant 7 jours : c’est là que se cache l’écart le plus souvent.':'Trois semaines sans baisse nette. Pèse tes aliments, ajoute 2 000 pas par jour, puis recalcule ta dépense.'});
    else r.push({t:'Tu es dans le bon courant',x:`${nf(v,2)} kg perdus par semaine, pour ${nf(c.perte,2)} prévus.`}); }
  const re=C.tdeeReel(S.logs,auj()); if(re&&Math.abs(re-c.tdee)/c.tdee>.05) r.push({t:'Ta dépense réelle diffère du calcul',x:`Tes données indiquent ${nf(re)} kcal au lieu de ${nf(c.tdee)}. Ajuster rendra ta cible plus juste.`,a:['ajuster','Ajuster ma cible']});
  if(man.length>=3){ const q=moy(man,'p'); if(q<c.prot*.85) r.push({t:'Il te manque des protéines',x:`${nf(q)} g par jour en moyenne pour ${c.prot} g visés. Ajoute un skyr, une portion de viande maigre ou du tofu.`}); const k=moy(man,'k'); if(k<c.plancher*.85) r.push({t:'Tu manges trop peu',x:`${nf(k)} kcal en moyenne, bien sous ton plancher de ${nf(c.plancher)}. Remonte vers ta cible : tu tiendras plus longtemps.`}); }
  const so=j7.map(x=>x?.sommeil).filter(Boolean); if(so.length>=3){ const m=so.reduce((a,b)=>a+b)/so.length; if(m<6.5) r.push({t:'Le sommeil freine ta sèche',x:`${nf(m,1)} h par nuit cette semaine. Sous 7 h, la faim augmente et le muscle récupère mal.`}); }
  const re7=P.ressentis(); if(re7.length>=3){ const f=re7.reduce((a,q)=>a+q.faim,0)/re7.length, en=re7.reduce((a,q)=>a+q.energie,0)/re7.length; if(f>=4) r.push({t:'Tu as très faim depuis plusieurs jours',x:'Ajoute des légumes et des pommes de terre, ou rallonge ta durée de deux semaines : tu tiendras mieux.',a:['modifier','Changer la durée']}); if(en<=2) r.push({t:'Ton énergie est basse',x:'Dors plus, enlève une série par exercice cette semaine et place tes glucides avant la séance. Si ça dure, vois un médecin.'}); }
  const li=C.dow(auj()), pas=p.jours.filter(d=>d<li&&!S.logs[C.addDays(auj(),d-li)]?.seance).length; if(pas&&S.sessions.length) r.push({t:`${pas>1?pas+' séances manquées':'Une séance manquée'} cette semaine`,x:'Rattrape la première dès aujourd’hui et décale les suivantes.'});
  if(!l.length||C.diffDays(l.at(-1).d,auj())>3) r.push({t:'Pèse-toi demain matin',x:'À jeun, trois fois par semaine : la moyenne compte, pas le chiffre du jour.'});
  if(!r.length) r.push({t:'Encore quelques jours de données',x:'Avec 4 pesées sur une semaine, j’analyserai ta tendance.'});
  return r;
}
function contexte(){ const c=cible(), p=S.profile, l=C.pesees(S.logs).slice(-14), j=[]; for(let i=7;i>=0;i--){const d=C.addDays(auj(),-i),x=S.logs[d]; if(x){const t=C.totalJour(x); j.push(`${d} : ${t.k?`${Math.round(t.k)} kcal, P ${Math.round(t.p)} g`:'repas non notés'}, eau ${x.eau||0} ml, pas ${x.pas||'?'}, sommeil ${x.sommeil||'?'} h${x.seance?', séance faite':''}${x.cardio?.length?`, cardio ${x.cardio.reduce((a,q)=>a+q.min,0)} min`:''}${x.ressenti?`, énergie ${x.ressenti.energie}/5, faim ${x.ressenti.faim}/5, humeur ${x.ressenti.humeur}/5`:''}${x.note?`, note : ${x.note}`:''}`);}}
  return `Date : ${auj()} (${JOURS[C.dow(auj())]})
Profil : ${p.sexe==='h'?'homme':'femme'}, ${p.age} ans, ${p.taille} cm, départ ${depart()} kg, actuel ${dernier()} kg, objectif ${p.objectif} kg, niveau ${p.niveau}, ${p.lieu}, régime ${p.regime}${p.sansLactose?' sans laitages':''}
Mode : ${c.maintien?'maintien, aucun déficit autorisé':`sèche, rythme ${p.rythme}${p.fin?`, échéance ${p.fin}`:''}`}. BMR ${c.bmr}, dépense ${c.tdee}, cible ${c.kcal} kcal, plancher ${c.plancher} kcal, P ${c.prot} G ${c.glu} L ${c.lip}
Tendance : ${C.pente(S.logs,auj())?.toFixed(2)??'inconnue'} kg/semaine. Pesées : ${l.map(x=>`${x.d} ${x.w}`).join(' ; ')||'aucune'}
Derniers jours :
${j.join('\n')||'rien de noté'}
Programme : ${[...p.jours].sort().map((d,i)=>`${JOURS[d]} ${SPLITS[p.jours.length][i].nom}`).join(', ')}
Dernières séances : ${S.sessions.slice(-3).map(s=>`${s.date} ${s.nom} (${s.exos.map(e=>`${e.nom} ${e.sets.map(x=>`${x.kg||0}x${x.r}`).join('/')}`).join(', ')})`).join(' | ')||'aucune'}
Menu du jour : ${menuDe(auj()).map(r=>`${r.nom} ${Math.round(r.t.k)} kcal`).join(', ')}`; }
const md=t=>{ let h='',ul=false; for(const li of esc(t).split('\n')){ const s=li.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#+\s*/,''), m=s.match(/^\s*[-•]\s+(.*)/); if(m){ if(!ul){h+='<ul>';ul=true;} h+=`<li>${m[1]}</li>`; } else { if(ul){h+='</ul>';ul=false;} if(s.trim()) h+=`<p>${s}</p>`; } } return h+(ul?'</ul>':''); };
function vCoach(){ return `${entete('Coach')}<div class="duo"><div><section style="margin-top:0"><h2 style="margin-bottom:.75rem">Ce que disent tes données</h2><ul class="lignes">${analyses().map(a=>`<li><span><b>${a.t}</b><br><small>${a.x}</small></span>${a.a?`<button class="btn" data-a="${a.a[0]}">${a.a[1]}</button>`:''}</li>`).join('')}</ul></section><section><button class="plan appel" data-a="guides"><span><h3>Guides</h3><small>Faim, plateau, écarts, compléments, échauffement</small></span>${ic('d')}</button></section></div>
  <div><section><div class="titre"><h2>${S.key?`Parler à ${nomIA()}`:'Parler à une IA'}</h2>${S.chat.length?'<button class="lien" data-a="vide-chat">Effacer</button>':''}</div>${!S.key?`<div class="plan"><p>L’analyse ci-dessus fonctionne sans rien configurer. Pour poser tes questions et estimer tes repas en photo, ajoute une clé Groq gratuite, sans carte bancaire.</p><button class="btn fort" style="margin-top:1rem" data-a="reglages">Ajouter ma clé</button></div>`:`<div id="chat" aria-live="polite">${S.chat.map(m=>`<div class="bulle ${m.role==='user'?'moi':''}">${md(m.content)}</div>`).join('')}${attente?'<div class="bulle attend" role="status" aria-label="Réponse en cours"><i></i><i></i><i></i></div>':''}</div>${S.chat.length?'':`<div class="rang">${['Fais mon bilan de la semaine','J’ai fait un écart, je fais quoi ?','Propose un dîner rapide dans ma cible'].map(q=>`<button class="btn" data-a="question">${q}</button>`).join('')}</div>`}<form class="redige" data-f="chat"><div class="saisie"><textarea name="m" rows="1" placeholder="Pose ta question" aria-label="Ta question"></textarea></div><button class="rond" aria-label="Envoyer" ${attente?'disabled':''}>${ic('envoyer')}</button></form>`}</section></div></div>`; }
async function demande(q){ q=q.trim(); if(!q||attente) return; S.chat.push({role:'user',content:q}); attente=true; rendu(false); scrollTo({top:document.body.scrollHeight,behavior:'smooth'});
  try { const r=await discuter(contexte(),S.chat.slice(-21).filter((m,i,l)=>i||m.role==='user')); S.chat.push({role:'assistant',content:r}); S.chat=S.chat.slice(-60); garde(); } catch(e){ S.chat.pop(); toast(e.message); attente=false; if(tab==='coach'){ rendu(false); $('[name=m]').value=q; } return; }
  attente=false; if(tab==='coach'){ rendu(false); scrollTo({top:document.body.scrollHeight,behavior:'smooth'}); } }

/* ---------- Réglages ---------- */
function reglages(){ const c=cible(); ouvre('Réglages',`<dl class="s"><dt>BMR</dt><dd>${nf(c.bmr)} kcal</dd><dt>Dépense totale</dt><dd>${nf(c.tdee)} kcal</dd><dt>Cible du jour</dt><dd>${nf(c.kcal)} kcal</dd></dl>${c.maintien||S.profile.fin?'':`<fieldset><legend>Rythme</legend>${radio('rythme2',Object.entries(C.RYTHMES).map(([k,r])=>[k,r.nom]),S.profile.rythme)}</fieldset>`}<button class="btn" data-a="modifier">Changer mes kilos, ma durée ou mon profil</button><button class="btn danger" data-a="efface">Recommencer à zéro</button><fieldset><legend>Apparence</legend>${radio('theme',[['nuit','Noir'],['jour','Blanc'],['auto','Auto']],S.theme)}</fieldset>
  <fieldset><legend>Sons des séances et des rangs</legend>${radio('sons',[['oui','Activés'],['non','Coupés']],S.sons===false?'non':'oui')}</fieldset>
  <form data-f="cle" style="display:grid;gap:.75rem"><label class="champ">Clé IA <small>facultatif, Groq (gratuit) ou Claude</small><div class="saisie"><input type="password" name="key" autocomplete="off" value="${esc(S.key)}" placeholder="gsk_ ou sk-ant-"></div></label><p class="erreur" role="alert"></p><label class="champ" ${fournisseur()==='claude'?'':'hidden'}>Modèle Claude<div class="saisie"><select name="model">${[['claude-opus-5-6','Opus 5.6, le plus fin'],['claude-sonnet-5-6','Sonnet 5.6, moins cher'],].map(([v,t])=>`<option value="${v}" ${S.model===v?'selected':''}>${t}</option>`).join('')}</select></div></label><p class="s"><b>Gratuit :</b> crée une clé sur <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com</a>, sans carte, avec une limite par jour. <b>Claude :</b> payant à l’usage, sur platform.claude.com.</p><p class="s">La clé est enregistrée en clair dans ce navigateur : n’en mets pas sur un appareil partagé. Tes questions envoient au service choisi ton profil, tes pesées, tes repas, tes séances, ton ressenti et tes notes.</p><button class="btn">Enregistrer la clé</button></form>
  <fieldset><legend>Mes données</legend><p class="s" style="margin-bottom:.6rem">Tout est stocké dans ce navigateur. Exporte de temps en temps pour ne rien perdre.</p><div class="rang"><button class="btn" data-a="rappels">Rappels agenda</button><button class="btn" data-a="export">Exporter</button><button class="btn" data-a="import">Importer</button></div></fieldset>`); }

/* ---------- Actions ---------- */
const lieu=e=>{ const r=e.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]; };
let fichierPour='';
const choisir=q=>{ fichierPour=q; $('#fichier').click(); };
const confirme=(t,x,a,b)=>ouvre(t,`<p>${x}</p><div class="rang"><button class="btn danger" style="flex:1" data-a="${a}">${b}</button><button class="btn" style="flex:1" data-a="ferme">Annuler</button></div>`);
const A={
 ferme, tab:(v)=>{ferme();aller(v);}, reglages,
 'ob-retour':()=>{ lire(ob.p,$('form')); do ob.i--; while(ETAPES[ob.i].si&&!ETAPES[ob.i].si(ob.p)); debut(); },
 'ob-duree':v=>{ $('[name=semaines]').value=v; verdict(); eauDebut.remue(); },
 'ob-annule':()=>{ ob=null; app.innerHTML=''; rendu(true); },
 'ob-fin':(v,e)=>{ const n=!S.profile, p=(({kilos,semaines,...q})=>q)(ob.p), ch=!n&&p.objectif!==S.profile.objectif; p.depart=n||ch?p.poids:(S.profile.depart||p.poids); p.debut=n||ch?auj():(S.profile.debut||auj()); if(p.depart<p.poids) p.depart=p.poids; if(!n&&p.activite!==S.profile.activite) delete p.ajust; S.profile=p; if(n||p.poids!==dernier()) jour(auj()).w=p.poids; garde(); const [x,y]=lieu(e); ob=null; app.innerHTML=''; tab='jour'; rendu(true); gouttes(x,y,40); navigator.storage?.persist?.(); },
 modifier:()=>{ ferme(); app.innerHTML=''; ob=null; debut(); },
 peser:()=>ouvre('Ma pesée',`<form data-f="poids" style="display:grid;gap:1rem">${champ('w','Poids',S.logs[auj()]?.w??dernier(),'kg','autofocus')}<label class="champ">Date<div class="saisie"><input type="date" name="d" value="${auj()}" max="${auj()}"></div></label><p class="s">Le matin, à jeun, après les toilettes.</p><p class="erreur" role="alert"></p><button class="btn fort plein">Enregistrer</button></form>`),
 'suppr-poids':v=>{ delete S.logs[v].w; garde(); rendu(false); },
 eau:(v,e)=>{ const l=jour(auj()), a=l.eau||0, c=cible().eau; l.eau=Math.max(0,a+ +v); garde(); if(+v>0){ gouttes(...lieu(e),10); if(a<c&&l.eau>=c) toast('Objectif eau atteint.'); } rendu(false); },
 saisir:v=>ouvre(v==='pas'?'Mes pas':'Mon sommeil',`<form data-f="mesure" data-k="${v}" style="display:grid;gap:1rem">${champ('n',v==='pas'?'Pas aujourd’hui':'Heures dormies',S.logs[auj()]?.[v]??'',v==='pas'?'pas':'h','autofocus')}<p class="erreur" role="alert"></p><button class="btn fort plein">Enregistrer</button></form>`),
 'jour-repas':v=>{ dRepas=C.addDays(dRepas,+v); rendu(false); },
 mange:(v,e)=>{ const l=jour(dRepas); l.foods??=[]; const i=l.foods.findIndex(f=>f.slot===v); if(i>=0) l.foods.splice(i,1); else { const r=menuDe(dRepas).find(x=>x.slot===v); l.foods.push({n:r.nom,slot:v,gr:Math.round(r.ing.reduce((a,x)=>a+x.g,0)),...r.t,repas:{nom:r.nom,prep:r.prep,t:r.t,ing:r.ing.map(({f,g})=>({f,g}))}}); gouttes(...lieu(e),18); } garde(); rendu(false); },
 'change-repas':v=>{ const s=(S.swaps[dRepas]??={}); s[v]=(s[v]||0)+1; garde(); rendu(false); },
 aliment:feuilleAliment, 'choix-aliment':feuilleQte,
 'aliment-libre':()=>ouvre('Saisie libre',`<form data-f="libre" style="display:grid;gap:1rem"><label class="champ">Nom<div class="saisie"><input name="n" maxlength="60"></div></label><div class="grille2">${champ('gr','Quantité','100','g')}${champ('k','Calories','','kcal')}${champ('p','Protéines','','g')}${champ('g','Glucides','','g')}${champ('l','Lipides','','g')}</div><p class="s">Entre les valeurs pour la quantité mangée, pas pour 100 g.</p><p class="erreur" role="alert"></p><button class="btn fort plein">Ajouter à ma journée</button></form>`),
 'suppr-aliment':v=>{ S.logs[dRepas].foods.splice(+v,1); garde(); rendu(false); },
 courses:feuilleCourses, 'vide-courses':()=>{ S.shop={}; garde(); feuilleCourses(); },
 'copie-courses':async()=>{ const t=$$('.liste-courses label').map(l=>`- ${$('span',l).textContent} : ${$('b',l).textContent}`).join('\n'); try{ await navigator.clipboard.writeText(t); toast('Liste copiée.'); }catch{ toast('Copie refusée par le navigateur.'); } },
 'photo-repas':()=>{ if(!S.key) return ouvre('Photo du repas',`<p>L’IA peut estimer les calories d’une assiette à partir d’une photo. Ajoute d’abord une clé Groq gratuite dans les réglages.</p><button class="btn fort plein" data-a="reglages">Ajouter ma clé</button>`); choisir('repas'); },
 'analyse-repas':async()=>{ const b=brouillon; b.note=$('#note').value; b.charge=true; b.err=''; feuilleEstimation(); try{ b.res=await analyserPhoto(b.src,b.note); }catch(e){ b.err=e.message; } b.charge=false; if(sheet.open&&brouillon===b) feuilleEstimation(); },
 'retire-estime':v=>{ brouillon.res.aliments.splice(+v,1); feuilleEstimation(); },
 'valide-estime':()=>{ ajoute(...brouillon.res.aliments.map(a=>({n:a.nom,gr:a.grammes,k:a.kcal,p:a.proteines,g:a.glucides,l:a.lipides}))); brouillon=null; ferme(); rendu(false); toast('Repas ajouté.'); },
 'ouvre-seance':v=>{ if(S.active) return aller('seance'); const i=v!=='seance'?+v:[...S.profile.jours].sort().indexOf(C.dow(auj())); feuilleSeance(i); },
 'change-exo':v=>{ S.exoSwaps[v]=(S.exoSwaps[v]||0)+1; garde(); feuilleSeance(sheetVue); }, demarre:v=>demarre(+v),
 serie:(v,e)=>{ const [i,k]=v.split('.').map(Number), x=S.active.exos[i], s=x.sets[k]; s.ok=!s.ok; if(s.ok){ s.r=num(s.r)||x.reps[1]; s.kg=num(s.kg)||0; const n=x.sets[k+1]; if(n&&!n.ok&&!n.kg&&s.kg) n.kg=s.kg; gouttes(...lieu(e),12); R.serie(x,s,e); L.duelVerif(S.active); try{ audio??=new AudioContext(); }catch{} repos(x.repos); } garde(); rendu(false); },
 'repos-plus':()=>{ const f=$('#repos')._fin; f.t+=15000; f.total=Math.max(f.total,f.t-Date.now()); eauRepos.remue(); }, 'repos-stop':finRepos, finir,
 abandon:()=>confirme('Abandonner la séance ?','Les séries notées dans cette séance seront perdues.','abandon-oui','Abandonner la séance'), 'abandon-oui':()=>{ S.active=null; garde(); finRepos(); ferme(); rendu(true); },
 sous:v=>{ sousSuivi=v; rendu(false); $('#sous').classList.add('entre'); },
 mesurer:()=>{ const m=S.logs[auj()]?.mens||{}; ouvre('Mes mensurations',`<form data-f="mens" style="display:grid;gap:1rem"><div class="grille2">${Object.entries(MENS).map(([k,t])=>champ(k,t,m[k]??'','cm')).join('')}</div><p class="s">Remplis seulement celles que tu suis. Taille : au niveau du nombril, sans rentrer le ventre.</p><p class="erreur" role="alert"></p><button class="btn fort plein">Enregistrer</button></form>`); },
 'photo-corps':()=>choisir('corps'),
 'voir-photo':v=>{ const p=imgs.find(x=>x.id===+v); ouvre(df(C.parse(p.date),{day:'numeric',month:'long',year:'numeric'}),`<img class="pleine" src="${p.src}" alt="Photo de progression">${p.kg?`<p>${nf(p.kg,1)} kg ce jour-là.</p>`:''}<button class="btn danger" data-a="suppr-photo" data-v="${p.id}">Supprimer cette photo</button>`); },
 'suppr-photo':async v=>{ await photos.retirer(+v); ferme(); vPhotos(); toast('Photo supprimée.'); },
 'sauve-photo':async()=>{ const f=$('form',sheet); const d=new FormData(f); try{ await photos.ajouter({id:Date.now(),date:d.get('d')||auj(),vue:d.get('vue'),src:brouillon.src,kg:C.pesees(S.logs).filter(x=>x.d<=(d.get('d')||auj())).at(-1)?.w??null}); }catch{ return toast('Photo non enregistrée : stockage plein ou bloqué.'); } vuePh=d.get('vue'); cmp=[null,null]; brouillon=null; ferme(); vPhotos(); toast('Photo ajoutée.'); },
 ajuster:()=>{ const c=cible(), r=C.tdeeReel(S.logs,auj()); S.profile.ajust=C.clamp((S.profile.ajust||1)*r/c.tdee,.8,1.2); garde(); rendu(false); toast(`Nouvelle cible : ${nf(cible().kcal)} kcal.`); },
 question:(v,e)=>demande(e.textContent), 'vide-chat':()=>{ S.chat=[]; garde(); rendu(false); },
 export:async()=>{ const b=await exporter(), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=`etiage-${auj()}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }, import:()=>$('#sauvegarde').click(),
 efface:()=>confirme('Tout effacer ?','Profil, pesées, repas, séances et photos seront supprimés de cet appareil. Exporte tes données avant si tu veux les garder.','efface-oui','Tout effacer'), 'efface-oui':async()=>{ await effacer().catch(()=>{}); location.reload(); },
};
document.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(b){ A[b.dataset.a]?.(b.dataset.v,b); return; } if(e.target===sheet) ferme(); });
const F={
 poids(f,er){ const w=num(f.w.value), d=f.d.value; if(!(w>=35&&w<=300)) return er('Indique un poids entre 35 et 300 kg.'); if(!d||d>auj()) return er('Choisis une date passée ou aujourd’hui.'); const av=dernier(); jour(d).w=w; garde(); ferme(); rendu(false); eauJauge?.remue(24); if(w<=S.profile.objectif&&av>S.profile.objectif){ gouttes(innerWidth/2,innerHeight/2,90); toast('Objectif atteint. Bravo.'); } else toast(w<av?`${nf(av-w,1)} kg de moins que la dernière fois.`:'Pesée enregistrée.'); },
 mesure(f,er){ const k=f.dataset.k, n=num(f.n.value); if(n===null||n<0||n>(k==='pas'?100000:16)) return er(k==='pas'?'Indique un nombre de pas valide.':'Indique une durée entre 0 et 16 h.'); jour(auj())[k]=k==='pas'?Math.round(n):n; garde(); ferme(); rendu(false); },
 aliment(f){ const g=num(f.gr.value); if(!(g>0&&g<5000)) return toast('Indique une quantité en grammes.'); ajoute({n:selFood.nom,gr:g,...C.macros(selFood,g)}); ferme(); rendu(false); toast(`${selFood.nom} ajouté.`); },
 libre(f,er){ const v=k=>num(f.elements[k].value)||0; if(!f.elements.n.value.trim()||!(v('k')>0)) return er('Indique au moins un nom et les calories.'); ajoute({n:f.elements.n.value.trim(),gr:v('gr'),k:v('k'),p:v('p'),g:v('g'),l:v('l')}); ferme(); rendu(false); },
 mens(f,er){ const m={}; for(const k in MENS){ const n=num(f[k].value); if(n){ if(n<10||n>250) return er(`Vérifie la valeur : ${MENS[k].toLowerCase()}.`); m[k]=n; } } if(!Object.keys(m).length) return er('Remplis au moins une mesure.'); jour(auj()).mens=m; garde(); ferme(); rendu(false); },
 cle(f){ const k=f.key.value.trim(); if(k&&!/^(gsk_|sk-ant-)/.test(k)){ $('.erreur',f).textContent='Une clé Groq commence par gsk_, une clé Claude par sk-ant-.'; return; } S.key=k; S.model=f.model.value; garde(); ferme(); rendu(false); toast(S.key?'Clé enregistrée.':'Clé retirée.'); },
 rien(){ A["sauve-photo"](); },
 chat(f){ demande(f.m.value); },
};
document.addEventListener('submit',e=>{ const f=e.target, k=f.dataset.f; if(!k) return; e.preventDefault(); F[k](f,m=>{ $('.erreur',f).textContent=m; }); });
document.addEventListener('keydown',e=>{ if(e.target.name==='m'&&e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){ e.preventDefault(); e.target.form.requestSubmit(); } });
document.addEventListener('input',e=>{ const t=e.target; if(t.dataset.set){ const [i,k,c]=t.dataset.set.split('.'); S.active.exos[i].sets[k][c]=num(t.value)??''; garde(); } if(t.type==='range'&&t.closest('.compare')) t.closest('.compare').style.setProperty('--p',t.value+'%'); });
document.addEventListener('change',async e=>{ const t=e.target;
  if(t.name==='theme'){ S.theme=t.value; garde(); theme(); }
  if(t.name==='sons'){ S.sons=t.value==='oui'; garde(); }
  if(t.name==='rythme2'){ S.profile.rythme=t.value; garde(); rendu(false); $$('dl.s dd',sheet)[2].textContent=nf(cible().kcal)+' kcal'; }
  if(t.name==='mens'&&t.type==='radio'){ mens=t.value; GRAPHES.mens($('[data-g=mens]')); }
  if(t.name==='vuePh'){ vuePh=t.value; cmp=[null,null]; vPhotos(); }
  if(t.id==='exoF'){ exoF=t.value; rendu(false); }
  if(t.dataset.cmp){ cmp[t.dataset.cmp]=+t.value; vPhotos(); }
  if(t.dataset.course){ S.shop[t.dataset.course]=t.checked; garde(); }
  if(t.id==='fichier'&&t.files[0]){ const f=t.files[0]; t.value=''; try{ brouillon={src:await reduire(f)}; }catch{ return toast('Image illisible. Essaie en JPEG ou PNG.'); }
    if(fichierPour==='repas') feuilleEstimation(); else ouvre('Nouvelle photo',`<img class="pleine" src="${brouillon.src}" alt="Aperçu"><form style="display:grid;gap:1rem" data-f="rien">${radio('vue',[['face','Face'],['profil','Profil'],['dos','Dos']],vuePh)}<label class="champ">Date<div class="saisie"><input type="date" name="d" value="${auj()}" max="${auj()}"></div></label><button type="button" class="btn fort plein" data-a="sauve-photo">Enregistrer la photo</button></form>`); }
  if(t.id==='sauvegarde'&&t.files[0]){ const f=t.files[0]; t.value=''; try{ await importer(f); location.reload(); }catch{ toast('Ce fichier n’est pas une sauvegarde Étiage.'); } }
});
let larg=innerWidth, rz; addEventListener('resize',()=>{ clearTimeout(rz); rz=setTimeout(()=>{ if(innerWidth!==larg){ larg=innerWidth; $$('[data-g]').forEach(e=>GRAPHES[e.dataset.g]?.(e)); } },150); });
let jourVu=auj(); setInterval(()=>{ const d=$('#duree'); if(d&&S.active) d.textContent=`${Math.floor((Date.now()-S.active.t0)/6e4)} min, `; if(auj()!==jourVu){ jourVu=dRepas=auj(); if(S.profile&&!ob&&!sheet.open) rendu(false); } },1000);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);

P=plus({ligneAliment,A,auj,cible,dernier,poids,depart,garde,rendu,aller,quand,vide,champ,radio,ajoute,feuilleQte,jourRepas:()=>dRepas,versRepas:d=>{ dRepas=d; tab==='repas'?rendu(true):aller('repas'); }});
Object.assign(A,P.A); Object.assign(F,P.F); L=elan({auj,missions:P.missions,ouvre,garde,rendu}); Object.assign(A,L.A); L.teinte(); L.verif(); R=rang({auj,depart,missions:P.missions,mois:L.sMois}); A.rangs=()=>{ sousSuivi='rang'; ferme(); tab==='suivi'?rendu(true):aller('suivi'); }; R.verif(); P.verif(true); save();

theme();
await Promise.race([Promise.all([document.fonts.load('700 40px Familjen'),document.fonts.load('600 16px Figtree')]),new Promise(r=>setTimeout(r,1200))]).catch(()=>{});
intro(); setTimeout(()=>{ // profil créé avant l’objectif daté : on repose la question une fois
  const p=S.profile; if(p&&!p.fin&&!S.vuDuree&&!S.active&&C.eligible(p,dernier())){ S.vuDuree=true; save(); debut(); } else rendu(true);
  if(new URLSearchParams(location.search).has('reset')){ history.replaceState(null,'',location.pathname); setTimeout(()=>A.efface(),calme.matches?0:1100); } },calme.matches?0:900);
if('serviceWorker' in navigator&&navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(performance.now()<20000&&!sheet.open&&!$('form')) location.reload(); },{once:true});
if('serviceWorker' in navigator&&location.protocol!=='file:') navigator.serviceWorker.register('sw.js').catch(()=>{});
