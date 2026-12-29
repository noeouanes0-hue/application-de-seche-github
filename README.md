# Étiage

Une application de sèche en français : calories, menus, musculation, photos et coach. Elle fonctionne dans le navigateur, s’installe sur le téléphone et marche hors connexion. Il n’y a ni compte ni serveur.

*L’étiage est le niveau le plus bas d’un cours d’eau. Ici, ton poids est un niveau d’eau qui descend vers ton objectif.*

![Aperçu de l’application en noir et blanc](docs/apercu.png)

## Ce qu’elle fait

- **Objectif daté** : tu donnes les kilos à perdre et la durée. L’appli calcule les calories, les pas et le rythme, et te dit si le délai est trop court.
- **Programme** : BMR (Mifflin-St Jeor, ou Katch-McArdle si tu connais ta masse grasse), dépense totale, cible calorique, protéines, glucides, lipides et date d’objectif. Le calcul est refait chaque jour selon ton poids et le temps restant.
- **Repas** : quatre repas par jour ajustés à ta cible au gramme près, échangeables, avec régime (tout, sans porc, végétarien, végan, sans laitages), base d’aliments et liste de courses sur 7 jours.
- **Séances** : programme de 1 à 6 jours, en salle ou à la maison, charges, minuteur de repos, records et conseils de progression.
- **Missions** : une liste à cocher chaque jour, remplie automatiquement, avec énergie, faim et humeur.
- **Élan** : un anneau par jour (séance ou repos prévu, protéines, eau, sommeil), un duel avec la dernière séance, des finitions et une médaille par mois. Pas de hasard, et rien ne se perd.
- **Rangs** : de Fer à Légende, XP, quêtes de la semaine et médaille par exercice. L’XP vient de l’entraînement et de la récupération, jamais des calories ni du poids perdu.
- **Suivi** : poids et tendance, feuille de route par semaine, calendrier, bilan partageable en image, photos avant/après, mensurations et masse grasse estimée, nutrition, force, succès.
- **Outils** : lecteur de code-barres, cardio, séance libre, bibliothèque d’exercices, calcul des disques, rappels dans l’agenda, guides.
- **Coach** : analyse automatique de tes données, sans configuration. En option, discussion avec une IA et estimation d’un repas en photo, avec une clé Groq (gratuite) ou Claude.

## La mettre en ligne avec GitHub Pages

Avec un compte GitHub gratuit, le dépôt doit être public (**Settings**, **General**, **Change visibility**).

1. Ouvre **Settings**, puis **Pages**.
2. Sous *Build and deployment*, choisis **Deploy from a branch**, la branche `gh-pages` et le dossier `/ (root)`, puis **Save**.
3. Après une minute environ, l’appli est sur `https://noeouanes0-hue.github.io/application-de-seche-github/`.

Sur le téléphone, ouvre ce lien puis choisis **Ajouter à l’écran d’accueil**.

## Lancer en local

```sh
npm start   # http://localhost:8080
npm test    # calculs, menus et séances
```

Aucune dépendance à installer, aucune étape de compilation.

## Garde-fous

Le déficit se calcule sur la dépense totale. La cible ne descend jamais sous le BMR, ni sous 1 500 kcal (homme) ou 1 200 kcal (femme), et la perte prévue reste sous 1 % du poids par semaine. Avant 18 ans ou sous un IMC de 18,5, l’appli propose un maintien, sans déficit.

Les résultats sont des estimations et ne remplacent pas un avis médical.

## Données et IA

Tout est stocké dans le navigateur. Vider ses données efface le suivi : exporte une sauvegarde depuis les réglages.

L’IA est facultative et demande ta propre clé : Groq (plan gratuit limité par jour, modèle Qwen 3.8 27B) ou Claude (payant à l’usage). La clé est enregistrée en clair dans ton navigateur, n’est jamais exportée et ne part que vers le service choisi, `api.groq.com` ou `api.anthropic.com`. Fixe une limite de dépense et **n’écris jamais ta clé dans le code du dépôt**. Tes questions envoient ton profil, ton suivi récent, ton ressenti et tes notes à ce service, et une photo de repas n’est envoyée que lorsque tu lances l’analyse. Claude Opus 5.6 implique une conservation des données de 30 jours. Les photos de progression ne sont jamais envoyées.

## Mettre à jour le site

Lance `./version.sh N` avec un numéro plus grand que le précédent, puis envoie `main` et `gh-pages` : le site est publié depuis `gh-pages`.

## Services et licences

Le scan envoie le code du produit, et la recherche en ligne le mot tapé, à [Open Food Facts](https://world.openfoodfacts.org) (données sous licence ODbL). Lecture des codes : ZXing, licence MIT (voir `lib/`).

## Polices

Figtree et Familjen Grotesk, sous licence SIL Open Font License (voir `fonts/`).
