---
name: grilling
description: Interroge l'utilisateur sans relâche sur un plan, une spec ou une conception, une question à la fois avec une recommandation, jusqu'à une compréhension partagée ; écrit ce qui en sort dans la spec Specter (problème, approche, critères, refus, contraintes, questions ouvertes), en proposition qu'un humain approuve, et une décision durable dans le journal de décisions du dépôt (`docs/decisions.md`) par une PR, ou dans Specter si le dépôt n'en tient pas ; avant de conclure, fait relire ce cadrage à charge par un sous-agent neuf. À utiliser pour éprouver un plan avant de construire, ou sur « grill », « grilling », « cuisine-moi », « challenge le plan », « passe la spec au grill ».
argument-hint: [SPEC-n ou sujet]
---

Une interview produit de la compréhension, pas des fichiers. Ne crée ni ne modifie aucun
fichier du dépôt où tourne la session, hors son journal de décisions (`docs/decisions.md`, s'il en tient un) et la garde d'une décision :
rien ne l'empêche, la règle tient parce que tu la tiens. Les autres écritures sont les dépôts
Specter décrits plus bas.

## Avant la première question

1. **Lire la source.** La spec (`spec_get`), le journal de décisions du dépôt (`docs/decisions.md`) ou `decision_list`, le cahier des
   charges ou le document que l'utilisateur désigne, le code concerné. Ce que la source tranche ne
   se demande pas : on le cite. Quand une source en contredit une autre, celle qui fait foi
   l'emporte (le cahier des charges sur le classeur, les gabarits et le front) et l'autre est
   signalée à corriger, pas mise en question.
   Un document Claude Docs ne se lit pas par les outils : demander le passage collé.
2. **L'état de l'art pour toute question de structure** (modèle de données, cycle de vie,
   identité, droits) : chercher, en plusieurs requêtes dans le même tour, comment 4 à 6
   grands acteurs font, présenter un tableau sourcé et le modèle qui en sort, en séparant
   ce que disent les sources de ce qu'on en déduit. Ne demander ensuite que ce que l'état
   de l'art ne tranche pas : nos cas propres.
3. **Dresser l'arbre.** Lister les décisions ouvertes et leurs dépendances, l'annoncer en
   quelques lignes (thèmes dans l'ordre où ils seront traités), puis commencer par celles
   dont les autres dépendent.

Un plan déjà validé ne se rouvre pas : un fait nouveau se rapporte comme constat, avec sa
source, et c'est l'utilisateur qui décide de rouvrir.

## Chaque question

- **Une seule à la fois**, et attendre la réponse. Plusieurs questions d'un coup noient.
- **Avec ta recommandation et sa raison**, en une ou deux phrases. Quand les options sont
  discrètes, `AskUserQuestion`, la recommandée en premier.
- **L'option explicite d'abord** : celle où la règle se lit dans le fichier, la base ou
  l'écran. Une déduction, une protection automatique, un champ caché ou un compteur se
  présente en alternative, avec son coût, jamais par défaut.
- **Le métier avant les volumes** : poser les entités telles que le client les vit. Les
  chiffres de production vérifient et servent à la reprise ; ils ne retirent jamais une
  entité métier.
- **Ce que le code ou une commande en lecture peut dire, va le lire** au lieu de demander.
- Une recommandation dont l'argument tombe se retire en le disant, puis on repart du métier :
  ne pas osciller.
- Une remarque sans verbe d'action est un constat : la reformuler en une ligne et continuer.

On s'arrête quand les questions restantes ne changeraient plus ce qu'on construit.

## Dépôts : une interview qui ne laisse rien de relisible n'a pas eu lieu

Le transcript meurt avec la session. Déposer **par lot, à la fin de chaque thème**, pas après
chaque question : une poignée d'appels de quelques lignes.

Toute écriture de cadrage (problème, approche, critères, périmètre, contraintes, risques,
arbitrages) part dans la proposition ouverte de la spec : rien n'en compte avant qu'un humain
l'approuve sur la page d'approbation du serveur. Aucun agent ne peut approuver ; ne cherche pas
de chemin. Tout s'écrit au présent : ce qui est, jamais ce qui a été écarté, ni quand ni par
qui ça a été tranché.

| Ce que l'interview a produit           | Écrire avec                                                     | Relire avec                       |
| -------------------------------------- | --------------------------------------------------------------- | --------------------------------- |
| Le problème et le but, pour qui        | `spec_update`, `problemStatement`                               | `spec_get`                        |
| La solution retenue, en direction      | `spec_update`, `solutionApproach`                               | `spec_get`                        |
| Un critère observable, avec sa preuve  | `criterion_add`, la preuve à la fin du `thenClause`             | `spec_get`                        |
| Un refus : hors périmètre ou non-objectif | `spec_item_add`, `collection: scope`, `type: out-of-scope` ou `non-goal` | `spec_get`              |
| Une question tranchée par l'utilisateur | `spec_item_add`, `collection: constraints`                     | `spec_get`                        |
| Une question restée ouverte            | `spec_item_add`, `collection: risks`, `category: unknown`, « Ouverte : … » | `spec_get`             |
| Une contrainte découverte              | `spec_item_add`, `collection: constraints`                      | `spec_get`                        |
| Une option pesée et écartée            | `spec_item_add`, `collection: tradeoffs`                        | `spec_get`                        |
| Une décision durable                   | une ligne du journal de décisions par une PR ; sans journal, `decision_propose` | le journal sur `main` ; `decision_list` |
| Un défaut du code que cette ligne modifie | `spec_finding_save`                                          | `spec_finding_list`               |
| Un fait ou une découverte sur le système | `feedback_save`, kind `evidence`, `originSpecId` = la spec, `source` | `feedback_list`             |

- **Un critère est fermé** : `title`, `category` (`functional`, `security`, `edge-case`,
  `error`, `performance`), `given`, `whenClause`, `thenClause`, et la preuve qui le
  tranchera, nommée à la fin du `thenClause` : « … Preuve : <test nommé> » (son titre, son
  fichier ou la commande dont la sortie tranche) ou « … Preuve : recette humaine », suivie
  au besoin de ce qu'on y regarde. Sans preuve nommée, c'est encore une intention.
  Specter pose les labels (`criterion-9`, `risk-2`). Un critère ne se supprime pas :
  `criterion_retire`, et son numéro ne revient pas.
- **La preuve se demande avant `criterion_add`.** Devant un critère sorti de l'interview
  sans preuve nommée, ne l'écris pas : demande laquelle le tranchera, un test nommé ou
  « recette humaine », comme une question de l'interview, avec ta recommandation. Puis
  écris le critère avec elle à la fin de son `thenClause`. De même pour un
  `criterion_update` qui réécrit le then : la preuve y reste. Le découpage
  (`/specter:sprint-plan`) refuse la story qui porte un critère sans preuve.
- **Un risque ouvert** dit avec quoi il se tranchera (« à trancher avec la première story hors
  ligne ») et s'il bloque (`isBlocking`).
- **Finding ou evidence** : un finding est un défaut du code que CETTE ligne modifie,
  corrigeable sur sa branche. Tout le reste (un fait, une lecture du système, un défaut d'un
  autre dépôt) est une evidence. Le tableau d'état de l'art en est une.
- **Une décision** est un choix qui vaudra au-delà de cette spec. Dans un dépôt à journal :
  une ligne au format de l'en-tête du journal, finie par sa garde. La garde existe déjà, ou la PR ajoute les tests en
  attente (`it.todo`) qui écrivent ses critères, et la ligne dit « Preuve à venir ». Une
  décision remplacée se réécrit sur place. La suite qui garde le journal verte (la commande
  que le dépôt documente pour ses tests d'architecture), puis une PR vers `main`,
  qu'approuve un propriétaire du chemin (`.github/CODEOWNERS`).
  La contrainte de la spec qui en découle renvoie à la ligne par son titre.
- **Où va une décision** : le dépôt tient un journal de décisions (`docs/decisions.md`) → une
  ligne du journal par une PR, comme ci-dessus, et rien vers Specter : ni `decision_propose`, ni
  `decision_accept`. Sans journal → `decision_propose` dans Specter, relu par `decision_list`
  ou `decision_find`. Ne jamais écrire la même décision aux deux endroits.
- `note_add` seulement pour ce qui appartient à une autre entité, pas en substitut, à une
  exception près : les listes brutes de la relecture à charge (plus bas) vont en note sur la
  spec, car elles sont la trace d'une présentation et non un fait sur le système. Une note se
  relit par `note_list` et par le `_get` de son entité.

## Pour conclure

Dans cet ordre : la passe de dépôt, la relecture à charge, la conclusion.

**La passe de dépôt.** Faire la passe de dépôt, puis relire la spec par `spec_get` : son bloc
`pending` porte ce qui a été écrit. Cette passe, comme la preuve demandée avant
`criterion_add`, reste la tienne ; les quatre listes de la relecture sont les consignes du
sous-agent, pas les tiennes.

**La relecture à charge.** Elle tourne dès qu'une spec reçoit du cadrage, y compris celle que
l'interview crée par `spec_create` (plus bas). Une interview sans serveur Specter ne présente
rien à l'approbation, et n'en a pas. Elle part à un sous-agent `Agent` neuf, jamais un fork :
il ne reçoit pas la conversation. On lui donne, dans le texte de son appel et jamais par un
fichier, ceci et rien d'autre :

- les quatre listes ci-dessous, telles qu'elles sont écrites ;
- la référence de la spec ;
- le cadrage tel que la conclusion le présenterait : la proposition ouverte de la spec, relue
  par `spec_get` juste avant, et les décisions de l'interview (les lignes du journal et leur
  PR, ou les slugs proposés) ;
- chaque dépôt que la spec touche, avec la référence de sa branche principale à jour (par
  exemple `origin/main` après un `git fetch`).

Ni ton relevé, ni ton raisonnement, ni exemple, ni liste en plus. Il est en lecture seule :
il n'écrit ni fichier, ni rien dans Specter. Il rend ces quatre listes, sans avis ni verdict
sur le cadrage :

1. les valeurs et affirmations sans source ;
2. les conditionnels qu'une lecture du code ou une commande trancherait maintenant ;
3. les options écartées sans confrontation aux décisions acceptées ;
4. les critères dont la preuve nommée ne trancherait pas le then.

**Le tri.**

- Les listes brutes se déposent d'abord en note sur la spec, telles que le sous-agent les a
  rendues : `note_add`, `entityType` `spec`, `type` `observation`.
- Ce qui ne demande pas de choix d'intention se corrige, et se liste en une ligne : le cadrage
  dans la même proposition ouverte ; une décision ou une evidence là où elle est écrite, selon
  la table des dépôts.
- Ce qui demande un choix d'intention devient une question posée avec la conclusion, jamais
  une correction listée.
- Le reste se présente comme faiblesse restante, et s'écrit en risque de la spec par
  `spec_item_add` (`collection` `risks`), dans la proposition ouverte.
- Chaque entrée des listes brutes se retrouve dans au moins l'une des trois parties de la
  section « Relecture à charge » : aucune n'est écartée en silence. Toute correction appliquée
  se liste dans « trouvé et corrigé » ; une entrée dont la correction ne lève pas le défaut
  (une reformulation, par exemple) reste aussi une faiblesse.
- Entre l'appel au sous-agent et la conclusion, la proposition ouverte ne reçoit rien d'autre
  que les corrections listées et les faiblesses écrites en risques.

**Une seule relecture par spec et par session.** Une reprise de l'interview de la même spec,
dans la même session, n'appelle pas le sous-agent et ne dépose pas de nouvelle note : sa
conclusion renvoie à la section « Relecture à charge » de la première. Un grilling repris
dans une autre session est un nouveau grilling, avec sa propre relecture.

**La conclusion.** Relire la spec par `spec_get`. Dire les libellés créés (chaque critère avec
sa preuve), les slugs, les lignes du journal et la PR, et que la proposition attend
l'approbation de l'utilisateur. La conclusion porte une section « Relecture à charge » en
trois parties : trouvé et corrigé, une ligne chacun ; questions d'intention ; faiblesses
restantes. Une partie vide se dit vide.

Sans spec où écrire : si l'interview cadre un travail neuf, relire les titres de `spec_list`
pour vérifier qu'aucune ne le couvre déjà, puis `spec_create`, `description` portant la
demande telle que l'utilisateur l'a formulée. Sinon, le dire et rendre la matière dans le
message de fin : ne pas inventer de spec pour avoir où la mettre.
