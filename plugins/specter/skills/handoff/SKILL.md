---
name: handoff
description: Fige le travail en cours en une note de reprise courte et triée, qui remplace la compaction — /clear, puis reprise depuis la note. À chaud quand on s'arrête délibérément (« handoff », « fige le travail », « je m'arrête ») ou que la bande au-dessus de la saisie le demande ; à froid sur un transcript ou sur le segment perdu par une compaction.
argument-hint: [slug court, ex. import-csv-clients | transcript .jsonl]
---

Ce skill produit **une note, et les fichiers qu'elle cite**. Il ne propose aucun item,
n'écrit ni dans Specter, ni dans Linear, ni dans la mémoire : la récolte en items est un
autre travail. Ici, tout l'effort va au tri.

Chaque appel d'outil relit toute la session, et le cache expire après une heure sans
appel : plus le contexte est plein, plus un appel de trop coûte. Les lectures partent
groupées, en un seul message.

## La bande au-dessus de la saisie

Ce plugin est aussi une mod, chargée dans chaque session (`hooks/register.tsx`).
Au-dessus du champ de saisie, elle affiche :

- la semaine face au rythme qui la tient, en heures de ce rythme : la marge quand la
  consommation est en dessous, l'avance et la fin prévue du quota quand elle le dépasse,
  en orange passé l'écart réglé ;
- le cache en minuteur, avec l'heure où il refroidit, orange les dix dernières minutes ;
- passé le seuil de contexte, « Handoff au prochain palier », puis « Handoff maintenant »
  au palier et au plafond.

Elle demande le handoff quand un palier tombe passé le seuil (une PR ouverte par
`gh pr create` ou envoyée en fusion par `gh pr merge`) et à chaque message passé le
plafond. Une compaction automatique suit le gabarit de la note ; un `/compact` saisi à la
main, non. Ses chiffres sont les réglages du plugin `specter` (seuil, plafond, bascule, cache,
`.claude-plugin/plugin.json`) ; ses tests se lancent par `claude plugin test
plugins/specter` à la racine du dépôt `specter-plugins`.

## Choisir le mode

| Mode        | Quand                                            | D'où vient la matière                   |
| ----------- | ------------------------------------------------ | --------------------------------------- |
| **à chaud** | on s'arrête délibérément, le contexte est vivant | la conversation, sans rien relire       |
| **à froid** | session déjà jouée, ou compaction                | le transcript, digéré par un sous-agent |

Ce qui tranche, sans demander :

- argument qui est un chemin de transcript (`.jsonl`) → **à froid** ;
- « à froid », « relis », ou une compaction déjà tombée → **à froid** ;
- fenêtre de contexte au-delà de 85 %, ou doute sur la marge → **à froid**, dit en une
  ligne : un sous-agent neuf a la marge que la session n'a plus ;
- tout le reste → **à chaud**. Ne bascule pas à froid « pour être sûr ».

À chaud, c'est le moment le moins cher et le plus fidèle pour dire ce qui doit survivre :
les impasses et les « pourquoi » sont encore en mémoire.

**Si une compaction tombe pendant le travail**, ne reconstitue rien de mémoire : reprends
à froid sur le segment perdu, avec `--upto-compaction 1` (2 pour la deuxième…).

## 1. Établir l'état réel

**À froid, d'abord la matière.** Le transcript est l'argument s'il est fourni, sinon celui
de la session courante dans `~/.claude/projects/<cwd encodé>/`. En cas de doute, liste les
cinq plus récents avec taille et date, et demande lequel.

```bash
python3 "${CLAUDE_SKILL_DIR}/digest.py" \
  <transcript> [--upto-compaction 1] > <scratchpad>/digest.txt
```

Lance **un sous-agent** sur un modèle léger pour lire le digest ; ne le lis pas toi-même.
Demande-lui, sans avis : ce qui n'est pas fait, ce qui est prouvé avec sa commande, les
décisions et leur raison, les consignes de l'utilisateur dans ses mots, les impasses, la dernière
action en cours. Il n'écrit rien sur disque. Ce qu'il rapporte est « non vérifié » tant que
le relevé ci-dessous ne l'a pas confirmé. Si le travail est fini, il le dit, et il n'y a
pas de note.

**Dans les deux modes, le relevé.** Ne le reconstitue pas de mémoire, et fais-le en un
seul message d'appels parallèles. Relis ce que la session a réellement touché, et
seulement cela :

