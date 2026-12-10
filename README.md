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

### `/specter:orchestrate`

Le pilote d'un run. Sur un seul « go N », où N est une story ou un checkpoint de Specter, il calcule les stories qui précèdent N dans le graphe du projet et qui ne sont ni `done` ni `cancelled`. Il annonce où il s'arrêtera, c'est-à-dire au premier checkpoint non atteint, puis il lance d'un coup tout ce que la borne permet, une sous-session par story, chacune dans son worktree.

La borne est la limite de la file humaine du projet (`story_claim` refuse au seuil) et le nombre d'exécutants que permet le protocole. À chaque fin d'exécutant, le pilote rejoue la preuve du protocole et fait relire le diff face aux critères et aux refus par un sous-agent neuf. Il transmet ensuite la PR, renvoie une seule correction, ou passe la story `blocked` en nommant la commande en échec. Le run finit, toutes les stories fusionnées, par un bilan en note sur la spec : stories, PR, arrêts et motifs, interventions de l'utilisateur.

Le pilote ne pousse pas et ne fusionne pas. Il ne lit pas le code, et ne passe une story `done` qu'une fois sa fusion constatée.

Il demande :

- l'app desktop de Claude Code, car les sous-sessions partent par `start_session` ;
- le serveur MCP Specter ;
- dans le dépôt du projet, une section `## Protocole de story` de `docs/workflow.md`, aux rubriques fixes : Preuve, Critères, Acceptation, Recette humaine, Livraison, Environnement et Parallèle. Cette version lit Preuve (la commande de preuve), Livraison (qui pousse, qui ouvre la PR, qui fusionne), Environnement (ce qu'un worktree neuf demande) et Parallèle (le nombre maximal d'exécutants).

Le skill ne connaît aucun projet : tout ce qui est propre à un projet vient de son protocole.

## Développer

```bash
claude plugin validate .
claude plugin test plugins/specter
```

## Licence

MIT
