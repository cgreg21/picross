# Picross

Interface fantasy naine en pixel-art, avec panneaux de pierre, boutons de fer et
bronze, ornements runiques et grille sur plaque de fer forgé. Les illustrations
et textures sont embarquées dans `src/assets/images`.

Le mode Expédition propose des étages Picross, des boss tous les cinq étages,
des pièces et sceaux persistants, trois classes, des reliques à débloquer et des
boosts temporaires achetés entre les étages.

Les effets et musiques sont synthétisés localement : ambiance de mine et de
forge choisie aléatoirement, thème dédié aux boss et sons de métal. L'audio
démarre après la première interaction et se coupe avec le réglage « Sons et
musiques ».

Lancer l'application avec `npm run dev`, vérifier les types avec `npm run lint`
et construire la version de production avec `npm run build`.

## Utilisation hors ligne

Kurogrid est une PWA offline-first. Après le premier chargement en ligne, le
service worker met en cache l'intégralité du build : page, scripts, styles,
images, textures, icônes, manifeste et polices. Les polices Pixelify Sans et
Chakra Petch sont intégrées au build via Fontsource ; aucun appel à Google Fonts
ou à un CDN n'est nécessaire à l'exécution.

Le manifeste de précache est généré automatiquement depuis le contenu réel de
`dist`. L'installation du service worker attend la mise en cache de tous les
fichiers : une installation incomplète ne remplace donc pas la version
fonctionnelle précédente. Les ressources déjà présentes sont servies depuis le
cache, et les navigations utilisent le réseau avec repli sur l'application mise
en cache. Le premier téléchargement nécessite une connexion et le navigateur
peut toujours effacer son stockage selon ses propres règles.

L'application vérifie les mises à jour au lancement et au retour au premier
plan, puis propose de recharger quand la nouvelle version est prête. Le workflow
`.github/workflows/deploy-pages.yml` publie automatiquement `main` sur GitHub
Pages. Dans les paramètres du dépôt, choisir **Settings → Pages → GitHub Actions**.
Il marque le service worker avec le SHA du commit pour que chaque déploiement
soit détecté. Le chemin du projet est déduit de `GITHUB_REPOSITORY`; définir
`VITE_BASE_PATH` uniquement si le site utilise un domaine personnalisé ou un
chemin différent.

La version affichée près du titre vient du champ `version` de `package.json`.
Chaque push sur `main` incrémente automatiquement son numéro de correctif; une
exécution manuelle du workflow conserve la version courante. Le job de version
utilise le jeton GitHub Actions avec `contents: write`; si son push est refusé,
vérifier les permissions Actions et les règles de protection de `main`.
