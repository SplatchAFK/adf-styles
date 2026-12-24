# Atlas des fous : Styles

Tout ce qui change l'allure de l'Atlas des fous : la planète, les couleurs, l'écriture, les boutons et le fond.

| Dossier | Contenu |
|---|---|
| `styles` | L'atelier des styles |

## Ajouter une forme

Une forme est un fichier texte dans `styles/pages/formes`. La planète est une boule de rayon 1, et on y colle d'autres boules.

```text
nom: Tête de canard
motif: uni
peau: #f7c832
geste: balance
boule: 0 -0.14 1.02 0.44 0.12 0.46 0 #f28c28
```

- `motif` : `terrain`, `uni`, `taches`, `rayures` ou `damier`. Une deuxième ligne `peau` donne la deuxième couleur.
- `boule` : la place (droite, haut, devant), la taille (largeur, hauteur, profondeur), l'inclinaison, puis la couleur. 18 boules au plus.
- `anneau` : le rayon intérieur, le rayon extérieur, puis la couleur.
- `geste` : `balance` pour rester de face, `tourne` pour faire le tour.

## Ajouter des couleurs

Un fichier texte dans `styles/themes`, avec un nom et neuf couleurs.

## Licence

Copyright (C) 2026 Splatch. Ce dépôt est sous licence GNU GPL, version 3 : voir `LICENSE`.
