# Phase 6.4 — Refonte de l’interface globale compacte

Plan initial soumis à validation. Cette intervention couvre l’audit, les mesures de référence et la proposition de conception.

## 1. État du dépôt et périmètre

`AGENTS.md` a été lu. La branche active est `feat/ui-video-list`, à `de41936`, avec les travaux 6.3 présents dans l’arbre de travail et un index vide. La référence inclut les ajustements de recette de 6.3 : tableau numéroté, en-têtes courts et reflow mobile. Un `diff -qr` a confirmé l’identité des sources frontend avec celles de la copie isolée utilisée pour le build de référence.

Fichiers examinés : `page.tsx`, `video-search.tsx`, `search-summary.tsx`, `daily-attempts.tsx`, `video-results-table.tsx` et `globals.css`. La page empile l’en-tête, la recherche, la synthèse et les contrôles, puis le tableau. Le pied de page, y compris ses liens légaux et d’attribution, vient après les résultats. Les contrôles ont une hauteur minimale de 48 px et partagent un contour de focus visible.

## 2. Inventaire avant la première vidéo

| Bloc | Éléments et traitement proposé |
|---|---|
| Haut de page | Padding de `main`, titre YouFinder, attribution cliquable « Developed with YouTube » et espace avant le formulaire. À 320 et 375 px, l’attribution passe sur une deuxième ligne. Réduire les espacements et étudier une taille de rendu autorisée, avec les deux marques visuellement distinctes. |
| Formulaire fermé | Mot-clé et aide (1–200 caractères), résumé des filtres avec compteur, règle d’application à la prochaine recherche, consentement et liens, bouton, deux notes sur coût, parcours et absence d’automatisme. Garder contrôles, consentement et liens. Mettre l’aide courte près du champ et regrouper les explications de parcours pour qu’elles ne soient lues qu’une fois. |
| Filtres ouverts | Deux dates UTC et trois seuils, aides d’inclusion, d’arrondi public, de données indisponibles et de directs. Conserver le contexte près des champs et l’ouverture automatique sur invalidité. Le formulaire fermé ne compte pas la hauteur du `fieldset`. |
| Entre formulaire et synthèse | Statut de requête ou succès, alerte d’erreur et, avant une réponse valide, annonce de solde inconnu. Garder les alertes et le coût visible avant soumission. Garder la région d’annonce montée, avec un espacement lié au contenu et sans ligne vide. |
| Synthèse | Titre, quatre KPI, nombre d’exclusions, barre retenues/écartées, distinction des cumuls et uniques, omissions conditionnelles et politique interne de tentatives. Le KPI de tentatives présente solde, plafond, statut de fraîcheur et messages conditionnels. Conserver ces états et chiffres en allégeant l’enveloppe et les explications répétées. |
| Contrôles après synthèse | Titre, notice API, résumé de page focalisable, explication sur les critères figés, bouton de continuation et coût quand disponibles, état d’arrêt, sélecteur et aide de tri. Garder les contrôles, la notice API, la cause d’arrêt et le focus. Réunir aide et coût au voisinage de la continuation. |
| Entrée du tableau | Espacement avant le tableau, en-tête à cinq colonnes sur desktop et compactage mobile. Le bloc marqué `aria-busy` contient le tableau ou le message de résultat vide. Garder l’en-tête natif, l’affichage de 6.3 et les liens. |

### Informations obligatoires et utiles

