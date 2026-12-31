# Turkish

Jeu de cartes inspiré du Turkish, en ligne, de 2 à 10 joueurs. Chacun joue sur son téléphone, sa tablette ou son ordinateur, sans installation ni compte.

- Une partie se rejoint avec un lien ou un code à 4 lettres.
- L'ordinateur prend les places libres, au niveau normal ou difficile.
- La partie s'arrête après un nombre de donnes (4 par défaut) ou dès qu'un joueur atteint un score.
- Les scores se lisent en tableau ou en courbes, donne après donne.
- Un joueur déconnecté retrouve sa place avec le même code et le même prénom.

Les règles complètes sont dans [REGLES.md](REGLES.md).

## Essayer sans rien installer

Ouvrez `essai/index.html` dans un navigateur : vous jouez seul contre l'ordinateur.

Pour essayer à plusieurs sur le même réseau : `node serveur/server.js` (Node.js 20 ou plus récent), puis `http://localhost:3000` ou l'adresse de l'ordinateur sur le réseau.

## Installer sur un NAS Synology ou un serveur Docker

L'exemple utilise `turkish.sholine.net` : remplacez-le par votre sous-domaine.

1. **DNS** : faites pointer `turkish.sholine.net` vers l'adresse publique du NAS.
2. **Fichiers** : copiez ce dépôt sur le NAS, par exemple dans `/volume1/docker/turkish`.
3. **Conteneur** : dans Container Manager, ouvrez **Projet > Créer**, choisissez ce dossier et son `docker-compose.yml`, puis lancez la construction. En ligne de commande : `docker compose up -d --build`.
4. **Certificat** : dans **Panneau de configuration > Sécurité > Certificat**, ajoutez un certificat Let's Encrypt pour `turkish.sholine.net`.
5. **Reverse proxy** : dans **Panneau de configuration > Portail de connexion > Avancé > Proxy inversé**, créez une règle :
   - Source : HTTPS, `turkish.sholine.net`, port 443
   - Destination : HTTP, `localhost`, port 8097
6. Dans **Sécurité > Certificat > Paramètres**, associez le certificat à `turkish.sholine.net`.

Le port 8097 n'est accessible que depuis le NAS. S'il est déjà pris, changez-le dans `docker-compose.yml` et dans la règle du proxy.

**Mettre à jour** : remplacez les fichiers, puis reconstruisez le projet. Les parties en cours sont conservées dans le volume Docker `donnees`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `REGLES.md` | Règles de référence |
| `jeu/regles.js` | Règles, score et joueurs ordinateur ; même code pour le serveur et la page |
| `jeu/parties.js` | Salon, tours, totaux, rythme de l'ordinateur |
| `index.html` | Interface |
| `serveur/server.js` | Serveur web, sans dépendance |
| `tests/test.js` | Vérification des règles : `node tests/test.js` |
| `outils/essai.js` | Refabrique `essai/index.html` après une modification |

## Données et confidentialité

- Les parties (prénoms, cartes, scores) sont enregistrées sur le serveur. Celles inactives depuis plus de 7 jours sont supprimées à la création d'une nouvelle partie.
- Une personne qui connaît le code d'une partie et le prénom d'un joueur peut prendre sa place.
- La page ne charge rien depuis un autre site.

## Licence

Copyright 2026 Nicolas Tricot. Distribué sous [licence Apache 2.0](LICENSE). Si vous redistribuez ce jeu, conservez la licence et le fichier [NOTICE](NOTICE), qui cite la source.
