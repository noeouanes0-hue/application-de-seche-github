import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/calc.js'; import { FOODS, MEALS, SPLITS, PATTERNS, EXOS } from '../js/data.js';
const P={sexe:'h',age:28,taille:178,objectif:74,activite:'assis',rythme:'normal',jours:[0,2,4],niveau:'intermediaire',lieu:'salle',regime:'omni'};
test('données cohérentes',()=>{ for(const m of MEALS) for(const i of m.ing) assert.ok(FOODS[i.f],m.id+i.f);
  for(const o of Object.values(PATTERNS)) for(const l of o) for(const e of l) assert.ok(EXOS[e],e);
  for(const s of Object.values(SPLITS)) for(const x of s) for(const p of x.pat) assert.ok(PATTERNS[p],p);
  for(const f of Object.values(FOODS)) if(!['biere','vin'].includes(f.id)) assert.ok(Math.abs(f.p*4+f.g*4+f.l*9-f.k)<Math.max(20,f.k*.2),`${f.id} ${f.p*4+f.g*4+f.l*9} vs ${f.k}`); });
test('Mifflin-St Jeor',()=>assert.equal(C.bmr({...P},82),Math.round(820+1112.5-140+5)));
test('déficit borné',()=>{ for(const sexe of ['h','f']) for(const kg of [55,70,90,130]) for(const rythme of Object.keys(C.RYTHMES)) for(const activite of Object.keys(C.ACTIVITES)) {
  const p={...P,sexe,rythme,activite,taille:165,objectif:52}, x=C.plan(p,kg); assert.ok(x.kcal>=x.bmr-5); assert.ok(x.kcal<=x.tdee+5); assert.ok(x.perte<=kg*.0101); }});
test('pas de déficit pour mineur ou maigreur',()=>{ assert.ok(C.plan({...P,age:16},90).maintien); assert.ok(C.plan({...P,objectif:40},55).maintien); });
test('menus proches des cibles',()=>{ let pire=0,pp=0,n=0,bad=0; for(const regime of ['omni','sansporc','vege','vegan']) for(const sansLactose of [false,true]) for(const [kg,sexe,taille] of [[55,'f',160],[70,'f',165],[82,'h',178],[110,'h',185]]) for(const rythme of ['simple','agressif']) {
  const p={...P,sexe,taille,regime,sansLactose,rythme,objectif:50}, c=C.plan(p,kg);
  for(let i=0;i<40;i++){ const t=C.somme(C.menu(C.addDays('2026-01-01',i),p,c).map(r=>r.t)); const e=Math.abs(t.k-c.kcal)/c.kcal, q=t.p/c.prot; n++; pire=Math.max(pire,e); pp=pp||q; pp=Math.min(pp,q); if(e>.06||q<.85) bad++; } }
  console.log({pire,protMin:pp,horsTol:bad/n}); assert.ok(pire<.12); assert.ok(pp>.75); assert.ok(bad/n<.05); });
test('séances sans doublon',()=>{ for(let n=1;n<=6;n++) for(const lieu of ['salle','maison']) for(let i=0;i<n;i++){ const s=C.construire(n,i,{...P,lieu}); const ids=s.exos.map(e=>e.id); assert.equal(new Set(ids).size,ids.length,`${n} ${i} ${lieu} ${ids}`);} });
test('pente et maintenance réelle',()=>{ const logs={}; for(let i=0;i<21;i++) logs[C.addDays('2026-03-21',-i)]={w:80+i*.1,foods:[{k:2000,p:1,g:1,l:1}]}; assert.ok(Math.abs(C.pente(logs,'2026-03-21')+.7)<1e-6); assert.equal(C.tdeeReel(logs,'2026-03-21'),2770); });
test('projection atteint l’objectif',()=>assert.ok(C.projection(P,82).semaines>8));
test('objectif daté : atteint à temps, limites tenues',()=>{ for(const sexe of ['h','f']) for(const kg of [65,84,120]) for(const perdre of [2,6,10]) for(const n of [2,6,10,20,40]) {
  const p={...P,sexe,taille:165,objectif:kg-perdre,fin:C.echeance(n)}, x=C.plan(p,kg); assert.ok(x.kcal>=x.plancher); assert.ok(x.perte<=kg*.0101); assert.ok(x.pas<=8000+C.PAS_MAX);
  if(C.tient(p,kg,n)) assert.ok(Math.abs(x.perte-perdre/n)<.12,`${kg} ${perdre} ${n} ${x.perte}`); const m=C.semainesMin(p,kg); if(m) assert.ok(C.tient(p,kg,m)); } });

test('marche très peu : dépense plus basse, peu de pas, durée plus longue',()=>{ const p={...P,age:18,taille:190,objectif:79,jours:[0,2,4,6],fin:C.echeance(30)}, a=C.plan(p,104), q={...p,activite:'peu'}, b=C.plan(q,104);
  assert.ok(b.tdee>2650&&b.tdee<2900,b.tdee); assert.ok(b.tdee<a.tdee-200); assert.ok(b.kcal>=b.plancher); assert.ok(b.pas<=6000); assert.ok(!C.tient(q,104,30)); assert.ok(C.semainesMin(q,104)>C.semainesMin(p,104)); });

test('aliments en plus : valeurs plausibles, identifiants uniques',async()=>{ const A=(await import('../js/aliments.js')).default; assert.ok(A.length>300); assert.equal(new Set(A.map(f=>f.id)).size,A.length);
  for(const f of A){ assert.ok([f.k,f.p,f.g,f.l,f.portion].every(Number.isFinite),f.nom); assert.ok(f.p+f.g+f.l<=101,f.nom); if(!/alcool/.test(f.mots)&&!/Vinaigre/.test(f.nom)) assert.ok(Math.abs(f.p*4+f.g*4+f.l*9-f.k)<=Math.max(12,f.k*.1),f.nom); } });
