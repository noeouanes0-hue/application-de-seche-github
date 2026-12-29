import { FOODS, MEALS, SLOTS, SPLITS, PATTERNS, EXOS } from './data.js?v=10';

export const clamp = (x,a,b) => Math.min(b, Math.max(a, x));
export const iso = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const parse = s => { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d,12); };
export const addDays = (s,n) => { const d=parse(s); d.setDate(d.getDate()+n); return iso(d); };
export const diffDays = (a,b) => Math.round((parse(b)-parse(a))/864e5);
export const dow = s => (parse(s).getDay()+6)%7; // lundi = 0

export const RYTHMES = {
  simple:{ nom:'Simple', def:.10, prot:1.8, txt:'Faim quasi absente, compatible avec une vie sociale normale.' },
  normal:{ nom:'Normal', def:.18, prot:2.0, txt:'Le meilleur compromis entre vitesse et énergie à l’entraînement.' },
  agressif:{ nom:'Agressif', def:.25, prot:2.2, txt:'Rapide mais exigeant. À tenir 6 à 8 semaines, puis pause.' },
};
export const ACTIVITES = { peu:['Assis, je marche très peu',1.18], assis:['Plutôt assis',1.3], debout:['Souvent debout',1.45], physique:['Travail physique',1.6] };
export const KCAL_KG = 7700;

export const imc = (kg,cm) => kg/((cm/100)**2);
export const poidsImc = (i,cm) => i*((cm/100)**2);

export function bmr(p, kg) {
  if (p.gras) return Math.round(370 + 21.6*kg*(1-p.gras/100)); // Katch-McArdle
  return Math.round(10*kg + 6.25*p.taille - 5*p.age + (p.sexe==='h' ? 5 : -161)); // Mifflin-St Jeor
}
export const eligible = (p,kg) => p.age>=18 && imc(kg,p.taille)>=18.5;

const KCAL_PAS = .00045; // dépense nette par pas et par kg
export const PAS_MAX = 6000, PAS_MAX_PEU = 2000; // on ne compte pas sur une marche qui n’aura pas lieu

export function plan(p, kg, date=iso()) {
  const b = bmr(p,kg);
  const tdee = Math.round(b*(ACTIVITES[p.activite][1] + .03*p.jours.length)*(p.ajust||1));
  const r = RYTHMES[p.rythme];
  const maintien = !eligible(p,kg) || kg<=p.objectif;
  const plancher = Math.max(b, p.sexe==='h'?1500:1200);
  let deficit = 0, marche = 0;
  if (!maintien && p.fin) { // objectif daté : l’assiette d’abord, la marche ensuite
    const besoin = (kg-p.objectif)*KCAL_KG/Math.max(7, diffDays(date,p.fin));
    const total = Math.min(besoin, kg*.01*KCAL_KG/7);
    deficit = Math.max(0, Math.min(total, tdee*.3, tdee-plancher));
    marche = Math.min(Math.ceil((total-deficit)/(KCAL_PAS*kg)/500)*500, p.activite==='peu'?PAS_MAX_PEU:PAS_MAX);
    if (total-deficit<20) marche = 0;
  } else if (!maintien) {
    deficit = Math.min(tdee*r.def, kg*.01*KCAL_KG/7);       // jamais plus de 1 % du poids par semaine
    deficit = Math.max(0, Math.min(deficit, tdee-plancher)); // jamais sous le BMR
  }
  const kcal = Math.max(Math.round((tdee-deficit)/10)*10, maintien?0:Math.ceil(plancher/10)*10), bonus = marche*KCAL_PAS*kg;
  const ref = Math.min(kg, poidsImc(27,p.taille));
  const prot = Math.round((maintien?1.6:r.prot)*ref);
  const lip = Math.round(Math.max(40, .8*ref));
  const glu = Math.max(50, Math.round((kcal-prot*4-lip*9)/4));
  return { bmr:b, tdee, kcal, deficit:tdee-kcal, prot, lip, glu, maintien, plancher,
    marche, perte: maintien?0:Math.min(kg*.01, (Math.max(0,tdee-kcal)+bonus)*7/KCAL_KG), eau: Math.round(clamp(kg*35,1800,3500)/250)*250, pas: {peu:4000,assis:8000,debout:10000,physique:9000}[p.activite]+marche };
}

export function projection(p, kg, max=104) {
  const pts=[kg]; let w=kg;
  while (w>p.objectif+.05 && pts.length<=max) { const x=plan(p,w,addDays(iso(),7*(pts.length-1))); if (x.perte<.03) break; w=Math.max(p.objectif,w-x.perte); pts.push(w); }
  return { pts, semaines: w<=p.objectif+.05 ? pts.length-1 : null };
}

