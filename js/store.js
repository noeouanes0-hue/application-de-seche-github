const CLE='etiage.v1';
const VIDE=()=>({ profile:null, logs:{}, swaps:{}, exoSwaps:{}, sessions:[], active:null, chat:[], shop:{}, perso:[], succes:[], theme:'nuit', key:'', model:'claude-opus-5-6' });
export let S=lire();
function lire(){ try { return {...VIDE(), ...JSON.parse(localStorage.getItem(CLE)||'{}')}; } catch { return VIDE(); } }
export function save(){ try { localStorage.setItem(CLE, JSON.stringify(S)); return true; } catch { return false; } }
export const jour=d=>(S.logs[d]??={});
export function effacer(){ S=VIDE(); localStorage.removeItem(CLE); return photos.vider(); }

let db;
const ouvrir=()=>db??=new Promise((ok,ko)=>{ const r=indexedDB.open('etiage',1); r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'}); r.onsuccess=()=>ok(r.result); r.onerror=()=>{db=null;ko(r.error);}; });
const tx=async(mode,fn)=>{ const d=await ouvrir(); return new Promise((ok,ko)=>{ const t=d.transaction('photos',mode), r=fn(t.objectStore('photos')); t.oncomplete=()=>ok(r?.result); t.onerror=t.onabort=()=>ko(t.error); }); };
export const photos={
  tout:async()=>(await tx('readonly',s=>s.getAll())).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id),
  ajouter:p=>tx('readwrite',s=>s.put(p)), retirer:id=>tx('readwrite',s=>s.delete(id)), vider:()=>tx('readwrite',s=>s.clear()) };

export async function reduire(file,max=1280){
  const url=URL.createObjectURL(file);
  try { const im=new Image(); im.src=url; await im.decode(); const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
    const c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*k); c.height=Math.round(im.naturalHeight*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',.85);
  } finally { URL.revokeObjectURL(url); }
}
export async function exporter(){
  const {key,active,...data}=S; // la clé API ne quitte jamais l’appareil
  return new Blob([JSON.stringify({app:'etiage',v:1,data,photos:await photos.tout()})],{type:'application/json'});
}
const DATE=/^\d{4}-\d{2}-\d{2}$/;
export async function importer(file){
  const j=JSON.parse(await file.text());
  if (j?.app!=='etiage'||!j.data?.profile||typeof j.data.logs!=='object') throw new Error('format');
  const ph=(j.photos||[]).filter(p=>DATE.test(p.date)&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.src)&&Number.isFinite(p.id)&&['face','profil','dos'].includes(p.vue));
  for (const d of Object.keys(j.data.logs)) if(!DATE.test(d)) delete j.data.logs[d];
  S={...VIDE(),...j.data,key:S.key,active:null}; save(); await photos.vider(); for (const p of ph) await photos.ajouter(p);
}
