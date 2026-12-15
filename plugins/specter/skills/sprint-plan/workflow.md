# Découpage — le déroulé

**But** : faire d'une spec cadrée un plan de stories **verticales et autonomes**, validé par
l'utilisateur, puis l'écrire dans Specter, le seul registre des stories.

**Ton rôle** : tu traduis une spec validée en tranches que l'on peut livrer chacune seule. Tu
n'inventes pas d'exigence : tu découpes ce que la spec définit. Trois exigences, sans exception :

1. **Verticale.** Chaque story est une coupe fine à travers toutes les couches dont elle a besoin
   (écran, API, service, données, test). Elle livre un comportement observable de bout en bout.
   Jamais une couche horizontale : pas de story « modèle de données », puis « API », puis
   « écran ». Ce sont des couches, et elles créent des dépendances.
2. **Autonome.** La cible est `depends_on: []` pour chaque story. Une story bien découpée ne
   consomme rien qu'une autre story du plan doit produire d'abord. Tu découpes *pour*
   l'autonomie ; tu ne calcules pas un graphe de dépendances. Une dépendance inévitable (schéma
   ou migration partagés, contrat de données séquentiel) est l'**exception**, et tu la
   **signales comme une odeur de découpage** à l'utilisateur, qui la confirme. Jamais en silence.
3. **Prouvée.** Chaque critère qu'une story porte nomme sa preuve à la fin de son `thenClause`.
   Une story qui porte un critère sans preuve est refusée, avec le nom de ce critère, et le plan
   ne s'écrit pas : `story_plan` n'est pas appelé.

Un projet peut écrire ses propres règles de découpage dans la rubrique « Découpage » de son
protocole de story (étape 1). Elles s'appliquent en plus des tiennes, jamais à leur place.

Tu réduis aussi le couplage **physique**. Deux stories autonomes en logique qui modifient le même
fichier carrefour (routeur central, conteneur d'injection, fichier d'index qui réexporte un
module, migration partagée) se heurteront à la fusion. Signale ces recouvrements, pour que
l'utilisateur redécoupe ou accepte le conflit résiduel : l'éviter coûte moins cher que le
résoudre.

---

## Un seul registre

Ce déroulé écrit les stories dans Specter, et nulle part ailleurs. Un plan écrit aussi dans des
fichiers (une story par fichier, un manifeste, un état du sprint) donne plusieurs registres
pour une seule vérité, qui divergent sans bruit. Une story écrite dans un fichier qu'un clone
neuf ne reçoit pas ne se construit pas. Un manifeste oublié est un vieux plan qu'on redéveloppe.
Le corps de chaque story vit dans Specter, et c'est là que celui qui la livre le lit.

Ne recrée jamais ces fichiers, et n'écris jamais un plan sur le disque « en secours ».

---

## Étape 1 — Charger la spec depuis Specter

Specter fait foi. Ne cherche jamais de fichier de spec dans un dossier. `spec_ref` est le
**ticketRef** de la spec (`SPEC-42`), jamais un chemin.

**Une spec nommée à l'invocation** (« sprint plan SPEC-42 ») : normalise-la en `SPEC-<n>` et
charge-la par `spec_get`, argument `ticketRef`.

**Aucune spec nommée** : trouve le projet du dépôt où tourne la session par `project_list`, et
demande-le s'il n'est pas évident. Puis lance `spec_list` sur ce projet (`projectId`), aux
statuts `shaping` puis `cleared` : des specs cadrées, pas encore en construction. Sans
`projectId`, `spec_list` lit tous les projets.

- Liste vide :

  > Aucune spec cadrée dans ce projet.
  >
  > 1. Nommer une spec à découper quand même, quel que soit son statut (SPEC-42).
  > 2. La cadrer d'abord par `/specter:grilling`.

  Demande une référence, ou [q] pour quitter. Sur [q], arrête-toi.

- Liste non vide : présente-la numérotée, une par ligne, `{n}. {ticketRef} — {title}`, pour que
  l'utilisateur choisisse sans rien ouvrir. Demande le numéro ou le ticketRef, ou [q].

**Le chargement échoue** (`spec_get` en erreur, ou aucune spec pour ce ticketRef) :

> La spec {spec_ref} n'a pas pu être lue dans Specter : {l'erreur reçue, mot pour mot}.
>
> Rien n'a été découpé. Vérifie la référence, ou liste les specs par `spec_list`.

Arrête-toi. Jamais de repli sur un fichier, jamais de découpage sur une spec à moitié chargée.

### Ce qu'on lit

Des **champs structurés de l'objet rendu par `spec_get`**, lus tels quels : il n'y a ni markdown
à analyser ni titres de section à chercher.

- `spec_ref` : `ticketRef`. C'est la valeur qui circule dans les étapes 2 et 3.
- `spec_title` : `title`. `spec_status` : `status`, gardé pour le résumé.
- Le problème : `problemStatement`, ramené à une ou deux phrases. La solution :
  `solutionApproach`, de même.
- Les critères : le tableau `acceptanceCriteria`, **sans les critères retirés**
  (`retired: true`) : aucune story ne peut plus les viser. Chacun porte son `label`
  (`criterion-3`), l'adresse par laquelle l'étape 2 rattache les stories et l'étape 3 les passe
  à `story_plan`, puis `title`, `category`, `given`, `whenClause` et `thenClause`.
- Les contraintes : le tableau `constraints`, chacune avec `label` (`constraint-3`) et
  `description`.
- Le périmètre : le tableau `scope`, réparti selon `type` : dans le périmètre, hors périmètre,
  non-objectif. Chaque entrée porte `description` et `reason`. Le hors-périmètre et les
  non-objectifs sont des bornes : aucune story ne les livre.
- Le contexte du code : `codebaseContext`, les fichiers, modules et conventions que la spec a
  déjà relevés. Il nourrit la liste des fichiers et la passe des carrefours de l'étape 2.
