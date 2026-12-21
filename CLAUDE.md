# Orrery : contexte pour Claude

Ce fichier donne à chaque session Claude (Claude Code, threads de projet) le contexte du projet. Le lire avant tout travail.

## Le projet en bref

Orrery est une app de révision par répétition espacée (FSRS-6), une seule page HTML, sans compte ni serveur.
Chaque univers est une galaxie, chaque matière une étoile, chaque chapitre une planète. Le ciel est dessiné en WebGL à la main.

La vision : réviser doit ressembler à explorer un ciel qui t'appartient, pendant qu'un moteur honnête décide quoi revoir et quand.
L'app ne doit jamais surévaluer le niveau. Le **plaisir d'usage** est un objectif à part entière : c'est ce qui fait revenir chaque jour.

Quatre piliers :
1. **Une mémoire honnête** : FSRS-6 vérifié contre ts-fsrs, confiance « sûr / j'hésite / au hasard » avant la correction, maîtrise validée sur plusieurs jours.
2. **Un ciel à soi** : univers, matières et chapitres en astres.
3. **Ses propres cours** : le contenu (`univers/`) est séparé du code ; une IA transforme un cours en « pack ».
4. **Apprendre en cherchant** : fiches illustrées, rappel sans les choix, quatre marches (comprendre, faire, expliquer, recommander).

Les intentions de l'auteur sont écrites dans le code, en commentaires datés « Demande de l'auteur (date) » dans `src/js/`.
Les chercher (`grep -rn "Demande de l'auteur" src/js`) avant de changer un comportement. Voir aussi `docs/decisions.md`.

## Règles de travail

- **Le dépôt GitHub watilucario/orrery est la seule source officielle.** Travailler sur une branche, puis ouvrir une pull request.
- Ne jamais modifier le dossier local du Mac, sauf si Lucas le demande.
- **Avant de commit une bêta**, publier un aperçu visible dans l'app Claude (artefact « Orrery (aperçu) »).
- **Répondre en français.** Donner ses sources, et dire ce qui a été vérifié et ce qui ne l'a pas été.
- Le Mac de Lucas sert seulement à aller chercher ses cours et à piloter ses applications, quand il le demande.

## Construire et vérifier

```bash
python3 build.py                     # valide le contenu et assemble dist/
cd tests && npm install && node fsrs_check.js   # doit afficher « transitions 60000 mismatches 0 »
```

- L'aperçu se fait à partir de `dist/standalone.html`, avec une balise `<meta name="claude:search">` ajoutée juste après `<title>`.
- **Méthode de test préférée** : parcourir l'app avec Playwright sans écran, en lisant le texte et l'état du DOM de chaque écran (et la console), plutôt que des captures d'écran une par une. C'est moins coûteux en tokens.
- Toujours écrire les textes dans `src/i18n/fr` **et** `src/i18n/en`.

## Ce qui a été fait (déc. 2026)

L'analyse complète est dans le document « Orrery : ce que j'en comprends et où le pousser » : https://claude.ai/artifact/5DbT4ggSrqbGc9a6VfzPQS

Améliorations de décembre 2026 :
- La séance garde sa ligne d'arrivée (1/10 … 10/10). Une question ratée revient en « Rattrapage », de plus en plus loin (4, 8, 12 questions), avec « Rattrapage · encore N » à la fin.
- Un seul chiffre de mémoire, « du cours retenu », le même sur Aujourd'hui, Réviser, Progrès, la matière et le chapitre.
- Au retour d'une séance, les planètes des chapitres travaillés s'éclairent quelques secondes.
- Après 2 erreurs ou plus sur un thème dont la fiche n'est pas lue, le conseil devient « Relis la fiche : … ».
- Le premier écran ne promet la synchronisation que si le compte Claude est joignable.
- Un son discret et une vibration légère à la réponse, réglables dans Profil › Sons et vibrations.

Testé dans un navigateur sans écran (Playwright) le 21 déc. 2026, puis corrigé : chiffre de l'accueil qui suivait la
mauvaise matière, conseil « Relis la fiche » fondé sur le carnet d'erreurs, pas de rattrapage collé à la question ratée
(au moins `REPRISE_MIN` questions d'écart), compteur de rattrapage gardé quand une séance est reprise, bilan qui ne dit
plus « reprises jusqu'à la bonne réponse » quand une question reste ratée.

Piste abandonnée : la fiche à un toucher. Toucher une planète ouvre déjà le chapitre, avec « Lire le cours » en premier.

## À venir

- Plan « Orrery façon Duolingo : rétention, sons et widgets » : https://claude.ai/artifact/AeqnTAiF9oKXXbNtfkWrTN
- L'app n'a jamais été testée par de vrais utilisateurs : un essai de Lucas sur ses propres cours pendant une semaine dira ce qui manque vraiment.
