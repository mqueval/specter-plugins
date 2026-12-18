# specter-plugins

Le plugin Claude Code de Specter, publié en marketplace.

## Installer

```bash
claude plugin marketplace add mqueval/specter-plugins
claude plugin install specter@specter
```

## Ce qu'il apporte

### `/specter:handoff`

Fige le travail en cours dans une note de reprise courte et triée, qui remplace la compaction : `/specter:handoff`, puis `/clear`, puis reprise depuis la note (`~/.claude/handoff/`).

Le plugin est aussi une mod : une bande au-dessus de la saisie montre la consommation de la semaine face au rythme, le cache et son heure d'expiration, et demande le handoff passé le seuil de contexte. Les chiffres se règlent par `claude plugin configure specter` (seuil, plafond, bascule, cache).

À froid, `skills/handoff/digest.py` condense un transcript `.jsonl` ; il demande `python3`.

### `/specter:grilling`

Une interview qui éprouve un plan, une spec ou une conception : une question à la fois, chacune avec une recommandation, jusqu'à une compréhension partagée.

Ce qui en sort est écrit dans la spec Specter par son serveur MCP (problème, approche, critères, refus, contraintes, questions ouvertes, options écartées, constats), en proposition qu'un humain approuve. Sans le MCP Specter, l'interview fonctionne, mais rien n'est déposé : le skill rend la matière dans son message de fin. Dans un dépôt qui tient un journal de décisions (`docs/decisions.md`), une décision durable y va par une PR plutôt que dans Specter.

Chaque critère s'écrit avec la preuve qui le tranchera, à la fin de son « alors » : « … Preuve : <test nommé> » ou « … Preuve : recette humaine ». Devant un critère sans preuve, l'interview la demande avant de l'écrire.

Avant de conclure, après sa dernière passe de dépôt, l'interview fait relire le cadrage à charge par un sous-agent neuf, qui ne reçoit pas la conversation. Il reçoit la proposition ouverte, les décisions de l'interview et les dépôts que la spec touche, à leur branche principale à jour, et rend quatre listes, sans avis : les valeurs et affirmations sans source, les conditionnels qu'une lecture du code ou une commande trancherait maintenant, les options écartées sans confrontation aux décisions acceptées, les critères dont la preuve ne trancherait pas. Ses listes vont en note sur la spec. Ce qui ne demande pas de choix d'intention se corrige là où c'est écrit, le cadrage dans la proposition ; un choix d'intention devient une question ; le reste s'écrit en risque. La conclusion porte une section « Relecture à charge ». Une reprise de la même spec dans la même session ne relance pas la relecture.

### `/specter:sprint-plan`

Découpe une spec Specter en stories verticales et autonomes : `/specter:sprint-plan SPEC-n`, ou sans argument pour choisir parmi les specs cadrées du projet. Chaque story est une coupe fine à travers les couches qu'elle touche. Le plan signale les dépendances, les fichiers partagés, les fichiers numérotés en séquence (les migrations) et les critères qu'aucune story ne porte. Il ne groupe pas les stories : il pose un checkpoint, facultatif, seulement là où une story doit attendre la mise en production, et montre ce que chacun attend et qui l'attend.

Le plan se présente et attend le « ok » de l'utilisateur. Il s'écrit ensuite dans Specter par `story_plan`, en proposition qu'un humain approuve, sans aucun fichier sur le disque. Le corps de chaque story porte une section « Preuve », critère par critère. Une story dont un critère ne nomme pas sa preuve est refusée, avec le nom du critère, et rien ne s'écrit. Le skill demande le MCP Specter.

Avant de présenter le plan, le skill compose le corps de chaque story et fait relire le plan et les corps à charge par un sous-agent neuf, qui ne reçoit pas la conversation. Il reçoit la référence de la spec, le plan, les corps et les dépôts que la spec touche, à leur branche principale à jour, et rend cinq listes, sans avis : ce que le code contredit dans le plan ou les corps, ce qu'une story retire ou change sans qu'un critère le couvre, les contraintes et refus de la spec que rien ne garantit, les couplages entre stories qui ne passent par aucun fichier partagé, ce qui casse pendant la mise en production. Ses listes vont en note sur la spec. Ce qui ne demande pas de choix d'intention se corrige dans le plan ou les corps ; un choix d'intention devient une question ; le reste se présente comme faiblesse restante, et s'écrit en risque de la spec après le plan. La présentation porte une section « Relecture à charge ». Un plan qui compte une story refusée se présente sans relecture, puisqu'il ne s'écrira pas, et une représentation après des changements n'en relance pas.