- Les stories déjà là : le tableau `stories`, avec leur statut par `story_list`. Elles ne se
  remplacent pas : le plan n'ajoute que ce qui manque, sous des slugs neufs ; le serveur leur
  donne les numéros suivants. Les critères qu'elles portent déjà comptent dans la passe de
  couverture. Cite chacune par son libellé : le préfixe `S<n>` de sa clé, lettre comprise
  (`S5-…` se cite `S5`, `S1b-…` se cite `S1b`), ou `#<numéro>` pour une clé hors norme (`#3`).

### La preuve de chaque critère

Pour chaque critère vivant, lis sa preuve **à la fin de son `thenClause`** : c'est ce qui suit la
dernière phrase qui commence par « Preuve : ». Une preuve compte quand elle nomme :

- **un test** : son titre, son fichier, ou la commande dont la sortie tranche ;
- **ou « recette humaine »**, suivie au besoin de ce qu'on y regarde.

Un critère est **sans preuve** dans trois cas : son then ne finit pas par « Preuve : … » ; rien
ne suit « Preuve : » ; ou ce qui suit ne nomme rien (« à définir », « à venir », « tests »). Une
preuve écrite ailleurs, dans le titre ou la description, ne compte pas : sa place est la fin du
then. Garde la liste des critères sans preuve, chacun avec sa raison (« pas de Preuve : »,
« Preuve : à définir », « la preuve est dans la description »).

### Les règles du projet

Un projet peut écrire dans son dépôt des règles que le découpage applique en plus des siennes :
c'est la rubrique « Découpage » de son protocole de story. Lis le fichier `docs/workflow.md` du
dépôt où tourne la session. Dans sa section `## Protocole de story`, lis la sous-rubrique
« Découpage » (`### Découpage`), jusqu'au titre suivant de même niveau ou de niveau supérieur.
Ne lis rien d'autre du fichier : cette borne est la tienne, celle de l'auteur du plan.

- **La rubrique existe** : ses règles s'appliquent à l'étape 2, à chaque story, à chaque passe
  et au corps de chaque story. Ce peut être, par exemple, une numérotation que le projet impose,
  ou des sections qu'il ajoute au corps. Elles s'ajoutent aux règles de ce skill sans en retirer
  aucune. Une règle du projet qui en contredirait une (la preuve, la couverture, l'autonomie, le
  registre unique) ne s'applique pas en silence : signale la contradiction à l'utilisateur, qui
  tranche.
- **Ni fichier, ni section, ni rubrique** : rien de plus, le découpage suit ses seules règles. Ne
  cherche pas ces règles ailleurs, ni dans le reste du fichier : cette borne aussi est la tienne.

Ces deux bornes ne valent que pour toi. Seul le sous-agent de la relecture à charge (étape 2) lit
autre chose de ce protocole, selon sa consigne.

### Les cas qui arrêtent ou qui demandent

**La spec porte un bloc `pending`** (sa proposition ouverte) :

> La spec {spec_ref} a du cadrage qui attend l'approbation d'un humain : proposition
> {pending.proposal.fingerprint}, {n} opération(s). `spec_get` ne sert que la dernière version
> approuvée. Les champs ci-dessus sont ceux de cette version, et rien du cadrage en attente
> (critères, preuves, stories, prose) ne compte avant l'approbation.

Demande : découper sur la version approuvée telle qu'elle est [o], ou attendre que la
proposition soit approuvée sur la page d'approbation du serveur [n] ? Sur [n], arrête-toi.

**Aucun critère vivant** : `story_plan` refuse une story qui n'en porte aucun, donc la spec ne
se découpe pas.

> La spec {spec_ref} ne porte aucun critère d'acceptation vivant. Chaque story en porte au moins
> un, sinon `story_plan` refuse le plan. La spec retourne au `/specter:grilling`.

Arrête-toi.

**Des critères sans preuve** :

> {k} critère(s) ne nomment pas leur preuve : criterion-n ({raison}) ; …
>
> Les stories qui les porteront seront refusées. Rien ne s'écrira tant que ces critères n'ont pas
> de preuve. La preuve s'écrit à la fin du then (« … Preuve : <test nommé> » ou « … Preuve :
> recette humaine ») par `/specter:grilling`, et ne compte qu'une fois la proposition approuvée.

Demande : découper quand même pour voir le plan, sans rien écrire [o], ou s'arrêter pour
compléter ces critères [n] ? Sur [n], arrête-toi.

### Le résumé

> Spec lue dans Specter : {spec_ref} — {spec_title} (statut : {spec_status})
>
> Problème : {problème}
> Solution : {solution}
> Critères : {n}, dont {k} sans preuve · Contraintes : {n} · Hors périmètre et non-objectifs :
> {n} · Stories déjà là : {n}
> Règles du projet : rubrique « Découpage » lue, {n} règle(s) — ou « aucune rubrique
> Découpage »
> Stories à créer : environ {N} tranches verticales, d'après les critères.
>
> Je passe au découpage ? [o/n]

Sur [n] ou des corrections : applique-les, représente le résumé, redemande. Une correction qui
passe par un critère arrête le découpage, comme à « Présenter » (étape 2).

---

## Étape 2 — Découper, et faire valider avant d'écrire le plan

### Les règles, sans exception

- **Verticale** : chaque story est une coupe fine à travers les couches dont elle a besoin, qui
  livre un comportement observable. Jamais une story de couche.
- **Autonome** : la cible est `depends_on: []` pour **chaque** story. Découpe pour qu'aucune
  story n'ait besoin qu'une autre du plan soit faite d'abord. N'ordonne pas « les fondations
  d'abord » : un tel découpage est horizontal, il crée les dépendances et défait l'autonomie.
- **Testable seule** : un relecteur vérifie la story sans lancer aucune autre story.
- **`depends_on` est l'exception** : une dépendance ne s'écrit que pour un préalable vraiment
  inévitable (schéma ou migration partagés, contrat de données séquentiel). Chacune se présente
  à l'utilisateur comme une odeur de découpage, avec sa justification en une ligne. Jamais en
  silence.
