import { calme } from './water.js?v=10';
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const nf=(n,d=0)=>new Intl.NumberFormat('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n);
export const num=s=>{ const n=parseFloat(String(s).replace(',','.').replace(/\s/g,'')); return Number.isFinite(n)?n:null; };
export const df=(d,o)=>new Intl.DateTimeFormat('fr-FR',o).format(d);
const P={
 jour:'<path d="M12 3s6.5 6.7 6.5 11.2A6.5 6.5 0 0 1 12 21a6.5 6.5 0 0 1-6.5-6.8C5.5 9.7 12 3 12 3Z"/><path d="M8.8 14.5c.2 1.7 1.4 2.9 3.2 3.2"/>',
 repas:'<path d="M3.5 11h17a8.5 8.5 0 0 1-5.5 7.9V20H9v-1.1A8.5 8.5 0 0 1 3.5 11Z"/><path d="M8.5 7.5c-1-1.3 1-2.2 0-3.5M12.5 7.5c-1-1.3 1-2.2 0-3.5M16.5 7.5c-1-1.3 1-2.2 0-3.5"/>',
 seance:'<path d="M8 12h8M5.5 7v10M8 5.5v13M16 5.5v13M18.5 7v10M3 10.5v3M21 10.5v3"/>',
 suivi:'<path d="M4 4v16h16"/><path d="m7.5 9 3.5 4 3-2 5 5.5"/>',
 coach:'<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-6l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5Z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
 reglages:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', moins:'<path d="M5 12h14"/>', ok:'<path class="coche" pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>',
 swap:'<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>', g:'<path d="m14.5 5-7 7 7 7"/>', d:'<path d="m9.5 5 7 7-7 7"/>', photo:'<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
 liste:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', chrono:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5"/>', envoyer:'<path d="M12 19V5M6 11l6-6 6 6"/>', pas:'<path d="M7 4c2 0 3 2 3 4.5S9 13 7.5 13 5 11 4.5 8.5 5.5 4 7 4ZM6 15.5l3.5-.5c.5 2-.2 4-1.5 4s-2-1.5-2-3.5ZM17 6c1.5 0 3 2 2.5 4.5S18 15 16.5 15 14 13 14 10.5 15 6 17 6ZM14.5 17l3.5.5c0 2-.7 3.5-2 3.5s-2-2-1.5-4Z"/>', nuit:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z"/>', poubelle:'<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7"/>', code:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.5 9v6M16 9v6"/>', cherche:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>'
};
export const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// Barres et compteurs : chaque rendu repart de la valeur précédente
const avant={};
export const barre=(cle,val,max,cl='')=>`<span class="barre ${cl}${val>max*1.05?' trop':''}"><i data-w="${cle}:${Math.min(100,max?val/max*100:0).toFixed(1)}"></i></span>`;
export const compte=(cle,val,d=0)=>`<span class="n" data-n="${cle}:${val}:${d}">${nf(val,d)}</span>`;
export function anime(r=document){
  $$('[data-w]',r).forEach(e=>{ const [k,v]=e.dataset.w.split(':'); e.style.width=(avant[k]??0)+'%'; avant[k]=+v; e.offsetWidth; e.style.width=v+'%'; });
  $$('[data-n]',r).forEach(e=>{ const [k,v,d]=e.dataset.n.split(':'), a=avant['n'+k]??0, b=+v; avant['n'+k]=b; if(a===b||calme.matches) return; const t0=performance.now();
    (function f(t){ const q=Math.min(1,Math.max(0,(t-t0)/800)), z=1-(1-q)**4; e.textContent=nf(a+(b-a)*z,+d); if(q<1&&e.isConnected) requestAnimationFrame(f); else e.textContent=nf(b,+d); })(t0); });
}
let tt; export function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('on'),2800); }
export const sheet=$('#sheet');
export function ouvre(titre,html){ sheet.innerHTML=`<div class="tete"><h2 id="sheet-t">${titre}</h2><button class="rond" data-a="ferme" aria-label="Fermer">${ic('x')}</button></div><div class="corps">${html}</div>`; if(!sheet.open) sheet.showModal(); anime(sheet); }
export const ferme=()=>sheet.open&&sheet.close();