export const echeance = n => addDays(iso(), 7*n);
export const tient = (p, kg, n) => { const s=projection({...p,fin:echeance(n)},kg,n).semaines; return s!==null && s<=n; };
export function semainesMin(p, kg) { for (let n=1;n<=104;n++) if (tient(p,kg,n)) return n; return null; }
export function intensite(perte, kg) { const t=perte/kg; return t<.004?'simple':t<.007?'normal':'agressif'; }

// --- Repas -----------------------------------------------------------------
export const macros = (f,g) => ({ k:f.k*g/100, p:f.p*g/100, g:f.g*g/100, l:f.l*g/100 });
export const somme = l => l.reduce((a,x)=>({k:a.k+x.k,p:a.p+x.p,g:a.g+x.g,l:a.l+x.l}),{k:0,p:0,g:0,l:0});
const INTERDIT = { omni:'', sansporc:'k', vege:'vkp', vegan:'vkpdom' };
export const autorise = (food,p) => !([...INTERDIT[p.regime]].some(c=>food.fl.includes(c)) || (p.sansLactose && food.fl.includes('d')));
export const repasPossibles = (slot,p) => MEALS.filter(m=>m.slot===slot && m.ing.every(i=>autorise(FOODS[i.f],p)));

const arrondi = (f,g) => f.u ? Math.max(f.u/(f.u>=60?2:1), Math.round(g/(f.u/(f.u>=60?2:1)))*(f.u/(f.u>=60?2:1))) : g<20 ? Math.max(1,Math.round(g)) : Math.round(g/5)*5;
const tot = ing => somme(ing.map(i=>macros(FOODS[i.f],i.g)));

function adapter(meal, K, P) {
  const ing = meal.ing.map(i=>({...i, base:i.g, g: i.r==='F' ? i.g*clamp(K/550,.5,1.5) : i.g }));
  const sub = r => ing.filter(i=>r.includes(i.r));
  const fix=tot(sub('FV')), pr=tot(sub('P')), gl=tot(sub('C'));
  // deux inconnues (protéine, glucides), deux cibles (protéines, calories)
  const det = pr.p*gl.k - gl.p*pr.k;
  const a = clamp(((P-fix.p)*gl.k - gl.p*(K-fix.k))/det, .45, 2.1);
  const b = clamp((K-fix.k-a*pr.k)/gl.k, .3, 2.6);
  ing.forEach(i=>{ if(i.r==='P') i.g*=a; if(i.r==='C') i.g*=b; });
  return ing;
}
const hash = s => { let h=2166136261; for (const c of s) h=Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; };

export function menu(date, p, cible, swaps={}) {
  const jour = diffDays('2024-01-01',date);
  const repas = Object.keys(SLOTS).map(slot=>{
    const opts=repasPossibles(slot,p), dep=hash(slot)%opts.length;
    const m=opts[(dep+jour+(swaps[slot]||0))%opts.length];
    return { slot, id:m.id, nom:m.nom, prep:m.prep, nb:opts.length, ing:adapter(m, cible.kcal*SLOTS[slot].part, cible.prot*SLOTS[slot].part) };
  });
  // corrige l’écart restant de la journée sur les féculents et les lipides
  for (let n=0;n<4;n++) {
    const all=repas.flatMap(r=>r.ing), ecart=cible.kcal-tot(all).k, aj=all.filter(i=>n>1||i.r==='C'||i.r==='F'), k=tot(aj).k;
    const borne={C:[.2,3],F:[.25,2],V:[.5,1.5],P:[.5,2.2]};
    aj.forEach(i=>{ i.g=clamp(i.g*(1+ecart/k), i.base*borne[i.r][0], i.base*borne[i.r][1]); });
  }
  repas.forEach(r=>{ r.ing.forEach(i=>i.g=arrondi(FOODS[i.f],i.g)); r.t=tot(r.ing); });
  return repas;
}

export function courses(debut, n, p, cible, swaps) {
  const acc={};
  for (let i=0;i<n;i++) { const d=addDays(debut,i); menu(d,p,cible,swaps[d]).forEach(r=>r.ing.forEach(x=>acc[x.f]=(acc[x.f]||0)+x.g)); }
  const out={}; for (const [f,g] of Object.entries(acc)) (out[FOODS[f].rayon]??=[]).push({f,g});
  return out;
}

