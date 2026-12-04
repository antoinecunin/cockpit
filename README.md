# Cockpit

Une journée dans le désert du Namib, avec un explorateur seul et le téléphone qui veille sur lui.

Réponse au sujet « L'assistance numérique d'un explorateur en conditions extrêmes »
([sujet 2018](https://www.nuitdelinfo.com/archives/2018/sujet.pdf) de la Nuit de l'Info).

## Pourquoi

Le danger, quand on est seul et épuisé, c'est de ne plus savoir lire son propre écran.
Alors, plus l'explorateur va mal, moins notre écran en affiche.

Plutôt que de l'expliquer, le site le fait vivre : vous jouez le jour 37 sur 121, de l'aube à la nuit.
Vous prenez les décisions, puis vous vivez le jour 38, qui dépend d'elles.

## L'essayer en 2 minutes

1. Ouvrez le site et cliquez sur « Commencer la journée ». Le téléphone est à droite, ou en bas sur mobile.
2. Pressé ? Les boutons « Matin, Sortie, Après‑midi, Soir, Nuit, Jour 38 » sautent d'un moment à l'autre.
   Ils s'ouvrent avec l'horloge, en bas à gauche, ou dans « Menu » sur téléphone. Le son s'active juste à côté.
3. Ne ratez pas l'**après‑midi** : à 15 h, vous lisez l'écran avec les yeux de quelqu'un d'épuisé, puis l'écran se vide.
   Le bilan compare vos deux temps.
4. Cliquez sur Gil, le corbeau. Il a un avis.

Trois pages complètent la journée :

| Adresse    | Ce qu'on y trouve                                                                       |
| ---------- | --------------------------------------------------------------------------------------- |
| `#capteur` | Grelot, le capteur que porte l'explorateur, et un bouton pour simuler un dépassement    |
| `#sources` | Ce dont l'histoire s'inspire, avec les sources, et ce qui est simulé                    |
| `#equipe`  | La même journée vue par l'équipe à distance : ce qu'elle sait et ce qu'elle ne sait pas |

## Nos choix

**Une seule consigne quand ça va mal.** La chaleur gêne surtout les tâches compliquées.
À 15 h, il reste un mot, un dessin et un bouton. La nuit, l'écran passe au rouge sombre pour garder les yeux habitués au noir.

**L'outil conseille, l'explorateur décide.** Chaque choix affiche ce qu'il coûte. Aucune bonne réponse n'est imposée.

**Une simulation, pas un script.** La chaleur, la limite d'effort (indice WBGT) et la température du corps
sont calculées selon l'heure et vos choix : `src/mission/` et `src/day/day.ts`, testés dans `tests/`.
Le modèle du corps est simplifié. Ce n'est pas un outil médical.

**Accessible.** Tout se fait au clavier, au toucher ou avec un lecteur d'écran. Sans animations si votre appareil le demande.
Une alerte ne repose jamais sur la couleur seule. Chaque moment de la journée est contrôlé par axe dans les tests.

**Sobre.** Un décor 3D fait surtout de formes calculées, donc presque rien à télécharger : un seul modèle, une police, aucune vidéo.
Le rendu est limité à 30 images par seconde. Aucun service extérieur, aucun traceur, aucun compte :
vos choix et vos temps de réaction ne quittent pas votre appareil.

## Lancer le projet

Il faut Node 22.12 ou plus, et pnpm.

```sh
pnpm install
pnpm dev                  # http://localhost:5173, rechargé à chaque modification
pnpm build && pnpm start  # version finale, http://localhost:8787
pnpm verify               # format, types, tests, build et tests navigateur
```

| Dossier        | Contenu                                                            |
| -------------- | ------------------------------------------------------------------ |
| `src/day/`     | Les étapes de la journée, les choix, l'écran du téléphone          |
| `src/mission/` | Climat, corps, réserves, soleil                                    |
| `src/scene/`   | Le décor 3D et son rendu à l'encre (three.js)                      |
| `src/gil/`     | Gil, le corbeau pie                                                |
| `src/decor/`   | Les objets du camp sur lesquels on clique                          |
| `src/recap/`   | La planche de BD                                                   |
| `src/pages/`   | Les pages à côté de la journée                                     |
| `server/`      | Le petit serveur qui envoie le site, et sa version terminal (Hono) |

## Défis relevés

### Le sujet

| Ce que demande le sujet                   | Où le voir                                                                                                  |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Vérifier son sac et ses tâches            | Matin : le téléphone a coché le sac, il ne manque que la radio. Nuit : les tâches du jour, faites ou non    |
| Un cockpit portable, position, itinéraire | Sortie : le trajet et sa position. Matin et soir : météo, eau, vivres, radio                                |
| Des alertes utiles                        | Sortie : le corps trop chaud. Nuit : la vipère. Jour 38 : la tempête                                        |
| Vérifier sa vigilance, prévenir l'équipe  | Matin et soir : le test de réflexes. Après-midi : le message de secours. `#equipe` : ce que reçoit l'équipe |
| Rester simple quand il est épuisé         | Après-midi : l'écran se vide, il reste un mot et un bouton                                                  |

### Défi CESI — Mascotte

Faire revenir une mascotte d'antan : Gil, un corbeau pie, est l'héritier du trombone de bureau. En une minute :

1. Attendez sa phrase du matin, puis avancez : il commente la journée.
2. Cliquez sur lui : il aide pour l'écran en cours, règle son bavardage, et propose le « Mode Clippy ».
3. Cliquez sur un objet du camp, par exemple le 4x4 ou l'arbre mort : il va se poser à côté.
4. L'après-midi, trompez-vous de bouton, ou ne faites rien un moment : il réagit aussi.

Sur téléphone, il parle en arrivant dans un lieu, pas à chaque étape : son curseur sur « Bavard » le fait parler partout.

Son silence est retenu d'une visite à l'autre, et tout se fait au clavier. Code : `src/gil/`.

### Ctrl+Alt+Lab

Grelot est le capteur imaginaire de l'explorateur. Ouvrez `#capteur` (« Son capteur », en haut à gauche, ou dans « Menu » sur téléphone) :
ses mesures évoluent en direct, et « Simuler un dépassement » déclenche l'alerte, puis le retour au calme.
Code : `src/pages/sensor/`.

### curl-moi ça

Au fond du désert, la liaison est trop faible pour une page web. La même aide arrive en texte, à la même adresse.
Dans un terminal (`curl.exe` sous Windows), dans l'ordre :

```sh
curl -sL --max-time 10 https://nuit-info-cockpit.vercel.app         # l'accueil et les commandes
curl -d reponse=2 https://nuit-info-cockpit.vercel.app/journee/6    # décider à sa place
curl https://nuit-info-cockpit.vercel.app/15h                       # épuisé : une seule consigne
```

La deuxième réponse montre ce que le choix change, et donne un lien `?partie=…` : le navigateur ouvre la même partie.
Aucune base de données : la partie tient dans l'adresse (`src/day/code.ts`).
Les textes et les calculs sont ceux du site, lus dans ses écrans (`server/terminal/read.ts`). Sans couleur : `/brut`.

## Licence

Code sous licence [MIT](LICENSE). Textes et images sous licence
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr), sauf mention contraire.
Modèle, police et bibliothèque 3D : voir [CREDITS.md](CREDITS.md).
