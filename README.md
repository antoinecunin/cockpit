# Cockpit

Une journée dans le désert du Namib, avec un explorateur seul et le téléphone qui veille sur lui.

Réponse au sujet « L'assistance numérique d'un explorateur en conditions extrêmes »
([sujet 2018](https://www.nuitdelinfo.com/archives/2018/sujet.pdf) de la Nuit de l'Info).

## Pourquoi

Le danger, quand on est seul et épuisé, c'est de ne plus savoir lire son propre écran.
Alors, plus l'explorateur va mal, moins notre écran en affiche.

Plutôt que de l'expliquer, le site le fait vivre : vous jouez le jour 37 sur 121, de l'aube à la nuit.
Vous prenez les décisions, et le lendemain dépend d'elles.

## L'essayer en 2 minutes

1. Ouvrez le site et cliquez sur « Commencer la journée ». Le téléphone est à droite, ou en bas sur mobile.
2. Pressé ? Les boutons « Matin, Sortie, Après‑midi, Soir, Nuit » sautent d'un moment à l'autre.
3. Ne ratez pas l'**après‑midi** : à 15 h, vous lisez l'écran avec les yeux de quelqu'un d'épuisé, puis l'écran se vide.
   Le bilan compare vos deux temps.
4. Cliquez sur Gil, le corbeau. Il a un avis.

Deux pages complètent la journée :

| Adresse    | Ce qu'on y trouve                                                                       |
| ---------- | --------------------------------------------------------------------------------------- |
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

| Dossier        | Contenu                                                   |
| -------------- | --------------------------------------------------------- |
| `src/day/`     | Les étapes de la journée, les choix, l'écran du téléphone |
| `src/mission/` | Climat, corps, réserves, soleil                           |
| `src/scene/`   | Le décor 3D et son rendu à l'encre (three.js)             |
| `src/gil/`     | Gil, le corbeau pie                                       |
| `src/pages/`   | Les pages à côté de la journée                            |
| `server/`      | Le petit serveur qui envoie le site (Hono)                |

## Défis relevés

<!-- À remplir à l'intégration. -->

## Licence

Code sous licence [MIT](LICENSE). Textes et images sous licence
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr), sauf mention contraire.
Modèle, police et bibliothèque 3D : voir [CREDITS.md](CREDITS.md).
