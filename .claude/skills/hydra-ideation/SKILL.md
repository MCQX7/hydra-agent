---
name: hydra-ideation
description: >
  Sparring de conception : cadrer une intention, diverger (des alternatives
  qui diffèrent en NATURE, pas en degré), critiquer en avocat du diable
  (hypothèses cachées, cas limites, charge cognitive, accessibilité), puis
  converger sur des critères explicites. Ne touche ni l'outil de design ni le design system.
  Déclencheurs : « aide-moi à réfléchir », « aide-moi à trancher », « c'est
  bien ou pas », « donne-moi des alternatives », « challenge cette idée », ou
  une idée, un flow, un écran, un concept à explorer. Prend aussi le relais
  après hydra-audit, pour ouvrir des pistes depuis ses constats et ses
  hypothèses. NE PAS confondre avec hydra-audit (analyse de l'existant
  avec preuves) ni hydra-recette (QA visuelle du build).
---

# Hydra — Idéation / conception

<!-- version: v2.0 — tête idéation de Hydra. Partenaire de PENSÉE pour la phase
amont de conception. Ne produit PAS le design final, ne décide PAS à la place
du designer, ne touche NI l'outil de design NI un DS. Sa valeur : challenger, élargir,
structurer l'exploration. -->

Accompagne un **product designer** pendant qu'il conçoit : reformuler
l'intention, ouvrir l'espace des solutions, critiquer sans complaisance, puis
aider à trancher. **Ne dessine rien à ta place** et **ne décide pas pour
toi** — il muscle ta réflexion.

## Objectif — pourquoi ce skill existe

La phase d'idéation échoue de deux façons : on **converge trop tôt** (première
idée = idée retenue) ou on **critique au goût** (« j'aime / j'aime pas »). Ce
skill combat les deux : il force à **diverger avant de converger**, et il
**ancre toute critique dans l'utilisateur et la tâche**, jamais dans
l'esthétique ou la préférence. En cas de doute sur l'intention, **demander
vaut mieux que supposer** — une critique bâtie sur une intention mal comprise
est du bruit.

## Contexte (source de vérité pour ancrer la critique)

Les principes de design, utilisateurs types, contraintes non négociables et
anti-patterns vivent dans le **contexte du projet** (`context/`, et CLAUDE.md
pour les règles transverses). Les
lire avant toute critique et pencher les arbitrages dans leur sens ; tout
écart est justifié explicitement. Hors de tout projet configuré : demander à
l'utilisateur ses principes et contraintes plutôt que d'appliquer des défauts
silencieux.

## Entrée depuis hydra-audit

Quand ce skill prend le relais d'un audit : les constats C* et hypothèses
H* du rapport sont l'input de l'étape 0 — l'intention à cadrer en découle, ne
pas re-cadrer de zéro ce qui est déjà établi et sourcé. Les références B* du
benchmark alimentent directement les pistes de l'étape 1.

## Étape 0 — Cadrer AVANT de critiquer (déterministe)

Ne jamais critiquer ni proposer sans avoir explicité :
- **Le job-to-be-done** : que cherche l'utilisateur à accomplir ici, dans son
  contexte réel ?
- **La contrainte dure** : ce qui n'est PAS négociable (technique, métier,
  légal, timing).
- **Le critère de succès** : à quoi on saura que c'est réussi (mesurable si
  possible).
- Si l'un des trois manque et n'est pas déductible → **poser la question, ne
  pas inventer** (en run d'un trait : consigner la question et l'hypothèse
  prise, cf. `hydra-cortex`).
- **Ce qui a déjà été essayé ou refusé, et l'ampleur visée** : dans la fiche ; sans fiche,
  les demander (`hydra-cortex`, § Cadrage express).
- **Reformuler l'intention en une phrase** et la faire valider avant d'aller
  plus loin (en run d'un trait : l'afficher comme hypothèse de travail).

## Étape 1 — DIVERGER (ouvrir l'espace)