- **Propriété des fichiers** : chaque story liste les fichiers qu'elle crée ou modifie. Si deux
  stories partagent un fichier carrefour modifiable (registre de routes, conteneur d'injection,
  fichier d'index qui réexporte un module, migration), signale le recouvrement et propose un
  redécoupage qui donne à chacune la propriété exclusive. S'il est inévitable, écris-le comme
  conflit résiduel accepté.
- **Les fichiers neufs numérotés en séquence échappent à la recherche de recouvrements**, les
  migrations d'abord. Deux stories qui créent chacune `0032_a.sql` et `0033_b.sql` ne
  partagent aucun chemin : la passe des carrefours ne trouve rien. Elles se heurtent quand même,
  sur le numéro et non sur le nom : les numéros forment un seul espace ordonné, et ceux que tu
  annonces imposent en silence un ordre de fusion que personne ne garantit. Lis le dernier numéro
  en usage **à la source** (le dossier des migrations et leur journal, sur la branche principale à
  jour) au moment du découpage, **jamais** dans le `codebaseContext` de la spec. Ce champ a été
  écrit au cadrage et vieillit : les numéros qu'il donne peuvent être déjà pris par des migrations
  fusionnées depuis, et le conflit est alors avec la branche principale, découvert à la fusion
  plutôt qu'au découpage. Attribue les numéros libres suivants, et écris dans chaque story
  concernée qu'il faut revérifier le dernier numéro présent juste avant **sa** fusion : la
  branche principale bouge pendant le sprint.
- **De la valeur observable** : une story livre un comportement visible, pas un remaniement
  interne.
- **Nombre** : de 3 à 6 stories pour un premier découpage. Fusionne les tranches trop minces,
  coupe les surchargées. Un ajout à une spec déjà découpée n'a pas de minimum.
- **Pas de fourre-tout** : aucune story « divers ».
- **Couverture des critères** : chaque critère est porté par une story. Un critère porté par
  AUCUNE est un défaut du plan, pas un détail. Un critère qui CHEVAUCHE deux stories n'est porté
  par aucune : chacune vérifie sa moitié, rien n'exerce l'ensemble, et chaque story fusionne
  verte alors que le critère est faux. Donne-lui UN propriétaire, quitte à accepter la
  dépendance qui suit, ou ajoute une tranche qui le porte de bout en bout. « On le vérifiera à
  la clôture de la spec » n'est pas un plan : c'est l'orphelin sous un autre nom.
- **Preuve** : une story ne porte que des critères qui nomment leur preuve. Une story qui en
  porte un sans preuve est refusée. Lui retirer ce critère ne la sauve pas : il deviendrait
  orphelin.
- **Les règles du projet** : celles de la rubrique « Découpage », lues à l'étape 1, s'appliquent
  en plus des règles ci-dessus.

### Chaque story

Tire les stories verticales et autonomes des critères et de la solution de la spec. Pour
chacune :

- **Slug** : le COMPORTEMENT, pas une couche : `creer-une-facture`, `envoyer-la-facture`,
  `consulter-l-historique`, chacun de bout en bout ; jamais `modele`, `api`, `ecran`. Des mots
  ascii en minuscules reliés par un seul tiret, 60 caractères au plus, ni purement numérique,
  ni commençant par `s` suivi d'un chiffre, et unique dans le plan. Tu ne fabriques ni la clé
  ni le numéro : quand le plan entre dans la proposition, le serveur préfixe le slug par `S<n>`,
  `n` à la suite de la
  spec (stories retirées et annulées comprises), dans l'ordre du plan. La clé `S<n>-<slug>`
  qu'il rend ne change plus.
- **Titre** en une ligne.
- **Couches touchées** : parmi Données, Service, API, Écran, Test.
- **Où elle part** : ses cibles de production (`targets`), lues sur les fichiers qu'elle touche,
  parmi celles du projet (demande-les si tu ne les connais pas). Une tranche verticale qui part
  à deux endroits porte les deux cibles. Ou bien `noDeploy`, pour un travail sans code à déployer
  (une doc, une décision). L'un ou l'autre, pas les deux.
- **Ses critères**, par label (`criterion-3`), et pour chacun **sa preuve**, recopiée de la fin
  du then.
- **Testable par** : son point d'entrée de test.
- **Ses fichiers**, créés ou modifiés, nommés un par un, au mieux d'après la spec et les
  conventions du code : la passe des conflits en a besoin.
- **`depends_on`** : vide par défaut. N'y mets une référence que si la story ne peut vraiment
  pas partir avant la fusion d'une autre, avec la raison : le slug d'une story du plan, ou une
  story déjà là (`S<n>`, sa clé, ou `SPEC-n/S<n>` pour une autre spec).
- **Complexité** : `trivial`, `standard` ou `complex`, jugée sur la nouveauté et le risque de la
  logique, pas sur le nombre de lignes. Elle fait les points de la story : 1, 3 ou 8.

### Les passes, avant de présenter

Ces six passes sont les tiennes. Les cinq listes de la relecture à charge, plus bas, sont la
consigne d'un sous-agent, pas des passes de plus pour toi.

1. **Autonomie et conflits.**
   - Chaque `depends_on` non vide est une odeur de découpage : tente un redécoupage qui la fait
     disparaître. Ne garde la dépendance que si elle est vraiment inévitable, avec sa
     justification en une ligne.
   - Calcule les recouvrements de fichiers : un fichier listé par deux stories ou plus est un
     conflit de carrefour. Tente un redécoupage pour la propriété exclusive ; sinon, écris-le
     comme conflit résiduel accepté.
2. **Espace numéroté.** Cette passe tourne même quand celle des recouvrements est propre.
   Rassemble les stories qui créent un fichier numéroté en séquence. Lis MAINTENANT le vrai
   dernier numéro à la source, attribue les suivants dans l'ordre du plan, et dis dans la
   présentation que l'attribution ne tient que jusqu'à ce que la branche principale bouge. Un
   rapport de recouvrements propre n'est PAS la preuve que cette passe a été faite : les deux
   posent des questions différentes.
3. **Couverture.**
   - Numérote les critères vivants de la spec et marque les stories qui revendiquent chacun,
     stories déjà là comprises.
   - Un critère qu'aucune story ne revendique est ORPHELIN. Un critère revendiqué seulement À
     DEUX l'est aussi (la story A tient son « étant donné », la story B son « alors ») : rien
     n'exerce l'ensemble.
   - Redécoupe pour que chaque critère ait un propriétaire. Accepte la dépendance que cela peut
     créer : une dépendance coûte un ordre, déclaré et tenu ; un critère orphelin est une
     fausseté silencieuse qui survit à un sprint tout vert.
   - Si un critère ne peut vraiment pas avoir de propriétaire, signale-le ET nomme ce qui le
     prouverait : le test d'intégration que personne n'a écrit, ou l'opération réelle que la
     spec existe pour permettre. Ne le renvoie jamais « à vérifier à la clôture » : c'est
     cette formule qui le rend invisible.
4. **Preuve.** Pour chaque story, liste ses critères et leur preuve. Une story qui porte un
   critère de la liste « sans preuve » de l'étape 1 est **refusée** : « {slug} refusée :
   criterion-n ne nomme pas de preuve ({raison}) ». Un plan qui compte une story refusée se
   présente, mais ne s'écrira pas.
5. **Règles du projet.** Quand la rubrique « Découpage » existe, vérifie chaque story contre
   chacune de ses règles. Corrige le plan là où il les enfreint, ou signale la règle qui
   contredit celles de ce skill.
6. **Checkpoints** (après la couverture, avant de présenter) : pose un checkpoint SEULEMENT là
   où quelque chose doit attendre la mise en production. Ils sont facultatifs : un plan sans
   checkpoint est valide, et c'est le cas courant. Le découpage ne groupe pas les stories : le
   lot n'existe plus.
   - Un checkpoint est un nœud du projet, à travers les specs, qui porte UNE cible de
     production. Il est atteint quand toutes les stories qu'il couvre (ses dépendances directes
     et tout ce qui les précède) sont finies, déployées sur leurs cibles, et leurs critères
     prouvés. Une story qui l'attend ne part qu'une fois la production atteinte ; une story qui
     dépend d'une story n'attend que sa fusion.
   - Poses-en un quand une story ne peut partir qu'avec ce qui précède EN PROD, pas seulement
     fusionné : le client desktop qui lit une procédure que le serveur doit déjà servir, une
     reprise de données qui suppose la migration appliquée, un retrait d'ancien code qui suppose
     le nouveau déployé. Jamais un jalon pour la forme, dont rien ne dépend.
   - Pour chacun : une `key` en kebab-case, **stockée et unique dans le projet** (vérifie par
     `checkpoint_list` qu'elle est libre) ; un `title` qui nomme ce qui est en production ; une
     `target`, l'une des cibles du projet ; `dependsOn`, ce qu'il attend : le slug d'une story
     du plan, la clé d'un checkpoint (du plan ou déjà là), ou une story déjà là (`S<n>`, sa
     clé, ou `SPEC-n/S<n>` pour une autre spec) ; `dependents`, les stories qui l'attendent :
     un slug du plan, ou une story déjà là, de même. Le slug et la clé d'un checkpoint sont
     deux choses : la clé d'un checkpoint reste choisie par toi.
   - **Garde de cible.** Une story ne s'attache directement à `dependsOn` que si ses `targets`
     incluent la `target` du checkpoint. Une story d'une autre cible, ou `sans déploiement`,
     entre par un prédécesseur. Sinon `story_plan` refuse le plan entier.
   - **Pas de cycle.** Les arêtes des checkpoints et les `depends_on` des stories forment un
     seul graphe : une arête qui le ferme refuse le plan entier, en nommant le chemin.

