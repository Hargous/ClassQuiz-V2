# ClasseQuiz V3 — Classes, accès professeur et résultats enregistrés en ligne

Version 3 de ClasseQuiz. **Le design et les six formats V2 sont conservés** : QCM, vrai/faux, textes à trous, murs de mots, curseurs et réponses libres.

## Ce qui change

- **Espace professeur protégé par un code** : le code est vérifié sur le serveur. Il **n'est pas écrit dans les fichiers du site**, ni envoyé au navigateur. Il se configure dans l'environnement du serveur (`TEACHER_CODE`). Après 5 essais échoués depuis une même adresse IP : blocage de 15 minutes. La session professeur est limitée à 8 heures et conservée dans un cookie HTTP-only ; une reconnexion peut être nécessaire après un redémarrage Render.
- **Mes classes** : création/modification de classes avec **nom et prénom uniquement**, en utilisant le format `NOM; Prénom` sur chaque ligne. Limite de 45 élèves par classe. On peut archiver une classe, mais l'historique reste conservé.
- **Avant chaque partie** : sélectionner une classe. Les élèves saisissent le code de partie puis choisissent leur identité **dans la liste de cette classe** (un nom ne peut être utilisé qu'une fois dans la session ; reconnexion par jeton du navigateur).
- **Historique nominatif** : enregistrement de l'identité, du score, de chaque réponse, de son score et du numéro de question dans la base de données **au moment de la réponse**. Les parties interrompues sont consultables avec leurs réponses enregistrées.
- **Statistiques** : espace Résultats, filtre par classe, bilan par élève, question par question, moyenne du score, export CSV des réponses détaillées.
- **Bibliothèque de quiz en ligne** : création, modification, copie et suppression des quiz dans la base. Bouton **Importer mes quiz locaux** pour transférer ceux qui étaient enregistrés dans le navigateur de la V2 (depuis **la même adresse et le même navigateur**).

## IMPORTANT : confidentialité des données des élèves

Cette version est un **prototype pédagogique à tester d'abord avec des élèves fictifs**. Elle traite des noms/prénoms de mineurs, leurs réponses et leurs scores, donc des **données personnelles**. Avant toute utilisation réelle avec des classes : faites valider le traitement et l'hébergement (Render et Neon) par votre établissement / DPO, prévoyez l'information des personnes, les durées de conservation, le droit d'accès/suppression et une politique de sauvegarde.

- Le **code de partie à 6 chiffres permet de voir la liste de la classe** : il est aléatoire et les tentatives de consultation sont limitées, mais **ce n'est pas un mécanisme d'authentification forte des élèves**. Un élève qui connaît le code peut sélectionner le nom d'un autre élève. Pour une notation officielle, il faudrait ajouter une vérification de l'identité.
- Les classements affichés aux élèves réduisent les noms à « Prénom I. » ; le professeur voit les identités complètes.
- Le **code professeur demandé n'est qu'un code à 6 chiffres**, avec limitation des tentatives, et ne remplace pas une authentification professionnelle complète ou un second facteur. Ne le communiquez à personne. Modifiez-le si vous le pensez exposé.
- Les réponses libre/mur de mots peuvent contenir des données saisies par les élèves : adaptez les consignes et ne collectez pas de données sensibles.
- Des sauvegardes et un test complet en condition de classe sont nécessaires avant de s'en remettre à cet outil pour une évaluation notée.

## Mise à jour de ton site Render depuis GitHub

Tu as déjà un dépôt GitHub avec la V2 et un service Render `classequiz-v2.onrender.com`. **Tu peux garder ton adresse actuelle.** Tu dois ajouter une base PostgreSQL externe, car le stockage local de Render Free est effacé lors des redémarrages : https://render.com/docs/free

### 1. Créer une base PostgreSQL gratuite sur Neon

1. Ouvre https://console.neon.tech/ et connecte-toi/crée un compte.
2. Clique sur **New project / Create project**. Nomme-le par exemple `classequiz-v3`, puis sélectionne une région européenne adaptée au cadre institutionnel, si disponible.
3. Dans le projet, clique sur **Connect**. Choisis la chaîne de connexion PostgreSQL (connection string ; l'option « Pooled » peut être conservée).
4. Copie la chaîne complète qui commence normalement par `postgresql://` et qui contient un mot de passe et `?sslmode=require`. **Ne partage jamais cette adresse dans une conversation, une capture, un dépôt GitHub ou avec les élèves.**

Neon : https://neon.com/pricing et https://neon.com/docs/connect/connect-from-any-app

### 2. Configurer Render **avant** de publier le nouveau code

1. Va sur https://dashboard.render.com/ et sélectionne ton service ClasseQuiz existant.
2. Ouvre **Environment**, puis **Add Environment Variable**.
3. Ajoute les deux variables suivantes (en remplaçant les exemples par tes informations) :

   | Key | Value |
   |---|---|
   | `TEACHER_CODE` | **Le code personnel que tu as choisi pour la V3** ; saisis-le uniquement dans Render, ne le mets pas dans les fichiers GitHub. |
   | `DATABASE_URL` | **La chaîne PostgreSQL complète copiée depuis Neon**, y compris son mot de passe et `sslmode=require` si présent. |

4. Enregistre les paramètres (par exemple **Save only** pour ne pas déclencher un redéploiement intermédiaire). Ces valeurs ne doivent **jamais** figurer dans `render.yaml` ou dans `.env.example`.

Documentation officielle Render : https://render.com/docs/configure-environment-variables

### 3. Remplacer les fichiers V2 par les fichiers V3 sur GitHub

1. **Conserve une copie de ta V2** avant de modifier le dépôt.
2. Décompresse l'archive `ClasseQuiz-V3.zip`. Ouvre **le dossier ClasseQuiz à l'intérieur** ; tu dois voir `server.js`, `storage.js`, `package.json`, `render.yaml`, `public/`, `tests/`, etc.
3. Mets à jour ton dépôt GitHub existant avec **l'ensemble de ces fichiers**, en conservant exactement la même arborescence. En particulier, remplace les anciens fichiers de `public/` : `app.js`, `index.html` et `styles.css`. Il faut aussi ajouter le nouveau `storage.js`.
4. Clique sur **Commit changes**. Render déploiera automatiquement les changements si l'auto-deploy est activé (sinon Render > Manual Deploy > Deploy latest commit).
5. Dans Render, vérifie les **Logs**. Au premier démarrage, le serveur crée automatiquement les tables `cq_*` dans Neon. L'application devrait répondre à son adresse existante.

Si tu vois `DATABASE_URL est obligatoire` ou `Définis TEACHER_CODE` dans les logs, il manque une variable. Si tu vois une erreur PostgreSQL, vérifie la chaîne de connexion Neon **dans Render**, sans nous envoyer son mot de passe.

### 4. Premier test (AVEC DES NOMS FICTIFS)

1. Ouvre **`https://classequiz-v2.onrender.com/prof`** : la V3 demande ton code professeur.
2. Ouvre **Mes classes**, ajoute `Classe test` avec deux élèves fictifs :

   ```text
   DUPONT; Marie
   MARTIN; Lucas
   ```

3. Ouvre **Mes quiz**, puis **Importer mes quiz locaux** si tu veux retrouver les quiz de la V2 conservés dans ce navigateur. Si tu n'en as pas, crée un quiz.
4. Clique sur **Lancer** puis choisis `Classe test`.
5. Sur un téléphone, ouvre **`https://classequiz-v2.onrender.com/jouer`**, saisis le code de partie, clique sur **Voir la liste de ma classe**, choisis un élève fictif, et réponds.
6. Reviens à **Résultats** sur ton ordinateur : ouvre la session et vérifie les scores et l'export CSV.

> Après chaque réponse, les données sont sauvegardées en base. Les parties **en cours** restent en mémoire du serveur Render et peuvent être interrompues en cas de redémarrage ou de veille : la base conserve les réponses déjà reçues, mais le jeu en direct n'est pas automatiquement repris.

## Installation locale (Mac)

La V3 peut également être exécutée localement pour les essais, sans Neon, avec un fichier JSON de développement (qui **ne doit pas être utilisé pour le déploiement Render**). Dans le dossier du site :

```bash
npm install
TEACHER_CODE='TON_CODE_PERSONNEL' npm start
```

Le code ici est un exemple de commande : remplace `TON_CODE_PERSONNEL` par ton code de 6 chiffres. Le fichier local est `data/classequiz-local.json`, ignoré par Git.

En local, les quiz/classes/résultats sont conservés dans le fichier JSON de cet ordinateur. **Ce ne sont pas les mêmes données que celles de Neon.**

## Tests

```bash
npm test
```

Les tests automatisés couvrent l'authentification, l'accès API, le blocage d'une création de partie non autorisée, la création de classes, le choix nominatif de l'élève, les six formats, la sauvegarde locale des réponses et le rendu de l'interface. Ils ne remplacent **pas** un test d'intégration complet avec Neon + Render + plusieurs appareils, qui reste à réaliser après le déploiement.

## Fichiers

```text
ClasseQuiz/
  server.js                 API / WebSockets / authentification professeur
  storage.js                stockage PostgreSQL ou fichier JSON local
  public/app.js             interface professeur et élève V3
  public/index.html
  public/styles.css         style V2 conservé + petits compléments V3
  tests/ui.test.js
  tests/game.test.js
  .env.example              EXEMPLES UNIQUEMENT (aucun code secret)
  .gitignore
  render.yaml
  package.json
```

**Attention** : le code de déverrouillage professeur n'est pas inclus dans l'archive. Tu dois le configurer toi-même dans Render, via `TEACHER_CODE`.