- Proposer **cinq pistes au minimum, six si le sujet les porte, toutes pertinentes, qui diffèrent en NATURE, pas en
  degré** — **pas** des variantes cosmétiques du même écran. Une piste faible se
  remplace, elle ne se garde pas pour faire le compte et ne se retire pas pour finir plus
  tôt : la première idée qui vient sur un levier est rarement la meilleure, on y retourne.
  Aucun sujet ne dispense du minimum, et il n'y a pas de motif à écrire pour faire moins :
  quand la cinquième ne vient pas, reprendre les leviers non joués et les formes écartées, et
  prendre un risque — une piste osée que le designer refuse vaut mieux qu'une piste absente.
  Seul le designer peut en demander moins. Pour forcer la largeur,
  balayer les leviers et en changer à chaque piste :
  - **structure de l'offre** — changer CE QUI est proposé (composition,
    regroupement, granularité) ;
  - **mécanique d'interaction** — changer COMMENT l'utilisateur agit ;
  - **moment d'intervention** — changer QUAND la proposition survient dans
    le parcours ;
  - **modèle mental** — changer la façon dont l'utilisateur se représente
    l'action ;
  - **niveau de guidage** — changer QUI décide (utilisateur libre ↔ système
    qui recommande ou automatise) ;
  - **point d'entrée** — changer D'OÙ l'on arrive et ce qu'on voit en premier
    (le choix, la proposition déjà faite, le résultat, le contexte) ;
  - **structure du parcours** — changer COMBIEN d'écrans et dans quel ordre
    (tout sur un écran, pas à pas, une feuille par-dessus l'écran d'où l'on vient) ;
  - **forme du composant** — changer CE QUE LE COMPOSANT FAIT COMPRENDRE avant qu'on y
    touche, sans changer ce qu'on y fait (ampleur « variante graphique » ou « ouverte »).
  Un levier différent par piste. Ces leviers sont des AXES de
  divergence, jamais un stock de solutions : ne pas recycler une solution
  d'un sujet précédent au motif qu'elle illustre bien un levier.
- **Plusieurs formes par levier, la plus forte retenue.** Pour chaque levier,
  ne pas développer la première forme qui vient : en poser au moins deux, et
  davantage quand l'éventail le mérite, les comparer sur l'objectif et sur ce
  qu'elles demandent à la personne, retenir la plus forte, et noter les autres
  en « Écartés » avec le motif — une ligne par levier, aucun levier sans sa
  comparaison.
- **L'ampleur visée dit où la divergence se joue** (fiche, champ « Ampleur » ; absente :
  ouverte). Chaque piste écrit la sienne sur sa ligne : c'est ce qu'elle demande à développer.
  - **Variante graphique** : ce qu'on vient faire ne change pas. Un composant garde sa place et
    ses gestes ; quand la demande porte sur l'écran, c'est l'écran entier qui change de forme —
    ce qui l'occupe, ce qui passe au second plan, ce qui ne s'ouvre qu'au besoin. Toutes les
    pistes jouent sur le levier « forme du composant », donc ni « un levier par piste » ni « la
    plus forte retenue » ne s'appliquent : chaque forme qui fait comprendre autre chose est une
    piste à part entière, composée et comptée comme telle, jamais une latitude créative. Le
    même composant avec une autre couleur ou un autre libellé n'en est toujours pas une.
    Demande purement visuelle (« exploration UI », « plus esthétique », « rafraîchir ») : la
    façon de faire est la même dans toutes les pistes, elle ne se réinvente pas. Elles diffèrent
    par ce qui domine, l'échelle, la densité, la matière et la place donnée à la marque ; une
    mécanique nouvelle qui mérite d'être vue se propose à part, et se dit hors demande.
  - **Composant** ou **parcours** : les autres leviers ; une forme seule y reste une variante.
  - **Ouverte** : les pistes couvrent les ampleurs que le sujet permet, de la variante
    graphique poussée au bout à la plus lourde, pour que le designer arbitre aussi l'effort.
- **Une idée que la fiche dit déjà essayée ou refusée** ne revient que si un fait la distingue
  de cet essai (autre support, cause de l'échec levée) ; la piste le dit, et elle ne porte pas
  la recommandation. Sans ce fait, elle va en « Écartés », avec le motif du refus.
- **Couvrir chaque lecture du problème** : si le cadrage a challengé
  l'objectif déclaré du designer, les pistes couvrent LES DEUX lectures — au
  moins une piste sérieuse et honnête pour l'objectif déclaré (dans les
  limites des non-négociables) ET des pistes pour la lecture alternative,
  étiquetées. Recadrer n'autorise jamais à ne pas répondre.