### Le corps de chaque story

Après les passes, **compose en mémoire le corps complet de chaque story du plan** sur la
structure de `./templates/story-template.md`. Remplis chaque section à partir de la spec et de la
définition de la story. Le corps cite une story du plan par son slug, jamais par un `S<n>`
deviné : le numéro n'existe qu'une fois le plan proposé. Une story déjà là s'y cite par son
libellé. La section « Preuve » porte une ligne par critère, avec la preuve recopiée
telle quelle de la fin du then (les mots qui suivent « Preuve : »). Les sections que la rubrique
« Découpage » du projet ajoute au corps s'y écrivent aussi, à la place qu'elle leur donne, sinon
après « Notes techniques ». Ce markdown est ce que relit le sous-agent de la relecture à charge,
puis ce qui part dans le champ `body` de `story_plan` à l'étape 3 : ne l'écris pas dans un
fichier.

### La relecture à charge

Elle ne tourne que si le plan ne compte **aucune story refusée** par la passe de la preuve : un
plan qui ne s'écrira pas ne se présente pas à l'approbation. Il se présente pour voir, sans
sous-agent ni note. Le seul changement qui lèverait un refus est d'écrire la preuve dans le
critère, puisque retirer le critère de la story ne la sauve pas : c'est une demande qui passe par
un critère, et elle arrête le découpage (voir « Présenter », plus bas). La relecture tournera au
découpage relancé, une fois les preuves écrites par `/specter:grilling` et approuvées. Si un
changement demandé après une telle présentation lève quand même le dernier refus sans passer par
un critère, la relecture tourne avant la représentation, qui est alors la première présentation
à l'approbation.

Elle part à un sous-agent `Agent` neuf, jamais un fork : il ne reçoit pas la conversation. Le
texte de son appel est **le bloc ci-dessous, recopié tel quel** : tout ce qui est entre ses deux
lignes de clôture, sans elles, où tu ne remplis que ses quatre champs. Rien ne s'y ajoute, ni
avant, ni après, ni entre : ni ton relevé, ni ton raisonnement, ni exemple, ni précision, ni
liste en plus. Ne reformule rien, même pour mieux dire. Le bloc passe dans le texte de l'appel,
jamais par un fichier : ce skill n'en écrit aucun.

Les quatre champs, et eux seuls :

- `{{référence de la spec}}` : le `ticketRef` de la spec (`SPEC-42`) ;
- `{{dépôts et branches}}` : chaque dépôt que la spec touche, un par ligne, avec la référence de
  sa branche principale à jour, par exemple `origin/main` après un `git fetch` ;
