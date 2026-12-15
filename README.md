# KronoJ

Application desktop pour Windows et Linux pour les zmanim et le calendrier hébraïque. Les calculs astronomiques sont locaux ; la carte et le géocodage utilisent OpenStreetMap.

La [politique de confidentialité](PRIVACY.md) décrit les données de localisation, les préférences, le stockage local et les services tiers utilisés par l'application.

## Stack

- **Tauri v2** (Rust) — tray système, persistance native
- **Vite + TypeScript vanilla** — UI sans framework
- **Leaflet + OpenStreetMap** — choix du lieu sur carte interactive
- **tz-lookup** — fuseau horaire calculé hors ligne depuis les coordonnées
- **kosher-zmanim** — calculs astronomiques
- **calj-jdates** (sous-module Git dans `src/lib/calj-jdates`) — dates hébraïques, fêtes, Omer

## Développement

```bash
git clone --recurse-submodules https://github.com/GJessurun/KronoJ.git
cd KronoJ
npm install
npm run tauri dev
```

Si le dépôt a déjà été cloné sans ses sous-modules, initialisez-les avant de compiler :

```bash
git submodule update --init --recursive
```

## Build .exe

Prérequis : [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) avec « Développement Desktop en C++ ».

```bash
npm run tauri build
```

L'exécutable se trouve dans `src-tauri/target/release/bundle/`.

## Build Linux AppImage

Sur Ubuntu, installez les dépendances système requises par Tauri :

```bash
sudo apt install build-essential curl file libayatana-appindicator3-dev libssl-dev libwebkit2gtk-4.1-dev librsvg2-dev libxdo-dev wget
npm ci
npx tauri build --bundles appimage
```

L'AppImage x64 se trouve dans `src-tauri/target/release/bundle/appimage/`. WebKitGTK doit être disponible sur le système où l'application est exécutée.

## Fonctionnalités

- Timeline zmanim chronologique (Tzeit en bas)
- Surbrillance du prochain zman
- Bascule automatique au lendemain après Tzeit
- Paracha hebdomadaire affichée toute la semaine et mise en évidence le Shabbat
- Jour de la semaine selon le calendrier hébraïque
- Notifications natives de bureau pour les zmanim sélectionnés, émises uniquement lorsque KronoJ est en cours d’exécution
- Bandeau doré bien visible pour Roch Hodech dans l’écran principal, et repère dans les calendriers
- Rappels optionnels de Roch Hodech la veille et le jour même ; le rappel du jour même peut être reporté de deux heures
- Démarrage automatique configurable et lancement réduit dans la zone de notification
- Mises à jour signées depuis les Releases GitHub, recherche manuelle ou installation automatique configurable
- Instance unique : une seconde ouverture réaffiche la fenêtre déjà lancée
- Méthode Rav Ovadia (minutes proportionnelles) / Or Méir (angles solaires)
- Zmanim calculés pour la date et les coordonnées sélectionnées, dont Tzeit et Rabbénou Tam
- Sélection d’une date par jour, mois et année dans les calendriers civil ou hébraïque
- Choix initial et réglage du mode de localisation : automatique ou carte
- Langue des horaires sélectionnable : français ou hébreu
- Widgets PWA Windows pour la date hébraïque en formats carré 1:1 et large 2:1
- Fêtes et paracha déterminées à partir du pays de la position (Israël / diaspora)
- Géolocalisation GPS ou sélection manuelle sur la carte mondiale, avec recherche de lieux (tuiles OpenStreetMap)
- Cache local des coordonnées pour fonctionnement offline au redémarrage
- Configuration de la langue et de la position au premier lancement
- Fermeture → icône dans la barre des tâches
- Taille de la fenêtre restaurée au prochain lancement

Les notifications sont prises en charge dans les versions installées Windows et Linux. Sous Linux, le bouton « Rappeler dans 2 heures » dépend de la prise en charge des actions par le service de notifications du bureau. Le système peut nécessiter l’autorisation des notifications dans ses réglages. Les alertes ne sont pas exécutées lorsque KronoJ est quitté ou lorsque l’ordinateur est éteint ; une alerte dont l’échéance est dépassée de plus d’une minute est ignorée au réveil. Le rappel de Roch Hodech est réglé à 10 h, la veille puis le jour même ; le bouton de report est présent uniquement sur celui du jour même.