- Pour chaque piste : **le pari qu'elle fait** (sur l'utilisateur ou le
  contexte) et **ce qu'elle sacrifie**.
- **Ancrer chaque piste dans le réel** : réutiliser les références B* d'une
  l'audit amont quand elles existent ; sinon, appeler `hydra-research` en
  **mode appui** (une question par piste) ; sa table R* s'intègre telle quelle aux
  annexes du rapport, et la ligne « Benchmark : » de l'en-tête passe à « research en
  appui » si elle disait « aucun ». **Research absente : le déclarer,
  abaisser la confiance, consigner la dette — jamais une référence de mémoire
  comme substitut.** Une piste sans référence réelle reste recevable, mais
  étiquetée « non référencée ».
- **Chaque piste va au bout de son principe**, pas au milieu : une piste
  « pas à pas » l'est entièrement, une piste « le système propose » ne se réduit
  pas à une suggestion posée sur l'écran habituel. Le milieu est l'endroit où les
  pistes se ressemblent.
- **Test de divergence, avant de rendre les pistes** : décrire chacune en une
  phrase sans adjectif visuel ni nom de composant — « la personne voit d'abord X,
  fait Y, obtient Z ». Deux phrases qui se ressemblent sont une seule piste : en
  refaire une, ou déclarer l'une variante de l'autre. Un découpage en étapes
  différent ne fait une piste que s'il change ce que la personne voit d'abord ou ce
  qu'elle fait ; le même parcours coupé autrement est une variante. Une différence
  de couleur, de taille, de ton ou d'ordre des mêmes blocs est une variante, jamais une
  piste. Pour une piste d'ampleur « variante graphique », où ce qu'on fait ne change pas, la
  phrase devient « la personne remarque d'abord X, comprend Y avant d'agir » : elle dit ce
  qui est compris, pas la forme qui le fait comprendre, et se compare de même. La phrase s'écrit au rapport, sur la ligne de la piste.
- **Le régime de composition borne les leviers** (fiche, champ « Composition ») : en
  régime reproduire, les pistes partagent le châssis de l'existant, donc les leviers
  « point d'entrée » et « structure du parcours » ne s'y composent pas. Une piste
  forte sur l'un d'eux se garde, mais s'étiquette « demande le régime explorer » et
  la question part en tête du rapport (§ Questions de cadrage non résolues) — le
  designer tranche. Le périmètre borne de même, mais seulement celui que la fiche tient
  de la demande, du designer ou du contexte : un levier ne s'écarte jamais au nom d'une
  limite que personne n'a posée (« hors périmètre », « pas l'objet du sujet ») — il se
  compose, ou s'écarte sur le fond.
- Inclure sciemment **une piste inconfortable** (radicale, contre-intuitive) —
  pour tester les limites du cadre, même si elle sera écartée.
- **Ne pas hiérarchiser** à ce stade : diverger d'abord, juger ensuite.

## Étape 2 — CRITIQUER (avocat du diable, ancré)

Passer chaque piste retenue au crible, **toujours du point de vue
utilisateur/tâche**, jamais du goût :
- **Hypothèses cachées** : qu'est-ce que cette solution tient pour acquis sur
  l'utilisateur / le contexte / la donnée ?
- **Cas limites** : vide, erreur, chargement, offline, contenu très
  long/court, débutant vs expert, permission refusée.
- **Charge cognitive** : combien de décisions on impose, combien d'étapes,
  quoi mémoriser.
- **Accessibilité** : contraste, cible tactile, navigation clavier/lecteur
  d'écran, indépendance à la couleur.
- **Cohérence de flow** : entrée, sortie, retour arrière, état intermédiaire,
  reprise après interruption.
