# Phase 7 — Audit technique avant la refonte v0

**Date :** 9 décembre 2026
**Statut :** audit terminé. Plan de remédiation soumis à validation. Aucune correction engagée.

## 1. Objectif et périmètre

Évaluer le monorepo réellement présent sur Debian, sa fiabilité, sa sécurité et la possibilité de remplacer progressivement sa présentation. Périmètre : sources et tests frontend/backend, assets, configuration Compose, Dockerfiles, fichiers de verrouillage, scripts, documentation et historique Git local pertinent. Usage actuel personnel sur VM Debian sous UTM. Ni PostgreSQL ni déploiement OVH dans cette phase.

## 2. Référence Git

Branche `main`, propre au départ et alignée sur la référence locale `origin/main`. `HEAD = 37b0e93a6e061d1e43ddfe329acc28a85f1b48c4`, identique à la référence demandée. Aucun écart de commit ou de contenu initial. `origin` désigne `matthieu-rdt/YouFinder` sur GitHub. Pas de lecture distante du dépôt ni d’actualisation des références Git.

| Historique local | Objet |
|---|---|
| `37b0e93` | Merge de `feat/ui-compact-layout` |
| `f4f0c51` | Interface minimale finale |
| `813abe9` | Merge de `feat/ui-video-list` |
| `08996ac` | Tableau numéroté |
| `de41936` | Merge du correctif Next.js de novembre 2026 |

## 3. Méthode

Lecture des consignes, du README, de l’architecture, du backlog, des validations, des incidents, de la documentation YouTube, du rapport 6.4 et de SEC-01. Recoupement avec la phase 4 pour la continuation et le rapport de correction des dates pour les bornes UTC. Revue des points d’entrée, des frontières de confiance, des contrôles et de leur couverture. Revue de sécurité statique locale avec la méthode Codex Security, sans scan géré, soumission externe du code, revue indépendante ou reproduction offensive. Les consultations réseau se limitent aux sources publiques et aux métadonnées/archives des dépendances verrouillées. Tests dans une archive du HEAD sous `/tmp/yf07`, avec transports simulés. Les scénarios dans les constats sont des vérifications à prévoir, sauf preuve explicitement indiquée comme exécutée.

## 4. Architecture existante

MacBook → VM Debian → Compose → Next.js App Router → rewrite relatif `/api/*` → FastAPI → API officielle Google. Le navigateur charge les miniatures séparément depuis les URL reçues. FastAPI expose la santé et la recherche, ainsi que les routes de documentation par défaut. Pydantic valide les critères. Le routeur vérifie la continuation, réserve le quota dans un fichier local, puis appelle `YouTubeClient`. Ce client enrichit une page en au plus trois appels successifs et conserve l’ordre de recherche. Le backend applique les filtres locaux avant de répondre. Le frontend fusionne jusqu’à deux pages, conserve la première occurrence par ID et trie une copie de la liste.

Frontières de confiance : navigateur et clients locaux → route publique locale → clé et quota backend. Les réponses et métadonnées externes sont une deuxième entrée. Le propriétaire du système et du daemon Docker reste privilégié sur les fichiers et l’environnement des conteneurs. Les mesures de disponibilité supposent un système de fichiers Linux local.

## 5. Points forts à préserver

- Appels groupés aux seuls endpoints officiels avec ordre YouTube préservé. Aucun appel au montage ni retry automatique.
- Pydantic refuse les champs inconnus, valide le couple de continuation, exige un fuseau et vérifie l’ordre des dates. Le filtrage final respecte la borne haute exclusive sur les métadonnées enrichies. Les grands compteurs restent des chaînes décimales dans le JSON.
- HMAC-SHA256 sur contexte, critères normalisés et jeton. Comparaison constante et refus avant réservation et appel Google. Pas de délivrance d’un jeton de troisième page.
- Quota avant appel, échecs comptés, verrou interprocessus, fichier temporaire synchronisé, remplacement atomique et blocage en cas de corruption. Le backend ne persiste que le jour et le nombre.
- Clé retirée du repr des paramètres, portée backend et en-tête HTTPS. Erreurs Google filtrées, redirections désactivées et cache de recherche désactivé.
- Gardes synchrones côté React contre les soumissions multiples. Tests des critères figés, du tri stable, des erreurs partielles et du focus. Table HTML sémantique et rendu mobile mesuré historiquement.
- Ports déclarés sur loopback, deux digests épinglés, lockfiles, volumes frontend séparés des sources. Architecture proportionnée à un projet local.

## 6. Constats priorisés

**Total : 0 P0, 1 P1, 8 P2 et 3 P3.** P1 désigne ici un risque important lié au quota. Aucune compromission, fuite de clé ou exposition publique effective n’a été démontrée. Pour chaque ligne, la preuve est statique sauf mention contraire.

