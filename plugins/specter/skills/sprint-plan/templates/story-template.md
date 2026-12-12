---
title: {{titre-de-la-story}}
status: ready
spec-ref: {{spec-ref}}
depends_on: []          # stories préalables : le slug d'une story du plan, ou S<n> / SPEC-n/S<n> d'une story déjà là ; [] est la cible (verticale et autonome), une référence ici est une odeur de découpage à justifier
complexity: standard    # trivial | standard | complex : 1, 3 ou 8 points
waits_for: []           # clés des checkpoints que la story attend (dependents du checkpoint) : facultatif, seulement quand elle doit attendre la prod
targets: []             # cibles de production de la story, parmi celles du projet — OU no_deploy: true, jamais les deux
no_deploy: false        # true pour un travail sans code à déployer (doc, décision) : finie à done, sans déploiement
created: {{date}}
---

# {{titre-de-la-story}}

## Contexte

{{Un paragraphe : ce que la story livre et quel parcours elle couvre. Dire ce que l'utilisateur observe quand elle est finie. Renvoyer au problème et à la solution de la spec, pour que celui qui la livre, partant de zéro, comprenne le « pourquoi » sans lire toute la spec.}}

## Périmètre vertical

| Couche | Touchée | Notes |
|--------|---------|-------|
| Écran | {{oui/non}} | {{composant ou écran}} |
| API | {{oui/non}} | {{point d'entrée ou procédure}} |
| Service | {{oui/non}} | {{service ou cas d'usage}} |
| Données | {{oui/non}} | {{table, migration ou requête}} |
| Test | {{oui/non}} | {{type de test et point d'entrée}} |

**Entrée :** {{le geste de l'utilisateur ou l'événement du système qui ouvre le parcours}}
**Sortie :** {{le changement d'état observable qui dit que le parcours est fini}}

## Critères d'acceptation

{{Les critères que la story porte, tirés tels quels de la spec, par label : chacun avec son étant donné, son quand et son alors, la preuve comprise à la fin du alors.}}

1. {{criterion-N}} — {{titre}} : étant donné {{given}}, quand {{whenClause}}, alors {{thenClause}}
2. {{criterion-N}} — {{titre}} : étant donné {{given}}, quand {{whenClause}}, alors {{thenClause}}

## Preuve

{{Une ligne par critère porté, avec la preuve recopiée telle quelle de la fin de son then : les mots qui suivent « Preuve : ». Un test nommé (son titre, son fichier ou la commande dont la sortie tranche), ou « recette humaine ». Aucune ligne vide : le découpage refuse la story qui porte un critère sans preuve.}}

| Critère | Preuve |
|---------|--------|
| {{criterion-N}} | {{preuve}} |

## Notes techniques

{{Les contraintes, motifs et choix de bibliothèque de la spec qui s'appliquent à cette story : fichiers à toucher, conventions de nommage, bibliothèques à employer ou à éviter, exigences d'authentification, contraintes de performance, non-objectifs explicitement exclus de la story. Pour un fichier numéroté en séquence (une migration) : son numéro, et l'ordre de revérifier le dernier numéro présent juste avant la fusion.}}

- {{Note 1}}
- {{Note 2}}

{{Les sections que la rubrique « Découpage » du protocole de story du projet ajoute au corps, s'il y en a, à la place qu'elle leur donne, sinon ici.}}