### Publication des mises à jour

Les paquets de mise à jour Tauri sont signés. La clé privée de signature est conservée hors du dépôt dans `~/.tauri/kronoj-updater.key` et ne doit jamais être publiée. Avant de publier une version, configurez-la dans les secrets du dépôt GitHub Actions sous le nom `TAURI_SIGNING_PRIVATE_KEY` depuis Git Bash (par exemple avec `gh secret set TAURI_SIGNING_PRIVATE_KEY < ~/.tauri/kronoj-updater.key`). Le workflow publie alors `latest.json` et les signatures avec les installateurs Windows et Linux. Les installations antérieures à l’intégration de l’updater doivent installer manuellement une première version qui l’inclut. Conservez une sauvegarde sécurisée de la clé : elle est nécessaire pour signer les mises à jour ultérieures.

Une seule commande suffit : `npm run release patch` (ou `minor` / `major`). Elle inclut les changements locaux du dépôt, génère `release-notes/vX.Y.Z.md` à partir des commits depuis le dernier tag et liste les fichiers modifiés qui ne sont pas encore commités. Les messages `feat:` et `fix:` sont classés en nouveautés et corrections ; les autres commits et fichiers sont aussi conservés dans les notes. La commande met à jour la version, crée le commit et le tag, puis les pousse pour déclencher la publication GitHub Actions.

## Widgets Windows

KronoJ fournit deux widgets PWA pour le tableau des widgets de Windows 11 : un format carré et un format horizontal. Ils reprennent la position et la méthode de calcul enregistrées dans la PWA et actualisent la date hébraïque selon le coucher du soleil local.

Pour les utiliser, la version web doit être publiée sur une adresse HTTPS publique et installée comme application depuis Microsoft Edge. Ouvrez ensuite le tableau des widgets avec `Windows + W`, sélectionnez **Ajouter des widgets**, puis ajoutez les formats KronoJ souhaités. Le projet Tauri seul ne peut pas inscrire ces widgets auprès de Windows ; le paquet Windows Widgets/PWA doit être distribué séparément depuis l’URL publiée. Les widgets apparaissent dans le tableau des widgets, pas sur l’écran de verrouillage.

## Calcul des zmanim

Les calculs utilisent la date civile du lieu, ses coordonnées et son fuseau horaire, sans correction d’altitude afin de rester cohérents avec CalJ.net. Le lever et le coucher définissent les 12 heures proportionnelles du GR"A. Le choix de méthode détermine l’aube, le début des téfilines, la fin du Shema M"A et Rabbénou Tam :

- **Rav Ovadia Yossef** : alot 72 minutes saisonnières avant le lever, début téfilines 6 minutes saisonnières après l’aube et Rabbénou Tam 72 minutes saisonnières après le coucher.
- **Or Méir** : alot et Rabbénou Tam à 16,1° sous l’horizon et début téfilines à 11°.

Tzeit est calculé à 7,083° sous l’horizon. La fin du Shema M"A suit la méthode choisie : 3 heures M"A entre l’aube et Rabbénou Tam à 16,1° pour Or Méir, ou 3 heures GR"A après l’Alot Ovadia ; la fin du Shema GR"A est calculée après 3 heures proportionnelles entre lever et coucher. La fin de la Tefila suit le GR"A (4 heures). Hatzot est le milieu entre lever et coucher ; Min’ha Guedola survient après la plus longue durée entre 30 minutes fixes et une demi-heure proportionnelle après Hatzot ; Min’ha Ketana survient après 9,5 heures et le Plag GR"A après 10,75 heures. Le Plag de Yalkout Yossef reste calculé selon la formule de la spécification fournie. L’allumage des bougies est affiché le vendredi, 18 minutes avant le coucher (40 minutes à Jérusalem) ; la fin de Shabbat est affichée le samedi à 8,5° sous l’horizon.

Les horaires du matin et les limites diurnes sont arrondis à la minute inférieure ; les horaires du soir sont arrondis à la minute supérieure, sans arrondir les durées intermédiaires. Les horaires impossibles à établir astronomiquement (par exemple en période de soleil de minuit) ne sont pas inventés.