- **le dépôt**, si elle y a écrit : `git status --porcelain`, `git log --oneline -8`, la
  branche, le worktree, l'état de la PR (`gh pr view --json state,mergeStateStatus`) ;
- **ce qu'elle a écrit ailleurs** (Linear, Specter, staging, production) : relu à la
  source, pas cité de mémoire ;
- **les sous-sessions qu'elle a lancées** : leur état et leur identifiant ;
- **les vérifications déjà lancées et leur sortie réelle** : quelle commande, quel
  compteur, quel test nommé. « Les tests passent » n'est pas une sortie ;
- **la note dont la session est partie**, s'il y en a une : relue en entier, parce que la
  nouvelle va la remplacer.

Une session qui n'a touché aucun fichier du dépôt n'a pas d'état git à relever : une
ligne pour le dire suffit.

## 2. Trier

La note remplace le contexte : chaque ligne en trop dilue celles qui comptent. Une ligne
entre dans la note si elle passe ce test :

> Sans cette ligne, la session suivante ferait-elle une erreur, referait-elle un travail
> déjà fait, ou rouvrirait-elle une question déjà tranchée ?

Ce qui entre, par ordre de valeur :

1. **Ce qu'on ne retrouve nulle part ailleurs** : une impasse et son symptôme, le pourquoi
   d'une décision, une consigne de l'utilisateur donnée dans la session (ses mots, entre
   guillemets), un accord obtenu et sa portée exacte.
2. **Ce qui est prouvé** : un fait avec la commande et la sortie qui l'établissent.
3. **Ce qui reste**, nommé et compté.

Ce qui n'entre pas :

- ce que le dépôt, `git log`, la PR, Linear ou Specter disent déjà : un renvoi suffit
  (numéro de PR, identifiant de ticket, slug), pas une recopie ;