- **Attribution et consentement.** Les politiques d’API demandent une attribution claire des contenus YouTube, un lien vers les conditions YouTube, et une politique de confidentialité accessible dont l’acceptation précède l’usage des fonctionnalités. Conserver le visuel officiel lié, les trois liens du consentement et les accès actuels en pied de page. Les règles de marque permettent le redimensionnement avec contraintes de taille, contraste et intégrité. La taille finale du visuel reste à vérifier contre les règles applicables à l’asset avant de la changer. [Politiques développeurs YouTube, sections III.A et III.F](https://developers.google.com/youtube/terms/developer-policies), [Règles d’attribution et de marque](https://developers.google.com/youtube/terms/branding-guidelines#logo-sizing-and-placement).
- **Informations indispensables à l’action.** Garder près de leur action le coût d’une tentative par page, même si la requête échoue, les erreurs et alertes, l’état de fin du parcours, le solde inconnu ou périmé et le sens du tri local. Maintenir la distinction quota interne / Google, l’exclusion des doublons du KPI d’affichage, et la différence entre omissions et exclusions par les filtres.
- **Aides contextuelles.** Les critères figés de la page suivante, les dates UTC et les exceptions de filtres doivent rester consultables et associées aux contrôles concernés. Une aide secondaire peut passer dans un `details/summary` natif nommé, ouvert au clavier et lisible au zoom. Les politiques de quota détaillées (journée Europe/Paris et fraîcheur) peuvent être rassemblées près du KPI, avec les qualifications nécessaires visibles directement. Garder la notice API complète accessible, y compris l’échantillon non exhaustif et l’absence de remplacement des vidéos écartées.
- **Répétitions.** La limite de deux pages et de 50 identifiants revient dans le formulaire, la notice, le résumé et les états de fin. Le coût revient dans le formulaire, la synthèse et deux textes de continuation. Le rapprochement recommandé est une notice complète unique, un repère de parcours court, et le coût affiché une fois auprès de chaque action qui le consomme. Afficher le nombre de vidéos uniques dans son KPI visible, près des contrôles, avec une seule occurrence numérique.

## 3. Référence mesurée avant implémentation

Build de production Turbopack Next.js 16.4.5 existant, servi en interceptant ses artefacts. Chromium 158.0.8127.18, Playwright Core 1.65.0, Debian ARM64, profils neufs, locale fr-FR, fuseau Europe/Paris. Filtres fermés, tri initial de pertinence, police stabilisée. Interception de toutes les recherches et miniatures sur `youfinder.test` et blocage des destinations externes. Le scénario charge 50 vidéos puis 50 candidats dont un doublon, soit 99 uniques. La notice simulée reprend exactement le texte par défaut du contrat backend. Les mesures adoptent le DOM de la recette 6.3 mais ce dernier changement de notice interdit une comparaison directe avec les valeurs de son rapport.

Hauteurs des boîtes de bordure en pixels CSS, à scroll zéro. Le Y est le haut documentaire de la première ligne, en incluant marges et en-tête du tableau. « Visibles » compte les vidéos entières puis partielles dans le viewport initial. Les valeurs affichées sont arrondies au centième.

| Viewport CSS | Pages | En-tête | Formulaire fermé | Synthèse | Contrôles | Y de la première vidéo | Visibles |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1440 × 900 | 1 | 83,20 | 436,00 | 314,00 | 420,00 | 1431,70 | 0 + 0 |
| 1440 × 900 | 2 | 83,20 | 436,00 | 314,00 | 328,00 | 1339,70 | 0 + 0 |
| 375 × 900 | 1 | 131,20 | 600,00 | 526,00 | 692,00 | 2085,20 | 0 + 0 |
| 375 × 900 | 2 | 131,20 | 600,00 | 526,00 | 536,00 | 1929,20 | 0 + 0 |
| 320 × 900 | 1 | 131,20 | 704,00 | 606,00 | 804,00 | 2381,20 | 0 + 0 |
| 320 × 900 | 2 | 131,20 | 704,00 | 606,00 | 628,00 | 2205,20 | 0 + 0 |
| 768 × 900 | 1 | 83,20 | 470,06 | 388,06 | 480,00 | 1619,83 | 0 + 0 |
| 768 × 900 | 2 | 83,20 | 470,06 | 388,06 | 368,00 | 1507,83 | 0 + 0 |
| 720 × 456 à 200 % | 1 | 83,21 | 467,19 | 385,19 | 500,00 | 1579,59 | 0 + 0 |
| 720 × 456 à 200 % | 2 | 83,21 | 467,19 | 385,19 | 388,00 | 1467,59 | 0 + 0 |

### Détail des éléments mesurés

Les hauteurs individuelles ci-dessous excluent les espaces entre frères. Dans le formulaire, les libellés et leurs contrôles groupés sont mesurés ensemble. Dans la synthèse, les KPI d’une même rangée partagent la hauteur du plus haut.

| Élément | 1440 × 900 | 375 × 900 |
|---|---:|---:|
| Titre YouFinder, attribution | 36 / 83,20 | 36 / 83,20 |
| Mot-clé avec champ, aide, filtres fermés | 82 / 20 / 48 | 82 / 40 / 72 |
| Note sur les critères, consentement, bouton de recherche | 20 / 24 / 48 | 40 / 60 / 48 |
| Notes de formulaire sur coût et parcours | 40 / 20 | 80 / 60 |
| Statut de succès | 20 | 20 |
| Titre de synthèse, grille de quatre KPI | 24 / 100 | 24 / 208 |
| Notes de synthèse, ligne écartées, barre, cumuls, plafond | 116 au total, dont 20 / 12 / 20 / 40 | 236 au total, dont 40 / 12 / 60 / 100 |
| Titre Résultats, notice API, repère des pages, critères figés | 28 / 40 / 24 / 20 | 28 / 100 / 48 / 60 |
| Bouton de continuation et son aide, présents sur page 1 | 48 / 20 | 72 / 60 |
| État du parcours, sélecteur avec label, aide du tri | 24 / 80 / 40 | 48 / 80 / 100 |
| En-tête du tableau jusqu’à la première ligne | 34,50 | 0 |

À 1440 px, le padding supérieur vaut 24 px, l’espace après l’en-tête 16 px et celui avant le statut 24 px. Les espaces statut → synthèse → contrôles → tableau valent chacun 20 px. À 375 px, le padding supérieur vaut 16 px et les mêmes inter-blocs mesurent 16, 24, puis trois fois 20 px. Les lignes de la synthèse totalisent les notes et leurs espacements internes. Les états erreur, solde périmé et omissions ont des textes conditionnels supplémentaires, absents de cette fixture de référence.

À 1440 × 900, la fenêtre de 900 px repositionnée au début du tableau montre **6 vidéos entières et 1 partielle** pour chacune des deux pages. Aucun débordement horizontal n’a été observé à 320, 375, 768 et 1440 px. Pour le zoom natif, Chrome for Testing a été réglé à 200 % via `chrome.tabs.setZoom`. La fenêtre intérieure est passée de 1440 × 913 à 720 × 456 pixels CSS et le reflow de 6.3 a été conservé. Le protocole et les preuves brutes sont accessibles localement dans `frontend/node_modules/.cache/phase63-evidence/phase64-baseline/`.

## 4. Proposition de conception

1. **En-tête distinct du formulaire.** Conserver une barre avec le H1 et l’attribution alignés sur une ligne si la place et les règles de marque le permettent. Réduire d’abord le padding supérieur et l’espace après la barre. Sur mobile étroit, autoriser le retour à la ligne si l’alternative impose un logo trop petit. L’en-tête actuel peut être gardé intact si la taille de marque empêche un gain sûr.
2. **Formulaire.** Une ligne mot-clé et bouton, alignés sur la base du champ dès que la place le permet. Proposition d’ordre visuel et DOM : consentement compact, rangée de recherche, résumé des filtres. Ainsi la tabulation suit le rendu et le bouton est atteignable après consentement. Le compromis est que le consentement précède la saisie. L’autre disposition privilégie la saisie en premier puis les filtres et l’accord avant le bouton, au prix d’une rangée de recherche en deux blocs. Sur mobile, empiler le champ et le bouton si nécessaire, garder les cibles natives et autoriser l’enroulement des liens. Conserver le compteur et la possibilité de paramétrer les filtres avant soumission. Garder un seul texte court sur le coût avant chaque action.
3. **Synthèse.** Un seul `dl`, quatre KPI sur une ligne desktop et deux colonnes sur mobile. Choisir une bordure fine et une typographie compacte. Conserver la sémantique des intitulés et l’ordre des KPI. Rapprocher le nombre et le plafond en une expression lisible, par exemple « 19 sur 20 », et afficher une mention courte du solde de la dernière réponse, du dernier solde connu ou du solde potentiellement périmé selon l’état. Une ligne secondaire affiche le nombre d’écartées, les omissions si présentes et l’explication compacte du quota. La barre duplique aujourd’hui des nombres et occupe 12 px en plus de son espacement. Proposition : la rendre secondaire dans le détail de synthèse si la recette la juge utile. Autres options : la retirer en conservant les chiffres ou la garder visible si la lecture rapide de la répartition justifie la hauteur. Au zéro examiné, conserver une interprétation explicite sans tracer de barre vide.
4. **Contrôles.** Regrouper près du tableau le titre « Résultats », le repère visible de type « Page 1/2 », le sélecteur et le bouton manuel. Le KPI d’uniques est immédiatement adjacent au groupe. Garder une cible visible et focalisable par programme pour le repère des pages, également dans les états de fin, et respecter le déplacement volontaire du focus. Le contrôle de continuation peut porter un libellé court, avec coût et critères figés à proximité. Garder les trois options, une description de tri concise et la notice complète disponible dans le groupe. Sur mobile, laisser la barre se répartir en lignes plutôt que compresser les cibles.
5. **Tableau.** Réutiliser le composant 6.3 et son ordre d’affichage. Le nom accessible du tableau reste lié au titre du groupe. Adapter seulement l’espacement périphérique si nécessaire.

## 5. Risques, tests et critères de validation

- L’ordre d’affichage et de tabulation peut diverger dans un formulaire à colonnes. Vérifier clavier, accessibilité des liens légaux, filtrage avant recherche, activation après accord et remise du focus sur le premier champ invalide.
- Une aide repliable peut rendre une information décisive introuvable. Tester les aides au clavier et au zoom, les relations `aria-describedby`, la visibilité des coûts, des motifs de blocage et de la fraîcheur du solde. Vérifier l’attribution dans sa présentation finale.
- La synthèse peut sembler présenter des cumuls dédupliqués ou un solde temps réel. Vérifier zéro, plafonds nuls, zéro examiné, tout filtré, omission, données en attente et erreur suivie de reprise. Le compte des uniques, les exclusions et les omissions doivent rester cohérents avec les réponses.
- Préserver les fonctions et le contrat : backend, requêtes, filtres UTC et validations, quota, consentement, trois tris, continuation manuelle au plus une fois après la première page, critères soumis, jetons et signatures, déduplication, statistiques, erreurs, liens YouTube, pages légales et secrets. Vérifier le maintien ou le transfert du focus selon ce que fait l’utilisateur pendant la continuation. Préserver le thème sombre de la phase.
- Après validation, interventions ciblées prévues dans `page.tsx`, `video-search.tsx`, `search-summary.tsx`, `daily-attempts.tsx` et les styles frontend. Adapter les assertions liées à la présentation en gardant les garanties de recherche. Exécuter Vitest, le typecheck, le build Turbopack et les parcours simulés. Tester aussi zéro résultat, une page sans suite, 100 uniques et les erreurs. Le présent audit a exécuté le protocole navigateur de référence, avec les scénarios simulés de continuation, déduplication, tri et focus déjà inclus.
- Rejouer les mesures avec la même notice, les mêmes fixtures, les mêmes états de page, le même navigateur, le même type de build et les mêmes viewports. Comparer chaque hauteur, le Y de première vidéo et le nombre de lignes entières et partielles à scroll zéro. Mesurer aussi dans la fenêtre alignée sur le tableau pour détecter un changement de densité du tableau lui-même. Compléter par 320/375/768 px, zoom natif à 200 %, contrastes, focus et absence de débordement. Cible de conception à 1440 × 900 : au moins une première ligne entièrement visible sans défilement dans les deux scénarios, à vérifier par les mesures et sous réserve des informations visibles nécessaires. Les résultats futurs et les limites seront ajoutés à ce rapport, avec le statut de la recette utilisateur.

## 6. Implémentation validée

Travail réalisé sur `feat/ui-compact-layout` à partir de `813abe9`. Le plan d’audit préexistant est conservé.

- L’en-tête gagne 20 px d’espacement périphérique sur desktop. L’attribution officielle conserve son image, ses dimensions et sa destination.
- Le mot-clé et le bouton partagent une ligne dès 640 px et s’empilent en dessous. Les filtres fermés par défaut, leur compteur et le consentement explicite suivent la recherche. L’ordre du DOM suit l’ordre visuel. La tabulation initiale saute le bouton désactivé. Le coût et les trois liens légaux restent visibles.
- La synthèse juxtapose les quatre indicateurs dès 640 px et les répartit en deux colonnes en dessous. Les valeurs exactes, les qualifications du solde, les exclusions et les omissions sont conservées. La barre retirée ne contribuait à aucun calcul. Le nombre unique figure une seule fois dans la synthèse adjacente au titre « Résultats ».
- Le repère des pages, le tri et l’action « Charger la suite » sont regroupés. La notice API est visible intégralement. Le coût de continuation, les critères figés et les motifs d’arrêt restent près de l’action. Les champs principaux, le tri et les boutons conservent une hauteur minimale de 48 px.
- Le tableau, ses styles et les fonctions de recherche, de tri et de pagination sont ceux de la version précédente.

| Fichiers | Modification |
|---|---|
| `frontend/src/app/page.tsx` | Espacement autour de l’en-tête |
| `frontend/src/components/video-search.tsx` | Disposition du formulaire et organisation des résultats |
| `frontend/src/components/search-summary.tsx`, `daily-attempts.tsx` dans le même dossier | Synthèse et solde compactés |
| `frontend/tests/page.test.tsx`, `search-summary.test.tsx`, `search.test.tsx` | Assertions de présentation adaptées et non-régression conservée |
| `README.md`, `docs/architecture.md`, `docs/validation.md`, `docs/backlog.md` et ce rapport | Présentation actuelle, validation et suivi de la recette |

## 7. Mesures après implémentation

La comparaison utilise deux builds Webpack de production Next.js 16.4.5, Node 24.22.2, Playwright Core 1.65.0 et Chromium 158.0.8127.18. Turbopack a échoué lors de la compilation CSS. La référence Webpack reconstruite à partir du HEAD initial reproduit les valeurs du tableau d’audit pour les dix lignes ci-dessous au centième près. Les fixtures, la notice, les viewports, le zoom natif, les ressources simulées et la méthode de comptage ont été repris. La dernière colonne compte les vidéos entières puis partielles à scroll zéro.

| Viewport CSS | Pages | En-tête avant → après | Formulaire avant → après | Synthèse avant → après | Contrôles avant → après | Y première vidéo avant → après | Visibles après |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1440 × 900 | 1 | 83,20 → 83,20 | 436,00 → 234,00 | 314,00 → 110,00 | 420,00 → 152,00 | 1431,70 → 701,70 | 2 + 1 |
| 1440 × 900 | 2 | 83,20 → 83,20 | 436,00 → 234,00 | 314,00 → 110,00 | 328,00 → 152,00 | 1339,70 → 701,70 | 2 + 1 |
| 375 × 900 | 1 | 131,20 → 131,20 | 600,00 → 382,00 | 526,00 → 262,00 | 692,00 → 344,00 | 2085,20 → 1207,20 | 0 + 0 |
| 375 × 900 | 2 | 131,20 → 131,20 | 600,00 → 382,00 | 526,00 → 262,00 | 536,00 → 288,00 | 1929,20 → 1151,20 | 0 + 0 |
| 320 × 900 | 1 | 131,20 → 131,20 | 704,00 → 422,00 | 606,00 → 306,00 | 804,00 → 344,00 | 2381,20 → 1291,20 | 0 + 0 |
| 320 × 900 | 2 | 131,20 → 131,20 | 704,00 → 422,00 | 606,00 → 306,00 | 628,00 → 288,00 | 2205,20 → 1235,20 | 0 + 0 |
| 768 × 900 | 1 | 83,20 → 83,20 | 470,06 → 270,00 | 388,06 → 166,00 | 480,00 → 152,00 | 1619,83 → 813,70 | 1 + 1 |
| 768 × 900 | 2 | 83,20 → 83,20 | 470,06 → 270,00 | 388,06 → 166,00 | 368,00 → 152,00 | 1507,83 → 813,70 | 1 + 1 |
| 720 × 456 à 200 % | 1 | 83,21 → 83,21 | 467,19 → 270,00 | 385,19 → 190,00 | 500,00 → 172,00 | 1579,59 → 803,21 | 0 + 0 |
| 720 × 456 à 200 % | 2 | 83,21 → 83,21 | 467,19 → 270,00 | 385,19 → 190,00 | 388,00 → 172,00 | 1467,59 → 803,21 | 0 + 0 |

Le critère prioritaire est atteint sur le build de production Webpack. La première ligne de 73,50 px s’étend de 701,70 à 775,20 px à 1440 × 900 dans les deux scénarios. Le gain est de 730 px à une page et 638 px à deux pages. La fenêtre alignée sur le début du tableau conserve six vidéos entières et une partielle à cette largeur. Le zoom natif confirmé par `chrome.tabs.getZoom()` passe de 1440 × 913 à 720 × 456 CSS. Le contrôle complémentaire à 720 × 450 avec DPR 2 donne un Y de 803,20 px pour les deux pages. Le débordement horizontal documenté vaut 0 px dans tous les relevés.

## 8. Validation et recette restante

| Vérification | Résultat |
|---|---|
| `npm test` | 112 tests réussis dans 7 fichiers |
| `npm run typecheck` | Réussi |
| `NEXT_TELEMETRY_DISABLED=1 npm run build` dans l’environnement Codex | Turbopack 16.4.5 bloqué lors du traitement de `globals.css` par `binding to a port → Operation not permitted (os error 1)`, aussi lors des relances autorisées |
| Build Turbopack via Docker Compose sur la VM Debian | Réussi selon le retour utilisateur détaillé ci-dessous |
| `NEXT_TELEMETRY_DISABLED=1 npm run build -- --webpack` | Réussi sur les copies avant et après, compilation TypeScript et cinq pages statiques |
| Parcours Chromium | Fixtures simulées, vérification des 50 puis 99 uniques, des trois tris sans appel supplémentaire, des jetons et critères soumis, des en-têtes accessibles, du clavier et du focus de pagination. Erreur transitoire et reprise manuelle à 375 px. À 1440 px, focus sur une date invalide dans les filtres repliés, résultat entièrement filtré sans suite avec omission et plafond nul, puis 100 uniques avec déplacement volontaire du focus pendant l’attente. |
| `git diff --check` | Réussi |

Les relevés bruts, captures et script sont conservés dans `frontend/node_modules/.cache/phase64-evidence/`. Le parcours complémentaire a été relancé après correction de deux erreurs de test : le sélecteur d’alerte incluait l’annonceur Next.js et la première réponse simulée dépassait de 1 la limite de 50 identifiants. Les artefacts statiques ont été servis par interception Playwright. Les appels de recherche et les miniatures étaient simulés et les destinations externes bloquées. Cette procédure vérifie le rendu et les interactions frontend. Le proxy HTTP effectif, Safari et la lecture avec un lecteur d’écran restent à vérifier. L’incident de port local est déjà documenté dans [les incidents techniques](../incidents.md). Aucun appel réel à YouTube, déploiement, changement Compose, opération sur volume ou commit.

**Recette utilisateur en attente.** Confirmer le rendu à 1440 × 900 avec filtres fermés et API simulée, puis vérifier sur les appareils habituels le retour au bouton après consentement, les liens légaux, la continuation et le focus. La phase 6.5 sur `prefers-color-scheme` reste au backlog.


### Bilan de clôture technique

L’utilisateur a exécuté cette commande sur sa VM Debian via Docker Compose.

```bash
sudo docker compose run --rm --no-deps \
  -v /app/.next \
  -e NEXT_TELEMETRY_DISABLED=1 \
  frontend npm run build
```

Le retour utilisateur confirme Next.js 16.4.5 avec Turbopack, une compilation de production réussie, la vérification TypeScript réussie, la génération de 5 pages statiques sur 5 et un retour au terminal sans erreur visible. L’échec d’ouverture du port de compilation CSS était limité à l’environnement d’exécution Codex. La validation du build Docker est réussie sur la VM. Les mesures UX restent celles du build Webpack et la recette utilisateur reste en attente avant commit.

## Simplification finale après recette utilisateur

Le retour sur les deux captures annotées, avant et après recherche, demandait de retirer les zones noircies et de supprimer entièrement le dashboard statistique. La description transmise a servi de référence. Les captures originales ne sont pas disponibles dans ce tour pour une comparaison visuelle directe.

### Décisions et fichiers

- `frontend/src/components/video-search.tsx` retire les quatre KPI et leurs textes, les rappels permanents de pagination et la confirmation visuelle de succès. Au repos, le tableau suit directement la barre « Résultats ». Le repère, le tri et la continuation manuelle gardent leurs contrôles et leur mécanisme de focus.
- Le coût d’une tentative YouFinder par page demandée, même en cas d’erreur, reste visible sous l’action de recherche et décrit le bouton. Le bouton de continuation conserve une description accessible du coût et des critères soumis. La limite de longueur reste associée au mot-clé par une description accessible et protégée par la validation existante.
- La notice de recherche non exhaustive reste associée à la région des résultats pour les technologies d’assistance. Les conditions d’utilisation exposent cette limite et le coût pour tous les lecteurs. Les liens légaux, l’attribution YouTube, le consentement explicite et les aides propres aux filtres sont conservés. Les alertes, le résultat vide, le plafond atteint et le blocage de continuation restent visibles lorsqu’ils s’appliquent. Le solde inconnu est signalé dans les erreurs de requête. Le chargement reste annoncé et la disponibilité de la première page est annoncée sans occuper de hauteur.
- `frontend/src/components/search-summary.tsx` et `daily-attempts.tsx` ont été retirés avec leurs deux fichiers de tests de présentation. `frontend/tests/page.test.tsx` et `search.test.tsx` vérifient le rendu minimal, les descriptions accessibles et les gardes. La suite couvre aussi le rejet des soldes invalides renvoyés par l’API.
- Les compteurs et la notice sont toujours validés dans le contrat API. Les calculs cumulés, les gardes de continuation, le tableau de phase 6.3 et ses styles restent identiques. `README.md`, `docs/architecture.md` et `docs/validation.md` ont été mis à jour sans effacer les bilans précédents.

### Mesures de la version finale

Mêmes fixtures simulées, Chromium 158.0.8127.18 et Next.js 16.4.5. Les artefacts de production Webpack et Turbopack donnent les mêmes mesures ci-dessous. Filtres fermés, 50 vidéos sur la première page, puis 99 uniques après continuation.

| Viewport CSS | Y première vidéo à une page | Y première vidéo à deux pages | Vidéos entières + partielles à scroll zéro, une / deux pages |
|---|---:|---:|---:|
| 1440 × 900 | 439,70 px | 439,70 px | 5 + 1 / 5 + 1 |
| 768 × 900 | 475,70 px | 475,70 px | 5 + 1 / 5 + 1 |
| 375 × 900 | 673,20 px | 617,20 px | 1 + 1 / 1 + 1 |
| 320 × 900 | 693,20 px | 637,20 px | 1 + 1 / 1 + 1 |
| 720 × 456 à 200 % natif | 421,21 px | 421,21 px | 0 + 1 / 0 + 1 |

À 1440 × 900, la barre mesure 48 px et la première vidéo remonte de 262 px par rapport à la première implémentation compacte, où elle commençait à 701,70 px. Le débordement horizontal global est de 0 px à toutes les tailles et au zoom mesurés. Les relevés et captures sont conservés dans `frontend/node_modules/.cache/phase64-evidence/final/`.

### Tests exécutés et recette restante

- `npm test` sur Node 24.22.2. **90 tests passent dans 5 fichiers.** Les tests supprimés portaient sur les deux composants de KPI retirés. Les garanties de consentement, validation, quota, tri, continuation, déduplication et erreurs restent couvertes.
- `npm run typecheck`, build Next.js 16.4.5 Webpack et build Turbopack dans une copie isolée. **Réussis.** Les deux builds génèrent 5 pages statiques. L’échec historique d’ouverture du port ne s’est pas reproduit pendant ce build Turbopack final. Le build Docker rapporté précédemment concernait la version compacte avant cette simplification.
- Chromium sur les deux builds avec API et images simulées. Contrôle du clavier, des liens légaux, des critères figés, des trois tris sans appel, du focus restauré ou conservé selon le parcours, d’un résultat vide avec plafond nul, d’une continuation à 100 résultats, et d’une erreur transitoire suivie d’une reprise manuelle. Toutes les destinations externes étaient bloquées. `git diff --check` réussi.
- Safari et un lecteur d’écran restent à tester. La recette utilisateur de cette version finale reste en attente avant commit et fusion. La phase 6.5 reste au backlog.

## Simplification finale des filtres avancés

Le retour utilisateur sur les deux captures demandait de conserver les cinq champs et de retirer les explications visibles et leur hauteur. La description des annotations a servi de référence. Les captures originales ne figurent pas dans ce tour pour une comparaison directe.

Dans `frontend/src/components/video-search.tsx`, les libellés des dates deviennent « Publié à partir du » et « Publié jusqu’au ». Les trois libellés numériques, les deux rangées desktop, le reflow mobile, le panneau repliable et le compteur restent en place. Les paragraphes sur l’UTC, l’arrondi des abonnés, la combinaison, les données indisponibles, les directs et la persistance des critères sont retirés du rendu visuel. Des descriptions référencées par `aria-describedby` transmettent aux technologies d’assistance l’UTC et l’inclusion de la date de fin, l’arrondi public, l’exclusion des données indisponibles et celle des directs en cours ou programmés. Ces descriptions ne prennent aucune place dans le panneau. Les transformations UTC, les autres règles métier et les messages de validation sont inchangés.

Dans `frontend/tests/search.test.tsx`, les assertions utilisent les nouveaux libellés. Elles vérifient les cinq champs, l’absence de paragraphes et les descriptions accessibles. Les assertions sur la sérialisation de la fin inclusive, les dates invalides, les seuils, la combinaison des critères et le focus sont conservées.

| Largeur | Hauteur du groupe de champs ouvert avant | Après |
|---|---:|---:|
| 320 px | 1 023 px | 543 px |
| 375 px | 915 px | 519 px |
| 768 px | 473 px | 237 px |
| 1440 px | 409 px | 237 px |

Mesures Chromium 158.0.8127.18 sur deux builds Turbopack Next.js 16.4.5, en pixels CSS. Les parcours ont vérifié l’ordre de tabulation et les contours de focus, l’absence de débordement horizontal, le repli sur mobile, le compteur, le retour du focus sur une date invalide après clic et sur un seuil négatif après Entrée. La première vidéo démarre toujours à 439,70 px à 1440 × 900 avec les filtres fermés. Le script de contrôle a été ajusté pour suivre le focus à travers les segments natifs des dates et identifier les rangées par les libellés, dont certains s’enroulent à 720 px. Les relevés sont dans `frontend/node_modules/.cache/phase64-evidence/filters/`.

Les 90 tests frontend dans 5 fichiers, le typecheck, le build Turbopack avec 5 pages statiques et `git diff --check` ont réussi. Les parcours Chromium utilisaient des réponses et images simulées, avec destinations externes bloquées. L’exclusion effective des vidéos avec données absentes relève du backend existant, qui n’a pas été modifié ni retesté dans cet ajustement. Safari et un lecteur d’écran restent à vérifier en recette. Aucun commit créé.

## Ajustements finaux — Attribution, information de tentative et fond noir

### Attribution et information préalable

Le visuel « Developed with YouTube » quitte l’en-tête. Il est placé au bas du formulaire, à côté du consentement sur grand écran et sous celui-ci sur mobile, avant les résultats. Le visuel officiel blanc existant reste cliquable vers YouTube et conserve sa largeur de rendu de 233 px et ses proportions intrinsèques. Le lien « Données : YouTube » et les liens légaux du pied de page restent disponibles.

La section III.F.2 impose de montrer la marque YouTube pour identifier la provenance des résultats et des miniatures. Les règles de marque recommandent le visuel « Developed with YouTube » quand l’application dépend de YouTube, et recommandent de le placer près de l’intégration. Pour YouFinder, le lien texte de pied de page, situé après un tableau pouvant contenir 100 lignes, ne suffit donc pas à lui seul. Cette lecture motive le déplacement du visuel vers le bas du formulaire. Le site de marque lié par la documentation redirige vers son nouvel accueil. Aucun seuil chiffré propre à ce visuel n’a pu être confirmé dans les pages consultées, et la largeur existante a été conservée. [Politiques développeurs YouTube, III.F.2](https://developers.google.com/youtube/terms/developer-policies#f-user-experience) · [Règles officielles de marque](https://developers.google.com/youtube/terms/branding-guidelines#logo-sizing-and-placement) · [Site de marque YouTube](https://brand.youtube/)

La phrase sous la recherche quitte le flux visuel. Le bouton garde la description accessible du coût via `aria-describedby`, sans boîte de rendu. La continuation garde sa description et les conditions d’utilisation précisent qu’une tentative déjà réservée reste comptée si l’appel échoue. Les alertes et les messages de blocage restent visibles et textuels. La politique de tentatives et le backend n’ont pas changé.

### Couleurs et périmètre des fichiers

Le fond général est `#000000`, avec texte `#fafafa`, champs `#262626`, surfaces secondaires `#171717`, bordures structurelles `#404040` et bordures de champs `#767676`. Le focus blanc et les textes secondaires gris assurent la lecture sur les surfaces sombres. Les boutons conservent leur rouge d’action. Le bouton désactivé utilise `#404040` avec texte `#d4d4d4`. Les contrôles natifs utilisent le schéma sombre. Les classes bleutées du tableau, du formulaire et des messages ont été remplacées, avec un liseré rouge et un message textuel pour les erreurs. Le mot-clé s’appuie sur son libellé visible, sans placeholder.

Fichiers modifiés dans cet ajustement : `frontend/src/app/page.tsx`, `globals.css`, `conditions/page.tsx`, `frontend/src/components/video-search.tsx` et `video-results-table.tsx` (teinte du texte seulement pour le tableau), `frontend/tests/page.test.tsx`, `README.md`, `docs/validation.md` et ce rapport.

### Validation et recette restante

- `npm test` réussit avec 90 tests sur 5 fichiers. Typecheck et build de production Turbopack Next.js 16.4.5 réussis, avec 5 pages statiques générées. `git diff --check` réussi.
- Chromium 158.0.8127.18 sur artefacts Turbopack, avec accueil et résultats simulés. Logo chargé hors en-tête, visible et focalisable avant le tableau. Le texte de tentative a zéro boîte de rendu. Aucun débordement horizontal à 320, 375, 768 et 1440 px. Vérifications des liens légaux, de la navigation clavier, du focus, des erreurs textuelles, du tri et de la continuation. Aucun appel réel à YouTube.
- Rapports de contraste calculés à partir des couleurs du rendu Chromium : texte secondaire sur noir 14,17:1, texte dans le champ 14,50:1, bordure du champ sur sa surface 3,33:1 et texte du bouton désactivé 6,99:1.
- À 1440 × 900, la première vidéo commence à 407,70 px à une ou deux pages, 32 px plus haut que dans la version précédente. Les preuves locales sont dans `frontend/node_modules/.cache/phase64-evidence/black/`.
- La capture annotée originale n’était pas accessible dans ce tour. La recette utilisateur et les essais Safari et lecteur d’écran restent à faire. La phase 6.5 conserve son périmètre de thème automatique. Aucun commit, changement de dépendance ou déploiement.

## Intégration de la bannière néon YouFinder

Le fichier déjà présent dans `frontend/public/` a été déplacé sans modification vers `frontend/public/images/youfinder-neon-banner.png`, servi à l’URL `/images/youfinder-neon-banner.png`. Le PNG décode à **1920 × 640 px**, contre 2048 × 682 px indiqué dans la demande. L’empreinte SHA-256 avant et après déplacement est identique (`5db8a02b141be9f73df1b4354408ec1e712cd01ed186d19a5538dbd2becf1b39`).

Dans `frontend/src/app/page.tsx`, `next/image` sert le PNG original en mode `unoptimized` avec chargement immédiat et dimensions intrinsèques réelles. Le rendu est centré, sur fond noir, à largeur fluide plafonnée à 736 px et à hauteur automatique, sans rognage ni effet CSS. Le H1 « YouFinder » est visuellement masqué et l’image a une alternative vide. Le titre reste ainsi disponible une fois dans la structure accessible. `frontend/tests/page.test.tsx` vérifie le H1, le chemin servi, les dimensions intrinsèques et l’alternative vide.

### Mesures avant et après

Chromium 158.0.8127.18 sur les builds Turbopack de production, API et miniatures simulées. À scroll zéro, filtres fermés, tri initial, avec 50 puis 99 vidéos uniques.

| Viewport CSS | Largeur de la bannière | Hauteur d’en-tête avant → après | Y première vidéo à une page avant → après | Y première vidéo à deux pages avant → après |
|---|---:|---:|---:|---:|
| 320 × 900 | 288 px | 36 → 96 px | 633,20 → 693,20 px | 577,20 → 637,20 px |
| 375 × 900 | 343 px | 36 → 114,33 px | 613,20 → 691,53 px | 557,20 → 635,53 px |
| 768 × 900 | 720 px | 36 → 240 px | 427,70 → 631,70 px | 427,70 → 631,70 px |
| 1440 × 900 | 736 px | 36 → 245,33 px | 407,70 → 617,03 px | 407,70 → 617,03 px |
| 720 × 456 à 200 % natif | env. 665 px | 36 → 221,50 px | — → 558,71 px | — → 558,71 px |

À 1440 × 900, trois vidéos entières et une partielle restent visibles sans défilement, avec une ou deux pages. La largeur de 736 px satisfait donc le critère de compacité initial. À 200 % natif, les résultats commencent sous la ligne de flottaison. Aucune largeur testée ne déborde. Le décodage du PNG retardé par interception n’a pas déplacé le formulaire dans les parcours mesurés. La première tentative au zoom a été relancée après correction du script pour exclure la barre de défilement du calcul de largeur disponible.

### Validation et réserves

Les 90 tests frontend sur cinq fichiers, le typecheck, le build Turbopack Next.js 16.4.5 et `git diff --check` passent. Les parcours Chromium confirment le ratio, le centrage, le chargement du fichier, le H1, le titre de page, le focus et la conservation des contrôles et des résultats. Les preuves locales sont dans `frontend/node_modules/.cache/phase64-evidence/neon/`. Aucune recherche réelle ni déploiement.

L’attribution officielle reste au bas du formulaire. Le pictogramme rouge de la bannière rappelle l’icône de lecture de YouTube. L’intégration technique ne valide pas la conformité de ce visuel personnalisé aux règles sur les marques similaires. Safari, le lecteur d’écran et la recette utilisateur restent à vérifier avant le commit. [Règles officielles de marque YouTube](https://developers.google.com/youtube/terms/branding-guidelines#requirements)

## Alignement final de la bannière

Le PNG présent au début de cet ajustement mesure **2172 × 724 px**, toujours au ratio 3:1. Il diffère du fichier 1920 × 640 px consigné lors de l’intégration précédente. Le fichier courant a été conservé à l’identique, avec le SHA-256 `62aa6bd87945d1c11967fdd824257d0ca303e92d5d3f7e2b55d930b8989fda31` avant et après l’intervention. La comparaison avant/après sert ce même fichier dans les deux versions afin d’isoler l’effet du CSS.

Dans `frontend/src/app/page.tsx`, le plafond de 736 px est retiré. L’image et le formulaire occupent la largeur intérieure du même conteneur principal. L’image utilise une largeur de 100 %, une hauteur automatique et `object-fit: contain`. Les dimensions intrinsèques sont actualisées dans le composant et son test dans `frontend/tests/page.test.tsx`. L’écart CSS entre l’image et le formulaire passe de 12 à 4 px. Le H1 accessible, l’alternative vide et le fond noir restent en place.

### Mesures Chromium avant et après

Le tableau donne la largeur du formulaire, la largeur CSS de l’image et celle du graphisme visible en pixels CSS. Les bords indiquent les coordonnées horizontales par rapport au viewport. Les comparaisons visuelles à 1440 × 900 et 375 × 900 utilisent les captures d’accueil des deux builds Turbopack.

| Viewport | Largeur formulaire | Image et graphisme visible avant → après | Bords image avant → après | Bords formulaire | Écart CSS avant → après | Y première vidéo, une / deux pages, avant → après |
|---|---:|---:|---|---|---:|---|
| 320 × 900 | 288 | 288 → 288 | 16 / 304 → 16 / 304 | 16 / 304 | 12 → 4 | 693,20 / 637,20 → 685,20 / 629,20 |
| 375 × 900 | 343 | 343 → 343 | 16 / 359 → 16 / 359 | 16 / 359 | 12 → 4 | 691,53 / 635,53 → 683,53 / 627,53 |
| 768 × 900 | 720 | 720 → 720 | 24 / 744 → 24 / 744 | 24 / 744 | 12 → 4 | 631,70 / 631,70 → 623,70 / 623,70 |
| 1440 × 900 | 976 | 736 → 976 | 352 / 1088 → 232 / 1208 | 232 / 1208 | 12 → 4 | 617,03 / 617,03 → 689,03 / 689,03 |
| 720 × 456 à 200 % natif | 664,50 | — → 664,50 | — → 24 / 688,50 | 24 / 688,50 | — → 4 | — → 550,71 / 550,71 |

Pour distinguer les bandes noires du graphisme, le script a considéré comme significative une ligne ou colonne dont au moins 1 % des pixels ont une composante RVB supérieure à 32 sur 255. Selon ce repère, le graphisme atteint les deux bords latéraux du PNG et occupe les lignes 247 à 448. Il reste environ 247 px sombres au-dessus et 275 px en dessous dans le fichier. À 1440 px, l’espace entre le dernier effet visible et le formulaire atteint donc environ **128 px**, contre **105 px** avant, malgré la réduction de l’écart CSS. À 375 px, il passe d’environ **55 à 47 px**. Les halos très faibles en dehors du seuil restent affichés.

Pour rapprocher visuellement le néon du formulaire, une option serait de produire, après validation, un export dérivé conservant toute la largeur et retirant une partie des bandes haute et basse avec une marge autour des halos. L’original serait conservé. Aucun recadrage n’a été appliqué. La largeur maximale actuelle du formulaire, **976 px CSS**, est adaptée au PNG. Les captures aux quatre largeurs gardent un logo lisible et des effets visibles. Le fichier fournit plus de deux pixels source par pixel CSS à la largeur maximale et suffit donc pour un écran 2×. Pour une cible 3× à cette largeur, un export natif d’au moins 2928 px de large préserverait cette densité.

### Validation

Les 90 tests frontend, le typecheck, le build Turbopack Next.js 16.4.5 et `git diff --check` passent. Les parcours Chromium 158.0.8127.18 avec API simulée confirment les bords alignés, la conservation du ratio et du H1, le chargement sans déplacement du formulaire et l’absence de débordement, y compris au zoom natif à 200 %. Deux vidéos entières et une partielle restent visibles à 1440 × 900 avec filtres fermés, après une ou deux pages. Les captures et relevés sont dans `frontend/node_modules/.cache/phase64-evidence/alignment/`. Aucun appel YouTube réel. Recette utilisateur en attente avant commit.

## Clôture documentaire — 9 décembre 2026

Les vérifications finales sur la VM Debian sont terminées d’après le retour utilisateur. Les mentions d’attente dans les sections précédentes décrivent les étapes antérieures. Le plan initial, les mesures intermédiaires et les validations précédentes sont conservés.

| Vérification finale sur la VM Debian | Résultat rapporté |
|---|---|
| Build de production Next.js 16.4.5 avec Turbopack | Réussi, 5 pages statiques générées |
| Vitest | 90 tests réussis dans 5 fichiers |
| `npm run typecheck` | Réussi |
| `git diff --check` | Sans erreur |
| `frontend/public/images/youfinder-neon-banner.png` | Présente |

Le retour final ne précise pas les lignes de commande utilisées pour le build et Vitest. Le manifeste frontend associe `npm run build` à `next build`, `npm test` à `vitest run` et `npm run typecheck` à `next typegen && tsc --noEmit`. La commande Docker Compose citée plus haut correspond à une validation antérieure. Pendant cette clôture, Codex a contrôlé l’état Git, relu le diff par rapport à `HEAD` et exécuté `git diff --check HEAD`. Aucun build ni test applicatif n’a été relancé. Le fichier local est bien un PNG de 2172 × 724 px et son empreinte correspond à celle du dernier ajustement.

### Périmètre du commit à préparer

La branche `feat/ui-compact-layout` est à `813abe9`, avec un index vide. La revue a inclus les suppressions et les deux nouveaux fichiers encore non suivis. La suppression des composants de synthèse s’accompagne de celle de leurs tests dédiés. Les tests de la page et de la recherche conservent la couverture des critères, du tri, de la continuation et des erreurs. Le diff ne contient aucun changement backend, dépendance ou fichier Compose. Le README reflète la bannière alignée, le fond noir, le tableau numéroté, le bouton « Charger la suite » et l’attribution au bas du formulaire. La phase 6.5 reste au backlog.

| Action | Fichiers |
|---|---|
| Modifier | `frontend/src/app/page.tsx`, `frontend/src/app/globals.css`, `frontend/src/app/conditions/page.tsx`, `frontend/src/components/video-search.tsx`, `frontend/src/components/video-results-table.tsx` |
| Modifier | `frontend/tests/page.test.tsx`, `frontend/tests/search.test.tsx` |
| Supprimer | `frontend/src/components/daily-attempts.tsx`, `frontend/src/components/search-summary.tsx`, `frontend/tests/daily-attempts.test.tsx`, `frontend/tests/search-summary.test.tsx` |
| Modifier | `README.md`, `docs/architecture.md`, `docs/backlog.md`, `docs/validation.md` |
| Ajouter | `docs/codex-reports/phase-06.4.md`, `frontend/public/images/youfinder-neon-banner.png` |

### Réserves

- Le PNG conserve ses bandes noires. L’espace mesuré entre le bas du néon visible et le formulaire reste d’environ 128 px à 1440 × 900. Le critère de compacité reste satisfait avec deux vidéos entières et une partielle dans la recette Chromium simulée.
- Le retour final ne documente pas de test Safari, de test avec lecteur d’écran ni de vérification du trajet HTTP réel jusqu’à l’API. Les parcours Chromium précédents utilisaient des réponses simulées.
- La réserve sur la ressemblance du pictogramme personnalisé avec l’icône YouTube reste ouverte. L’attribution officielle demeure au bas du formulaire. Les références de marque sont consignées dans les sections précédentes.

Seuls le README et les deux documents de validation ont été modifiés pendant cette clôture. Aucun fichier applicatif modifié, aucun ajout à l’index, commit, fusion ou déploiement.
