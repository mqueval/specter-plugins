# specter-plugins

Plugins Claude Code de [Specter](https://github.com/mqueval/specter), publiés en marketplace.

## Installer

```bash
claude plugin marketplace add mqueval/specter-plugins
claude plugin install handoff@specter
claude plugin install grilling@specter
```

## Les plugins

### handoff

Fige le travail en cours dans une note de reprise courte et triée, qui remplace la compaction : `/handoff`, puis `/clear`, puis reprise depuis la note (`~/.claude/handoff/`).

Le plugin est aussi une mod : une bande au-dessus de la saisie montre la consommation de la semaine face au rythme, le cache et son heure d'expiration, et demande le handoff passé le seuil de contexte. Les chiffres se règlent par `claude plugin configure handoff` (seuil, plafond, bascule, cache).

À froid, `skills/handoff/digest.py` condense un transcript `.jsonl` ; il demande `python3`.

### grilling

Une interview qui éprouve un plan, une spec ou une conception : une question à la fois, chacune avec une recommandation, jusqu'à une compréhension partagée.

Ce qui en sort est déposé dans Specter (contraintes, options écartées, constats, décisions) par son serveur MCP. Sans le MCP Specter, l'interview fonctionne, mais rien n'est déposé : le skill rend la matière dans son message de fin. Dans un dépôt qui tient un journal de décisions (`docs/decisions.md`), une décision durable y va par une PR plutôt que dans Specter.

## Développer

```bash
claude plugin validate .
claude plugin test plugins/handoff
```

## Licence

MIT