- `{{protocole du projet}}` : où le lire, en entier : le dépôt où tourne la session, la référence
  de sa branche principale à jour, le chemin de son `docs/workflow.md` et le nom de la section,
  `## Protocole de story` ; ou « absent » quand ce dépôt n'a pas cette section ;
- `{{plan et corps}}` : le plan au format de « Présenter », sans sa section « Autonomie,
  conflits, couverture et preuve », qui est ton relevé, ni sa section « Relecture à charge », qui
  n'existe pas encore ; puis le corps complet de chaque story, tel que tu l'as composé, sous son
  slug.

~~~~
Tu relis à charge le découpage d'une spec en stories, avant qu'il soit présenté pour être
approuvé. Tu ne reçois pas la conversation qui l'a produit : tu le confrontes à la spec et au
code, pas à ce que son auteur en pense.

Tu es en lecture seule : tu n'écris aucun fichier, tu ne modifies aucun dépôt, tu n'écris rien
dans Specter.

La spec : {{référence de la spec}}. Lis-la toi-même dans Specter : son problème, ses critères
vivants, ses contraintes, son périmètre et ses refus.

Les dépôts que la spec touche, chacun avec la référence de sa branche principale à jour. Tes
recherches se font sur ces branches :
{{dépôts et branches}}

Le protocole du projet, pour ce qu'il dit de la mise en production :
{{protocole du projet}}
S'il est absent, la liste 5 ne s'appuie que sur les cibles des stories.

Le plan et le corps de chaque story, tels qu'ils seront présentés :
{{plan et corps}}

Rends ces cinq listes, et rien d'autre : ni avis, ni verdict sur le plan.

1. Ce que le code contredit dans le plan ou les corps : fichiers absents ou oubliés d'après une
   recherche sur la branche principale, valeurs, numéros, chemins.
2. Ce qu'une story retire ou change, et ce que cela portait, sans qu'un critère le couvre.
3. Les contraintes et refus de la spec que rien ne garantit, faute d'un critère dont la preuve
   échouerait s'ils étaient violés.
4. Les couplages entre stories qui ne passent par aucun fichier partagé : un type, un contrat ou
   une donnée qu'une story change et qu'une autre consomme.
5. Ce qui casse pendant la mise en production : les versions qui coexistent, ce qui est déjà en
   service face à ce que la story livre, d'après les cibles des stories et ce que le protocole du
   projet en dit.

Chaque entrée dit ce qu'elle relève, et ce qui l'établit : le chemin et la ligne, ou la
commande. Une liste sans entrée se rend avec le mot « vide ».
~~~~

**Le tri.**

- Les listes brutes se déposent d'abord en note sur la spec, telles que le sous-agent les a
  rendues, sans rien y ajouter : `note_add`, `entityType` `spec`, `type` `observation`, `summary`
  « Relecture à charge du découpage : listes brutes du sous-agent, avant le tri », et les listes
  dans `details`.
- Ce qui ne demande pas de choix d'intention se corrige dans le plan ou les corps, et se liste en
  une ligne.
- Ce qui demande un choix d'intention devient une question posée avec la présentation, jamais une
  correction listée.
- Le reste se présente comme faiblesse restante. Les faiblesses restantes s'écrivent en risques
  de la spec à l'étape 3, après le plan, jamais avant.
- Le tri ne retire jamais d'un corps sa section « Preuve », ni les sections que la rubrique
  « Découpage » du projet y ajoute.
- Chaque entrée des listes brutes se retrouve dans au moins l'une des trois parties de la section
  « Relecture à charge » : aucune n'est écartée en silence. Toute correction appliquée se liste
  dans « trouvé et corrigé » ; une entrée dont la correction ne lève pas le défaut (une
  reformulation, par exemple) reste aussi une faiblesse.

**Une seule relecture par lancement du découpage, avant la première présentation à
l'approbation.** Une représentation après des changements demandés par l'utilisateur n'en relance
pas, ni un retour à l'étape 2 après un refus de `story_plan` : dans un lancement, le sous-agent
n'est appelé qu'une fois, et une seule note de listes brutes se dépose sur la spec. Le découpage
relancé après un arrêt devant un critère est un nouveau lancement : il a sa propre relecture et
dépose sa propre note. La note qui vaut pour un plan est la dernière déposée avant son
`story_plan`.

### Présenter

Présente le plan dans ce format exact :

```markdown
## Plan proposé

| Ordre | Slug | Titre | Couches | Part vers | Points | Critères | depends_on | Testable par |
|-------|------|-------|---------|-----------|--------|----------|------------|--------------|
| 1 | {slug} | {titre} | {couches} | {cibles, ou « sans déploiement »} | {1, 3 ou 8} | criterion-1, criterion-2 | — | {point d'entrée} |

Le serveur numérote à l'écriture : les stories prendront `S<n>` à la suite de la spec, dans
l'ordre de ce tableau. Le compte rendu les citera par les `S<n>` qu'il aura rendus.

### Checkpoints

| Clé | Titre | Cible | Attend (dependsOn) | Attendu par (dependents) |
|-----|-------|-------|--------------------|--------------------------|
| {clé-du-checkpoint} | {ce qui est en prod} | {cible} | {slug}, {SPEC-n/S<n>} | {slug} |

Ou, sans checkpoint : « aucun — rien n'attend la mise en production ✓ ».

### Les stories

**{slug} — {titre}**
Périmètre : {une phrase sur ce que la story livre de bout en bout}
Critères et preuves :
- criterion-1 — {preuve}
- criterion-2 — {preuve}
Fichiers : {les fichiers qu'elle crée ou modifie}

### Autonomie, conflits, couverture et preuve

- **Dépendances (odeurs de découpage) :** « {slug} dépend de {slug, S<n> ou SPEC-n/S<n>} —
  {raison en une ligne} », ou « aucune — toutes les stories sont autonomes ✓ »
- **Fichiers carrefours partagés :** « chemin — partagé par {slug}, {slug} (redécoupage proposé
  / conflit résiduel accepté) », ou « aucun — propriété exclusive ✓ »
- **Espace numéroté :** « {slug} → 0037_{nom}.sql (dernier en usage : 0036, lu dans {source}) »,
  plus « à revérifier avant chaque fusion : la branche principale bouge », ou « aucun — aucune
  story ne crée de fichier numéroté ✓ »
- **Critères sans propriétaire :** « criterion-n — {ce qui le prouverait vraiment} », ou
  « aucun — chaque critère a un propriétaire ✓ »
- **Critères sans preuve :** « criterion-n ({raison}) — porté par {slug}, refusée », ou
  « aucun — chaque critère nomme sa preuve ✓ »
- **Règles du projet :** « rubrique Découpage appliquée — {ce qu'elle a changé au plan} », plus
  chaque contradiction signalée, ou « aucune rubrique Découpage dans le protocole du projet »

### Relecture à charge

- **Trouvé et corrigé :** « {ce que le sous-agent a relevé} — {la correction, au plan ou au corps
  de {slug}} », une ligne chacun, ou « vide »
- **Questions d'intention :** « {la question} — {ce qui en dépend dans le plan} », ou « vide »
- **Faiblesses restantes :** « {la faiblesse} », une ligne chacune, ou « vide »

Ou, quand le plan compte une story refusée : « pas de relecture — ce plan ne s'écrira pas ».
```