- le récit de la session (« d'abord…, puis… ») : seul l'état final compte ;
- la liste des fichiers d'un travail commité : `git diff` la donne ;
- une hypothèse présentée comme un fait. Ce qui a été **dit en passant** et non mesuré,
  ou rapporté par une sous-session sans être relu, s'écrit « non vérifié » ou ne s'écrit
  pas ;
- un accord périmé ou à usage unique : il ne vaut pas pour la session suivante, et la
  note ne doit pas le faire passer pour acquis. Un silence de l'utilisateur n'est pas un
  accord : écris « sans réponse » ;
- un choix qu'une spec écrite par un agent porte sans que l'utilisateur l'ait validé, présenté
  comme une décision : écris « la spec dit », jamais « décidé ».

Vise une page : autour de 800 mots, 1 200 pour une session qui en orchestre d'autres.
C'est un repère, pas un plafond : un fait qui passe le test reste, même au-delà ; une
note deux fois plus longue, elle, n'a pas été triée. Compte en mots, pas en lignes : dix
faits tassés dans un paragraphe ne font pas une note plus courte, seulement une note
plus dure à relire. Un fait par puce. Une section sans
contenu disparaît, titre compris. Si la session n'a rien laissé d'inachevé ni rien
appris, la note tient en cinq lignes, et c'est la bonne réponse.

## 3. Écrire la note

Dans `~/.claude/handoff/<AAAA-MM-JJ>-<slug>.md`. Le fichier est local au poste : il
survit à la suppression du worktree et n'entre pas dans le dépôt.

**Le slug nomme ce que cette session a fait**, pas sa branche : les worktrees sont
réutilisés, et une branche dit souvent le premier correctif d'une session qui en a fait
dix. Dans l'ordre : `$ARGUMENTS` s'il est fourni et n'est pas un transcript ; sinon le slug de la note dont la
session est partie, s'il décrit encore le travail, pour que la série se suive d'un jour
à l'autre ; sinon deux à quatre mots (`import-csv-clients`, `refonte-page-compte`).

**Une note en remplace une autre, elle ne s'y ajoute pas.** Si la session est partie
d'une note, reprends-y ce qui reste vrai, laisse tomber ce qui est clos, et dis en tête
laquelle elle remplace. Un « voir la note précédente » oblige la session suivante à lire
deux notes et à deviner laquelle a raison quand elles divergent.

**Aucun fichier existant n'est réécrit.** Si le nom est pris (même slug le même jour, ou
note d'un autre travail), ajoute `-2`, `-3`. L'ancienne note reste sur le disque : si la
reprise de son contenu a oublié quelque chose, on peut encore y retourner.

```markdown
# <titre> — reprise du <date>

## Prochaine action

Une seule, exécutable telle quelle : la commande, le fichier, ou la question à poser à
l'utilisateur. Deux ou trois étapes numérotées si elle commence par une relecture. Pas
« continuer l'implémentation ».

## Ce qui n'est pas fait

Nommé et compté. Chaque blocage porte ce qui a été tenté et ce que ça a donné, sinon il
se lit « pas essayé ». Ce qui attend l'utilisateur est marqué comme tel.

## Objectif

Le but, en deux ou trois lignes, et le renvoi vers la source (spec, ticket). Les critères
d'acceptation ne sont recopiés que s'ils n'existent nulle part ailleurs.

## État prouvé

Ce qui est fait **et** prouvé : la commande exacte, sa sortie réelle. Sans preuve, la
ligne va dans « Ce qui n'est pas fait ». Le travail non commité est listé ici, en
`chemin:ligne`.

## Décisions, et pourquoi

Pour qu'elles ne soient pas rejouées : l'option retenue, celle écartée, la raison. Les
mots de l'utilisateur entre guillemets quand c'est lui qui a tranché ; « choix de Claude »
quand il ne s'est pas prononcé.

## Impasses

Ce qui a été essayé et qui échoue, avec le message d'erreur ou le symptôme, et le
contournement s'il y en a un. C'est la partie la plus chère à reperdre.

## Environnement

Seulement ce qui ne se déduit pas : worktree et branche, commit de base, sous-sessions
(nom, identifiant, PR), commandes à relancer.
```

L'ordre est voulu : la prochaine action et le non-fait en tête, parce que c'est ce que la
session qui reprend doit lire en premier.

Trois précisions, tirées de ce qui casse à la reprise :

- **La prochaine action peut être d'attendre.** Si rien n'avance sans l'utilisateur, c'est la
  question à lui poser, ou ce qu'il faut guetter. N'invente pas une suite qu'il n'a pas
  demandée ; si le choix de la prochaine action est le tien, dis-le.
- **Un état qui bouge tout seul est daté.** CI, PR, sous-session, file d'attente : écris
  l'heure du relevé (heure de Paris), et fais commencer la prochaine action par sa
  relecture. La session suivante démarre peut-être demain.
- **Le scratchpad se vide.** Un fichier dont la prochaine action a besoin et qui
  n'existe que là (script, export, brouillon) est copié dans `~/.claude/handoff/<nom de
  la note sans .md>/`, et la note cite cette copie. Un script qui n'a tourné qu'en ligne
  (heredoc) y est écrit en fichier. Le reconstituer depuis un transcript coûte bien plus
  cher que de le copier maintenant. Ce dossier sert la reprise, pas l'archive : ce qui
  ne sera pas relancé n'y va pas.

## 4. Relire

Relis la note comme la session suivante, qui n'aura qu'elle :

- chaque chemin, numéro de PR, identifiant et commande cité existe et a été vérifié à
  l'étape 1, pas recopié de mémoire ;
- aucune ligne ne dit « fait » sans sa preuve ;
- la prochaine action s'exécute sans rien demander de plus, et sans ouvrir une autre
  note ;
- retire ce qui ne passe pas le test de l'étape 2.

## 5. Finir

La note remplace la compaction : au lieu de laisser un résumé automatique choisir ce qui
survit, l'utilisateur vide le contexte et repart de la note, lue en entier depuis le fichier.

Le message final est court : le chemin de la note, la note qu'elle remplace s'il y en a
une, ce qu'elle déclare non vérifié, puis les deux lignes à saisir, la seconde avec le
vrai nom du fichier pour qu'elle se copie telle quelle :

```
/clear
```

```
Lis ~/.claude/handoff/<fichier>.md et exécute la prochaine action.
```

Si quelque chose attend l'utilisateur (une fusion, un texte à valider, une approbation), la
seconde ligne devient : « Lis ~/.claude/handoff/<fichier>.md, vérifie ce qui attendait
l'utilisateur, puis exécute la prochaine action. »

Ne propose pas `/compact` : un résumé reformule et tronque, la note doit arriver intacte.

Le skill ne vide jamais la session : le handoff part parfois seul, à la demande de la
bande, dans une session que l'utilisateur ne regarde pas, et une session vide ne lui dirait pas
pourquoi. Le `/clear` reste à sa main.

**Ne poursuis pas le travail après avoir écrit la note** : c'est précisément ce qu'on
cherche à éviter.
