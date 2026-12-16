---
name: sprint-plan
description: Découpe une spec Specter en stories verticales et autonomes, chacune avec les critères qu'elle porte et la preuve nommée de chacun, relues à charge par un sous-agent neuf puis validées par l'utilisateur, et les écrit dans Specter par `story_plan`, en proposition qu'un humain approuve. Refuse une story dont un critère ne nomme pas sa preuve, sans rien écrire. À utiliser sur « sprint plan », « plan sprint », « planifie le sprint », « découpe la spec », « crée les stories », « slice the spec ».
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

Trois autres contrôles précèdent l'écriture :

- **La couverture.** Un critère qu'aucune story ne porte, y compris celui qui en chevauche deux,
  est signalé avant d'écrire le plan : une spec dont toutes les stories sont vertes peut voir son
  critère central vérifié par personne.
- **La preuve.** Chaque critère nomme la preuve qui le tranchera, à la fin de son `thenClause` :
  « … Preuve : <test nommé> » ou « … Preuve : recette humaine ». Une story qui porte un critère
  sans preuve est refusée, avec le nom de ce critère, et `story_plan` n'est pas appelé. Chaque
  story écrite porte dans son corps une section « Preuve », critère par critère.
- **La relecture à charge.** Avant de présenter le plan, le skill compose le corps de chaque
  story et fait relire le plan et les corps par un sous-agent neuf, qui ne reçoit pas la
  conversation. Le texte de son appel est un bloc écrit en entier dans `workflow.md`, recopié tel
  quel, dont l'auteur ne remplit que quatre champs : la spec, les dépôts touchés avec leur branche
  principale à jour, où lire le protocole du projet, le plan et les corps. Rien ne s'y ajoute. Le
  sous-agent rend cinq listes, sans avis : ce que le code contredit, ce qu'une story retire
  ou change sans qu'un critère le couvre, les contraintes et refus que rien ne garantit, les
  couplages entre stories hors des fichiers partagés, ce qui casse pendant la mise en production.
  Ce qui ne demande pas de choix d'intention se corrige ; un choix d'intention devient une
  question ; le reste se présente comme faiblesse restante. La présentation porte une section
  « Relecture à charge ». Un plan qui compte une story refusée se présente sans relecture : il ne
  s'écrira pas.

**Les règles du projet** : quand le protocole de story du projet (la section
`## Protocole de story` de son `docs/workflow.md`) porte une rubrique « Découpage », le skill
applique ses règles en plus des siennes. Pour son plan, il ne lit rien d'autre de ce fichier :
seul le sous-agent de la relecture à charge en lit davantage, selon sa consigne.

**Entrée** : la spec se lit dans Specter, jamais dans un fichier. Nommée à l'invocation
(« sprint plan SPEC-42 »), elle se charge par `spec_get`. Sans nom, le skill liste les specs
cadrées du projet et demande laquelle découper.

**Sortie** : quand la relecture à charge tourne, une note sur la spec avant la présentation, les
listes brutes du sous-agent telles qu'il les a rendues. Après le « ok », les stories approuvées
s'écrivent dans Specter **et nulle part ailleurs**, par `story_plan`, chacune avec son corps
(`body`) complet, celui que le sous-agent a relu, et avec elles les checkpoints du plan,
seulement là où quelque chose doit attendre la mise en production. Les faiblesses restantes de la
relecture s'écrivent ensuite en risques de la spec. Aucun fichier n'est écrit. Le plan et ses
risques sont du cadrage : `story_plan` et `spec_item_add` les inscrivent dans la proposition
ouverte de la spec et répondent `pending`.
Aucune story n'existe, ni ne se réclame, avant qu'un humain approuve la proposition sur la page
d'approbation du serveur Specter. Le skill le dit, au lieu d'annoncer le découpage comme fait.
Le découpage n'écrit aucun critère, pas même à la demande de l'utilisateur. Une demande qui passe
par un critère l'arrête, sans rien écrire dans la spec hors la note des listes brutes déjà
déposée : il nomme ce qu'il faut couvrir et renvoie à `/specter:grilling`, à son approbation,
puis à un découpage relancé, qui a sa propre relecture.

## Étapes

Lis `./workflow.md` en entier et suis-le.
