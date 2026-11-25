# ClasseQuiz V2 — Six formats pour faire jouer toute la classe 🎮

Cette version reprend **le même site et le même design** que la V1, avec le fonctionnement professeur/élèves en temps réel. Les élèves se connectent avec un **code à 6 chiffres ou un QR code**, sans compte et sans installation sur leur téléphone.

## Nouveautés de la V2

Vous pouvez mélanger librement **six types de questions dans un même quiz** :

| Type | Création par le professeur | Participation / résultat |
|---|---|---|
| **QCM** | Quatre choix, une bonne réponse | Sélection d'une réponse, points et classement (compatible V1) |
| **Vrai / Faux** | Indiquez si l'affirmation est vraie ou fausse | Deux gros boutons, correction et points |
| **Texte à trous** | Dans l'énoncé, écrivez `[[mot attendu]]` ; avec variantes : `[[dioxygène|oxygène]]` | Champs à remplir dans la phrase ; **points partiels** si certains trous sont justes ; de 1 à 6 trous |
| **Mur de mots** | Posez une question ouverte | Chaque élève soumet **un mot ou une expression** ; le professeur voit les propositions regroupées **en direct**. **Non noté** |
| **Curseur numérique** | Définissez minimum, maximum, pas, cible, marge de tolérance et unité | L'élève déplace un curseur. Une valeur dans la plage **cible ± tolérance** est correcte |
| **Réponse libre** | Facultatif : donnez des formulations acceptées, une par ligne | L'élève écrit une réponse courte. **Correction automatique** par correspondance avec les formulations données, ou **non notée** si aucune réponse n'est renseignée |

Pour les textes à trous et les réponses libres à correction automatique, les accents, la casse et les espaces superflus ne changent pas l'évaluation. L'application **ne fait pas d'évaluation sémantique intelligente** ; il faut indiquer les variantes acceptées. Il n'y a pas encore de correction manuelle ni de notation individuelle du mur de mots.

Un nouveau quiz **« Découverte des nouveaux formats »** est fourni : il permet de tester tous les modes depuis un téléphone.

## Installer / mettre à jour sur Mac

1. **Si la V1 est encore lancée**, revenez à son Terminal et appuyez sur **Ctrl + C** pour arrêter l'ancien serveur.
2. Téléchargez et décompressez **ClasseQuiz-V2.zip**. Le dossier extrait s'appelle `ClasseQuiz` ; vous pouvez le conserver à côté de l'ancien dossier si vous le renommez pour ne pas les confondre.
3. Assurez-vous d'avoir **Node.js 20 ou plus** installé : https://nodejs.org/ (si la V1 fonctionnait, cette étape est déjà faite).
4. Dans le Finder, trouvez **le nouveau dossier ClasseQuiz**. Ouvrez le Terminal, tapez `cd ` (avec un espace) et glissez **le nouveau dossier** dans le Terminal. Appuyez sur Entrée.
5. Tapez les deux commandes :

   ```bash
   npm install
   npm start
   ```

6. Sur votre Mac, ouvrez **http://localhost:3000/prof** (Safari). La V2 sera visible après actualisation si besoin : **Cmd + Maj + R**.

### Mes anciens quiz sont-ils conservés ?

**Oui, si vous conservez le même navigateur et la même adresse du site.** Les quiz de la V1 sont enregistrés dans le stockage local du navigateur (et non dans le dossier du programme). La V2 utilise **la même clé de stockage** et reconnaît automatiquement les anciens QCM. N'effacez pas les données du site dans Safari, et conservez l'adresse `http://localhost:3000` sur le Mac. La V2 ajoute son quiz de démonstration une fois, sans écraser vos quiz personnels.

Si vous aviez utilisé `http://192.168.x.x:3000` **sur le Mac pour créer vos quiz**, ouvrez à nouveau cette même adresse sur le Mac pour retrouver ceux de cette origine : `localhost` et l'adresse IP sont deux espaces de stockage distincts dans le navigateur. Les données ne sont pas transférées automatiquement entre deux navigateurs ou adresses.

### Rejoindre depuis les téléphones

- Le Mac et les téléphones doivent être sur le même réseau Wi-Fi et autorisés à communiquer.
- Sur le Mac, `ipconfig getifaddr en0` donne en général l'adresse IPv4 du Wi-Fi (ex. `192.168.1.25`). Vous pouvez aussi la trouver dans **Réglages Système > Réseau > Wi-Fi**.
- Depuis le téléphone : `http://192.168.1.25:3000/jouer` en remplaçant l'adresse par **l'IP réelle du Mac**.
- Dans la salle d'attente du professeur, renseignez **Adresse accessible aux élèves** avec `http://192.168.1.25:3000` pour que le QR code contienne le bon lien.
- Pour un accès depuis d'autres réseaux, il faut déployer ClasseQuiz sur un hébergement compatible Socket.IO/WebSockets ; la version téléchargée **n'est pas publiée automatiquement**.

## Utiliser les nouveaux formats

Dans **Espace professeur > Nouveau quiz** ou **Modifier**, choisissez un type dans la liste **« Type de question »**. L'éditeur affiche uniquement les champs utiles à ce format. Vous pouvez mélanger un QCM, un vrai/faux, un mur de mots, etc., puis cliquer sur **Enregistrer le quiz** et **Lancer**.

- **Texte à trous** : « Une cellule contient de l'`[[ADN]]` et une `[[membrane plasmique]]`. » Le texte affiché aux élèves contient des cases vides ; les termes attendus ne sont jamais transmis avant la correction.
- **Curseur** : si la bonne valeur est 37 °C, renseignez minimum 30, maximum 45, pas 0.5, valeur attendue 37, marge acceptée 0.5, unité °C. Les élèves ayant choisi 36.5, 37 ou 37.5 obtiennent des points.
- **Réponse libre** : mettez par exemple `branchies` et `les branchies` sur deux lignes dans la liste des réponses acceptées. Si aucune réponse n'est définie, la question sert à recueillir une idée et ne rapporte pas de points.

## Limites et précautions

- La V2 reste un **prototype local à tester** ; pas de tests réels de charge avec une classe entière. Les tests automatisés du code couvrent la logique des six types de questions, mais une vérification dans les navigateurs et sur plusieurs téléphones est conseillée.
- Les quiz sont conservés **dans le navigateur du professeur seulement**. Les parties, les points et les réponses restent **en mémoire vive sur le serveur** et disparaissent au redémarrage ou après six heures.
- Les réponses libres attendues sont évaluées par **comparaison textuelle**, pas par analyse du sens. Le mur de mots et les questions libres sans réponse attendue ne donnent pas de points.
- Le mur de mots apparaît **immédiatement côté professeur**, sans modération intégrée : vérifiez le contexte de la classe avant de le projeter.
- Privilégiez les **pseudonymes non identifiants** ; ne recueillez pas de noms, notes nominatives ou autres données personnelles sans validation institutionnelle et prise en compte du RGPD. Respectez les règles de l'établissement sur l'usage des téléphones.
- Limite par session : **45 élèves, 35 questions**. Une réponse par élève pour chaque question.

## Structure et commandes

```
ClasseQuiz/
  server.js            # serveur Express et logique des six types de questions
  public/app.js        # interface professeur, élèves et éditeur
  public/styles.css    # design V1 conservé, styles complémentaires V2
  public/index.html    # page d'entrée
  tests/               # tests automatiques
  package.json         # commandes npm
  render.yaml          # exemple de configuration d'hébergement
```

Tests : `npm test`.

Application pédagogique de démonstration indépendante de Kahoot.