| ID · priorité · domaine | Description et preuve | Impact réel ou conditionnel | Recommandation | Régression et tests à prévoir | Effort · confiance |
|---|---|---|---|---|---|
| YF07-01 · P1 · sécurité/quota | `backend/app/routes/videos.py:38–51` réserve sur un GET sans contrôle serveur du contexte d’initiation. L’accord et la garde anti-double-clic vivent seulement dans `frontend/src/components/video-search.tsx:135–146,214`. La boucle locale limite les clients réseau, mais tout client qui atteint la route peut demander une première page. Le comportement intersite d’un navigateur et l’exposition VM n’ont pas été reproduits. | Consommation du plafond interne et potentiellement du quota Google par une requête qui ne provient pas du parcours voulu. Gravité liée à la portée réelle du service et aux protections du navigateur. | Avant de raccorder une nouvelle interface, décider des clients autorisés et assurer côté serveur une intention de recherche. Préférer une opération explicite à effet de bord, avec politique d’origine et test de refus avant réservation. Conserver la compatibilité nécessaire pendant la transition. | Risque élevé pour le contrat et le proxy. Vérifier recherche autorisée, origine refusée, absence de réservation/appel sur refus, santé, pagination et clients admis. | Moyen · élevée sur le contrôle absent, moyenne sur l’exposition |
| YF07-02 · P2 · frontend | `video-search.tsx:8–181,185–258` mélange champs, erreurs, orchestration, fusion et JSX. La page courante existe dans un ref et un état. Un `SearchResponse` est également utilisé pour des cumuls dont `retained_count` peut différer de `items.length` après déduplication, alors que le validateur de transport exige leur égalité (`frontend/src/lib/youtube.ts:69–76`). | Un redesign peut répliquer une garde ou confondre page réseau, cumul et liste affichée. | Caractériser d’abord le comportement, puis extraire le contrôleur et un type d’état agrégé séparé. Garder les refs de focus dans la présentation et la garde synchrone dans le contrôleur. | Moyen. Tester doublons, compteurs, changement de tri en vol, concurrence et conservation de la page 1. | Moyen · élevée |
| YF07-03 · P2 · intégration/tests | `frontend/tests/page.test.tsx:33–36` vérifie le lien santé. `backend/tests/test_health.py:7–27` utilise ASGI en processus. Aucun test versionné ne traverse le rewrite de `frontend/next.config.ts:3–8` jusqu’à FastAPI. | Une erreur d’URL interne, d’en-têtes ou de réponse du proxy peut passer avec deux suites vertes. | Ajouter un contrôle isolé Next → FastAPI avec transport Google simulé. Inclure un petit parcours navigateur reproductible. | Faible. Vérifier santé, une recherche, erreurs structurées et `no-store`, puis consentement, focus et responsive. | Moyen · élevée |
| YF07-04 · P2 · quota | `backend/app/quota.py:20–36` calcule le jour avant le verrou. Une réservation ancienne qui entre après une écriture du nouveau jour rencontre la garde du jour futur. Le remplacement synchronise le fichier, sans synchroniser explicitement le répertoire (`39–44`). | Refus ponctuel possible autour de minuit sous contention. Après une coupure brutale, durabilité du renommage dépendante du système de fichiers. Aucun dépassement observé. | Calculer le jour du commit dans la section verrouillée et expliciter le niveau de durabilité attendu. Conserver le modèle fichier local. | Moyen. Horloge injectée, ordre inversé autour de minuit, processus concurrents, injection de panne de stockage. | Faible à moyen · élevée sur le code, moyenne sur la fréquence |
| YF07-05 · P2 · contrat/dates | `backend/app/dates.py:6–15` utilise les microsecondes de Python. `frontend/src/lib/video-sort.ts:7–25` conserve toute la fraction et `frontend/src/lib/youtube.ts:38–41` accepte les dates reconnues par le parseur JS, moins strictes que le tri. Le plafond Python accepte aussi des valeurs que `Number.isSafeInteger` refuse (`config.py:15–22`, `youtube.ts:69–73`). | Affichage et tri potentiellement divergents sur une date amont atypique. Configuration extrême admissible au backend mais réponse rejetée dans l’UI. Le parcours de dates civiles à minuit est couvert. | Définir les bornes du contrat, partager des fixtures entre Python et TS, aligner la règle de date d’affichage sur celle du tri. | Moyen. Tester fractions, offset, date impossible et bornes de configuration sans tronquer les statistiques vidéo. | Moyen · élevée |
| YF07-06 · P2 · résilience API | `backend/app/youtube.py:103–129,138–174` valide les modèles mais ne porte pas de délai global sur les trois appels. Certaines conversions après validation sont hors de la traduction d’erreurs (`64–74,86–88`, `filters.py:19–30`). Côté UI, `video-search.tsx:93–100,127–131` confond corps non JSON et panne réseau, sans délai global explicite. | Temps d’attente cumulés et diagnostic ambigu. Une donnée amont anormale peut provoquer une erreur interne au lieu d’une réponse métier assainie. | Borner les conversions, traiter les statuts et erreurs de format séparément, prévoir un budget global d’attente. Garder la réservation à l’identique et l’absence de retry. | Moyen. Fixtures amont incompatibles, proxy HTML, délais par étape et délai global. Vérifier qu’aucune vidéo valide n’est perdue silencieusement. | Moyen · élevée sur les limites, moyenne sur la fréquence |
| YF07-07 · P2 · confidentialité/intégration | `video-search.tsx:93,135–140` place mot-clé, critères et continuation dans l’URL. Les commandes Uvicorn de `compose.yaml:13` et `backend/Dockerfile:8` gardent les journaux d’accès par défaut. `confidentialite/page.tsx:5–8` mentionne la journalisation. | Des recherches et continuations valides peuvent figurer dans les journaux. La clé Google reste dans un en-tête. Les journaux effectifs n’ont pas été consultés. | Définir une politique locale de minimisation, rotation et accès. Masquer la query string ou l’éliminer du trajet lors de YF07-01, en gardant un identifiant de corrélation si utile. | Faible à moyen. Vérifier les journaux de test avec sentinelles, l’absence de clé et le diagnostic des échecs. | Faible · élevée sur la configuration |
| YF07-08 · P2 · frontières URL | `backend/app/youtube.py:91–96,164–172` contrôle un préfixe pour les miniatures et construit les liens avec hôte fixe et identifiants échappés. `frontend/src/lib/youtube.ts:55–62` contrôle les types, puis `video-results-table.tsx:13–28` consomme les URL. | Une miniature inhabituelle peut orienter le navigateur vers un hôte HTTPS tiers, avec exposition de son IP. Le chemin actuel ne démontre ni SSRF côté serveur ni lien arbitraire injecté par le mot-clé. | Définir une politique d’hôtes/protocoles et conserver les chargements directs. Ajouter des tests de fixtures hors politique avant d’accepter d’autres sources dans v0. | Moyen. Autoriser les hôtes réellement attendus, conserver les fallbacks et les liens officiels. | Faible à moyen · élevée sur la frontière, moyenne sur le risque |
| YF07-09 · P2 · Docker/dépendances | `compose.yaml:29–35` exécute `npm ci` au démarrage malgré l’installation dans `frontend/Dockerfile:4–5`. Les Dockerfiles n’explicitent pas d’utilisateur non privilégié et montent du code en écriture en dev. `backend/Dockerfile:4–5` installe un verrou à versions exactes sans hashes, dont pytest utilisé par le workflow de recette. | Redémarrage dépendant du registre et du volume Node, permissions hôte liées au bind mount, reproductibilité Python moins forte. Le scénario de production serait sensiblement différent. | Mesurer les redémarrages et dissocier l’installation du démarrage normal avec une règle déterministe de synchronisation du verrou. Valider UID et accès au quota avant tout changement. Séparer dépendances de test/runtime seulement si le bénéfice est établi. | Moyen. Démarrage à froid/chaud, changement de lockfile, redémarrage hors réseau, UID des fichiers et persistance. | Moyen · élevée |
| YF07-10 · P3 · durcissement HTTP | `frontend/next.config.ts:3–8` proxy générique et aucune politique d’en-têtes personnalisée. `backend/app/main.py:13–22` garde les routes de documentation par défaut et `no-store` ciblé. | Surface locale supplémentaire, principalement diagnostique. L’accès aux docs via le rewrite n’est pas établi. Aucun contournement confirmé. | Si l’exposition change, revoir strictement les routes transférées, les interfaces de debug et les en-têtes CSP, protection d’encadrement, referrer et sniffing. Tester avant de déployer une politique stricte. | Moyen. Contrôler santé, assets, chargement des miniatures et navigation de développement. | Faible · élevée sur le code |
| YF07-11 · P3 · performance/branding | `frontend/src/app/page.tsx:9–19` charge sans optimisation une bannière d’environ 677 Kio. Les marges noires occupent une hauteur mesurée et le pictogramme personnalisé rappelle l’icône YouTube. Voir le [rapport 6.4](phase-06.4.md#alignement-final-de-la-bannière). | Effet mesuré sur la première ligne visible et transfert potentiellement coûteux à froid. La conformité du pictogramme personnalisé reste à valider avant réutilisation. | Garder l’attribution officielle distincte. Comparer les coûts et la densité visuelle d’un asset alternatif autorisé. Aucun recadrage requis pour la prototypisation. | Faible. Comparer 320/375/768/1440 px, 200 %, H1, première ligne et budget d’assets. | Faible · élevée sur la mesure, moyenne sur la conformité |
| YF07-12 · P3 · documentation/outillage | `README.md:20–26`, `scripts/check-compose-env.py:9–26`, `docs/youtube-api.md` et `docs/architecture.md` mélangent état courant et décisions historiques. Le script appelle `config --format json` en capture avec sentinelle et fichier nul. Il n’a pas été exécuté car cette mission impose `--quiet`. | Risque de reprendre un ancien libellé ou une visibilité de KPI dans le cahier v0. Les contrôles par assertions du script dépendent d’un Python non optimisé. | Séparer contrat actuel, historique et recette. Rendre explicite le contrôle isolé et ses préconditions, documenter les preuves de validation. | Faible. Vérifier commandes README sur une VM de test, sortie dépourvue de valeurs sensibles. | Faible · élevée |

## 7. Frontend

`page.tsx` et les pages légales sont des composants serveur statiques. Le point d’entrée client `VideoSearch` possède le formulaire et le cycle de recherche. Les composants de ligne vidéo sont principalement visuels. L’état d’échec de miniature doit rester local à la ligne et réinitialisable lorsque l’URL change. Tailwind fournit la grille et les utilitaires. `globals.css` reste propriétaire de la table responsive et du focus. Les ruptures à 640 px pour le formulaire et 768 px pour la table constituent des comportements à préserver ou à valider explicitement.

La saisie native, l’ouverture des filtres sur erreur, les annonces, le nom de la table et la restauration conditionnelle du focus sont des points forts. Les explications hors flux visuel restent reliées à leurs contrôles. Les tests jsdom ne prouvent pas à eux seuls le rendu ou les annonces réelles sur Safari/VoiceOver. Examiner aussi le contraste, les erreurs, le zoom et la lecture de la table quand les lignes se replient.

Les trois tris restent locaux. Le tri est recalculé au rendu, mais la limite à 100 lignes rend une virtualisation ou une couche de cache injustifiée sans profil préalable. Les miniatures sont différées. La bannière en chargement immédiat est le premier poste visible à profiler sur une connexion lente. Aucune dépendance directe manifestement orpheline relevée par rapprochement des imports, scripts et configurations. Aucun bundler ou composant UI supplémentaire requis pour isoler les vues.

### Découpage proposé

- Extraire une fonction pure de transformation des champs en critères et des fixtures contractuelles. Garder la validation serveur comme autorité.
- Extraire un adaptateur HTTP pour requête, statut et validation de réponse. Conserver l’appel relatif, `no-store`, l’absence d’appel implicite et les codes d’erreur.
- Isoler un contrôleur client de recherche. Il possède l’instantané, la garde synchrone et la transition page 1/page 2. Séparer réponse réseau et état agrégé. Une machine d’états légère suffit si elle réduit les combinaisons invalides. Garder `sortVideos` pur.
- Présenter ces états via des composants pour le formulaire, la barre de résultats et la table. Le focus, les références DOM et la validation native restent adjacents aux contrôles. Le remplacement de la table doit maintenir ses entrées typées et ses états de remplacement.

## 8. Backend et intégration YouTube

`config.py` et `schemas.py` portent la configuration et les bornes. `routes/videos.py` orchestre la réservation et la continuation. `youtube.py` traduit les erreurs HTTPX, valide des enveloppes Pydantic et groupe `search`, `videos`, `channels` sans appels unitaires. Chaque requête HTTPX a une connexion à 5 s et un timeout d’opération à 10 s. Le client est créé pour le cycle de la requête, ce qui facilite l’isolation mais limite la réutilisation des connexions entre recherches. Un client de durée de vie applicative ne se justifie qu’après mesure et avec une stratégie explicite de configuration de la clé.

L’absence de vidéo enrichie est comptée. Les champs absents restent nuls. Les durées de direct sont indisponibles avec état explicite. Le filtre utilise les nombres publics et conserve chaînes et ordre. Les erreurs d’enrichissement restent distinctes d’une liste vide. Les enveloppes Python et TS sont entretenues à deux endroits. Des exemples de réponses vérifiés par les deux validations seraient plus utiles, avant v0, qu’un générateur complet ajouté d’emblée.

Les valeurs `page_number`, `items`, `notice`, les compteurs, le solde et le couple jeton/signature font partie du contrat. Le tableau n’utilise plus les KPI dans le DOM. Les compteurs de traitement restent agrégés en mémoire. Les liens vidéo et chaîne utilisent un hôte fixe et des identifiants échappés. Les miniatures franchissent une frontière distincte.

Google indique un plafond par défaut distinct pour `search.list` et un quota commun pour les enrichissements. Les allocations du projet ne sont pas connues ici. Le quota local se réinitialise à Paris, celui indiqué par Google à minuit heure du Pacifique. [Calculateur officiel des quotas](https://developers.google.com/youtube/data/determine_quota_cost)

## 9. Sécurité et quota

### Clé, accès et continuation

`YOUTUBE_API_KEY` est injectée par Compose au backend, transmise via `X-Goog-Api-Key` sur HTTPS et exclue du repr des paramètres. Les tests de sentinelle confirment l’absence de clé dans les réponses et OpenAPI, les URL amont et les logs capturés. Les réglages de proxy, le contrôle du daemon, les journaux réels et les permissions effectives de la VM restent des frontières d’administration. La recherche de noms sensibles dans l’historique local n’a trouvé que le gabarit d’environnement dans les motifs vérifiés. La recherche historique du format de clé Google n’a remonté aucun chemin. Aucune valeur sensible n’a été lue ou affichée et le contrôle de secrets n’est pas exhaustif.

La signature couvre le jeton et les critères sérialisés en JSON canonique avec contexte « page 2 ». Pydantic rejette les couples incomplets ou structurellement invalides. Après validation, une signature incohérente échoue avant écriture du quota et sans appel externe. Les tests de pagination ont confirmé la protection contre des changements de critères ou un jeton modifié, avec requêtes Google simulées. Une erreur de jeton renvoyée par Google arrive après réservation et consomme la tentative. La signature n’est ni une session ni une autorisation à usage unique. Le rejeu d’une continuation valide est compatible avec la reprise actuelle et décompte une tentative. Ajouter expiration ou usage unique seulement avec un besoin démontré et un contrat de reprise explicite. La séparation d’une clé de signature dédiée est un durcissement possible si la gestion des secrets évolue.

### Compteur et modèle d’exploitation

Plafond 20 par défaut, zéro bloque la recherche, éventuelle erreur de configuration en 503. Le verrou `flock` sérialise les réservations partageant le même fichier. Le fichier contient deux champs, jour et nombre. Un état illisible, invalide ou daté du futur ferme l’accès. Le bind mount conserve le fichier lors des redémarrages tant que le même répertoire hôte est monté. Les refus locaux précoces ne consomment pas le quota. Un échec Google après réservation est compté une fois. Le test de concurrence existant utilise des threads. Le comportement interprocessus repose sur le verrou Linux et reste à tester avec des processus indépendants. Les restaurations de sauvegarde, les changements d’horloge et l’utilisation de plusieurs fichiers ou hôtes sont des limites du modèle. Redis et PostgreSQL n’apportent pas de bénéfice démontré au déploiement personnel actuel.

### Qualification

Défaut de contrôle confirmé statiquement sur l’intention du GET de recherche. Portée navigateur et réseau conditionnelle. Risques potentiels de journalisation et de frontière URL détaillés dans le tableau. Durcissement HTTP et configuration conteneur à distinguer d’une vulnérabilité démontrée. Aucun P0 ni fuite réelle confirmée.

## 10. Docker et VM Debian

Les digests des deux index ont été vérifiés auprès du registre public Docker Hub. Ils correspondent aux contenus épinglés et listent Linux ARM64 et AMD64. Les étiquettes versionnées résolvent aujourd’hui vers des index différents, ce qui illustre l’intérêt du digest. Aucune couche téléchargée ni image exécutée. Le CLI Compose v5.6.1 a validé le fichier avec `--quiet` et un fichier d’environnement nul. Le daemon a refusé la lecture de sa version, y compris après relance autorisée. Versions réellement démarrées, mapping des ports et droits d’écriture effectifs en conteneur restent donc hors validation de cette session.

Le frontend dépend du healthcheck backend. Celui-ci vérifie uniquement la disponibilité HTTP de l’application et ne consomme pas le quota. Le frontend n’a pas de healthcheck. Les deux ports publiés sont déclarés sur `127.0.0.1` et la communication interservices passe par le réseau Compose par défaut. L’état quota repose sur le bind mount backend. Les volumes nommés frontend isolent dépendances et cache Next. Les fichiers d’exclusion protègent l’environnement et l’état contre leur copie dans les images. Il n’y a aucun volume PostgreSQL.

**Développement local.** Conserver les bind mounts et le flux de rechargement. Mesurer l’intérêt d’un démarrage sans résolution réseau systématique. Vérifier la gestion des droits utilisateur et l’isolement de la VM avant toute modification des ports.
**Éventuelle production.** Préparer séparément images de production et ressources montées, identité non privilégiée explicite, politiques réseau, journaux et healthchecks. Les images actuelles lancent des serveurs de développement. Aucun plan de migration VPS dans cette phase. [Publication des ports Docker](https://docs.docker.com/engine/network/port-publishing/)

## 11. Dépendances

- Next.js 16.4.5, React/React DOM 19.3.1, TypeScript 7.0.2 et Tailwind 4.3.3 sont fixés. Installation propre `npm ci` vérifiée avec le cache hors ligne. 135 paquets installés sur cet environnement ARM64. Les variantes de plateformes présentes dans le verrou ne sont pas toutes installées.
- Les quatre dépendances directes Python dans `requirements.in` correspondent au verrou de 21 entrées. L’installation exacte depuis PyPI a réussi sous Python 3.11.2. L’image cible reste Python 3.13.18. Pas de preuve d’installation sur 3.13 lors de cet audit.
- OSV a renvoyé 253 résultats pour 253 couples écosystème/nom/version verrouillés, sans correspondance. Cette interrogation n’inclut ni les paquets Debian présents dans les couches ni les dépendances éventuelles de v0. Le résultat ne signifie pas absence générale de vulnérabilité. [API OSV](https://google.github.io/osv.dev/api/)
- Le catalogue mainteneur Next.js recoupe les avis traités par SEC-01. Les sept avis de novembre sont déjà documentés avec plages et CVE dans le [rapport SEC-01](security-nextjs-2026-11.md#avis-applicables-à-la-version-1643). Par exemple `GHSA-pc58-hwjq-p385` / `CVE-2026-119348` et `GHSA-7qx7-33qx-rqx2` / `CVE-2026-119347` concernent des versions antérieures à 16.4.5 dans la branche 16.x. Le catalogue Starlette a aussi été consulté pour recouper les familles de risques. Aucun nouvel avis applicable identifié sur les versions verrouillées dans le périmètre et avec les sources consultées. [Avis Next.js](https://github.com/vercel/next.js/security/advisories) · [Avis Starlette](https://github.com/Kludex/starlette/security/advisories)
- L’existence de versions ultérieures ne suffit pas à qualifier une version d’obsolète. La comparaison exhaustive avec toutes les publications n’a pas été réalisée. Pas de paquet supprimé ou mis à niveau. Aucun scanner des couches système ni inventaire des versions actuellement déployées.

## 12. Tests et dette observable

Vitest couvre cinq fichiers, notamment dates, tri, rendu du tableau et intégration React simulée. Pytest couvre validation de paramètres, filtrage, quota, erreurs Google, résultats incomplets, santé et continuation. La fixture HTTPX sur `MockTransport` et le compteur temporaire autorisent une réexécution sans YouTube. Les vérifications de signature existantes démontrent aussi l’absence d’appel et de réservation sur rejet local. Le build séparé valide la compilation et les pages statiques.

Les lacunes prioritaires concernent le parcours intégré versionné, la confidentialité des journaux, les temps d’attente cumulés et les invariants de l’état agrégé. Le test simultané du quota ne couvre pas plusieurs processus ni le passage sous verrou à minuit. Il manque un contrôle de persistance sur Compose après recréation isolée, ainsi que des vérifications sur Safari et avec lecteur d’écran. L’alignement des types runtime entre backend et frontend vaut plus qu’un objectif de couverture arbitraire. Les tests historiques de navigateur restent des preuves d’étapes antérieures, avec données simulées.

## 13. Préparation de v0

Prototype indépendant avec fixtures synthétiques, sans clé, jeton réel, logs ni accès à la VM. Décrire les états initiaux, invalides, chargement, erreur Google et locale, zéro résultat, une/deux pages et fin. Réserver au moteur local le backend FastAPI, les filtres UTC, les quotas, le consentement, les erreurs, le tri local et la pagination manuelle. L’interface générée doit consommer une vue de présentation, puis être raccordée par Codex après revue. Aucun hébergement Vercel ni connexion GitHub v0 n’est requis pour ce flux. [Documentation v0](https://v0.app/docs)

Conserver titre accessible, comportement clavier, cibles d’erreurs, maintien des résultats après erreur, départage des dates égales, limites de page et liens légaux. Garder l’attribution officiellement applicable visible et distincte. Décider du pictogramme personnalisé avant d’en faire une identité réutilisable. Les données de démonstration du prototype ne doivent pas apparaître dans l’application réelle. Vérifier les dépendances éventuellement proposées par v0, par exemple primitives UI, bibliothèque d’icônes, animations ou thèmes. N’adopter que les imports nécessaires après revue des tailles, licences, accessibilité et maintien des lockfiles. [Règles de marque YouTube](https://developers.google.com/youtube/terms/branding-guidelines) · [Politique développeurs YouTube](https://developers.google.com/youtube/terms/developer-policies)

## 14. Plan par petites PR

| Moment | Actions | Critère de sortie |
|---|---|---|
| Avant intégration v0 | PR 1, YF07-03. Versionner une recette proxy et navigateur isolée. Figer fixtures et comportements de référence. | Un chemin Next → FastAPI simulé et les scénarios consentement/focus/page 2 passent sur Debian. |
| Avant raccordement au moteur réel | PR 2, YF07-01 et YF07-07. Statuer sur le contrat d’intention et la politique de logs, puis protéger la réservation et tester les refus. | Appel non autorisé arrêté avant consommation. Aucun secret ou élément de continuation dans les logs de test. |
| Avant intégration graphique | PR 3, première tranche de YF07-02. Séparer adaptateur, orchestration et modèle agrégé sans changer l’UI. | Tests inchangés sur filtres, quota, tri et pagination. Contrat de présentation explicite. |
| Peut accompagner l’intégration | PR 4, interface seule, états de présentation et attribution validée. Traiter YF07-05, YF07-06 et YF07-08 dans des PR techniques distinctes selon les régressions observées. | Design revu, contrôle clavier et mobile, pas de requête implicite ni nouvelle dépendance non justifiée. |
| Backlog | YF07-04, YF07-09, YF07-10, YF07-11 et YF07-12 par petits lots. La réserve de marque de YF07-11 doit toutefois être tranchée avant de réutiliser le pictogramme. | Mesures et nécessité établies avant changement d’exploitation. |

Le prototype purement simulé peut être conçu après validation du plan sans dépendre de la correction réseau. Comparer les résultats et le coût de la première recherche avant chaque remplacement. La fusion suit la recette Debian et la validation utilisateur.

## 15. Vérifications exécutées

| Commande ou procédure effectivement exécutée | Résultat et portée |
|---|---|
| `git status -sb`, `git log -5 --oneline --decorate`, `git rev-parse HEAD`, `git diff --exit-code 37b0e93a6e061d1e43ddfe329acc28a85f1b48c4 HEAD` | Arbre initial propre, référence identique. |
| `git archive HEAD frontend backend compose.yaml .env.example` extrait par `tar -x -C /tmp/yf07` | Copie des fichiers versionnés. Aucun environnement réel copié. |
| `npm ci --prefix /tmp/yf07/frontend --offline --no-audit --no-fund --cache "$PWD/frontend/node_modules/.cache/sec01-npm-cache"` | 135 paquets installés. Node 24.22.2 depuis le cache existant. |
| `npm test` puis `npm run typecheck` dans `/tmp/yf07/frontend` | **90 tests réussis, 5 fichiers**. Génération des types Next et TypeScript réussies. |
| `NEXT_TELEMETRY_DISABLED=1 npm run build` dans `/tmp/yf07/frontend` | Next.js 16.4.5, **Turbopack réussi, 5 pages statiques générées**. Reconstruction supplémentaire réussie avec une URL de backend temporaire pour le contrôle proxy. |
| `python3 -m venv /tmp/yf07/venv` puis `/tmp/yf07/venv/bin/pip --isolated install --disable-pip-version-check --timeout 8 --retries 1 --index-url https://pypi.org/simple -r /tmp/yf07/backend/requirements.lock` | Installation réussie après autorisation réseau. Première tentative dans le sandbox sans distribution accessible. Versions verrouillées. |
| `/tmp/yf07/venv/bin/python -m pytest -q` puis `timeout 35s /tmp/yf07/venv/bin/python -m pytest -q -o faulthandler_timeout=7` depuis `/tmp/yf07/backend` | Premier passage interrompu après 42 cas sans échec affiché, à l’entrée des tests ASGI dans le sandbox. Relance autorisée **145 tests réussis en 0,61 s**, Python 3.11.2. |
| `python3 /tmp/yf07/proxy-smoke.py` | Premier lancement bloqué à l’ouverture du socket dans le sandbox. Relance autorisée réussie. Build Next puis `next start` et Uvicorn sur deux ports loopback éphémères, transport Google simulé. Santé 200, recherche 200, entrée invalide 422, `Cache-Control: no-store` et une seule réservation dans le quota temporaire. Processus arrêtés après le contrôle. Script temporaire. |
| `docker compose version` et `docker compose --env-file /dev/null config --quiet` | CLI v5.6.1, validation de configuration réussie. |
| `docker version --format '{{.Server.Version}}'` puis relance autorisée | Accès au socket refusé dans les deux cas. Aucun contrôle de conteneur démarré. |
| `python3 /tmp/yf07/check-manifests.py` | Après autorisation réseau, empreintes des index épinglés vérifiées via Docker Hub et plateformes Linux ARM64/AMD64 présentes pour les deux. Les tags versionnés renvoient des index différents des pins. Aucun téléchargement de couche. |
| `curl --max-time 25 -fsS -H 'Content-Type: application/json' --data-binary @/tmp/yf07/osv.json https://api.osv.dev/v1/querybatch -o /tmp/yf07/osv-results.json` | DNS inaccessible dans le sandbox. Relance autorisée réussie, **253 résultats et aucun avis associé** au lot. Requête limitée aux noms/version/écosystèmes des verrous. |
| `git ls-files`, recherche des chemins d’environnement et clés PEM dans l’historique, recherche historique du format de clé Google, `git check-ignore -v .env backend/.state/search-quota.json` | Seul `.env.example` trouvé pour les motifs de fichiers testés. Aucun chemin trouvé par le motif de clé Google. Exclusions confirmées, aucune consultation de `.env`. |
| `git diff --check HEAD` et `git diff --no-index --check /dev/null docs/codex-reports/phase-07-audit.md` | Aucun problème d’espacement dans le diff ou ce rapport non suivi. |

Les résultats de phase 6.4 restent des validations historiques distinctes. Les tests exécutés cette fois ont utilisé les transports simulés présents dans le projet ou la fixture temporaire du contrôle proxy. Aucun service existant ni volume n’a été utilisé.

## 16. Limites

Audit de la révision locale et des fichiers versionnés. Aucun test de réseau VM/LAN, d’authentification cloud, de contournement navigateur, d’appel Google, de restauration en conteneur, de Safari ou de lecteur d’écran pendant cette phase. Le contrôle proxy vérifie le flux local hors Compose. La validation YAML et la lecture des index ne prouvent pas le comportement du daemon ni les versions réellement démarrées. Pas de scan des couches Debian, de revue indépendante ou de veille exhaustive d’obsolescence des dépendances. Les politiques Google et la base d’avis peuvent évoluer.

## 17. Validation utilisateur attendue

Valider la portée locale du service et les clients qui doivent pouvoir lancer une recherche, les critères de passage avant intégration graphique, le périmètre des données simulées pour v0, l’attribution et la réutilisation éventuelle du pictogramme, et le découpage des PR. La décision sur une éventuelle ouverture réseau relève d’une phase séparée. Le thème automatique reste au backlog.

## 18. État de livraison

`main` reste à `37b0e93a6e061d1e43ddfe329acc28a85f1b48c4`. Le seul nouveau fichier de l’arbre de travail est ce rapport. Aucun changement de code, dépendance, `.env`, branche, commit, push, merge, déploiement, service, volume ou document SecondBrain. Aucun prototype v0 créé.

## PR 1 — Tests de référence avant v0

### Périmètre et scénarios

Le point de départ est `main` à `37b0e93a6e061d1e43ddfe329acc28a85f1b48c4`. Le rapport d’audit était l’unique fichier non suivi. Il est conservé intégralement avec cette nouvelle section. Branche proposée pour la recette et le futur commit : `test/youfinder-baseline-pr1`. Aucun changement de branche ni commit pendant cette intervention.

- `frontend/tests/fixtures/search.ts` rassemble une vidéo synthétique, une fabrique de pages avec compteurs et continuation et une fabrique d’erreurs HTTP. Les scénarios réutilisent ces briques pour les résultats vides ou renseignés, les champs manquants, les pages, les doublons, les erreurs, les dates invalides et les réponses malformées. Les surcharges permettent de représenter explicitement un contrat invalide.
- `frontend/tests/search.test.tsx` ajoute deux scénarios. Le clic déclenche la recherche après consentement et retirer le consentement bloque la suite tout en conservant la page. Une erreur 502 avec un corps HTML conserve la page 1 et autorise une reprise manuelle avec les mêmes paramètres, sans retry automatique. Les assertions existantes couvrent notamment le montage sans recherche, la prévention des doubles soumissions, les critères persistants et figés, l’ouverture des filtres, les chargements, le focus et la limite à deux pages.
- `scripts/check-baseline-proxy.py` automatise la recette sur une copie frontend temporaire et deux ports loopback éphémères. `scripts/tests/baseline_upstream.py` remplace les deux dépendances FastAPI par configuration fictive, quota temporaire et HTTPX MockTransport. Le test vérifie la santé par Next, le rejet 422 avant création du compteur, la recherche 200, les en-têtes `no-store`, les données et le jeton simulés et exactement une réservation.
- `scripts/tests/baseline_browser.cjs` ajoute le parcours Chromium facultatif via Playwright Core externe au projet. Les sorties réseau de la page sont limitées à l’origine du test. Le scénario vérifie zéro demande avant consentement, Space sur la case, Entrée depuis le mot-clé, réouverture des filtres et focus du seuil invalide, puis continuation manuelle au clavier, focus sur le repère page 2, déduplication et tri sans requête. Deux réservations sont attribuées au navigateur. Ce contrôle utilise le même Next et FastAPI de recette. Aucun changement de dépendance, de fichier de verrouillage ou de code de production.
- `README.md` explique comment lancer la recette et le parcours clavier. `docs/validation.md` récapitule les résultats.

### Commandes et résultats

| Commande ou variante | Résultat |
|---|---|
| `npm test && npm run typecheck` dans la copie frontend `/tmp/yf07-pr1/frontend`, Node 24.22.2 et dépendances verrouillées | **92 tests réussis dans 5 fichiers**, typecheck réussi |
| `PYTHONDONTWRITEBYTECODE=1 timeout 35s /tmp/yf07/venv/bin/python -m pytest -q -p no:cacheprovider` depuis `backend/` | **145 tests réussis**, Python 3.11.2, transports simulés |
| `/tmp/yf07/venv/bin/python scripts/check-baseline-proxy.py --node-modules /tmp/yf07/frontend/node_modules` | `npm run build` isolé réussi avec Turbopack Next.js 16.4.5. Proxy réussi, exactement **1 réservation** |
| Même commande avec `--browser`, `NODE_PATH` vers Playwright Core 1.65.0 extrait dans `/tmp` et `BASELINE_CHROMIUM` vers Chromium Headless Shell en cache | Build et recette réussis. Total **3 réservations**, dont 2 dans Chromium. Playwright Core récupéré depuis le registre npm après un refus de résolution DNS dans le sandbox |
| `git diff --check` et contrôle d’espacement des nouveaux fichiers avec `git diff --no-index --check /dev/null <fichier>` | Réussis |

### Limites et état final

La recette proxy s’exécute hors Docker et ne nécessite pas le daemon. Le fonctionnement dans les conteneurs et la persistance après recréation ne sont pas couverts par cette PR. Les scénarios Chromium ciblent le clavier et le flux de recherche, sans recette responsive multi-viewport ni lecteur d’écran. Le test navigateur requiert l’outillage externe documenté. Les erreurs amont et le quota épuisé sont couverts dans les suites simulées existantes, en dehors du parcours Chromium. Le compteur réel, les volumes, Compose et le fichier d’environnement n’ont pas été utilisés par la recette. Aucune requête YouTube réelle, aucun changement de logique et aucune étape des PR 2 à 4. Le travail de cette PR et le rapport d’audit restent dans l’arbre de travail, en attente de validation.

## PR #2 — Modèle de menace et conception de la protection du moteur

### 1. Référence et preuves

Étude du 10 décembre 2026. `main` est à `56237d415943840aa0cfe58a390b21d657c4ac6a`, exactement la référence attendue. La référence locale `origin/main` pointe sur le même commit. Le merge de PR #1 contient `103428c`. Arbre propre au départ. Aucun fetch, changement de branche ou changement applicatif.

| Vérification | Ce qu’elle établit |
|---|---|
| `git status -sb`, `git rev-parse HEAD`, `git log -3 --oneline` | Identité du code étudié et présence de PR #1. |
| `docker compose --env-file /dev/null config --quiet` | Configuration versionnée acceptée, sans lecture du fichier d’environnement de l’application. |
| `docker version --format '{{.Server.Version}}'` et inspection des écouteurs avec `ss -ltn` | Le daemon a refusé la lecture de sa version et le sandbox a refusé le socket netlink. Les publications effectives, la version du moteur et les tunnels actifs restent inconnus. |
| [Recette PR #1](../../scripts/check-baseline-proxy.py), avec [transport simulé](../../scripts/tests/baseline_upstream.py) | Le contrôle déjà exécuté en PR #1 traverse Next → FastAPI. Un GET valide émis par un client HTTP sans consentement navigateur ni Origin réserve exactement une tentative fictive. Le GET sans paramètres donne 422 et ne crée pas le compteur. Le parcours [Chromium](../../scripts/tests/baseline_browser.cjs) confirme l’accord, le clavier et la continuation côté UI. Ces résultats antérieurs ne démontrent ni accès réseau extérieur ni comportement intersite. |

Les sources ont été relues à cette révision. Aucun serveur de recette ni test de sécurité actif lancé pendant l’étude. Aucun appel Google ou usage du compteur réel.

### 2. Réseau, acteurs et frontières de confiance

- **Dans Debian.** Les deux ports hôte sont déclarés sur `127.0.0.1`, avec 3000/8000 par défaut. Les processus autorisés à ouvrir une connexion locale dans la VM peuvent atteindre le port Next et, via sa publication propre, FastAPI directement. Uvicorn écoute sur toutes les interfaces **du conteneur**. Les pairs du réseau Compose et les acteurs ayant accès au réseau ou au daemon Docker doivent être considérés à part. La recette proxy historique utilise des ports locaux hors Docker. [Compose](../../compose.yaml#L3) · [Publication de ports Docker](https://docs.docker.com/engine/network/port-publishing/)
- **Depuis le MacBook.** Le loopback du Mac est distinct de celui de la VM. Ouvrir une session SSH permet d’exécuter un client sur Debian, sans créer automatiquement un accès HTTP depuis le navigateur Mac. Si l’utilisateur configure un tunnel local vers le frontend Debian, le navigateur utilise le schéma, le nom et le port **visibles sur le Mac**. Un tunnel frontend donne accès au rewrite de recherche. Un tunnel séparé vers FastAPI donnerait un accès direct. Préférer un tunnel frontend lié au loopback côté Mac et confirmer son port. [Manuel OpenSSH, option `-L`](https://man.openbsd.org/ssh)
- **Depuis le LAN ou Internet.** La configuration ne publie pas ces ports sur l’adresse réseau de la VM. Aucun accès public n’est établi. Des réglages supplémentaires pourraient modifier la portée effective, dont une redirection UTM, un tunnel exposé au LAN, un routage Docker atypique ou un moteur concerné par l’avertissement Docker sur les publications localhost avant 28.0.0 et les pairs du même segment L2. Aucun de ces cas n’a été observé ici. [Publication de ports Docker](https://docs.docker.com/engine/network/port-publishing/)
- **Dans le navigateur.** Une page extérieure peut, selon le navigateur et les règles d’accès au réseau local, initier certaines requêtes intersites même quand elle ne peut pas lire la réponse. CORS et la politique de même origine ne suffisent donc pas à établir l’absence d’effet serveur pour le GET actuel. Une origine extérieure, une page légitime YouFinder et un script local sont trois acteurs distincts. Aucune atteinte intersite n’a été reproduite. [Fetch Standard](https://fetch.spec.whatwg.org/#http-cors-protocol) · [OWASP, prévention CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- **Clients directs et autorité.** Un client HTTP disposant d’une route vers Next ou FastAPI peut envoyer une recherche valide aujourd’hui. Le consentement, le contrôle anti-double-clic et l’absence de recherche au chargement sont des garanties du parcours React. La clé Google et l’écriture du quota relèvent uniquement du backend. Le plafond habituel de 20 limite le volume quotidien local mais sa consommation peut priver le propriétaire de recherches jusqu’au renouvellement. [Frontend](../../frontend/src/components/video-search.tsx#L87) · [Route FastAPI](../../backend/app/routes/videos.py#L38) · [Configuration](../../backend/app/config.py#L8) · [Compteur](../../backend/app/quota.py#L18)

### 3. Scénarios et qualification

| Scénario | Qualification |
|---|---|
| Requête valide par client HTTP atteignant le proxy, sans accord dans l’interface | **Reproductible et démontré sur fixture PR #1.** Réservation côté serveur. Un acteur local peut dépenser des tentatives. Accès direct à FastAPI possible selon sa publication, sans contrôle distinct dans la route. |
| Requête intersite vers la boucle locale accessible au navigateur, notamment avec un tunnel actif | **Conditionnel.** Aucun contrôle d’origine sur la route actuelle. L’émission effective dépend du navigateur, de ses protections réseau local et du chemin réellement disponible. Aucun abus observé. |
| Consommation par aperçu/préchargement/navigation non voulue | **Conditionnel.** Une route de lecture HTTP a un effet de bord pour tout GET valide reçu. Le frontend versionné n’émet aucun appel automatique. Aucune émission spontanée observée. |
| Continuation modifiée | **Contrôle existant vérifié dans les tests de référence.** Schéma et HMAC liés aux critères normalisés, rejet avant réservation. Une continuation authentique peut être rejouée sous réserve du quota, sans émettre de troisième jeton. |
| Service public, fuite de clé, traversée du LAN | **Non établis.** Le constat porte sur l’autorisation d’initier une recherche et la disponibilité du quota. |

### 4. Options

| Option | Protection et limites | Incidences et coût |
|---|---|---|
| **A. Garder GET et loopback** | Le réseau réduit les clients capables d’atteindre le service. Le coût reste déclenchable par GET valide. Le navigateur détenteur d’un chemin local et les clients locaux ne sont pas filtrés par l’application. | Next et FastAPI inchangés. HMAC, quota et tests inchangés. Migration nulle. Risque de fausse sécurité élevé si « local » est interprété comme « intention vérifiée ». |
| **B. POST JSON et origine stricte dans FastAPI** | Écarte les usages involontaires du GET et les requêtes navigateur d’origine non approuvée ou absente. La protection repose sur les contraintes du navigateur et l’origine explicitement configurée. Un client HTTP local peut déclarer une origine autorisée. | Next transmet corps et origine via le rewrite existant, à confirmer en recette. FastAPI contrôle méthode, origine et média avant tout effet. HMAC conserve ses entrées, quota inchangé. Adapter tests, fixtures et clients directs. Effort moyen, une courte liste d’origines à maintenir. |
| **C. Session authentifiée et protection CSRF adaptée** | Une session réellement authentifiée ou un secret client serveur-bound permet de distinguer des clients réseau. Un jeton CSRF lié à la session protège son usage par le navigateur. Un jeton remis à tout visiteur ne prouve aucune identité. | Next peut porter l’interface de session, FastAPI doit vérifier la preuve retenue ou n’accepter qu’un proxy authentifié. Cookies, expiration, rotation et tests supplémentaires, notamment sous tunnel. HMAC et quota inchangés après admission. Effort et exploitation plus élevés. |
| **D. Contrôle côté proxy Next** | Filtre et journalise plus tôt au point d’entrée navigateur. Un contrôle uniquement dans Next laisse sans protection le chemin direct vers FastAPI. Un en-tête de confiance n’a de valeur que si l’accès à l’émetteur est borné et sa provenance vérifiable. | Un Route Handler dédié remplacerait le rewrite pour la recherche, avec tests de corps, statuts et en-têtes. Contrôle FastAPI à conserver ou isolation authentifiée à concevoir. HMAC et quota inchangés. Effort moyen, risque de règles divergentes. |
| **E. Réduire l’accès direct à FastAPI** | Retirer ultérieurement la publication hôte du backend supprime cette entrée TCP publiée. Le frontend, les pairs du réseau approprié et les acteurs privilégiés restent en périmètre. Cette mesure seule ne protège pas la recherche via Next. | Le rewrite vers `backend:8000` et le healthcheck interne restent possibles. L’accès direct de diagnostic documenté change. Backend, signature et quota fonctionnels inchangés. Effort faible à moyen. Tester en Compose avec le daemon et décider du besoin de diagnostic avant de toucher à la configuration. |

### 5. Recommandation et frontière assumée

**Choisir B avec les restrictions réseau existantes.** La PR cible les déclenchements navigateur et l’usage accidentel du GET dans une installation personnelle. FastAPI doit prendre la décision d’admission sur le trajet commun au proxy et à tout accès direct. Garder Next en relais simple et vérifier par test qu’il transmet l’origine du navigateur sans la substituer. Reporter E à une décision séparée si l’accès direct n’est plus utile. Réexaminer C si des utilisateurs non approuvés peuvent atteindre le service ou si des scripts doivent disposer d’un accès authentifié.

Comparer une origine unique, non ambiguë, à une liste d’origines exactes configurée au serveur, soit schéma, hôte et port. Refuser les origines manquantes, `null`, multiples ou hors liste. Aucun joker, suffixe, repli sur `Referer` ni calcul de confiance à partir de `Host`, `X-Forwarded-Host` ou d’un autre en-tête client. L’origine retenue doit correspondre à l’URL saisie par le propriétaire dans le navigateur, y compris via tunnel. Une valeur d’origine admise ne constitue pas un identifiant. Les clients directs sans preuve authentifiée restent soumis au modèle de confiance local. Le consentement reste un verrou d’interface, sans ajout de champ `consent=true` comme preuve. Aucun CORS permissif ni authentification supplémentaire dans ce lot. [OWASP, vérification de l’origine](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [Rewrites Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites)

### 6. Contrat proposé et migration limitée

1. **Configuration et admission.** Définir les origines autorisées et refuser une configuration invalide. Retirer le chemin GET consommateur lors du basculement coordonné. Le garde FastAPI s’exécute avant la réservation et l’appel Google pour les deux pages. Exiger une requête POST de média `application/json` avec paramètres de type usuels acceptés, puis valider le corps. Refuser les critères en query string afin de conserver une seule source de données.
2. **API et frontend.** Garder le chemin `/api/videos/search` et les mêmes noms de champs. Conserver les seuils décimaux en chaînes côté frontend pour éviter un arrondi JavaScript. Réutiliser `SearchParams` pour valider entier, dates UTC, champs inconnus, ordre et couple jeton/signature. Adapter uniquement la construction de requête et de continuation. Le navigateur fournit lui-même Origin. Préserver la réponse JSON et les trois modes d’affichage, dont la continuation manuelle.
3. **Erreurs et effets.** Proposer 405 pour le GET avec `Allow: POST`, 403 pour l’origine incohérente, 415 pour un média refusé, 422 pour JSON malformé, schéma invalide ou signature incohérente selon les codes métier. Cadrer la forme JSON des nouvelles erreurs et conserver les codes existants de quota/amont. `Cache-Control: no-store` doit rester observable via Next sur les réponses de recherche et leurs refus. Ne pas étendre le garde à `GET /api/health`.
4. **Signature et compteur.** Conserver la normalisation canonique, le contexte page 2 et la clé actuelle. Ne pas incorporer d’origine ni de nouveau champ UI dans le HMAC. La réservation intervient seulement après admission, validation et vérification de continuation. Une erreur amont après réservation reste comptée. Le POST n’apporte pas d’idempotence. Garder les gardes React et l’absence de retry.
5. **Journaux et livraison.** Le corps JSON retire critères, jeton et signature des URL applicatives, sans garantir l’absence de collecte par des logs de corps. Les critères envoyés en query à Google par HTTPX restent un sujet distinct. Confirmer par sentinelles que journaux de Next/FastAPI et erreurs n’exposent pas de corps ni de jeton. Documenter l’origine de la VM ou du tunnel et la rupture volontaire des anciens clients GET. Déployer frontend et backend ensemble. Aucun fallback GET consommateur, même pendant le basculement.

### 7. Stratégie de tests après validation

Tous les tests de la future implémentation utiliseront les overrides FastAPI de PR #1, une clé fictive, un fichier quota temporaire et un transport HTTPX simulé qui compte les appels. Pour chaque rejet, vérifier conjointement le code, l’absence d’appel et un compteur absent ou inchangé. Exécuter le trajet par Next et les contrôles FastAPI ciblés, sans requête vers une instance réelle.

| Lot | Assertions |
|---|---|
| Admission | Recherche POST JSON depuis l’origine autorisée réussie. Rejet du GET historique, d’une origine externe, absente, `null`, multiple et d’un type formulaire. Un client HTTP de test avec un contexte accepté peut exercer le contrat, ce qui documente la frontière de confiance plutôt qu’une authentification. |
| Validation | JSON invalide, champs inconnus, paramètres en URL et corps incohérent refusés. Dates UTC et seuils exacts conservés. Appels refusés sans réservation ni appel amont. |
| Pages | Page 1 puis continuation signée valide manuelle. Vérifier exactement deux réservations et aucune nouvelle autorisation après page 2. Tester signature incohérente et critères modifiés avec les fixtures existantes. Préserver la première page en cas d’erreur. |
| Proxy et navigateur | Contrôler `GET /api/health`, méthode, corps, statut, transmission d’Origin et `no-store`. Vérifier une origine de tunnel approuvée en recette isolée. Zéro appel au chargement, consentement, double soumission client bloquée, une seule requête en vol, focus et absence de retry. |
| Confidentialité | Sentinelles sur critères et continuation. Vérifier URL, erreurs et journaux locaux de recette. Documenter séparément les traces amont. |

### 8. Risques résiduels et décisions à valider

Un processus local ou un pair de confiance ayant accès au service peut présenter une origine autorisée. Une page compromise sur l’origine approuvée reste dans la frontière. Le rejeu d’une continuation valide, des clients distincts, le quota partagé et le coût amont après admission restent possibles. L’exposition réelle côté Debian et Mac reste à confirmer si elle conditionne le choix d’authentification.

Avant toute implémentation, valider **B**, les URL utilisées réellement depuis Debian et le Mac, le fait que les clients HTTP locaux restent dans le périmètre de confiance, l’arrêt du GET et le maintien temporaire du port FastAPI pour diagnostic. Décider si le contrôle des journaux HTTPX doit entrer dans ce lot ou rester traité séparément au titre de YF07-07. Aucun choix n’est appliqué avant validation. Le seul fichier modifié est ce rapport.

## PR #2 — Implémentation de la protection du moteur

Branche `fix/search-origin-protection-pr2` créée au HEAD `56237d415943840aa0cfe58a390b21d657c4ac6a`. Le rapport local de conception a été conservé. La configuration confirmée ouvre YouFinder depuis le Mac à `http://localhost:3000/`. Le seul changement de contrat concerne le transport et l’admission de la recherche. Les exemples GET dans les documents historiques décrivent les phases précédentes.

### Contrat livré

- Le GET de recherche à effet de bord est remplacé par `POST /api/videos/search`, relatif dans le navigateur, en `application/json`. Le corps contient `q`, les dates et filtres facultatifs, et le couple `page_token` / `page_signature` pour la continuation. Le frontend conserve les seuils sous forme de chaînes décimales. FastAPI accepte les entiers JSON ou les chaînes décimales selon le validateur existant. Les dates JSON numériques sont refusées pour préserver la contrainte RFC 3339 issue du contrat GET.
- La liste serveur `Settings.allowed_search_origins` dans `backend/app/config.py` contient uniquement `http://localhost:3000`. Elle ne dépend ni de Host, ni d’un en-tête de forwarding, ni du consentement déclaratif. FastAPI demande un seul en-tête Origin dont la valeur correspond exactement à la liste. Une origine de test est fournie au serveur isolé via l’override existant de configuration, sans effet sur la liste du projet.
- Statuts : 403 `search_origin_forbidden` pour origine absente, malformée ou hors liste, 405 avec `Allow: POST` pour GET, 415 `unsupported_media_type` pour un média refusé, 422 `invalid_parameters` pour JSON malformé, schéma ou query string non conforme. FastAPI peut détecter un JSON malformé avant la dépendance d’origine. Tous ces rejets précèdent l’écriture de quota et les appels amont. L’enveloppe 405 est celle de FastAPI. Les codes métier de quota et de continuation et `Cache-Control: no-store` sont conservés.
- Le navigateur fournit Origin et Next transmet la méthode, le corps et l’en-tête via le rewrite existant. Une requête de recette avec origine temporaire exacte réussit via Next. La même requête sans Origin ou avec une origine externe reçoit 403, ce qui vérifie que le proxy ne remplace pas l’origine par une valeur admise. La recette Chromium confirme le passage de l’origine réellement émise par le navigateur. Aucune modification du rewrite ou du réseau Compose.
- Les tests vérifient le compteur absent après rejet et sa conservation octet pour octet après rejet d’une continuation postérieure à une première page valide. Les listes d’appels du MockTransport restent vides ou inchangées. Les contrôles existants de signature, de quota épuisé, de reprise manuelle, de déduplication et d’absence de troisième page restent en place.

### Fichiers et vérifications

| Périmètre | Fichiers |
|---|---|
| Backend | `backend/app/config.py`, `backend/app/routes/videos.py`, `backend/app/schemas.py` |
| Tests backend | `backend/tests/conftest.py`, `test_search.py`, `test_pagination.py`, `test_youtube.py` et nouveau `test_search_origin.py` dans le même dossier |
| Frontend | `frontend/src/components/video-search.tsx`, `frontend/tests/search.test.tsx` |
| Recette | `scripts/check-baseline-proxy.py`, `scripts/tests/baseline_upstream.py`, `scripts/tests/baseline_browser.cjs` |
| Documentation | `README.md`, `docs/architecture.md`, `docs/validation.md` et ce rapport |

| Commande réellement exécutée | Résultat |
|---|---|
| `npm ci --prefix /tmp/yfpr2/frontend --offline --no-audit --no-fund --cache "$PWD/frontend/node_modules/.cache/sec01-npm-cache"` | Dépendances verrouillées dans la copie isolée. Backend installé depuis `backend/requirements.lock` dans `/tmp/yfpr2/venv` après autorisation réseau. Aucun changement de verrou. |
| `PYTHONDONTWRITEBYTECODE=1 timeout 35s /tmp/yfpr2/venv/bin/python -m pytest -q -p no:cacheprovider` depuis `backend/` | **160 tests réussis** au dernier passage, quota temporaire, YouTube simulé. |
| `npm test && npm run typecheck` dans `/tmp/yfpr2/frontend` | **92 tests réussis dans 5 fichiers**, typecheck réussi. Trois assertions de la première exécution utilisaient encore l’itération propre à URLSearchParams. Elles ont été adaptées et la suite relancée. |
| `/tmp/yfpr2/venv/bin/python scripts/check-baseline-proxy.py --node-modules /tmp/yfpr2/frontend/node_modules` | Build Turbopack Next.js 16.4.5 réussi. Santé 200, POST 200, refus 403/405/422 et `no-store`. Une réservation de recette au total. |
| Même commande avec `--browser`, Playwright Core 1.65.0 externe et Chromium Headless Shell en cache | Build et recette réussis. Clavier, focus, consentement, absence d’appel initial, tri et continuation vérifiés. Deux POST navigateur sans query string et exactement trois réservations en incluant le contrôle HTTP. |
| `git diff --check` et contrôle d’espacement du test non suivi | Réussis. |

### Limites et retour arrière

L’origine est une protection du navigateur. Les clients HTTP locaux capables d’atteindre la route et de déclarer l’origine autorisée restent dans le périmètre de confiance. La configuration n’ajoute ni cookie ni identité. Aucun lancement automatique, changement de quota fonctionnel ou changement visuel. Le POST retire les critères et jetons des URL internes de recherche. Les URL en amont et la politique de journalisation HTTPX restent hors correction. Les ports du tunnel Mac et les conteneurs en service n’ont pas été exercés par la recette isolée.

Le retour arrière consiste à remettre ensemble le frontend et le backend à la référence PR #1, avec leurs tests de contrat correspondants. Éviter un déploiement mixte GET/POST. Conserver l’état de quota et les secrets. Ce retour réexposerait le risque YF07-01 et demande une décision explicite. Aucun retour arrière effectué. Aucun appel Google réel, commit, push, merge ou déploiement.
