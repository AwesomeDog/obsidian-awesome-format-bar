# Awesome Format Bar —— une barre de mise en forme Markdown façon Word pour Obsidian

> Gras, italique, souligné, surlignage, police, titres, listes, tableaux, encadrés et emoji —— **un clic sur un bouton suffit, plus besoin de taper la syntaxe Markdown**.  
> **Pas d'IA. Pas de réseau. Pas de télémétrie. Pas de compte.**

[![Privacy](https://img.shields.io/badge/privacy-offline-1a7f37)](#compatibility)
[![Commit](https://img.shields.io/github/last-commit/AwesomeDog/obsidian-awesome-format-bar?label=commit&color=%2357606a)](https://github.com/AwesomeDog/obsidian-awesome-format-bar/commits/main)
[![Obsidian](https://img.shields.io/badge/Obsidian-1.15%2B-7C3AED)](https://obsidian.md)
[![GitHub release](https://img.shields.io/github/v/release/AwesomeDog/obsidian-awesome-format-bar?color=%236e7781)](https://github.com/AwesomeDog/obsidian-awesome-format-bar/releases/latest)
[![Downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%22awesome-format-bar%22%5D.downloads&label=downloads&color=%230e7490)](https://obsidian.md/plugins?id=awesome-format-bar)
[![Commands](https://img.shields.io/badge/commands-200+-0969da)](#full-command-reference)
[![i18n](https://img.shields.io/badge/languages-9-9a6700)]()
[![Stars](https://img.shields.io/github/stars/AwesomeDog/obsidian-awesome-format-bar?style=social)](https://github.com/AwesomeDog/obsidian-awesome-format-bar/stargazers)

[English](../../README.md) · **Français** (cette page) —— Cette page est une traduction du README anglais, **la version anglaise fait foi**.

🌍 L'interface est disponible en neuf langues : **English、简体中文、繁體中文、日本語、한국어、Deutsch、Français、Español、Русский**（elle suit automatiquement la langue d'Obsidian）.

**Awesome Format Bar** est un **plugin de barre de mise en forme（ruban）pour [Obsidian](https://obsidian.md)**. Il superpose à vos notes une **barre d'outils** familière, façon Word, pour que la mise en forme courante soit à un clic —— tandis que votre coffre reste 100 % texte brut.

Tout ce que la barre écrit est du **Markdown standard**, du **Markdown saveur Obsidian**, ou —— là où le Markdown n'a simplement pas de syntaxe（souligné, exposant, indice, alignement du texte, couleur du texte, police, taille de police）—— un peu de **HTML en ligne** qu'Obsidian affiche nativement.

*Vous cherchez un **plugin de barre d'outils pour Obsidian**, une **barre de format**, une **barre d'outils d'éditeur**, une **barre d'édition façon texte enrichi / WYSIWYG**, des **boutons de mise en forme Markdown**, un **sélecteur d'emoji**, un **éditeur de tableaux**, ou un **ruban façon Microsoft Word pour Obsidian** ? C'est ce plugin.*

<p align="center">
  <img src="../img/light.svg" alt="Awesome Format Bar for Obsidian —— barre de mise en forme Markdown façon Word, avec Gras, Italique, Souligné, Surligner, Couleur de police, Titres, Listes et Tableaux（thème clair）">
</p>

---

## Sommaire

- [Pourquoi une barre de mise en forme dans Obsidian](#pourquoi-une-barre-de-mise-en-forme-dans-obsidian)
- [En un coup d'œil](#en-un-coup-dœil)
- [Fonctionnalités](#fonctionnalités)
- [Liste complète des commandes](#liste-complète-des-commandes)
- [Installation](#installation)
- [Premiers pas](#premiers-pas)
- [Paramètres](#paramètres)
- [Compatibilité](#compatibilité)
- [Questions fréquentes](#questions-fréquentes)
- [Développement](#développement)
- [Publication](#publication)
- [Mots-clés](#mots-clés)

---

## Pourquoi une barre de mise en forme dans Obsidian

Obsidian est rapide **à condition** de déjà parler Markdown. Pour tous les autres —— étudiants, auteurs venus de Word ou Google Docs, équipes qui forment de nouveaux preneurs de notes —— la syntaxe est un mur.

- **Aucune syntaxe à mémoriser.** Sélectionnez du texte, cliquez sur **Gras**. C'est tout.
- **Les termes Word que vous connaissez déjà.** Onglets Accueil / Insertion / Affichage / Tableau, « Effacer la mise en forme », « Modifier la casse », « Volet de navigation ».
- **Découvrez ce qu'Obsidian sait faire.** Encadrés, références de bloc, incorporations, blocs de formule et étiquettes ont tous un bouton —— des fonctions que bien des utilisateurs ne trouvent jamais dans la syntaxe.
- **Faites ce que Markdown ne peut pas.** Souligné, exposant, indice, alignement des paragraphes, couleur du texte, police et taille de police, écrits en HTML en ligne propre — plus 16 couleurs de surlignage, dont six sont rendues nativement par Obsidian, sans aucun HTML.
- **Du texte brut pour toujours.** Pas de format propriétaire, pas de base de données, pas d'enfermement —— vos notes restent de simples fichiers `.md`.
- **Hors ligne et privé.** Aucun appel réseau, aucun compte, aucune télémétrie. La bibliothèque d'environ 2 140 emoji est livrée dans le plugin.
- **Votre propre lanceur, si vous en voulez un.** L'onglet **Épinglé** accueille n'importe quelle commande de votre choix —— du cœur d'Obsidian, de ce plugin ou d'un autre —— pour que la barre se plie à vous au lieu de devenir un projet de configuration.
- **Aussi pensé pour le clavier.** Désactivez les quatre positions de la barre et l'interface disparaît complètement —— les 194 commandes enregistrées dans la palette restent disponibles et peuvent être associées à vos propres raccourcis. Et quand la barre **est affichée**, passer la souris sur un bouton affiche dans son infobulle le raccourci actuellement associé à cette commande —— le vôtre ou celui d'Obsidian. Modifiez-le dans **Paramètres → Raccourcis** et l'infobulle suit immédiatement, sans redémarrage.

---

## En un coup d'œil

|                        |                                                                          |
| ---------------------- | ------------------------------------------------------------------------ |
| **Positions**          | Ruban en haut de toute la fenêtre sur ordinateur, barre flottante au-dessus de la sélection, barre en bas, menu de l'éditeur (clic droit) —— quatre interrupteurs indépendants, à combiner librement |
| **Commandes**          | **211** intégrées, dont **194** dans la palette de commandes pour des raccourcis personnalisés |
| **Onglets**            | Accueil · Insertion · Affichage · Tableau · Coffre · Utilitaires · **Épinglé**      |
| **Encadrés**           | Les 12 types d'encadrés Obsidian dans une seule liste déroulante            |
| **Graphiques**         | 32 types de diagrammes Mermaid — diagramme de flux, diagramme de séquence, diagramme de classes, diagramme d'états, diagramme entité-relation, diagramme de Gantt, graphique circulaire, carte mentale, chronologie, graphique Git, tableau Kanban, diagramme d'architecture, diagramme C4, diagramme de Sankey et plus — insérés comme un bloc de code directement modifiable |
| **Emoji et symboles**  | Environ 2 140 emoji, kaomoji et symboles, entièrement hors ligne            |
| **Édition de tableau** | Insérer / supprimer / déplacer lignes et colonnes, aligner, trier, supprimer les lignes en double, transposer, remettre en forme, convertir en texte, **coller en tant que tableau** (directement depuis Excel, Numbers ou Sheets), copier en TSV / CSV / JSON |
| **Édition d’image**    | aligner, taille (une seule image ou **toutes les images de la note d'un coup**), texte alternatif, légende, réinitialiser l’image, convertir `![[…]] ⇄ ![](…)` |
| **Lecture et concentration** | Aperçu en direct ⇄ Source, mode focus, mode zen, mode machine à écrire, afficher les espaces, numéros de ligne, zoom, fractionner, tout réduire / développer |
| **Outils de lignes et de texte** | Fusionner / Diviser / Inverser les lignes, Dupliquer, Trier la liste, Trier les titres, Ponctuation intelligente, Espacement CJK, et **Nettoyer** (espaces de fin, lignes vides, URL nues, caractères invisibles, emphases et puces) |
| **En plus**            | Table des matières, Reproduire la mise en forme, Lettrine, Note de bas de page, Référence de bloc, Bloc de formule, Date et heure, Insérer la date, Insérer l'heure |
| **Boutons personnalisés** | Onglet **Épinglé** —— épinglez *n'importe quelle* commande（du cœur, de ce plugin ou d'un autre）avec vos propres icônes et vos propres groupes |
| **Configuration**      | Aucune. Suit le thème, prêt à l'emploi                                      |

---

## Fonctionnalités

### 🧭 Quatre positions de barre, à combiner librement

- **Ruban（Haut）** —— sur ordinateur, la barre complète à onglets déployée en haut de la fenêtre et partagée par tous les volets ; sur mobile, épinglée au-dessus de l'éditeur. *Activée par défaut.*
- **Flottante** —— une barre compacte qui suit votre sélection, comme la barre de sélection de Word ou Google Docs. **La barre flottante ne recouvre jamais ce que vous êtes en train de modifier.**
- **Bas** —— une barre compacte épinglée en bas de l'éditeur.
- **Menu de l'éditeur** —— toute la table de commandes dans un sous-menu du menu contextuel de la note.

Chacune des quatre s'active indépendamment ; Bureau et Mobile ont chacun leur jeu d'interrupteurs.

### 🅰️ 211 commandes de mise en forme dans une disposition familière

Gras, Italique, Souligné, Barré, Code en ligne, Formule en ligne, Surligner（avec couleur）, Couleur de police, **Police**, **Taille de police**, Effacer la mise en forme, Modifier la casse, Titre 1 à 6, listes à puces / numérotées / de tâches, Citation, retraits, Ligne horizontale, Annuler / Rétablir, Rechercher et remplacer, alignement des paragraphes —— regroupés exactement là où un utilisateur de Word les attend.

Les images ont leur propre groupe sur **Insertion · Illustrations** : **Taille de l’image ▼** définit une largeur de 100 à 600 px —— ou rétablit la taille propre du fichier ——, **Toutes les images ▼** applique la même largeur à toutes les images de la note d’un coup, **Texte alternatif** écrit le texte alternatif et le sélectionne, et **Légende** écrit une ligne de légende sous l'image et la sélectionne, prête à accueillir votre texte. **Réinitialiser l’image** retire la largeur et le texte alternatif, et **Convertir la syntaxe** fait passer l’image de `![[a.png]]` à `![](a.png)` et inversement. **Graphique ▼** écrit un diagramme Mermaid, une entrée par type de diagramme : Obsidian affiche les trente-deux et n’offre aucune commande pour en commencer un.

### 💬 Sélecteur d'encadrés —— les 12 types d'encadrés Obsidian

Un seul bouton **Encadré** ouvre une liste déroulante avec `note`、`abstract`、`info`、`tip`、`success`、`question`、`warning`、`failure`、`danger`、`bug`、`example` et `quote`. Fini les recherches sur la syntaxe `> [!tip]`.

### 😀 Sélecteur d'emoji, de kaomoji et de symboles hors ligne（environ 2 140 entrées）

Un panneau **Emoji et symboles** recherchable, avec trois sources —— emoji, kaomoji et symboles typographiques —— fournies avec le plugin. L'insertion se fait au curseur ou sur la sélection en une seule étape d'annulation, chaque source conserve son propre groupe « fréquemment utilisés », et le panneau reste ouvert pour insérer plusieurs caractères à la suite.

### 📊 Éditeur de tableaux Markdown

Insérer et supprimer des lignes ou des colonnes, déplacer lignes et colonnes, aligner les colonnes à gauche / au centre / à droite, trier les lignes de A à Z ou de Z à A, supprimer les lignes en double, transposer les tableaux, remettre en forme（pretty-print）le tableau courant ou tous les tableaux de la note, et reconvertir un tableau en texte délimité —— plus **Coller en tant que tableau**, qui transforme un texte du presse-papiers séparé par des tabulations ou des virgules（tout droit sorti d'Excel, Numbers ou Google Sheets）en un tableau Markdown aligné, et **Copier comme ▼** pour le retour — en TSV, CSV, JSON ou Markdown.

Placez le curseur dans un tableau et le ruban bascule de lui-même sur l'onglet **Tableau** ; choisissez un autre onglet et il reste là où vous l'avez mis. En **mode source**, la touche Entrée passe à la ligne située en dessous（en en ajoutant une à la fin）et Tab / Shift+Tab parcourent les cellules, en ajoutant une colonne au-delà du bord droit.

### 📌 Épinglez n'importe quelle commande —— y compris celles d'autres plugins

**Épinglé est la seule partie de la barre que vous organisez vous-même.** Il transforme la barre en votre propre lanceur : choisissez n'importe quelle commande de la palette（cœur d'Obsidian, autre plugin communautaire, ou ce plugin）, choisissez une icône, attribuez-lui un groupe, puis glissez pour réorganiser. Si le plugin d'origine est désactivé, le bouton se contente de griser —— votre épingle est conservée.

Les six onglets intégrés couvrent ce dont la plupart des gens se servent souvent. Il y a toujours une ou deux commandes dont *vous* ne pouvez pas vous passer, et elles se trouvent généralement en dehors de cet ensemble —— alors, plutôt que de vous faire reconstruire six onglets pour les atteindre, la barre vous en offre un septième, entièrement vôtre, qu'aucune mise à jour n'écrase jamais.

### 👁️ Outils de lecture, de concentration et de plan

**Aperçu en direct/Source**（bascule le volet entre le rendu et le Markdown brut）、**Afficher les espaces**（des points pour les espaces、 des flèches pour les tabulations, des marqueurs orange pour les espaces insécables / idéographiques / demi-cadratin et cadratin, et un marqueur remplaçant les caractères de largeur nulle et de contrôle, autrement invisibles : ZWSP (espace sans chasse), trait d'union conditionnel, liant de mot, BOM）、**Afficher les numéros de ligne**、**Largeur de ligne lisible**、**Volet de navigation**（le plan d'Obsidian）、**Zoom avant / arrière**、**Fractionner vers la droite / vers le bas**、**Réduire / Développer（tout）**、**Mode focus**（replier les deux barres latérales）, **Mode zen**（plein écran véritable）et **Mode machine à écrire**（la ligne du curseur reste au milieu, mise en évidence, le reste estompé）.

### 📑 Une table des matières en un clic

**Table des matières** écrit le plan de votre note après le paragraphe où se trouve le curseur : un titre `**Table des matières**` en gras, puis un lien `- [[#Titre|Titre]]` imbriqué par titre. Les titres situés dans un bloc de code ou cités dans un encadré sont ignorés. C'est un instantané, pas un champ dynamique —— relancez la commande après modification et supprimez l'ancienne.

### 🧹 Utilitaires de lignes et de listes

**Fusionner les lignes**、**Diviser les lignes**（au signe de ponctuation le plus fréquent dans la sélection）、**Inverser les lignes** —— aucun des trois ne franchit une ligne vide ou un bloc de code —— et **Dupliquer**（une copie de la ligne du curseur en dessous, ou de la sélection juste après —— le *Duplicate Selection* de VS Code）. Plus **Trier la liste**（niveau par niveau, enfants et corps conservés, éléments numérotés renumérotés）et **Trier les titres**（réordonne le plan et emporte le corps de chaque section avec lui）。

**Nettoyer** rassemble dans un même menu les petits rangements que l'on fait sinon à la main : **Supprimer les espaces de fin**、**Réduire les lignes vides**、**Convertir les URL nues**、**Normaliser les emphases et le gras**, **Normaliser le style des puces** et **Supprimer les caractères invisibles**.

### 🎨 Zéro configuration, sensible au thème

La disposition intégrée est fixe et hérite de votre thème Obsidian actif, en mode clair comme en mode sombre : elle paraît donc native dès l'installation et le reste. La seule chose que vous organisez, c'est votre onglet **Épinglé**.

C'est un compromis délibéré, pas une fonction manquante. Une barre qui vous laisse reconstruire chaque bouton doit aussi embarquer un éditeur glisser-déposer, un navigateur d'icônes, un format d'import/export et une page de paramètres pour loger tout cela —— et c'est précisément cette mécanique qui fait naître les bugs des barres d'outils : des boutons qui refusent de se réorganiser, des dispositions réinitialisées par une mise à jour, des panneaux de paramètres qui se figent. Une disposition fixe n'a rien de tout cela. Vous obtenez une barre qui fonctionne tout de suite et continue de fonctionner, et la porte de sortie pour les commandes qui vous appartiennent vraiment, c'est **Épinglé**.

---

## Liste complète des commandes

194 des 211 commandes sont enregistrées dans la **palette de commandes**, vous pouvez donc leur attribuer vos propres raccourcis clavier.（Les conteneurs déroulants et le panneau Emoji et symboles n'existent que dans la barre d'outils.）

### Accueil

- **Presse-papiers** —— Coller, Couper, Copier, Reproduire la mise en forme, Coller en texte brut, Coller l’URI comme lien
- **Police** —— Police, Taille de police, Modifier la casse, Effacer la mise en forme, Formule en ligne, Gras, Italique, Souligné, Barré, Indice, Exposant, Code en ligne, Surligner, Couleur de surlignage, Couleur de police
- **Paragraphe** —— Liste à puces, Liste numérotée, **Numéroter les titres ▼** (1. 1.1. 1.1.1., 1) a) i), I. A. 1., Sans numérotation), Diminuer / Augmenter le retrait, Renuméroter la liste, Trier les paragraphes, Aligner à gauche / Centrer / Aligner à droite / Justifier, Citation, Liste de tâches, Ligne horizontale, Monter / Descendre l’élément de liste, Monter / Descendre la section, Monter / Descendre d'une ligne
- **Styles** —— Titre 1 à 6, Supprimer le titre
- **Édition** —— Annuler, Rétablir, Rechercher et remplacer, **Sélectionner ▼** (Tout sélectionner, Sélectionner le texte avec une mise en forme similaire, Sélectionner la section)

### Insertion

- **Tableaux** —— Tableau, Convertir le texte en tableau, Coller en tant que tableau
- **Illustrations** —— Joindre un fichier, Taille de l’image ▼（100 px, 200 px, 300 px, 400 px, 600 px, Taille d’origine）, Toutes les images ▼（Toutes les images 100 px, Toutes les images 200 px, Toutes les images 300 px, Toutes les images 400 px, Toutes les images 600 px, Toutes les images Taille d’origine）, Texte alternatif, Légende, Réinitialiser l’image, Convertir la syntaxe, Graphique ▼ （Diagramme de flux, Diagramme de séquence, Diagramme de classes, Diagramme d'états, Diagramme entité-relation, Parcours utilisateur, Diagramme de Gantt, Graphique circulaire, Graphique en quadrants, Diagramme des exigences, Graphique Git, Carte mentale, Chronologie, Diagramme de Sankey, Graphique XY, Diagramme en blocs, Diagramme d'architecture, Diagramme de paquets, Tableau Kanban, Graphique en radar, Treemap, Diagramme C4, Diagramme d'Ishikawa, Diagramme de Venn, Diagramme de couloirs, Flux d'agents, Diagramme de cas d'utilisation, Arborescence, Diagramme de chemin de fer, Cadre Cynefin, Carte de Wardley, Modélisation d'événements）
- **Média** —— Enregistrer un audio
- **Liens** —— Lien interne, Lien externe, Incorporer, Étiquette, Référence de bloc
- **Commentaires** —— Commentaire
- **Texte** —— Encadré ▼（Note, Résumé, Info, Astuce, Succès, Question, Avertissement, Échec, Danger, Bogue, Exemple, Citation）, Replier l'encadré, Bloc de code, Date et heure, Insérer la date, Insérer l'heure, Lettrine
- **Symboles** —— Bloc de formule, Emoji et symboles
- **Référence** —— Table des matières, Note de bas de page

### Affichage

- **Vues** —— Aperçu en direct/Source（bascule le volet entre l'aperçu en direct et le Markdown brut）
- **Immersion** —— Mode focus, Mode zen, Mode machine à écrire
- **Afficher** —— Afficher les espaces, Afficher les numéros de ligne, Largeur de ligne lisible, Volet de navigation（le plan d'Obsidian）
- **Zoom** —— Zoom avant, Zoom arrière, 100 %
- **Fenêtre** —— Fractionner vers la droite, Fractionner vers le bas
- **Plan** —— Réduire, Développer, Tout réduire, Tout développer

### Tableau

Disponible dès que le curseur se trouve dans un tableau :

- **Tableau** —— Tableau, Supprimer le tableau
- **Lignes** —— Insérer des lignes au-dessus / en dessous, Supprimer les lignes, Déplacer la ligne vers le haut / vers le bas, Dupliquer les lignes
- **Colonnes** —— Insérer des colonnes à gauche / à droite, Supprimer les colonnes, Déplacer la colonne vers la gauche / vers la droite, Dupliquer les colonnes
- **Format** —— Mettre en forme les tableaux ▼（Mettre en forme ce tableau, Mettre en forme tous les tableaux）
- **Alignement** —— Aligner la colonne à gauche / Centrer la colonne / Aligner la colonne à droite
- **Données** —— Trier les lignes ▼（Trier de A à Z, Trier de Z à A）, Supprimer les lignes en double, Transposer le tableau, Convertir le tableau en texte, Copier comme ▼ (TSV, CSV, JSON, Markdown)

### Coffre

- **Liens Wiki** —— Lien interne, Incorporer, Référence de bloc
- **Vues liées** —— Rétroliens, Liens sortants, Vue graphique, Graphe local, Note aléatoire

### Utilitaires

- **Lignes** —— Fusionner les lignes, Diviser les lignes, Inverser les lignes, Dupliquer. Fusionner les lignes rassemble une série de lignes en une seule ; Diviser les lignes les coupe au signe de ponctuation le plus fréquent dans la sélection ; Inverser les lignes inverse l'ordre de chaque série ; Dupliquer copie la ligne du curseur en dessous, ou la sélection juste après. Aucun des quatre ne franchit une ligne vide ou un bloc de code.
- **Trier** —— Trier la liste, Trier les titres. Trier la liste trie une liste niveau par niveau —— chaque élément conserve son propre corps et ses propres enfants, et les éléments numérotés ressortent renumérotés. Trier les titres réordonne chaque niveau du plan de la note et emporte le corps de chaque section avec lui.
- **Normaliser** —— Ponctuation intelligente, Espacement CJK, Nettoyer ▼（Supprimer les espaces de fin, Réduire les lignes vides, Convertir les URL nues, Normaliser les emphases et le gras, Normaliser le style des puces, Supprimer les caractères invisibles）.

### Épinglé

Vos propres commandes, avec vos propres icônes. Voir [Premiers pas](#premiers-pas).

### Panneau Emoji et symboles

| Source  | Entrées（environ） | Exemples de groupes                                    |
| ------- | ----------------- | ------------------------------------------------------ |
| Emoji   | ~1 870            | Smileys & People, Animals & Nature, Food & Drink, Objects, Flags |
| Kaomoji | ~70               | Emotion, Animal, Behavior, People, Holiday             |
| Symboles | ~200             | Arrows, Math, Typographic, Currency, Enclosed, Dingbats |

Toutes les données sont fournies avec le plugin : le sélecteur fonctionne donc entièrement hors ligne.

---

## Installation

**Depuis les plugins communautaires（recommandé）**  
Paramètres → **Plugins communautaires** → **Parcourir** → recherchez **« Awesome Format Bar »** → **Installer** → **Activer**.

---

## Premiers pas

1. Ouvrez **Paramètres → Awesome Format Bar** et activez les quatre positions souhaitées : **Haut**、**Flottante**、**Bas** et **Menu de l'éditeur**. Bureau et Mobile ont chacun leur jeu d'interrupteurs.
2. Le **ruban（Haut）** prend place dans la barre de titre sur ordinateur et comporte sept onglets ; le dernier, **Épinglé**, contient les commandes que vous épinglez vous-même. Tant qu'il est vide, il affiche une invite à ajouter une commande ; utilisez le bouton d'édition pour gérer les commandes et les groupes. Les groupes mêlent de grands boutons et des piles de trois petits boutons ; quand la fenêtre se rétrécit, ils se réduisent par étapes, les groupes les plus larges d'abord : de grand à petit, puis icône seule, puis un menu déroulant par groupe, puis **Plus de commandes**. Les icônes prennent leur teinte dans la palette du thème.
3. Les **barres compactes**（Flottante / Bas）n'emportent qu'un sous-ensemble fixe de commandes ; les boutons qui ne tiennent pas dans la largeur disponible se replient dans le menu de débordement `⋯`, qui liste aussi toutes les autres commandes regroupées par onglet, ainsi que vos commandes épinglées.
4. Ouvrez le bouton d'édition de l'onglet **Épinglé** pour ajouter des commandes, choisir des icônes, créer un nouveau groupe ou renommer un groupe, glisser pour réorganiser, déplacer une commande vers un autre groupe, ou les supprimer. Les paramètres conservent une entrée de repli —— « Gérer les commandes et groupes épinglés. » —— qui ouvre le même gestionnaire. Les commandes épinglées se comportent exactement comme leurs équivalents de la palette de commandes.
5. Vous préférez le clavier ? Désactivez **les quatre interrupteurs** et le plugin n'ajoute alors plus rien à votre écran, tandis que les **194 commandes enregistrées dans la palette** continuent de fonctionner et peuvent être associées à vos propres raccourcis dans **Paramètres → Raccourcis**. Autrement dit : vous pouvez l'utiliser comme un simple lot de commandes et de raccourcis, sans jamais cliquer sur un bouton.

---

## Paramètres

| Section          | Contenu                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| **Barre d'outils** | Interrupteurs indépendants pour Haut / Flottante / Bas / Menu de l'éditeur — un jeu pour Bureau, un pour Mobile; Réduire le ruban automatiquement; Ruban sur une seule ligne                                                    |
| **Épinglé**      | Vos commandes épinglées —— ajouter, changer l'icône, réorganiser, supprimer                                |
| **Tableau**      | Entrée passe à la ligne suivante ; Tab / Shift+Tab passent d'une cellule à l'autre et Tab au bord droit ajoute une colonne ; Remplir les cellules avec des espaces ; Trier au clic sur l'en-tête en mode lecture（ne modifie jamais le fichier） |

---

## Compatibilité

- Obsidian **1.15 et plus**
- Fonctionne avec l'éditeur Markdown et s'adapte à votre thème actif, en mode clair comme en mode sombre.
- Pas d'IA, aucun accès réseau, aucun compte, aucune télémétrie —— tout s'exécute localement.
- La version publiée ne contient que trois fichiers : `main.js`、`manifest.json`、`styles.css`.

---

## Questions fréquentes

**Est-ce que cela transforme Obsidian en éditeur WYSIWYG ou en éditeur de texte enrichi ?**  
Non —— et c'est justement le but. C'est une **barre d'outils** posée sur l'éditeur d'Obsidian. Vos fichiers restent du Markdown brut.

**Dois-je maintenant apprendre la syntaxe Markdown pour utiliser Obsidian ?**  
Non. Gras, titres, listes, liens, tableaux, encadrés, blocs de code et formules sont tous des boutons.

**Qu'est-ce qui est exactement écrit dans mes notes ?**  
Du Markdown standard et du Markdown saveur Obsidian. Six des 16 couleurs de surlignage utilisent la syntaxe de surlignage coloré propre à Obsidian et restent donc du Markdown pur. Ce n'est que là où le Markdown n'a pas de syntaxe —— souligné, exposant, indice, alignement des paragraphes, couleur du texte, les dix autres couleurs de surlignage, police et taille de police, lettrine —— que le plugin émet quelques balises HTML en ligne standard, qu'Obsidian affiche nativement.

**La police choisie s'affichera-t-elle pareil sur un autre appareil ?**  
Les cinq familles génériques oui : elles sont résolues sur toutes les machines. Une police nommée ne s'affiche que là où elle est installée ; chacune est donc écrite avec une police de repli : sur une machine qui ne l'a pas, la note reste lue en serif, sans-serif ou monospace. Sur ordinateur, le menu liste aussi les polices installées sur la machine et grise celles qu'elle n'a pas.  

**Puis-je continuer à utiliser mes raccourcis clavier ?**  
Oui. 194 des 211 commandes apparaissent dans la palette de commandes et peuvent être associées à n'importe quel raccourci.

**Je suis un adepte du clavier —— puis-je masquer complètement la barre d'outils ?**  
Oui, et vous ne perdez rien à le faire. Désactivez les quatre positions（**Haut / Flottante / Bas / Menu de l'éditeur**）dans **Paramètres → Awesome Format Bar** et le plugin ne laisse aucune trace à l'écran : ni ruban, ni barre flottante, ni barre en bas, ni entrée dans le menu contextuel. Les **194 commandes enregistrées dans la palette** fonctionnent toutes encore, depuis la palette de commandes ou depuis un raccourci que vous attribuez dans **Paramètres → Raccourcis** —— y compris des commandes pour lesquelles Obsidian n'a aucun raccourci intégré, comme la Couleur de police, la Couleur de surlignage, Modifier la casse, les Encadrés, Trier les lignes et les utilitaires de lignes. Voyez-y une couche clavier facultative, à activer dès que la souris commence à sembler lente.

**Puis-je ajouter des boutons pour les commandes d'autres plugins ?**  
Oui —— c'est l'onglet **Épinglé**. Épinglez n'importe quelle commande de la palette et choisissez une icône. Si le plugin propriétaire est désactivé, le bouton se grise et l'épingle est conservée.

**Le sélecteur d'emoji a-t-il besoin d'une connexion Internet ?**  
Non. Les quelque 2 140 emoji, kaomoji et symboles sont tous fournis avec le plugin.

**Le plugin utilise-t-il l'IA, ou contacte-t-il des serveurs d'une manière ou d'une autre ?**  
Non. Aucune fonction d'IA, aucune clé d'API, aucune requête réseau, aucune analyse d'usage et aucune télémétrie nulle part dans le code —— le plugin ne fait que lire et écrire vos fichiers `.md` locaux, et rien d'autre. La bibliothèque d'emoji est fournie avec le plugin : il fonctionne donc même en avion.

**Trier un tableau en mode lecture modifie-t-il mon fichier ?**  
Non. Le tri au clic sur l'en-tête en mode lecture est purement visuel et ne modifie jamais la note.

**Comment centrer une image, ou modifier sa taille ?**  
Placez le curseur sur la ligne de l'image elle-même. **Centrer** (Accueil · Paragraphe) s'en charge —— une image seule sur une ligne *est* un paragraphe, aucune commande distincte n'est donc nécessaire —— et **Taille de l’image ▼** (Insertion · Illustrations) définit sa largeur de 100 à 600 px, ou **Taille d’origine** pour lui rendre la taille propre du fichier ; une largeur s'écrit après un alias plutôt qu'à sa place, donc `![[logo.png|Logo de l’entreprise]]` devient `![[logo.png|Logo de l’entreprise|300]]`. **Toutes les images ▼** applique la même largeur à toutes les images de la note d’un coup, depuis n’importe où dans la note. **Texte alternatif** écrit le texte alternatif et le sélectionne, **Légende** écrit une ligne de légende en dessous et la sélectionne, et **Réinitialiser l’image** retire les deux. **Convertir la syntaxe** fait passer l’image de `![[a.png]]` à `![](a.png)` et inversement. Tout est écrit en syntaxe Obsidian ordinaire : la note se lit donc de la même façon sans le plugin.

**Puis-je masquer la barre d'outils quand je veux un écran épuré ?**  
Oui —— désactivez n'importe quelle position dans les paramètres, ou les quatre pour la masquer entièrement（voir la question sur le clavier ci-dessus pour ce qui reste utilisable）.

**Est-ce configurable ?**  
Délibérément minimal —— et c'est justement le but. La disposition intégrée est fixe et suit le thème : elle paraît toujours native, n'a jamais besoin d'être réorganisée et ne se réinitialise jamais à la mise à jour. Tout ce que vous voudriez vraiment changer se trouve au même endroit : l'onglet **Épinglé**, où vous ajoutez n'importe quelle commande, choisissez son icône, la regroupez et la glissez à la place voulue. Le raisonnement est dans *Fonctionnalités → Zéro configuration, sensible au thème*.

---

## Développement

```shell
npm install        # installer les dépendances
npm run build      # vérification des types + tests + build de production
npm run deploy -- /path/to/vault   # copier main.js, manifest.json, styles.css dans un coffre

npm run mobile -- /path/to/vault --size=phone
npm run mobile -- /path/to/vault --size=tablet
```

La version publiée ne contient que trois fichiers : `main.js`、`manifest.json` et `styles.css`.

---

## Publication

```shell
npm version patch                    # incrémente package.json, manifest.json, versions.json ; commit et tag
git push origin main --follow-tags   # pousse le commit et le tag
```

`npm version` exige un arbre de travail propre. Le tag ne porte pas de préfixe `v` —— il doit être égal au `version` de `manifest.json`, sinon le workflow de publication le rejette.

Pousser le tag déclenche `.github/workflows/release.yml`, qui construit le plugin et ouvre une version **brouillon** avec `main.js`、`manifest.json` et `styles.css` en pièces jointes. Publiez le brouillon pour rendre la version disponible.

---

## Mots-clés

Plugin de barre d'outils Obsidian · barre de mise en forme Obsidian · barre de format Obsidian · barre d'outils Markdown · boutons de mise en forme Markdown · ruban façon Word pour Obsidian · barre d'outils de texte enrichi · barre d'édition WYSIWYG · barre d'outils d'éditeur · barre de sélection flottante · couleur du texte et surlignage dans Obsidian · souligné / exposant / indice en Markdown · alignement du texte · sélecteur d'encadrés · sélecteur d'emoji · kaomoji · sélecteur de symboles · éditeur de tableaux Markdown · trier un tableau · coller en tant que tableau · générateur de table des matières · reproduire la mise en forme · épingler des commandes · Obsidian pour débutants · édition Markdown sans syntaxe

**Autres langues / Other languages:**

- Obsidian 工具栏插件、格式栏、富文本工具栏、Markdown 快捷按钮、表情符号选择器、表格编辑
- Obsidian 工具列外掛、格式列
- Obsidian ツールバー・書式設定バー・絵文字ピッカー
- Obsidian 툴바 · 서식 도구 모음
- Obsidian Symbolleiste / Formatierungsleiste
- Barre d'outils / barre de mise en forme pour Obsidian
- Barra de herramientas / barra de formato para Obsidian
- Панель инструментов / панель форматирования для Obsidian
