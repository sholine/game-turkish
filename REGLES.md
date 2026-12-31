# Turkish : règles de référence

Ce fichier décrit les règles que le code appliquera. En cas de doute, c'est lui qui fait foi.

Point de départ : le [blog « Le Jeu de Turkish »](http://jeudeturkish.blogspot.com/2018/11/normal-0-21-false-false-false-fr-x-none_25.html), adapté par Nicolas le 30/12/2026.

## 1. But du jeu

Être le premier à ne plus avoir de cartes. Sur une partie en plusieurs donnes, le plus petit total de points gagne.

## 2. Joueurs et cartes

- De **2 à 10 joueurs**.
- Cartes de tarot, sans les 21 atouts ni l'excuse. Une couleur compte 14 cartes.
- On prend **une couleur par joueur**, tirée au hasard. Chaque couleur sort une fois avant qu'on recommence : les 4 premières sont toutes différentes, puis les 4 suivantes, etc.
- Le 7 de carreau peut donc être absent (à 2 ou 3 joueurs) ou présent en plusieurs exemplaires (à partir de 5).
- Les couleurs ne comptent pas dans le jeu, sauf pour le 7 de carreau.
- Ordre, de la plus forte à la plus faible : **Roi, Dame, Cavalier, Valet, 9, 8, 7, 6, 5, 4, 3, 2, As**.
- Le 10 est hors classement (voir section 5).

## 3. Distribution

Toutes les cartes sont distribuées, soit 14 par joueur :

1. 3 cartes **cachées**, côte à côte devant lui. Personne ne les regarde, lui compris.
2. 3 cartes **visibles**, posées sur les cachées.
3. 8 cartes en **main**.

On ne peut pas échanger de cartes entre sa main et ses visibles.

Le premier donneur est tiré au hasard, puis on tourne dans le sens horaire. Le joueur à gauche du donneur commence.

## 4. Tour de jeu

- Chaque donne démarre dans le sens horaire.
- Le premier joueur pose la valeur de son choix. Chacun pose ensuite une valeur **égale ou inférieure** à la dernière posée.
- On peut poser ensemble autant de cartes de même valeur que l'on veut, dès le premier tour. Elles viennent toutes de la main ou toutes des visibles, jamais des deux.
- Le pli continue de tourner jusqu'à ce qu'il soit ramassé ou balayé.
- Quatre cartes identiques à la suite n'ont aucun effet particulier.

### D'où viennent les cartes

| Origine | Quand peut-on les jouer ? |
|---|---|
| Main | Toujours |
| Visibles | Dès qu'on a joué sa première carte, même s'il reste des cartes en main |
| Cachées | Quand ses 3 visibles sont jouées, même s'il reste des cartes en main. Une seule à la fois, sans la connaître |

### Ramasser

- Un joueur qui ne peut pas jouer montre une carte de sa main ou une visible, puis prend tout le pli en main.
- La carte montrée est jouée : elle **lance la nouvelle pile**. C'est ensuite au joueur suivant.
- On peut relancer avec plusieurs cartes, à condition qu'elles soient de même valeur.
- On peut aussi ramasser volontairement, même si l'on pouvait jouer.
- Si une carte cachée retournée est trop forte, le joueur prend le pli en main et la carte retournée lance la nouvelle pile.

## 5. Cartes spéciales

### Le 10 : « balayette »

- Il se joue à tout moment, sur n'importe quelle valeur. Le pli sort définitivement du jeu et le joueur relance.
- Sur un tapis vide, il ne balaie rien et le joueur relance.
- Plusieurs 10 peuvent être joués ensemble.
- On peut finir avec un 10, qu'il vienne de sa main ou d'une carte cachée.

### Le 7 de carreau : changement de sens

- Chaque fois qu'il est joué, le sens de jeu s'inverse, jusqu'au prochain 7 de carreau.
- Il agit aussi quand il lance la nouvelle pile après un ramassage.
- Joué avec d'autres 7, il agit quand même. Deux 7 de carreau joués ensemble s'annulent.
- À 2 joueurs, il n'a aucun effet.

## 6. Fin de la donne

Elle s'arrête dès qu'un joueur n'a plus aucune carte, ni en main, ni visible, ni cachée. On ne termine pas le tour.

## 7. Score

Les autres joueurs comptent toutes les cartes qui leur restent, cachées comprises :

| Carte | Points |
|---|---|
| 10 en main ou visible | 20 |
| 10 encore caché | 5 |
| Roi, Dame, Cavalier, Valet | 10 |
| As et toutes les autres | 5 |

### Fin de la partie

Le créateur choisit l'un des deux modes :

- **Nombre de donnes** : 4 par défaut.
- **Score à atteindre** : la partie s'arrête à la fin de la donne où un joueur atteint ce score.

Dans les deux cas, le plus petit total gagne.

## 8. Précisions pour le code

Détails déduits des règles ci-dessus, à corriger si besoin :

- Les couleurs sont tirées une fois, au début de la partie, et affichées à tous.
- La carte qui relance après un ramassage est choisie avant de prendre le pli : elle ne peut pas en venir.
- Un 10 ne peut pas relancer après un ramassage : il se joue directement et balaie le pli.
- Un joueur bloqué avant d'avoir joué sa première carte relance avec une carte de sa main, pas une visible.
- Un joueur qui n'a plus que des cachées doit en retourner une.
- Trois 7 de carreau joués ensemble inversent le sens une fois (nombre impair).
- En cas d'égalité au plus petit total, la victoire est partagée.

## 9. Règles maison

_À compléter._
