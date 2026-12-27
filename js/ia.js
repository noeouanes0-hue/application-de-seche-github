import { S } from './store.js?v=5';
// Appel direct du navigateur vers l’API Claude, avec la clé personnelle de l’utilisateur (pas de serveur).
async function appel(body){
  let r; try { r=await fetch('https://api.anthropic.com/v1/messages',{ method:'POST', headers:{ 'content-type':'application/json','x-api-key':S.key,'anthropic-version':'2023-06-01','anthropic-beta':'server-side-fallback-2026-07-01','anthropic-dangerous-direct-browser-access':'true' },
    body:JSON.stringify({ model:S.model, max_tokens:16000, fallbacks:'default', ...body }), signal:AbortSignal.timeout(180000) });
  } catch(e){ throw new Error(e.name==='TimeoutError'?'Claude met trop de temps à répondre. Réessaie.':'Connexion impossible. Vérifie ton réseau puis réessaie.'); }
  const j=await r.json().catch(()=>null);
  if(!r.ok) throw new Error({401:'Clé API refusée. Vérifie-la dans les réglages.',403:'Cette clé n’a pas accès à ce modèle.',429:'Limite d’utilisation atteinte. Réessaie dans une minute.',529:'Claude est surchargé. Réessaie dans un instant.'}[r.status]||`Erreur ${r.status} : ${j?.error?.message||'réponse inattendue'}`);
  if(j.stop_reason==='refusal') throw new Error('Claude a préféré ne pas répondre à cette demande. Reformule-la.');
  const t=j.content.filter(b=>b.type==='text').map(b=>b.text).join('').trim();
  if(!t||j.stop_reason==='schema_enforcement_failed') throw new Error('Réponse illisible. Réessaie.');
  return t;
}
export const discuter=(contexte,messages)=>appel({ output_config:{effort:'low'}, messages,
  system:`Tu es le coach de l'application Étiage, qui aide à perdre du gras en gardant le muscle. Réponds en français, en tutoyant, en 150 mots maximum sauf si on te demande un plan détaillé. Appuie-toi sur les données ci-dessous et cite les chiffres utiles. Sois direct et bienveillant, sans culpabiliser un écart. Utilise seulement du texte, du **gras** et des listes à tirets.
Ne propose jamais moins de calories que le plancher indiqué, ni jeûne prolongé, déshydratation ou produit brûle-graisse. Si la personne est mineure, en maigreur, enceinte, malade, ou si ses messages évoquent un trouble alimentaire, ne parle pas de déficit et oriente vers un professionnel de santé.

DONNÉES
${contexte}` });
export async function analyserPhoto(dataUrl,note){
  const n={type:'number'}, str={type:'string'};
  const t=await appel({ output_config:{ effort:'low', format:{ type:'json_schema', schema:{ type:'object', additionalProperties:false, required:['aliments','remarque'], properties:{ remarque:str, aliments:{ type:'array', items:{ type:'object', additionalProperties:false, required:['nom','grammes','kcal','proteines','glucides','lipides'], properties:{ nom:str, grammes:n, kcal:n, proteines:n, glucides:n, lipides:n } } } } } } },
    messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:dataUrl.split(',')[1]}},{type:'text',text:`Estime les aliments visibles dans ce repas : nom en français, poids en grammes, et valeurs totales pour ce poids (pas pour 100 g). Compte les matières grasses de cuisson probables. Dans « remarque », dis en une phrase ce qui est incertain. Si l'image ne montre pas de nourriture, renvoie une liste vide.${note?` Précision de la personne : ${note}`:''}`}]}] });
  let j; try { j=JSON.parse(t); } catch { throw new Error('Réponse illisible. Réessaie.'); }
  return j;
}
