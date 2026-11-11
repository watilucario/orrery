# Orrery

Application de révision par **répétition espacée** (algorithme FSRS-6), où le **contenu se change sans toucher au code**.
Elle tourne dans le navigateur, sans compte ni serveur. Version : v18.

**[Essayer la démo](https://watilucario.github.io/orrery/)** (une matière d'exemple : maths financières de base)

<p align="center">
  <img src="docs/captures/aujourdhui.png" width="240" alt="Aujourd'hui : la séance du jour et les matières">
  <img src="docs/captures/seance.png" width="240" alt="Une question de la séance du jour, avec la confiance">
</p>

## Le problème

On oublie ce qu'on a appris entre deux examens. Orrery planifie les révisions selon ce qui est réellement retenu, et
demande à chaque réponse si on est sûr, si on hésite ou si on a répondu au hasard : c'est ce qui règle la date de la
prochaine révision.

## Ce qu'elle fait

- **Séance du jour** : les questions sur le point d'être oubliées, plus quelques nouvelles, thèmes mélangés (FSRS-6).
- **Confiance avant correction** : sûr, j'hésite ou au hasard. Une question ratée revient dans la même séance.
- **Rappel libre** : une question déjà réussie en étant sûr revient sans les choix.
- **Examens** : date et objectif de note ; la séance du jour prépare le prochain examen.
- **Plan du jour** : ce qu'il faut voir, combien, et dans quel ordre, réparti jusqu'à l'examen.
- **Carnet d'erreurs** et liste « À lire avant » un examen, tirée des thèmes choisis.
- **Recherche** dans tous les cours (touche `/` sur ordinateur), **surlignages et notes** sur les fiches.
- **Calculatrice** intégrée (Alt+C), pour calculer sans quitter l'exercice.
- **Progrès** : réponses, réussite, temps et mémoire du cours, en graphiques.
- **Cours importables** : on décrit un cours à une IA avec un modèle fourni (`docs/modele-de-pack.md`) et on importe le
  résultat. Aucun fournisseur d'IA n'est obligatoire.

## Ce qui se vérifie

- `tests/fsrs_check.js` compare 60 000 transitions du moteur à l'implémentation de référence
  [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), sans aucun écart. Résultat de la dernière exécution :
  `transitions 60000 mismatches 0`.
- `python3 build.py` valide le contenu avant tout assemblage : une question sans source, une bonne réponse absente ou un
  identifiant supprimé l'arrêtent avec le fichier et la ligne à corriger.

```bash
cd tests && npm install && node fsrs_check.js
```

## Lancer le projet

Il faut Python 3. Aucune autre dépendance pour l'app.

```bash
python3 build.py
# puis ouvrir dist/standalone.html dans un navigateur
```

Autres assemblages : `dist/moteur/` (le moteur seul, sans contenu) et `dist/maitrise/` (la version vierge, avec première
configuration par univers).

## Ajouter du contenu

Un dossier par matière dans `univers/<programme>/`, avec une `recette.json` et des QCM en Markdown. Voir
`univers/demo/maths-financieres/` pour un exemple complet et `univers/README.md` pour le format.

## Limites

- Pas encore testé avec de vrais utilisateurs.
- Un seul auteur, développé avec des agents IA (Claude Code) : tests, garde-fous et relecture ont servi à cadrer leur
  travail.
- Ce dépôt public ne contient que le moteur, la documentation et un contenu de démo. La suite de tests complète
  (parcours dans le navigateur) et le contenu de cours de l'auteur restent dans un dépôt privé : seul le contrôle FSRS
  est publié ici.
- Pas de synchronisation entre appareils dans cette version : la progression se sauvegarde dans un fichier.

## Décisions de conception

Voir [`docs/decisions.md`](docs/decisions.md).

## Licence

Code : MIT. Contenu de démo : CC BY-SA 4.0. Voir [`NOTICE.md`](NOTICE.md).
