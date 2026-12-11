---
name: sprint-plan
description: Découpe une spec Specter en stories verticales et autonomes, chacune avec les critères qu'elle porte et la preuve nommée de chacun, validées par l'utilisateur, puis les écrit dans Specter par `story_plan`, en proposition qu'un humain approuve. Refuse une story dont un critère ne nomme pas sa preuve, sans rien écrire. À utiliser sur « sprint plan », « plan sprint », « planifie le sprint », « découpe la spec », « crée les stories », « slice the spec ».
argument-hint: [SPEC-n]
---

# Découpage — de la spec aux stories

Ce skill découpe une **spec Specter** en stories **verticales et autonomes**, que l'utilisateur
valide avant que la moindre story s'écrive.

Une **story verticale** n'est pas une couche. C'est une coupe fine à travers toutes les couches
dont elle a besoin (écran, API, service, données, test), qui livre un comportement observable,
vérifié par un test ou une recette. Découper **pour l'autonomie**, et non couche par couche, garde
`depends_on` vide. Une dépendance vraiment inévitable est l'exception, signalée. Les fichiers
partagés par deux stories sont signalés comme conflits à la fusion, de même que les **fichiers
neufs numérotés en séquence**, comme les migrations : ils se télescopent sur le numéro et non sur
le chemin, et passent donc la recherche de recouvrements sans être vus.

Deux autres contrôles précèdent l'écriture :

- **La couverture.** Un critère qu'aucune story ne porte, y compris celui qui en chevauche deux,
  est signalé avant d'écrire le plan : une spec dont toutes les stories sont vertes peut voir son
  critère central vérifié par personne.
- **La preuve.** Chaque critère nomme la preuve qui le tranchera, à la fin de son `thenClause` :
  « … Preuve : <test nommé> » ou « … Preuve : recette humaine ». Une story qui porte un critère
  sans preuve est refusée, avec le nom de ce critère, et `story_plan` n'est pas appelé. Chaque
  story écrite porte dans son corps une section « Preuve », critère par critère.

**Les règles du projet** : quand le protocole de story du projet (la section
`## Protocole de story` de son `docs/workflow.md`) porte une rubrique « Découpage », le skill
applique ses règles en plus des siennes. Il ne lit rien d'autre de ce fichier.

**Entrée** : la spec se lit dans Specter, jamais dans un fichier. Nommée à l'invocation
(« sprint plan SPEC-42 »), elle se charge par `spec_get`. Sans nom, le skill liste les specs
cadrées du projet et demande laquelle découper.

**Sortie** : les stories approuvées s'écrivent dans Specter **et nulle part ailleurs**, par
`story_plan`, chacune avec son corps (`body`) complet, et avec elles les checkpoints du plan,
seulement là où quelque chose doit attendre la mise en production. Aucun fichier n'est écrit.
Le plan est du cadrage : `story_plan` l'inscrit dans la proposition ouverte de la spec et
répond `pending`.
Aucune story n'existe, ni ne se réclame, avant qu'un humain approuve la proposition sur la page
d'approbation du serveur Specter. Le skill le dit, au lieu d'annoncer le découpage comme fait.

## Étapes

Lis `./workflow.md` en entier et suis-le.
