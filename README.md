# Les nombres de 1 à 10 000

[Ouvrir le jeu](https://girianshiido.github.io/nombres-1-100/)

Le nom historique du dépôt permet de conserver le lien et les installations. L'application fonctionne sans serveur applicatif. Au premier lancement, choisir un prénom et l'un des douze portraits. Toucher le prénom en haut de l'accueil pour changer de joueur ou gérer ses résultats. Les profils et les réglages sont conservés dans le stockage local du navigateur sur cet appareil.

## Activités

- **Chiffres en lettres** et **Lettres en chiffres** font varier le nombre de propositions de deux à quatre selon les réponses.
- **Orthographe** fait entendre le nombre, puis demande de reconnaître une écriture parmi trois. Le jeu suit les rectifications de 1990 et évite de donner comme erreurs les graphies traditionnelles admises.
- **Entraînement** lit les nombres dans l'ordre avec leur décomposition décimale, une pause et des commandes de navigation.

Le bouton de plage donne accès aux petites séries, aux dizaines, aux centaines et aux milliers. Les bornes personnalisées vont de 0 à 10 000, incluses. Pour étudier un seul nombre, choisir deux bornes identiques. Dans les deux activités de lecture, des propositions extérieures complètent alors le choix.

La roue dentée donne accès aux voix, à la vitesse, au volume et aux paramètres des parties. Le bilan permet de rejouer les erreurs. La liste de révision de chaque profil conserve les nombres manqués jusqu'à une partie réussie sur ces nombres.

## Installation et mise à jour

Ouvrir le jeu en ligne et laisser le premier téléchargement se terminer. Le bouton Installer propose l'installation ou indique la démarche du navigateur. Sur iPhone et iPad, passer par le menu de partage de Safari. Le bouton Mise à jour s'éclaire lorsqu'une nouvelle version est prête.

Après toute modification des fichiers diffusés, changer VERSION dans service-worker.js et vérifier la liste des ressources mises en cache. En développement, lancer `python3 -m http.server 8000` puis ouvrir http://localhost:8000/. Pour vérifier les nombres et les banques de sons, exécuter `node scripts/test.mjs` avec Node 22.12 ou une version ultérieure.

## Ressources

Les deux séries de sons ont été synthétisées avec Piper. Les groupes de milliers et de centaines possèdent des enregistrements distincts selon leur position. Les sons MP3 sont réunis en banques binaires indexées en octets pour limiter les requêtes. Le navigateur assemble les groupes localement. Les modèles ne sont pas inclus.

- [Piper fr_FR-siwis-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/fr/fr_FR/siwis/medium), d'après la [base de parole française SIWIS](https://datashare.is.ed.ac.uk/handle/10283/2353), Université d’Édimbourg, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Piper fr_FR-tom-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/fr/fr_FR/tom/medium), [Tjiho](https://git.bksp.space/Tjiho/French-tts-model-piper), AGPLv3 selon la fiche du modèle.
- Pour régénérer les banques avec piper-tts 1.9.2, NumPy et FFmpeg, placer les deux modèles ONNX et leurs fichiers .onnx.json dans un même dossier, puis lancer `python scripts/voix.py chemin/vers/ce/dossier`.
- Fredoka et Nunito sont fournies sous licence SIL Open Font License. Voir les deux fichiers de licence.
- Les douze portraits originaux ont été générés pour ce jeu. Le décor et le renard sont dessinés en SVG.

## Numération au cycle 2

Le bouton Numération ouvre huit activités déclinées pour le CP (100), le CE1 (1 000) et le CE2 (10 000). La classe sélectionnée est mémorisée par profil, indépendamment de la plage des quatre activités de lecture. Les résultats et les exercices à revoir sont enregistrés par classe et par activité.

La progression s’appuie sur les rubriques « Les nombres entiers » du [programme de mathématiques du cycle 2, BO du 31 octobre 2024](https://www.education.gouv.fr/sites/default/files/document/Bulletin%20officiel%20n%C2%B0%2041%20du%2031%20octobre%202024-404808.pdf). Les choix de présentation, le tirage des questions et le barème relèvent du jeu.

La commande `node scripts/test-num.mjs` contrôle les exercices des trois niveaux.