S'il y a une story refusée, dis-le juste après le tableau : « Ce plan ne s'écrira pas tant que
{criterion-n, …} ne nomment pas leur preuve. »

Demande : « Valide ce plan, ou dis ce qu'il faut réordonner, fusionner, couper ou renommer, et
réponds aux questions d'intention. Réponds « ok » pour passer à l'écriture. Les faiblesses
restantes, s'il y en a, s'écriront en risques de la spec, après le plan. »

Sur des changements, réponses aux questions d'intention comprises : applique-les tous, au plan
et aux corps qu'ils touchent, représente le plan entier et ses résumés, et redemande. La
représentation garde la section « Relecture à charge » de la première présentation, sans nouvel
appel au sous-agent, et liste les changements faits depuis.

**Sauf une demande qui passe par un critère : elle arrête le découpage.** Le découpage n'écrit
aucun critère, pas même à la demande de l'utilisateur. Une demande qui passe par un critère, neuf,
modifié ou retiré (couvrir une faiblesse par un critère, réécrire un given, un then ou une
preuve), ne s'applique pas. N'appelle ni `criterion_add`, ni `criterion_update`, ni
`criterion_retire`, ni `story_plan`, ni aucun autre verbe qui écrit dans la spec : la note des
listes brutes, si la relecture a tourné, reste la seule écriture du découpage sur la spec. Dis :

> Cette demande passe par un critère : le découpage s'arrête ici, et rien n'est écrit dans la
> spec{, hors la note des listes brutes de la relecture à charge, déjà déposée}.
>
> À couvrir : {chaque faiblesse ou demande, une ligne, avec le critère visé ou « critère neuf »}.
>
> Les critères s'écrivent par `/specter:grilling`, en proposition qu'un humain approuve. Une fois
> la proposition approuvée, relance le découpage : il aura sa propre relecture à charge.

La partie entre accolades ne se dit que si la relecture à charge a tourné. Arrête-toi.

Sur le « ok », fige le plan approuvé. Garde pour chaque story : slug, titre, couches, critères et
leurs preuves, point d'entrée de test, fichiers, cibles ou `noDeploy`, `depends_on` et son corps,
tels que l'utilisateur les a approuvés, avec les changements qu'il a demandés. Garde chaque
checkpoint : clé, titre, cible, `dependsOn` et `dependents`. Garde les faiblesses restantes de
la relecture à charge : l'étape 3 les écrit en risques.

---

## Étape 3 — Écrire les stories dans Specter, le seul registre

**Cette étape ne s'exécute qu'après le « ok » explicite de l'utilisateur à l'étape 2.**

### La garde de la preuve, d'abord

Avant tout appel, relis les critères de chaque story approuvée face à la liste « sans preuve »
de l'étape 1. Si une story en porte un :

> Plan non écrit pour {spec_ref}. Story(s) refusée(s) :
>
> - {slug} — criterion-n ne nomme pas de preuve ({raison}).
>
> `story_plan` n'a pas été appelé : rien n'est écrit dans Specter, ni ailleurs{, hors la note
> des listes brutes de la relecture à charge, déposée sur la spec avant la présentation}.
>
> Pour débloquer : écrire la preuve à la fin du then de chaque critère nommé (« … Preuve :
> <test nommé> » ou « … Preuve : recette humaine ») par `/specter:grilling`, la faire approuver,
> puis relancer le découpage.

La partie entre accolades ne se dit que si la relecture à charge a tourné, c'est-à-dire si un
changement demandé après la présentation a rattaché un critère sans preuve.

Arrête-toi. N'écris jamais le reste du plan sans la story refusée, ni la story sans son
critère : le critère deviendrait orphelin. N'écris pas non plus le critère toi-même, car le
grilling est l'endroit où les critères s'écrivent.

### L'appel

Appelle `story_plan` **une seule fois pour cette spec**, avec :

- `specId` = {spec_ref} ;
- `stories` = une entrée par story approuvée de CETTE spec, **dans l'ordre du plan** ;
- `checkpoints` = une entrée `{ key, title, target, dependsOn?, dependents? }` par checkpoint
  approuvé, et rien quand le plan n'en pose pas : omets alors le champ.

N'envoie jamais `lots` ni `lot` : le serveur les accepte encore, mais les ignore.

L'appel est atomique : N stories, une transaction, une passe de résolution des dépendances.
Chaque story donne une entrée de `stories`, avec ces noms de champ exactement :

- `slug` (obligatoire) : le slug approuvé, unique dans le plan. **N'envoie jamais `key` ni
  `number`** : le serveur refuse l'un comme l'autre, sans rien écrire. Il préfixe le slug par
  `S<n>`, `n` à la suite de la spec, dans l'ordre du plan, et rend la clé `S<n>-<slug>` ;
