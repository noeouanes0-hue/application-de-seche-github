// Une seule matière pour toute l’appli : une eau qui monte, descend et réagit.
export const calme=matchMedia('(prefers-reduced-motion: reduce)');
const memoire={};
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export class Eau {
  constructor(cv,{cle,niveau=0,de,paint,duree,amp=5}={}){
    this.cv=cv; this.x=cv.getContext('2d'); this.cle=cle; this.cible=niveau; this.n=de??memoire[cle]??0; this.v=0; this.paint=paint; this.base=amp; this.amp=amp+(Math.abs(this.n-niveau)>.01?14:0); this.t=Math.random()*9; this.duree=duree;
    this.taille(); this.ro=new ResizeObserver(()=>this.taille()); this.ro.observe(cv);
    this.vu=true; this.io=new IntersectionObserver(e=>{ const v=e.at(-1).isIntersecting; if(v&&!this.vu){this.vu=v;this.go();} this.vu=v; }); this.io.observe(cv);
    this.couleurs(); if(calme.matches) this.n=niveau; this.go();
  }
  couleurs(){ this.c=[css('--eau-1'),css('--eau-2'),css('--eau-3')]; this.ink=css('--encre'); this.dans=css('--dans-eau'); }
  taille(){ const r=this.cv.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1); this.w=r.width; this.h=r.height; this.cv.width=r.width*d; this.cv.height=r.height*d; this.x.setTransform(d,0,0,d,0,0); if(calme.matches&&this.c) this.dessine(); }
  vers(n){ this.cible=n; this.amp=Math.min(26,this.amp+14); if(calme.matches){this.n=n;this.dessine();} }
  remue(f=18){ this.amp=Math.min(30,this.amp+f); }
  go(){ cancelAnimationFrame(this.raf); this.last=performance.now(); const f=now=>{ if(!this.cv.isConnected){this.ro.disconnect();this.io.disconnect();return;} if(!this.vu) return;
      const dt=Math.min(.04,(now-this.last)/1000); this.last=now; this.t+=dt;
      if(!calme.matches){ this.v+=((this.cible-this.n)*16-this.v*6.5)*dt; this.n+=this.v*dt; this.amp+=(this.base-this.amp)*dt*1.3; }
      if(this.cle) memoire[this.cle]=this.n; this.dessine(); if(!calme.matches) this.raf=requestAnimationFrame(f); }; this.raf=requestAnimationFrame(f); }
  onde(k,ph,dy){ const {x,w,h}=this, y=h*(1-this.n)+dy, a=this.amp; x.beginPath(); x.moveTo(0,h); for(let i=0;i<=w+6;i+=6) x.lineTo(i,y+Math.sin(i*.011*k+this.t*1.7+ph)*a+Math.sin(i*.023*k-this.t*1.1+ph*2)*a*.45); x.lineTo(w+6,h); x.closePath(); }
  dessine(){ const {x,w,h,c}=this; if(!w) return; x.clearRect(0,0,w,h);
    if(this.n>.001){ x.globalAlpha=.35; x.fillStyle=c[0]; this.onde(.8,2,-7); x.fill(); x.globalAlpha=1; }
    this.paint?.(x,w,h,this.ink,this);
    if(this.n<=.001) return;
    const g=x.createLinearGradient(0,h*(1-this.n),0,h); g.addColorStop(0,c[1]); g.addColorStop(1,c[2]);
    x.fillStyle=g; this.onde(1,0,0); x.fill();
    if(this.paint){ x.save(); this.onde(1,0,0); x.clip(); this.paint(x,w,h,this.dans,this); x.restore(); } }
}
export function gouttes(cx,cy,n=26){
  if(calme.matches) return; const cv=document.createElement('canvas'); cv.className='gouttes'; document.body.append(cv);
  const w=cv.width=innerWidth, h=cv.height=innerHeight, x=cv.getContext('2d'), cols=[css('--eau-1'),css('--eau-2'),css('--ambre')];
  const l=Array.from({length:n},(_,i)=>{ const a=-Math.PI/2+(Math.random()-.5)*2.4, v=160+Math.random()*340; return {x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2+Math.random()*5,c:cols[i%3]}; });
  let last=performance.now(), t=0; requestAnimationFrame(function f(now){ const dt=Math.min(.04,(now-last)/1000); last=now; t+=dt; x.clearRect(0,0,w,h);
    for(const p of l){ p.vy+=900*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; x.globalAlpha=Math.max(0,1-t/1.1); x.fillStyle=p.c; x.beginPath(); x.ellipse(p.x,p.y,p.r,p.r*1.25,Math.atan2(p.vy,p.vx)-Math.PI/2,0,7); x.fill(); }
    t<1.1?requestAnimationFrame(f):cv.remove(); });
}