// Graphique : séries de {x (jour), y}, lecture au doigt ou à la souris
export function graphe(el,{pts=[],trend=[],prev=[],but,unite='',d=1,label,barres,cible}){
  const W=Math.max(280,el.clientWidth), H=230, g=44, b=26, ys=[...pts,...trend,...prev].map(p=>p.y); if(but!=null) ys.push(but); if(cible) ys.push(cible); if(barres) ys.push(0);
  const xs=[...pts,...trend,...prev].map(p=>p.x); let x0=Math.min(...xs), x1=Math.max(...xs); if(x0===x1){x0-=1;x1+=1;}
  let y0=Math.min(...ys), y1=Math.max(...ys); const m=(y1-y0||2)*.1; y1+=m; if(!barres) y0-=m;
  const pas=(y1-y0)/4, mag=10**Math.floor(Math.log10(pas)), st=[1,2,5,10].map(k=>k*mag).find(k=>k>=pas);
  const X=x=>g+(x-x0+(barres?.5:0))/(x1-x0+(barres?1:0))*(W-g-10), Y=y=>10+(y1-y)/(y1-y0)*(H-b-10);
  const chemin=l=>l.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1)).join('');
  let s=''; for(let v=Math.ceil(y0/st)*st;v<=y1;v+=st) s+=`<line class="grille" x1="${g}" x2="${W-10}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${g-8}" y="${Y(v)+4}" text-anchor="end">${nf(v,st<1?1:0)}</text>`;
  const jd=x=>df(new Date(x*864e5+432e5),{day:'numeric',month:'short',timeZone:'UTC'});
  s+=`<text x="${g}" y="${H-4}">${jd(x0)}</text><text x="${W-10}" y="${H-4}" text-anchor="end">${jd(x1)}</text>`;
  if(barres){ const bw=Math.min(26,(W-g)/(x1-x0+1)*.62); s+=pts.map((p,i)=>`<rect class="col${cible&&p.y>cible*1.05?' trop':''}" style="--i:${i}" x="${X(p.x)-bw/2}" y="${Y(p.y)}" width="${bw}" height="${Math.max(0,Y(0)-Y(p.y))}" rx="3"/>`).join(''); }
  const q=but??cible; if(q!=null) s+=`<line class="but" x1="${g}" x2="${W-10}" y1="${Y(q)}" y2="${Y(q)}"/><text class="fort" x="${W-10}" y="${Y(q)-6}" text-anchor="end">${but!=null?'objectif':'cible'} ${nf(q,but!=null?d:0)}</text>`;
  if(!barres){ if(prev.length>1) s+=`<path class="prev" d="${chemin(prev)}"/>`; s+=pts.map(p=>`<circle class="pt" cx="${X(p.x)}" cy="${Y(p.y)}" r="2.5"/>`).join(''); const l=trend.length?trend:pts; if(l.length>1) s+=`<path class="ligne" pathLength="1" d="${chemin(l)}"/>`; }
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${s}<g class="curseur" hidden><line y1="10" y2="${H-b}"/><circle r="5"/></g></svg><output hidden></output>`;
  const cur=$('.curseur',el), out=$('output',el); if(!pts.length) return;
  const bouge=e=>{ const r=el.getBoundingClientRect(), px=(e.clientX-r.left)*W/r.width, p=pts.reduce((a,c)=>Math.abs(X(c.x)-px)<Math.abs(X(a.x)-px)?c:a); cur.removeAttribute('hidden'); out.hidden=false; $('line',cur).setAttribute('x1',X(p.x)); $('line',cur).setAttribute('x2',X(p.x)); $('circle',cur).setAttribute('cx',X(p.x)); $('circle',cur).setAttribute('cy',Y(p.y)); out.textContent=`${jd(p.x)} : ${nf(p.y,barres?0:d)} ${unite}`; out.style.left=Math.min(Math.max(X(p.x)/W*100,18),82)+'%'; };
  el.onpointermove=el.onpointerdown=bouge; el.onpointerleave=()=>{cur.setAttribute('hidden','');out.hidden=true;};
}
