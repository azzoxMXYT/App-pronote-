# NOVA — Vie scolaire

NOVA est un compagnon scolaire **web, PWA et prêt pour iOS / Android**. L’interface rassemble emploi du temps, devoirs, notes, messagerie, absences et menus du self, avec quelques outils personnels en plus : minuteur de concentration, rappels privés et objectif de moyenne.

> **Connecteur communautaire :** l’accès PRONOTE passe par [`pronoteTs`](https://www.npmjs.com/package/pronotets), une bibliothèque non officielle. NOVA n’est ni affiliée à Index Éducation ni approuvée par l’éditeur de PRONOTE. La disponibilité dépend de la version de PRONOTE et des options activées par chaque établissement.

## Démarrer

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
npm run dev
```

Le mode découverte s’ouvre avec des **données fictives**. Aucun identifiant n’est requis pour parcourir l’application. Le front web utilise `/api` en relatif ; Vite relaie ces requêtes au serveur local.

## GitHub Pages

Le site statique est publié sur [NOVA — GitHub Pages](https://azzoxmxyt.github.io/App-pronote-/). Le workflow `.github/workflows/deploy-pages.yml` redéploie le site à chaque push sur la branche de déploiement et peut aussi être lancé manuellement depuis **Actions**. Le chemin de base du projet, le manifeste PWA et le service worker sont adaptés à l’URL Pages.

GitHub Pages n’héberge que le front-end, **pas l’API Express**. Sans serveur API configuré, NOVA reste en mode découverte et désactive la connexion PRONOTE : n’entre pas de mot de passe sur cette démo. Pour activer la connexion, héberge l’API NOVA séparément en HTTPS, définis la variable de dépôt `VITE_API_BASE_URL` avec son origine, puis autorise l’origine `https://azzoxmxyt.github.io` via `CORS_ORIGINS` sur le serveur API.

Le workflow `.github/workflows/release-assets.yml` prépare les téléchargements de la release `v0.1.0` : APK Android de débogage, HTML et bundle web complet, IPA iOS non signé. L’IPA doit être signé avec un certificat Apple et un profil de provisioning avant de pouvoir être installé sur un iPhone.

### Relier un compte PRONOTE

Dans l’application, choisis **Connecter Pronote**, puis renseigne l’adresse HTTPS officielle, le type de compte, l’identifiant et le mot de passe. Par sécurité, la connexion réelle est désactivée dans l’aperçu Arena : utilise une instance NOVA déployée et de confiance avant de saisir des identifiants. Si la connexion passe par un ENT, sélectionne-le dans la liste. Les comptes élève et parent sont pris en charge ; pour un compte parent, un profil enfant peut être choisi après la connexion.

Connecteurs ENT préconfigurés : accès direct, Île-de-France, Essonne, Seine-et-Marne, Val-de-Marne, Mon Bureau Numérique, Hauts-de-France, ÉCLAT-BFC, Reims, Occitanie, Atrium Sud et Lycée Connecté. Les identifiants ne sont **pas enregistrés dans le navigateur ni dans une base de données**. La bibliothèque de connexion détient une session temporaire en mémoire sur le serveur, supprimée à la déconnexion, au bout de 12 heures ou au redémarrage du serveur. Les données de l’API ne sont pas mises en cache par le service worker.

Le formulaire ne transmet les identifiants qu’au serveur NOVA auquel tu as déployé l’application : n’utilise que des instances de confiance et le lien officiel de ton établissement. Le serveur exige une adresse HTTPS publique et applique une limite aux tentatives de connexion. Pour une mise en production, utilise HTTPS, protège l’accès à l’instance et vérifie les conditions d’utilisation de ton établissement.

## Web, iOS et Android

Le site est installable comme PWA depuis les navigateurs compatibles. Les squelettes natifs iOS et Android sont déjà inclus. Pour reconstruire le web et synchroniser les plateformes :

```bash
npm run cap:sync
npm run cap:ios       # nécessite macOS et Xcode
npm run cap:android   # nécessite Android Studio / SDK
```

Si tu ajoutes une plateforme à un clone qui ne l’a pas encore, utilise `npm run cap:add:ios` ou `npm run cap:add:android` avant la synchronisation.

Les projets natifs doivent pointer vers une API NOVA publiée en HTTPS. Au moment du build natif, configure `VITE_API_BASE_URL` avec l’origine de cette API, et ajoute l’origine du WebView à `CORS_ORIGINS` côté serveur (par exemple `capacitor://localhost` ou `https://localhost`, selon la plateforme). Les boutiques nécessitent ensuite la configuration des icônes, signatures, certificats et métadonnées de publication.

## Production

```bash
npm run build
NODE_ENV=production npm start
```

Express sert les fichiers compilés et l’API sur le même hôte. Variables facultatives :

- `API_PORT` — port du serveur Express (4174 par défaut).
- `CORS_ORIGINS` — origines HTTPS autorisées, séparées par des virgules, pour une API hébergée sur un domaine distinct.
- `VITE_API_BASE_URL` — origine publique de l’API au build, surtout utile pour les applications natives.

En développement, `npm run dev` démarre le serveur API sur `127.0.0.1:4174` et Vite sur `0.0.0.0:5173`.

## Outils de personnalisation

- Les rappels personnels et l’objectif de moyenne sont sauvegardés dans le stockage local du navigateur, séparément du compte PRONOTE.
- Le calendrier peut être exporté en `.ics`.
- Le mode sombre et les notifications de navigateur sont disponibles dans **Réglages**.
- Le mode découverte permet d’essayer les écrans ; il n’envoie aucun message à un établissement.

## Vérifications

```bash
npm run build
```

À la dernière vérification, `npm audit --omit=dev` signale cinq avis **modérés** dans des dépendances transitives (`cheerio` / sélecteurs CSS) du connecteur PRONOTE, et aucun avis élevé ou critique. À réévaluer avant un déploiement public.