- `title` (obligatoire) : le titre ;
- `body` : le **corps complet de la story**, composé à l'étape 2, relu par le sous-agent et figé
  avec le plan. C'est la livraison elle-même, et non une copie : celui qui livre la story lit ce
  corps dans Specter ;
- `description` : le résumé de la story en une ligne (facultatif) ;
- `files` : la liste de ses fichiers (chemins relatifs au dépôt) ;
- `dependsOn` : les références approuvées de `depends_on` : le slug d'une story du plan, ou une
  story déjà là, par `S<n>`, `n`, sa clé, ou `SPEC-n/S<n>` pour une autre spec. Un slug peut
  désigner une story **plus loin dans le même appel** : la passe de résolution unique, en fin
  d'appel, la résout, et l'ordre des stories dans l'appel ne change jamais le graphe. Le serveur
  stocke la clé complète de la cible. Une référence qui ne désigne rien refuse le plan entier ;
- `complexity` : exactement `trivial`, `standard` ou `complex` ;
- `targets` (tableau de noms de cibles) **ou** `noDeploy: true`, l'un ou l'autre, tel
  qu'approuvé à l'étape 2 ;
- `criteria` : les labels (`criterion-3`) des critères que la story porte, d'après le
  rattachement de l'étape 2. Ils s'écrivent comme liens story → critère ;
- `storyPath` : **omets-le**. Il ne désigne qu'un fichier local non commité, et un plan qui le
  porte a l'air adossé à un fichier alors que rien ne l'est ;
- `status` et `branch` : **refusés, par construction**. Chaque story planifiée naît `ready`, et
  un plan ne peut écrire ni un état de cycle de vie ni une branche. Un `status` est refusé en
  nommant `story_set_status`, son seul écrivain ;
- `priority` : **refusé**. Dans une spec, les stories suivent l'ordre du plan.

Chaque checkpoint donne une entrée de `checkpoints` :

- `key` (obligatoire) : stockée, unique dans le projet ;
- `title` (obligatoire) : ce qui est en production quand il est atteint ;
- `target` (obligatoire) : une des cibles de production du projet ;
- `dependsOn` : ce qu'il attend. Le slug d'une story du plan, la clé d'un checkpoint (du plan
  ou déjà là), ou une story déjà là (`S<n>`, sa clé, ou `SPEC-n/S<n>` pour une autre spec). Une
  story ne s'y attache directement que si ses `targets` incluent la `target`, sinon le plan
  entier est refusé ;
- `dependents` : les stories qui l'attendent : un slug du plan, ou une story déjà là, de même.

Par exemple, un serveur qui doit être en prod avant que le desktop ne le lise :

```json
{
  "specId": "SPEC-42",
  "stories": [
    { "slug": "servir-les-factures", "title": "Le serveur sert les factures",
      "targets": ["server"], "complexity": "standard", "criteria": ["criterion-1"],
      "files": ["…"], "body": "…" },
    { "slug": "afficher-les-factures", "title": "Le desktop affiche les factures",
      "targets": ["desktop"], "complexity": "standard", "criteria": ["criterion-2"],
      "files": ["…"], "body": "…" }
  ],
  "checkpoints": [
    { "key": "factures-servies-en-prod", "title": "Les factures sont servies en prod",
      "target": "server", "dependsOn": ["servir-les-factures"],
      "dependents": ["afficher-les-factures"] }
  ]
}
```

Sur une spec vierge, le serveur rend `S1-servir-les-factures` et `S2-afficher-les-factures`.
L'affichage ne dépend pas du service par `depends_on` : il attend le checkpoint, donc la prod,
et non la seule fusion du service.

### Ce que le serveur répond

**LE PLAN EST PROPOSÉ, PAS ÉCRIT.** Les stories, leurs critères et les checkpoints sont du
cadrage. `story_plan`, `story_create`, `story_update`, `story_set_status` avec `retired` et les
verbes `checkpoint_*` qui écrivent inscrivent leur écriture dans la proposition ouverte unique
de la spec et répondent `pending: true`, avec l'id, l'empreinte et le nombre d'opérations de la
proposition. Une telle story n'existe pas encore : `story_list` ne la montre pas, personne ne
peut la réclamer, et `checkpoint_get` ne lit aucun de ses checkpoints. Stories, checkpoints et
arêtes ne naissent ensemble que quand un humain approuve la proposition sur la page
d'approbation du serveur, qui montre chaque checkpoint avec ce qu'il attend et ce qui l'attend.
Les gardes sont rejouées à l'approbation : une clé de checkpoint prise entre-temps la refuse,
en nommant la clé. Une réponse `pending` est le succès attendu de l'appel : ne la présente
jamais comme des stories posées, planifiées ou prêtes.

**AUCUN VERBE NE REMPLACE UN JEU DE STORIES ; CHACUN A SON ÉCRITURE.** Une spec ne possède pas
ses stories : `spec_update` n'accepte pas `stories`, et la tentative est refusée. Quatre verbes,
pas de cinquième :

- `story_plan` crée les stories d'un plan, sur une spec vierge comme à la suite des stories déjà
  là. Il crée, il ne remplace jamais : « effacer le plan et en refaire un » est impossible par
  construction, pas par discipline. Il numérote à la suite, sans reprendre un numéro déjà
  servi ;
- `story_create` ajoute UNE story à un plan existant, sans toucher ses voisines. C'est aussi ce
  qu'est une découverte faite plus tard, pendant la livraison. Comme `story_plan`, il envoie un
  `slug`, jamais de clé ni de numéro, et ne prend pas de `status` ;
- `story_update` corrige une story en place ;
- `story_set_status` avec `cancelled` retire une story du flux sans l'effacer. Il est **refusé,
  avec le nom des dépendantes**, quand d'autres stories dépendent d'elle : décide d'abord de leur
  sort.

