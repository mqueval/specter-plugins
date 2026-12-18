# Workflow de specter-plugins

Ce que la méthode du plugin `specter` lit de ce dépôt. Le skill `orchestrate` ne lit que la
section « Protocole de story », et de cette section que ses rubriques : leurs noms et leur ordre
sont le contrat.

## Protocole de story

Rubriques, dans cet ordre : Preuve, Critères, Acceptation, Recette humaine, Livraison,
Environnement, Parallèle. Critères, Acceptation et Recette humaine arrivent avec SPEC-810 S3,
entre Preuve et Livraison.

### Preuve

`test -z "$(git status --porcelain)" && claude plugin validate .`, à la racine du worktree.

La première moitié refuse un arbre aux modifications non commitées. `claude plugin validate`
vérifie la forme de la marketplace et des plugins (manifestes, skills, hooks), pas le sens d'un
skill : ce que dit un skill se juge par la relecture et par la recette de sa story. Ce dépôt n'a
ni tests, ni hook, ni CI.

### Livraison

- **Commit** : la session de la story commite dans son worktree, sur une branche partie
  d'`origin/main`. La version du plugin vit dans `plugins/specter/.claude-plugin/plugin.json` ;
  le corps de la story dit si elle la monte.
- **Push** : Mathieu, `cd <worktree> && git push -u origin <branche>`. La session ne pousse que
  si Mathieu écrit « tu peux le faire ».
- **PR** : la session, une fois que `git ls-remote --heads origin <branche>` rend son SHA :
  `gh pr create --base main`. Elle la déclare ensuite par `spec_pull_request_add` (ticketRef,
  story, url).
- **Fusion** : Mathieu, par un commit de fusion. Elle est constatée quand, après `git fetch`, le
  commit de la session est un ancêtre d'`origin/main`.
- **Publication** : la marketplace `specter` se lit sur `main`, donc la fusion publie. Le poste
  prend la nouvelle version par `claude plugin marketplace update specter` puis
  `claude plugin update specter@specter` (redémarrage de la session requis) ; la version
  installée se lit dans `~/.claude/plugins/installed_plugins.json`.

### Environnement

Rien à installer : ni dépendance, ni build, ni hook. Seule la commande `claude` doit être dans
le PATH, pour la Preuve. Un skill modifié dans un worktree ne se charge dans aucune session : le
plugin chargé est celui installé sur le poste (`~/.claude/plugins/cache/specter/`), qui ne change
qu'après la publication.

### Parallèle

Un seul exécutant. Les stories de ce dépôt se partagent presque toujours
`plugins/specter/skills/orchestrate/SKILL.md`, `plugin.json` et `README.md` : deux branches en
même temps se rebaseraient l'une sur l'autre et se disputeraient la version.
