# XI Predict : interface du projet « meilleure équipe »

## Ouvrir l'application
Double-cliquer sur `index.html` (Chrome ou Edge conseillés). Aucune installation ni connexion internet n'est nécessaire : Three.js et Chart.js sont dans `vendor/`.

- **Mode présentation** (bas de la barre latérale) : plein écran ; les flèches ← → passent d'une page à l'autre.
- **Coach IA 3D** : choisir l'équipe, l'adversaire, domicile ou extérieur, la formation et le nombre minimum de matchs.
  Cliquer sur un joueur (sur le terrain ou dans la liste) affiche sa fiche ; le rond ● à droite d'un joueur le déclare absent.

## D'où viennent les chiffres
`export_data.py` exécute **toutes les cellules du notebook** `projet_meilleure_equipe.ipynb` sans les modifier,
puis écrit `data.js` (résultats, tableaux, paramètres des modèles entraînés).

- Modèle A (régression logistique) : l'interface refait le calcul en direct avec les paramètres exportés
  (imputation médiane, standardisation, coefficients). Le résultat est identique à `meilleure_equipe()` du notebook.
- Modèle B (Random Forest) : la probabilité de victoire est pré-calculée par le vrai modèle pour chaque couple d'équipes.

Si le notebook change, régénérer les données depuis le dossier `projet_ml` :

```
python app/export_data.py
```
