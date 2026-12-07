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

## Développer

```bash
claude plugin validate .
claude plugin test plugins/specter
```

## Licence

MIT