**`story_plan` PEUT REFUSER, ET REFUSE ALORS TOUT LE PLAN.** L'appel tient dans une transaction :
un refus n'écrit RIEN, pas même les stories qui passaient. La réponse nomme la story ou l'objet
en faute. Ce que le serveur refuse se lit dans sa réponse, et non dans ce skill : une story qui
annonce plus de fichiers que le plafond du projet ; une story sans critère vivant ; une story
sans cible ni `noDeploy`, ou avec les deux ; une clé ou un numéro envoyés ; un slug hors
norme ou répété dans le plan ; une référence de `dependsOn` qui ne désigne rien ; un critère
étranger à la spec ou retiré ; un checkpoint dont la cible n'est pas du projet ou dont la clé est
prise ; une story attachée directement à un checkpoint d'une autre cible ; une arête qui ferme un
cycle.

Si `story_plan` répond par une erreur :

> Stories NON écrites dans Specter pour {spec_ref} : {l'erreur reçue, mot pour mot}.
>
> L'écriture est transactionnelle : aucune partie de ce plan n'a atteint Specter, et les stories
> que la spec avait déjà sont intactes. Rien n'a été écrit ailleurs non plus : ce sprint n'est
> PAS planifié. Un refus couvre aussi la proposition : l'opération a été jouée contre la version
> approuvée plus chaque opération déjà en attente, et rien n'a été ajouté à la proposition.
> De ce découpage, seule la note des listes brutes de la relecture à charge est déjà sur la
> spec : elle a été déposée avant la présentation.

Puis, selon ce que nomme la réponse :

- **le plafond de fichiers** : la story nommée annonce plus de fichiers que le projet n'en
  admet. C'est une odeur de découpage, jamais quelque chose à forcer : retour à l'étape 2, on la
  coupe, puis `story_plan` à nouveau avec le plan entier ;
- **une story sans critère, ou sans cible ni `noDeploy`, ou avec les deux** : corrige son
  rattachement à l'étape 2 et rappelle avec le plan entier ;
- **un slug hors norme ou répété** : la réponse nomme la règle. Corrige le slug à l'étape 2 (le
  comportement, en mots ascii minuscules reliés par un tiret) et rappelle avec le plan entier ;
- **une référence de `dependsOn` qui ne désigne rien** : relis les slugs du plan et les stories
  déjà là, corrige la référence à l'étape 2, et rappelle avec le plan entier ;
- **un critère qui ne se résout pas dans la spec** : corrige le rattachement à l'étape 2 et
  rappelle avec le plan entier ;
- **une clé de checkpoint prise, ou une cible inconnue du projet** : relis `checkpoint_list` et
  les cibles du projet, donne une clé libre ou une cible du projet, et rappelle avec le plan
  entier ;
- **la garde de cible** (la réponse nomme l'arête, la story et les deux cibles) : attache le
  checkpoint à un prédécesseur de la bonne cible, ou change sa cible, avec l'accord de
  l'utilisateur, puis rappelle avec le plan entier ;
- **un cycle** (la réponse nomme le chemin) : retire l'arête qui le ferme, à l'étape 2 avec
  l'utilisateur, puis rappelle avec le plan entier ;
- **`checkpoints` inconnu du serveur** (« unknown property ») : le serveur déployé ne connaît
  pas encore les checkpoints du découpage. Ne les abandonne jamais en silence : dis-le, et
  laisse l'utilisateur choisir entre mettre le serveur à jour d'abord, et découper sans eux
  maintenant puis les poser par `checkpoint_create` et ses verbes d'arête.

Un retour à l'étape 2 représente le plan sans nouvelle relecture à charge : ses changements se
listent à la représentation, et l'utilisateur les valide par son « ok » avant le nouvel appel.

Arrête-toi. Ne rappelle jamais avec une partie du plan en espérant compléter (pour ajouter à un
plan, c'est `story_create`), n'envoie jamais de clé ni de numéro, et n'annonce
jamais le plan comme fait.

### Les faiblesses restantes, en risques

Une fois que `story_plan` a répondu `pending`, écris les faiblesses
restantes de la relecture à charge en risques de la spec, par un seul `spec_item_add` :
`collection` `risks`, une entrée par faiblesse dans `entries`, chacune avec sa `description`
telle que la présentation l'a dite, `status` `open` et `isBlocking` `false`. Elles entrent dans
la même proposition ouverte, juste après le plan, et rien d'autre ne s'y écrit entre les deux.
Après le plan, jamais avant : un refus de `story_plan` n'ajoute ainsi rien à la proposition.
Sans faiblesse restante, rien ne s'écrit ici.

### Rendre compte

Relis la spec par `spec_get` : le tableau final vient de son bloc `pending` et de la réponse de
`story_plan`, pas de ce qui a été préparé. Chaque story s'y cite par son libellé, le préfixe
`S<n>` de la clé que le serveur a attribuée (`S12-servir-les-factures` se cite `S12`), partout :
dans ses dépendances comme dans ce qu'un checkpoint attend et ce qui l'attend.

> Plan proposé, en attente d'approbation.
>
> | Story | Clé | Titre | Points | depends_on | Statut |
> |-------|-----|-------|--------|------------|--------|
> | {S<n>} | {S<n>-<slug>} | {titre} | {1, 3 ou 8} | {S<n>, SPEC-n/S<n>, ou —} | ready |
>
> | Checkpoint | Cible | Attend | Attendu par |
> |------------|-------|--------|-------------|
> | {clé} | {cible} | {S<n>, clé de checkpoint, SPEC-n/S<n>} | {S<n>, SPEC-n/S<n>} |
>
> {N} stories et {C} checkpoint(s) proposés sur la spec {spec_ref} : {M} autonomes,
> {E} dépendance(s).
> Chaque story porte sa section « Preuve ».
> Relecture à charge : listes brutes du sous-agent en note sur la spec ; faiblesses restantes
> écrites en risques dans la même proposition : {risk-n — description}, … — ou « aucune ».
> Proposition {empreinte}, {n} opération(s), en attente d'approbation. Rien de ce plan ne compte
> encore : aucune story n'existe, aucune ne se réclame, et `spec_get` ne montre le plan que dans
> son bloc `pending`.
>
> Un humain approuve la proposition sur la page d'approbation du serveur. Une fois approuvée, les
> stories naissent `ready`, se relisent par `story_list` (`specId` = {spec_ref}) et se réclament
> par `story_worklist` puis `story_claim`.