// --- Entraînement ----------------------------------------------------------
export function seance(date, p, swaps={}) {
  const jours=[...p.jours].sort(), i=jours.indexOf(dow(date));
  if (i<0 || !SPLITS[jours.length]) return null;
  return construire(jours.length, i, p, swaps);
}
export function construire(nb, i, p, swaps={}) {
  const s=SPLITS[nb][i], lieu=p.lieu==='maison'?1:0, base={debutant:2,intermediaire:3,avance:4}[p.niveau];
  const pris=new Set();
  const exos=s.pat.map((pat,n)=>{
    const o=PATTERNS[pat][lieu], cle=`${nb}-${i}-${pat}`;
    let k=(s.v+(swaps[cle]||0))%o.length;
    for (let t=0;t<o.length && pris.has(o[k]);t++) k=(k+1)%o.length;
    const e=EXOS[o[k]]; pris.add(e.id);
    const temps=['planche','chaise'].includes(e.id);
    return { ...e, cle, choix:o.length, series: e.gros&&n<3 ? Math.max(3,base) : Math.min(3,Math.max(2,base)),
      reps: temps?[30,60]:e.gros?[6,10]:[10,15], temps, repos: e.gros?150:75 };
  });
  return { nom:s.nom, focus:s.focus, exos, duree: Math.round(exos.reduce((a,e)=>a+e.series*(e.repos+45),0)/60)+8 };
}
export function dernierePerf(sessions, id) {
  for (let i=sessions.length-1;i>=0;i--) { const e=sessions[i].exos.find(x=>x.id===id); const s=e?.sets.filter(x=>x.ok); if (s?.length) return { date:sessions[i].date, sets:s }; }
  return null;
}
export function conseilCharge(perf, exo) {
  if (!perf) return null;
  const kg=Math.max(...perf.sets.map(s=>s.kg||0));
  const top=perf.sets.length>=exo.series && perf.sets.every(s=>s.r>=exo.reps[1]);
  if (exo.pc || !kg) return top ? {kg, txt:'Objectif atteint : ralentis la descente ou ajoute 2 répétitions.'} : {kg, txt:'Vise une répétition de plus.'};
  return top ? {kg:kg+(exo.gros?2.5:1), txt:`Monte à ${String(kg+(exo.gros?2.5:1)).replace('.',',')} kg.`} : {kg, txt:'Garde la charge, gagne une répétition.'};
}
export const e1rm = s => (s.kg||0)*(1+Math.min(s.r,12)/30);

// --- Tendances -------------------------------------------------------------
export const pesees = logs => Object.keys(logs).filter(d=>logs[d].w).sort().map(d=>({d,w:logs[d].w}));
export function lissage(l, a=.25) { let s; return l.map(x=>({d:x.d,w:s=s===undefined?x.w:s+(1-(1-a)**Math.max(1,x.gap||1))*(x.w-s)})); }
export function poidsMoyen(logs, today, defaut) {
  const l=pesees(logs).filter(x=>x.d<=today); if(!l.length) return defaut;
  const fin=l.at(-1).d, r=l.filter(x=>diffDays(x.d,fin)<7); return r.reduce((a,x)=>a+x.w,0)/r.length;
}
export function pente(logs, today, fenetre=21) { // kg par semaine
  const l=pesees(logs).filter(x=>x.d<=today && diffDays(x.d,today)<fenetre);
  if (l.length<4 || diffDays(l[0].d,l.at(-1).d)<7) return null;
  const xs=l.map(x=>diffDays(l[0].d,x.d)), n=l.length, mx=xs.reduce((a,b)=>a+b)/n, my=l.reduce((a,x)=>a+x.w,0)/n;
  return 7*l.reduce((a,x,i)=>a+(xs[i]-mx)*(x.w-my),0)/xs.reduce((a,x)=>a+(x-mx)**2,0);
}
export const totalJour = log => somme(log?.foods||[]);
// Maintenance réelle = ce que tu manges + ce que ton poids révèle
export function tdeeReel(logs, today) {
  const j=[]; for(let i=1;i<=21;i++){ const t=totalJour(logs[addDays(today,-i)]).k; if(t>800) j.push(t); }
  const s=pente(logs,today); if (j.length<10 || s===null) return null;
  return Math.round(j.reduce((a,b)=>a+b)/j.length - s*KCAL_KG/7);
}
export function serie(logs, today) {
  const actif=d=>{const l=logs[d]; return !!l&&(!!l.w||!!l.foods?.length||!!l.seance||!!l.eau);};
  let d=actif(today)?today:addDays(today,-1), n=0; while(actif(d)){n++;d=addDays(d,-1);} return n;
}