Un projet ajoute ses propres règles de découpage dans la rubrique « Découpage » de la section `## Protocole de story` de son `docs/workflow.md`, par exemple une numérotation ou des sections du corps. Le skill les applique en plus des siennes quand la rubrique existe. Pour son plan, il ne lit rien d'autre de ce fichier : seul le sous-agent de la relecture à charge en lit davantage, selon sa consigne.

### `/specter:orchestrate`

Le pilote d'un run. Sur un seul « go N », où N est une story ou un checkpoint de Specter, il calcule les stories qui précèdent N dans le graphe du projet et qui ne sont ni `done` ni `cancelled`. Il annonce où il s'arrêtera, c'est-à-dire au premier checkpoint non atteint, puis il lance d'un coup tout ce que la borne permet, une sous-session par story, chacune dans son worktree.

La borne est la limite de la file humaine du projet (`story_claim` refuse au seuil) et le nombre d'exécutants que permet le protocole.

Quand le protocole a une rubrique Acceptation et qu'un critère de la story nomme un test, l'acceptation précède le code : une sous-session d'acceptation, autre que l'exécutant, ouvre d'abord une PR qui n'ajoute que des cas en attente, un ou plusieurs par critère, titrés de l'étiquette du critère, sans code de production. L'exécutant n'est lancé qu'après sa fusion, et, sur une story à plusieurs dépôts, qu'après la fusion de toutes ses PR d'acceptation. Il réveille ces cas en tests réels sans changer leur titre.

La consigne de l'exécutant est courte et fermée : elle renvoie à la story, porte les refus de la spec (hors périmètre et non-objectifs) et, s'il y en a, les titres des cas à réveiller. Ce que la consigne ne dit pas va au relecteur : écarts au corps de la story, fichiers hors de sa liste, tests retirés ou affaiblis, cas renommés ou supprimés, alignement sur l'existant, et ce que les relectures précédentes du run ont trouvé hors consigne, que le pilote note sur chaque story et relit avant chaque relecture.

À chaque fin de sous-session, acceptation comprise, le pilote rejoue la preuve du protocole, et la commande d'un critère pour chaque critère qui a des cas. Il en juge le résultat comme le protocole le définit, pas au seul code de sortie : des cas en attente après l'acceptation, des cas verts après l'exécutant. Puis il fait relire le diff par un sous-agent neuf, face aux critères, aux refus et à ce que la consigne ne dit pas. Il transmet ensuite la PR, renvoie une seule correction, ou passe la story `blocked` en nommant la commande en échec. Le run finit, toutes les stories fusionnées, par un bilan en note sur la spec : stories, PR, arrêts et motifs, interventions de l'utilisateur.

Le pilote ne pousse pas et ne fusionne pas. Il ne lit pas le code, et ne passe une story `done` qu'une fois sa fusion constatée.

Il demande :

- l'app desktop de Claude Code, car les sous-sessions partent par `start_session` ;
- le serveur MCP Specter ;
- dans le dépôt du projet, une section `## Protocole de story` de `docs/workflow.md`, aux rubriques fixes : Preuve, Critères, Acceptation, Recette humaine, Livraison, Environnement et Parallèle. Le pilote les lit toutes : Preuve (la commande de preuve), Critères (l'étiquette qui rattache un test à son critère, la commande d'un seul critère), Acceptation (où et comment s'écrivent les cas en attente), Recette humaine (qui la fait, où elle se note), Livraison (qui pousse, qui ouvre la PR, qui fusionne), Environnement (ce qu'un worktree neuf demande) et Parallèle (le nombre maximal d'exécutants). Sans rubrique Acceptation, le code va droit à l'exécutant.

Le skill ne connaît aucun projet : tout ce qui est propre à un projet vient de son protocole.

## Développer

```bash
claude plugin validate .
claude plugin test plugins/specter
```

## Licence

MIT
