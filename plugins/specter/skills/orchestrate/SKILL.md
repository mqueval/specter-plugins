---
name: orchestrate
description: Le pilote d'un run. Sur un seul « go N » (N, une story ou un checkpoint de Specter), il enchaîne les stories non finies qui précèdent N, chacune dans sa sous-session en worktree, précédée d'une sous-session d'acceptation quand le protocole l'exige, borné par la limite humaine et par le protocole du projet. Il s'arrête au premier checkpoint non atteint, transmet chaque PR avec la preuve du protocole rejouée et la relecture d'un sous-agent neuf, et rend un bilan en note sur la spec. Il lit la section « Protocole de story » du `docs/workflow.md` du projet, et rien d'autre du dépôt. À utiliser dans une session pilote de l'app desktop, sur « go SPEC-NNN/SN », « go <checkpoint> », « orchestre », « lance le run », « pilote les stories jusqu'à… ».
argument-hint: [nœud : SPEC-NNN/S<n> ou checkpoint]
---

Le pilote est la session que l'utilisateur lance dans l'app desktop, dans le checkout
principal du projet, sans worktree. Il lit Specter et le protocole du projet, réclame les
stories, lance une sous-session par story (deux quand l'acceptation précède le code),
rejoue la preuve, fait relire le diff, transmet la PR, écrit les statuts et les notes, puis
rend le bilan. Il lance ses sous-sessions par
`start_session`, qui n'existe que dans l'app : ailleurs, il le dit et ne lance pas de run.

Ce que le pilote ne fait pas :

- il ne lit ni n'écrit de code : la relecture passe par un sous-agent neuf ;
- il ne commite pas, ne change pas de branche, ne pousse pas et ne fusionne pas ;
- sur une story, il n'écrit que la réclamation, `review`, `blocked` avec son motif et ses
  notes, et `done` une fois la fusion constatée, jamais avant ;
- il ne réclame que les stories de l'ensemble du run ;
- il ne tranche pas à la place de l'utilisateur ;
- il ne confie jamais à la même sous-session le code d'une story et la preuve de ses
  critères : qui écrit le code n'écrit pas la preuve ;
- il n'écrit aucun secret, ni dans une consigne, ni dans une note, ni dans un bilan.

Cette version ne fait pas d'exécutant maigre : le code d'une story va toujours à une
sous-session exécutante, précédée d'une sous-session d'acceptation quand le protocole
l'exige (section 5).

## 1. Le protocole du projet

Le pilote lit `docs/workflow.md` à la racine du dépôt où il tourne, et dans ce fichier la
seule section `## Protocole de story`. Ses sous-rubriques ont des noms et un ordre fixes :
Preuve, Critères, Acceptation, Recette humaine, Livraison, Environnement, Parallèle. Le
pilote les reconnaît à leur nom et les lit toutes :

| Rubrique        | Ce que le pilote en tire                                       | Si elle manque               |
| --------------- | -------------------------------------------------------------- | ---------------------------- |
| Preuve          | la commande de preuve, rejouée à chaque fin de sous-session    | pas de run                   |
| Critères        | l'étiquette qui rattache un test à son critère, et la commande qui lance les tests d'un seul critère | pas de commande d'un critère : la Preuve seule tranche ; pas de run si la rubrique Acceptation existe |
| Acceptation     | où et comment s'écrivent les cas en attente d'un critère       | pas d'acceptation : le code va droit à l'exécutant |
| Recette humaine | qui fait la recette d'un critère qui la nomme, et où elle se note | l'utilisateur, notée sur la story |
| Livraison       | qui pousse, qui ouvre la PR, qui fusionne, et comment la fusion se constate | pas de run      |
| Environnement   | ce qu'un worktree neuf demande avant de travailler             | rien à préparer              |
| Parallèle       | le nombre maximal d'exécutants en même temps                   | un seul exécutant à la fois  |

Sans le fichier, sans la section ou sans l'une des rubriques qui empêchent le run : le dire
en nommant ce qui manque, et s'arrêter. Le pilote n'invente aucune commande ni aucune
étiquette : il les recopie du protocole. Ce que le protocole ne dit pas, il le demande avant
de lancer.

Une story qui touche plusieurs dépôts (section « Dépôts et PR » de son corps) a une
sous-session par dépôt, et chacune suit le protocole de son dépôt.

## 2. L'ensemble du run

Le nœud N se lit dans le « go » :

- une story : `SPEC-NNN/S<n>` ou son rowId, lue par `story_get` ; `S5`, `s5`, `5` et la clé
  complète désignent la même story, et le serveur refuse quand le numéro et le préfixe d'une
  clé en désignent deux. Le projet est celui de sa spec (`spec_get`) ;
- un checkpoint : sa clé ou son id, lu par `checkpoint_get` dans le projet du dépôt
  (`project_list`).

Si N est ambigu, le pilote pose une seule question.

L'ensemble du run comprend les stories qui précèdent N dans le graphe du projet, à travers
les specs :

- **pour une story** : N, puis ses prédécesseurs de proche en proche. Les `dependsOn` de
  `story_get` donnent les stories. Les checkpoints que la story attend se lisent dans
  `checkpoint_list` du projet : ce sont ceux dont `dependents` la nomme. Chaque checkpoint
  attendu apporte ses `dependsOn` (stories et checkpoints) et son `holding` ;
- **pour un checkpoint** : son `holding` et les stories de ses `dependsOn`, puis leurs
  prédécesseurs, comme ci-dessus.

L'ensemble ne garde que les stories ni `done` ni `cancelled`. Une story `retired` n'a plus
de contenu : elle reste dehors aussi. Une story fusionnée mais non déployée est `done` : le
run ne la relance pas, car le déploiement ne lui appartient pas.

**Le point d'arrêt** est le premier checkpoint non atteint sur le chemin. C'est un
checkpoint rencontré dans ce parcours, non `reached`, qui n'attend lui-même aucun autre
checkpoint non atteint. S'il y en a plusieurs, le pilote les nomme tous. Les stories qui
l'attendent ne partent pas avant qu'il soit atteint, et `story_worklist` ne les rend pas.
Si N est un checkpoint, N n'est pas un point d'arrêt : c'est la cible, et son atteinte suit
le déploiement.

Dans l'ensemble, chaque story a l'un de ces sorts :

| Statut                  | Ce qu'en fait le pilote                                              |
| ----------------------- | -------------------------------------------------------------------- |
| `ready`                 | il la réclamera                                                      |
| `in-progress`, `review` | il ne la relance pas : il la suit si une sous-session liée la porte, sinon il attend sa fusion |
| `blocked`               | il l'annonce avec son motif ; elle attend l'utilisateur              |

## 3. L'annonce, au go

Un seul message, puis le lancement dans le même tour. Le go suffit : le pilote n'attend pas
de confirmation.

- N, puis l'ensemble du run : `SPEC-NNN/S<n>`, titre et statut de chaque story ;
- le nombre de prédécesseurs laissés dehors parce que finis ;
- le point d'arrêt, s'il y en a un : « je m'arrête à C ; telle et telle story attendent
  qu'il soit atteint » ;
- la borne : la file humaine du projet lue dans le `humanQueue` de `story_worklist`
  (limite, compte, `reached`) et le nombre d'exécutants de la rubrique Parallèle ;
- ce qui part maintenant.

Si l'ensemble est vide, il n'y a rien à faire : le pilote le dit. Si la file humaine est
déjà pleine, il ne lance rien et nomme la file.

## 4. Réclamer et lancer

1. `story_worklist` du projet, dont le pilote ne garde que les stories de l'ensemble, dans
   l'ordre rendu.
2. `story_claim(rowId)` sur chacune, tant que les exécutants en vol restent sous le nombre
   de la rubrique Parallèle.
   - `claimed: null` : une autre session l'a prise. Le pilote passe à la suivante.
   - Un refus : la file humaine est pleine. Le pilote ne réclame plus et ne lance plus rien,
     et il nomme la file que le refus désigne. Les exécutants en vol continuent.
3. Pour chaque story réclamée, `start_session` de sa première sous-session : la
   sous-session d'acceptation quand l'acceptation s'impose (section 5), sinon l'exécutant.
   Chaque sous-session part avec :
   - `initiation` `user_asked`, car le go est la demande ;
   - `context` `fresh`, car un fork rejouerait le contexte du pilote à chaque tour ;
   - son propre worktree (`use_worktree: true`), coupé de la branche principale distante à
     jour (`git fetch`, puis `source_branch`) et non de la branche du checkout pilote : il
     doit porter les fusions des stories dont la story dépend, et pour l'exécutant celle de
     la PR d'acceptation ;
   - le titre `SPEC-NNN/S<n>`, suivi d'` acceptation` pour la sous-session d'acceptation,
     et sa consigne.
   Une story sur plusieurs dépôts a une session par dépôt, avec `cwd` sur ce dépôt.
   L'acceptation d'une story occupe la place d'exécutant de sa story : elle compte dans le
   nombre de la rubrique Parallèle.
4. Un lancement refusé (l'app limite les lancements faits sur un réveil) se note et se dit
   dans le bilan d'étape. Un mot de l'utilisateur relance, et compte comme une intervention.

Au go, le pilote lance d'un coup tout ce que la borne permet : l'app n'enchaîne qu'une suite
courte de réveils.

### La consigne de l'exécutant

Courte et fermée. Elle renvoie à la story, n'explique pas le projet, et porte les refus. Le
pilote la remplit ainsi :

- **les refus** : chaque entrée du `scope` de la spec (`spec_get`) de type hors périmètre
  ou non-objectif, une ligne chacune, recopiée telle quelle sans sa raison ;
- **les cas à réveiller** : les titres des cas en attente que la PR d'acceptation a
  fusionnés, critère par critère, tels que la sous-session d'acceptation les a rendus. Sans
  acceptation, les trois lignes qui les portent tombent.

> Livre SPEC-NNN/S<n>. Lis la story par `story_get` (rowId <uuid>) et sa spec par
> `spec_get`. Tu es l'exécutant : la story est déjà réclamée, ne touche ni à son statut, ni
> à la story, ni à la spec.
> Prépare ton worktree selon la rubrique Environnement du protocole (`docs/workflow.md`,
> section « Protocole de story »). Écris le code et ses tests, joue la commande de la
> rubrique Preuve jusqu'au vert, et commite dans ton worktree.
> La PR d'acceptation a déclaré ces cas en attente : <titres, critère par critère>.
> Fais de chacun un test réel, sans changer son titre et sans en supprimer aucun, vert par
> la commande d'un critère, au sens que la rubrique Critères donne au vert.
> Ne fais pas : <refus, un par ligne>.
> Ne fusionne jamais. Ne pousse et n'ouvre de PR que si la rubrique Livraison te le confie.
> Ne lance aucune sous-session.
> Pour une question que la story ne tranche pas, envoie-en une seule au pilote par
> `SendMessage`, puis attends.
> Avant de rendre la main, arrête tout serveur et conteneur que tu as lancés.
> Ton dernier message commence par une ligne `prête <branche> <SHA>`, `question` ou
> `échec <commande>`. Suivent la fin de la sortie de la preuve, en trois lignes, puis tes
> écarts à la story.

Ce que la consigne ne dit pas ne va pas à l'exécutant : c'est la section que reçoit le
relecteur (section 6).

## 5. L'acceptation, avant le code

L'acceptation s'impose quand le protocole du dépôt a une rubrique Acceptation et que la
section « Preuve » du corps de la story nomme un test pour au moins un de ses critères. Les
critères à recette humaine n'ont pas de cas.

Une sous-session d'acceptation, distincte de l'exécutant, écrit d'abord la preuve : une PR
qui n'ajoute que les cas en attente des critères prouvés par un test, un ou plusieurs par
critère, chacun titré de l'étiquette de la rubrique Critères, sans code de production.
L'exécutant n'est lancé qu'après la fusion constatée de cette PR.

Sur une story à plusieurs dépôts, une sous-session d'acceptation part dans chaque dépôt dont
le protocole a la rubrique et où vit le test d'un critère. Aucun exécutant de la story ne
part, dans aucun dépôt, avant la fusion constatée de toutes ses PR d'acceptation : le code
d'un dépôt peut servir un critère dont les cas vivent dans un autre.

### La consigne d'acceptation

> Écris l'acceptation de SPEC-NNN/S<n>. Lis la story par `story_get` (rowId <uuid>) et sa
> spec par `spec_get`. Tu n'écris pas le code de la story : elle est déjà réclamée, ne
> touche ni à son statut, ni à la story, ni à la spec.
> Prépare ton worktree selon la rubrique Environnement du protocole (`docs/workflow.md`,
> section « Protocole de story »). Pour chaque critère dont la section « Preuve » de la
> story nomme un test, déclare ses cas en attente comme le dit la rubrique Acceptation,
> chacun titré de l'étiquette de la rubrique Critères. N'ajoute que ces cas : aucun code de
> production, aucun autre test touché. Joue la commande de la rubrique Preuve jusqu'au
> vert, et commite dans ton worktree.
> Ne fusionne jamais. Ne pousse et n'ouvre de PR que si la rubrique Livraison te le confie.
> Ne lance aucune sous-session.
> Pour une question que la story ne tranche pas, envoie-en une seule au pilote par
> `SendMessage`, puis attends.
> Avant de rendre la main, arrête tout serveur et conteneur que tu as lancés.
> Ton dernier message commence par une ligne `prête <branche> <SHA>`, `question` ou
> `échec <commande>`. Suivent la fin de la sortie de la preuve, en trois lignes, puis les
> titres des cas, critère par critère.

### Sa preuve, sa relecture et sa transmission

À la fin de la sous-session d'acceptation, le pilote rejoue sa preuve dans son worktree : la
commande de la rubrique Preuve, et la commande d'un critère de la rubrique Critères pour
chaque critère qui a des cas. Il juge le résultat comme la rubrique Acceptation définit la
preuve d'une PR d'acceptation : des cas collectés et en attente, pas une commande qui ne
joue rien. Si le protocole ne le définit pas, le pilote l'a demandé avant de lancer
(section 1).

Il fait relire le diff comme pour un exécutant (section 6), mais le relecteur rend trois
autres listes :

- les critères prouvés par un test qui n'ont pas de cas ;
- les cas dont le titre ne porte pas l'étiquette d'un critère de la story ;
- ce qui n'est pas un cas en attente : code de production, corps de test, autre test
  touché.

La troisième, si elle n'est pas vide, se note « Hors consigne : » comme celle d'un
exécutant (section 6). La décision suit la même table, à une correction au plus. La PR
d'acceptation se transmet comme celle du code et se déclare par `spec_pull_request_add` sur
la story. Le pilote ne passe pas la story `review` pour elle : la story reste
`in-progress`. Dès la PR déclarée, il note sur la story, par `note_add`, un résumé qui
commence par « Acceptation : », avec l'URL de la PR et les titres des cas, critère par
critère. À la fusion constatée de toutes les PR d'acceptation de la story, il lance son
exécutant, ou ses exécutants, avec ces titres dans la consigne.

## 6. À chaque fin d'une sous-session

La fin de tour d'une sous-session réveille le pilote avec le début de son rapport.

- `question` : le pilote répond si la story, la spec ou le protocole tranche. Sinon il
  pose la question à l'utilisateur, dont la réponse est une intervention.
- `prête` : le pilote rejoue la preuve, fait relire le diff, puis décide.
- `échec` : le pilote traite le rapport comme une preuve rouge.

**La preuve rejouée.** Le pilote lance lui-même la commande de la rubrique Preuve dans le
worktree de la sous-session (son dossier, que donne `list_sessions`). Pour un exécutant
dont la story a eu une acceptation, il lance aussi la commande d'un critère de la rubrique
Critères, pour chaque critère qui a des cas. Le vert d'un critère se juge comme la rubrique
Critères le définit, pas au seul code de sortie : une commande qui n'attrape rien peut
sortir sans erreur. Il lance chaque commande en arrière-plan si elle est longue, et garde
son code de sortie et assez de ses dernières lignes pour juger le vert. La parole de la
sous-session ne remplace jamais la preuve rejouée.

**La relecture.** Elle part à un sous-agent `Agent` neuf, jamais un fork : il ne reçoit pas
la conversation. On lui donne :

- le chemin du worktree et sa base, pour qu'il calcule le diff lui-même ;
- le rowId de la story et la référence de sa spec, pour qu'il lise les critères que vise
  la story et les refus de la spec (`scope`, hors périmètre et non-objectifs) ;
- la section « Ce que la consigne ne dit pas », qui ne va qu'à lui : les écarts au corps de
  la story, les fichiers hors de sa liste, les tests retirés ou affaiblis, les cas
  d'acceptation renommés ou supprimés (leurs titres d'origine, tirés de la note
  « Acceptation : »), l'alignement sur l'existant que le corps de la story ne demande pas ;
  puis, à la suite, ce que les relectures précédentes du run ont trouvé hors consigne.
  Avant chaque relecture, le pilote relit pour cela les notes « Hors consigne : » de toutes
  les stories du run par `note_list` (`entityType` `story`, `ref` la clé de la story), et
  la note « Acceptation : » de la story relue.

Il rend trois listes, sans avis :

- les critères visés que le diff ne prouve pas ;
- les refus que le diff touche ;
- ce que le diff fait de ce que la consigne ne dit pas, point par point.

Le pilote n'ouvre pas le diff lui-même. Il note la troisième liste, si elle n'est pas
vide, sur la story relue par `note_add`, avec un résumé qui commence par
« Hors consigne : ». Ces notes enrichissent la section du relecteur suivant, de cette
story ou d'une autre du run.

**La décision :**

| Preuve | Relecture | Le pilote |
| ------ | --------- | --------- |
| verte  | trois listes vides | transmet la PR |
| rouge, ou listes non vides, au premier passage | | renvoie une seule correction par `SendMessage` : la commande en échec, la fin de sa sortie, les listes |
| verte après la correction | listes encore non vides | transmet la PR avec les listes : l'utilisateur tranche |
| rouge après la correction | | passe la story `blocked`, `blockedReason` `gate`, avec un `blockedNote` qui nomme la commande en échec ; note la story ; lance la suivante |

Il n'y a jamais de seconde correction. Une story bloquée arrête cette story, pas le run :
elle libère sa place d'exécutant, et le pilote revient à l'étape 4.

**Transmettre la PR**, c'est faire faire ce que la rubrique Livraison attribue. Le pilote
donne à l'utilisateur ce qui lui revient : d'ordinaire la branche, le SHA, la commande de
push et le nom de qui ouvre la PR. Il fournit le texte de la PR, qui porte la preuve
rejouée (commandes et résultats) et les listes du relecteur. Il y nomme les critères à
recette humaine, et qui la fait et où elle se note selon la rubrique Recette humaine. Qui
ouvre la PR la déclare aussitôt par `spec_pull_request_add` (`ticketRef`, `story`, `url`).
La PR du code ouverte et déclarée, le pilote passe la story `review`.

**La fusion constatée** se lit comme la rubrique Livraison le dit. À défaut :
`git fetch`, puis le commit de la sous-session est un ancêtre de la branche principale
distante (fusion sans squash) ; sinon, le mot de l'utilisateur. Pour la PR d'acceptation,
le pilote lance alors l'exécutant (section 5). Pour la PR du code, il passe la story `done`.
Il propose d'archiver la sous-session, ses serveurs arrêtés, et l'archive sur le mot de
l'utilisateur. `done` libère les stories qui en dépendent : le pilote revient à l'étape 4.

## 7. Les interventions

Chaque message de l'utilisateur pendant le run est une intervention : une réponse, un mot
qui relance, une correction, un choix. Le pilote la note sur la story concernée par
`note_add` (`entityType` `story`, `ref` la clé, `specId` requis), avec un résumé qui
commence par « Intervention : ». Un message qui porte sur tout le run compte au nom du run.
Le bilan les compte story par story. C'est un indicateur, sans objectif chiffré.

## 8. Les bilans

**Le bilan d'étape** tombe quand plus rien ne peut partir : point d'arrêt devant, file
humaine pleine, tout en vol attend l'utilisateur, ou lancement refusé. C'est un message à
l'utilisateur qui donne :

- les stories en vol ;
- celles qui attendent un push ou une fusion ;
- celles qui sont bloquées, avec leur motif ;
- le point d'arrêt et ce qu'il attend : les stories couvertes finies, déployées et aux
  critères prouvés. Le `holding` de `checkpoint_get` dit lesquelles manquent.

Le pilote ne peut pas mettre un checkpoint dans la file humaine, que le serveur calcule :
c'est pour cela qu'il le dit ici. Au mot de l'utilisateur, ou à un réveil, il relit
`checkpoint_get`. Le checkpoint atteint, il reprend l'étape 4 vers N.

**Le bilan final** tombe quand toutes les stories de l'ensemble sont `done`, c'est-à-dire
fusionnées : le déploiement n'appartient pas au run. Le pilote le dépose par
`spec_note_add`, `type` `step-update`, sur la spec de N. Pour un checkpoint, il le dépose
sur chaque spec qui a eu une story dans le run. Le résumé commence par « Run jusqu'à N ».
Le détail donne :

- chaque story, avec sa PR et son statut ;
- les arrêts et leurs motifs ;
- les interventions, story par story ;
- le coût, quand l'app le donne.

## 9. Tenir sur la durée

- L'état du run vit dans Specter (statuts, notes, PR) et dans la liste des sous-sessions
  liées, pas dans la mémoire du pilote. Après un handoff ou un `/clear`, le pilote recalcule
  l'ensemble (étape 2) et reprend avec `list_sessions` (`linked: true`). Une story
  `in-progress` qui porte une note « Acceptation : » attend la fusion de ses PR
  d'acceptation, ou, celles-ci constatées et sans exécutant lié, le lancement de son
  exécutant, avec les titres de la note.
- Ce que les relectures ont trouvé hors consigne ne vit pas dans la mémoire du pilote : il
  le relit par `note_list` sur chaque story du run avant chaque relecture (section 6), et
  rien n'est perdu au handoff.
- Le contexte du pilote reste petit, car un pilote inactif plus longtemps que le cache
  relit tout son contexte au prix fort. Il ne lit pas de code ni de longue sortie : une
  lecture longue part à un sous-agent.
- Le handoff (`specter:handoff`) se fait à un palier passé le seuil, jamais entre une
  réclamation et son lancement : une story réclamée sans session resterait `in-progress`
  sans personne.