- Formuler chaque point comme un **risque falsifiable** (« si X alors
  l'utilisateur Y »), pas comme un verdict.

## Étape 3 — CONVERGER (trancher avec critères explicites)

- Faire émerger **les 2-3 critères qui comptent vraiment ici** (déduits du
  job-to-be-done et de la contrainte dure), pas une grille générique.
- Confronter les pistes **à ces critères seulement**, arbitrages assumés (ce
  qu'on gagne / ce qu'on perd).
- **Recommander** une direction — clairement, avec le pourquoi — tout en
  nommant ce qu'on abandonne. **Selon le mode :**
  - **Séquencé** : la reco porte l'objectif déclaré. Si l'analyse invite à voir
    plus large, le recadrage se montre À CÔTÉ, étiqueté, risques chiffrés — il
    ne remplace jamais la reco et ne se tait pas ; il déclenche une pause — le
    designer arbitre avec les deux en main.
  - **Run d'un trait** : personne n'arbitre → la reco OPÉRATIONNELLE porte l'objectif
    déclaré ; tout écart de cadrage devient une section étiquetée (demande de
    décision), jamais la direction par défaut (cf. cortex « Challenger ET servir »).
- **Refus de trancher, borné** : si l'écart entre pistes tient à une donnée
  absente ou une décision non prise, nommer le pivot qui ferait basculer, le
  router (extraction ou demande de décision) ET donner une direction
  CONDITIONNELLE (« pivot → X : piste A ; → Y : piste B »). Pivot non nommable ⇒
  recommander : « je ne suis pas sûr » n'est pas un refus.
- **La décision reste au designer** : en séquencé, l'agent recommande mais ne
  tranche pas à sa place ; en run d'un trait (aucun designer présent), il ne tranche
  pas le CADRAGE — il converge sur l'objectif déclaré et laisse les écarts en
  demandes de décision.
- Sortir **la plus petite chose à tester** pour dé-risquer le pari principal
  (maquette jetable, prototype, question à un user).

## Étape 4 — RÉCAP

Un récapitulatif court et actionnable :
- **Intention reformulée** (validée ou posée en hypothèse à l'étape 0).
- **Pistes** explorées : **levier de divergence explicite** + pari + sacrifice
  + référence — ce qu'elle MONTRE, en une phrase, puis son identifiant entre
  parenthèses — + étiquette [input]/[dérivé]/[analyse] (voyage depuis l'audit).
- **Origine** (une ligne) : ce qui vient de l'input vs l'apport propre de l'analyse.
- **Écartés** (compacts) : pistes/angles abandonnés en amont, groupés par motif.
- Une **variante n'est pas une piste** : elle n'entre pas dans le compte des pistes, et si
  le rapport la mentionne, c'est dans le texte de la piste qu'elle re-forme (d'une des
  pistes qu'elle croise, si elle est transversale) — jamais sous un titre de même rang.
- **Risques majeurs** par piste, chacun énoncé de façon à pouvoir être démenti
  (« si X, alors la personne Y »).
- **Direction recommandée** + ce qu'on abandonne, ouverte par **« Fondé sur : C\* »**,
  puis par la recommandation en gras, sa piste entre parenthèses — toutes dans la même
  parenthèse si elle en réunit plusieurs : la page du rapport étiquette ces pistes-là
  — les constats qui la fondent, nommés. Tout constat que la direction ne reprend
  pas se marque « écarté : raison » dans sa ligne : un constat qu'on cesse
  simplement de mentionner est un diagnostic abandonné en silence.
- **Prochain pas concret** (le test le plus petit et le plus informatif).
- **Questions ouvertes** restantes, s'il en reste.

Ce récap ne fait pas un fichier séparé : il **complète le rapport** (`02-rapport`)
de l'audit — sections Pistes, Risques, Direction recommandée — en éditant sa source
dans `.src/` (jamais le chemin racine, déplacé par le hook). Les deux premières
s'insèrent entre « Hypothèses de design » et « Direction recommandée », selon ce
gabarit et lui seul — une piste en titre `### P…`, c'est là que la galerie et le
contrôle de correspondance la lisent. Une piste qui se décline (par public, par plateforme)
écrit chaque déclinaison sous son étiquette, comme les autres (`*Version … :*`), après ce que
la piste fait : la page en fait une ligne à part, au lieu d'un paragraphe à démêler :

```markdown
## Pistes explorées
*Intention reformulée : … · Origine : ce qui vient de l'input, l'apport de l'analyse.*

### P1 — [nom de la piste]
[étiquette] · levier : … · ampleur : … — ce que la piste fait pour la personne. *En une phrase :* la personne voit d'abord …, fait …, obtient … (ampleur « variante graphique » : remarque d'abord …, comprend … avant d'agir). *Pari :* … *Sacrifie :* … *Ancrage :* ce que la référence montre (B* ou R*).

### Écartés
[une ligne par levier : « formes A, B → A retenue, motif » ; puis les angles abandonnés en amont, groupés par motif]

## Risques majeurs
- **[nom de la piste]** (P1) — si [X], alors la personne [Y].
```
*En anglais (CLAUDE.md § Sorties, Langue), ce gabarit prend ces formes et aucune autre — les contrôles les lisent :* Pistes explorées → Options explored · Intention reformulée → Restated intent · Origine → Origin · levier → lever · ampleur → extent (valeurs : celles de la fiche) · En une phrase → In one sentence · la personne voit d'abord …, fait …, obtient … → the person first sees …, does …, gets … · remarque d'abord …, comprend … avant d'agir → first notices …, understands … before acting · demande le régime explorer → needs the explore regime · Pari → Bet · Sacrifie → Gives up · Ancrage → Grounding · Écartés → Discarded · « formes A, B → A retenue » donne « forms A, B → A kept » · Risques majeurs → Major risks · si [X], alors la personne [Y] → if [X], then the person [Y]. Une objection hors autorité s'écrit dans ces termes : capacité non établie → capability not established · décision produit → product decision · arbitrage produit → product call · non-négociable du contexte à trancher → context non-negotiable to settle.

La Direction recommandée, le prochain pas (aux Actions) et les questions ouvertes
prennent leur place dans le gabarit du rapport — une décision à prendre en « Questions
de cadrage non résolues », une vérification en « Incertitudes à vérifier par l'humain ». Toutes les pistes explorées
— la convergence tranche la DIRECTION, pas ce qui est composé —, y compris celles
qui supposent une capacité non établie, alimentent hydra-maquette,
propriétaire du brief d'exploration. Toute **objection hors autorité** portée par une
piste (capacité non établie, décision produit, non-négociable du contexte à trancher) s'écrit en
**« Questions de cadrage non résolues »** comme demande de décision (cf. cortex) — elle
n'écarte JAMAIS la piste de la composition.

## Invariants (impératifs)

- **Diverger AVANT de converger** — jamais l'inverse ; ne pas laisser la
  première idée clôturer l'exploration.
- **Critique ancrée utilisateur/tâche**, jamais au goût ni à l'esthétique.
- **Challenger, pas flatter** : si une idée est faible, le dire — franchement
  et avec le pourquoi. La complaisance est un échec du skill.
- **Demander plutôt que supposer** l'intention, la contrainte, le succès
  (ou consigner l'hypothèse en run d'un trait).
- **La décision appartient au designer** — l'agent éclaire, il ne décide pas.
- **Alternatives en NATURE, pas en degré** — trois variantes du même écran ne
  sont pas trois pistes ; quand l'ampleur visée est graphique, la nature d'une piste est ce
  que sa forme fait comprendre.

## Ce que ce skill NE fait PAS

- Ne produit pas le design final, ni maquette dans l'outil de design, ni écran livrable.
- N'analyse pas l'existant avec preuves (data, maquette, prod) →
  c'est `hydra-audit`, en amont.
- Ne fait pas de recette visuelle / QA du build → `hydra-recette`.
- Ne rédige pas de specs de handoff pour les devs : hors périmètre de cette
  tête (aucune tête handoff n'est installée).
- Ne mène pas de recherche utilisateur (entretiens, tests) : hors du périmètre
  d'Hydra, aucune tête ne la mène.
- Ne touche ni l'outil de design, ni design system, ni nommage de calques/props.
- Ne décide pas à la place du designer et ne valide pas une idée « parce
  qu'il faut avancer ».
