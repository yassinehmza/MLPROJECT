"""
Exporte les résultats du notebook vers app/data.js pour l'interface web.

Le script exécute TEL QUEL toutes les cellules de code de
projet_meilleure_equipe.ipynb (mêmes données, mêmes modèles, mêmes graines),
puis récupère les objets calculés (tableaux de résultats, modèles entraînés...).

Usage (depuis le dossier projet_ml) :  python app/export_data.py
"""
import json, os, sys, io
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
os.chdir(RACINE)

# ---------------------------------------------------------------- 1. Exécution du notebook
nb = json.load(open("projet_meilleure_equipe.ipynb", encoding="utf-8"))
ns = {"display": lambda *a, **k: None}
plt.show = lambda *a, **k: plt.close("all")
print("Exécution du notebook...")
_stdout = sys.stdout
for i, cell in enumerate(nb["cells"]):
    if cell["cell_type"] != "code":
        continue
    sys.stdout = io.StringIO()          # on masque les print du notebook
    try:
        exec("".join(cell["source"]), ns)
    finally:
        sys.stdout = _stdout
print("Notebook exécuté.")
g = ns  # raccourci

from sklearn.metrics import roc_curve, roc_auc_score, confusion_matrix, davies_bouldin_score
from sklearn.decomposition import PCA


def r(x, n=3):
    if isinstance(x, (float, np.floating)):
        return None if np.isnan(x) else round(float(x), n)
    if isinstance(x, (np.integer,)):
        return int(x)
    return x


def table(df, n=3):
    return {"index": [str(i) for i in df.index], "columns": [str(c) for c in df.columns],
            "rows": [[r(v, n) for v in row] for row in df.values.tolist()]}


fixtures, players, standings, joueurs = g["fixtures"], g["players"], g["standings"], g["joueurs"]
D = {}

# ---------------------------------------------------------------- 2. Données
D["donnees"] = {
    "fixtures": list(fixtures.shape), "players": list(players.shape), "standings": list(standings.shape),
    "pas_joue": int(g["pas_joue"].sum()), "joueurs_gardes": int(len(joueurs)),
    "competitions": sorted(fixtures["league_name"].unique().tolist()),
    "nb_matchs_joueurs": int(players["fixture_id"].nunique()),
    "nb_joueurs_uniques": int(joueurs["player_id"].nunique()),
    "nb_equipes_joueurs": int(joueurs["team_name"].nunique()),
}

# ---------------------------------------------------------------- 3. EDA
ordre = ["Home win", "Draw", "Away win"]
pct = fixtures["match_outcome"].value_counts(normalize=True)[ordre] * 100
buts = fixtures["total_goals"].value_counts().sort_index()
ligues = fixtures.groupby("league_name").agg(
    matchs=("fixture_id", "count"), buts_moyens=("total_goals", "mean"),
    victoire_domicile=("match_outcome", lambda x: (x == "Home win").mean() * 100),
    nuls=("match_outcome", lambda x: (x == "Draw").mean() * 100)).round(2).sort_values("buts_moyens", ascending=False)

notes = joueurs["rating"]
bins = np.round(np.arange(3.0, 10.05, 0.1), 1)
hist_notes = pd.cut(notes, np.arange(2.95, 10.15, .1), labels=bins).value_counts().sort_index()
tit = joueurs[~joueurs["substitute"]]
box = {}
for p in ["Gardien", "Défenseur", "Milieu", "Attaquant"]:
    v = tit.loc[tit["poste"] == p, "rating"]
    box[p] = [r(v.min(), 2), r(v.quantile(.25), 2), r(v.median(), 2), r(v.quantile(.75), 2), r(v.max(), 2), r(v.mean(), 2), int(len(v))]
xi = g["xi"]
xi_res = {}
for res in ["Défaite", "Nul", "Victoire"]:
    v = xi.loc[xi["resultat"] == res, "note_xi"]
    xi_res[res] = {"count": int(len(v)), "mean": r(v.mean(), 2), "std": r(v.std(), 2),
                   "q": [r(v.min(), 2), r(v.quantile(.25), 2), r(v.median(), 2), r(v.quantile(.75), 2), r(v.max(), 2)]}
corr = g["par_match"].corr()
D["eda"] = {
    "resultats": {"labels": ["Victoire domicile", "Match nul", "Victoire extérieur"], "pct": [r(x, 1) for x in pct]},
    "buts": {"labels": [int(i) for i in buts.index], "values": [int(v) for v in buts.values]},
    "ligues": table(ligues, 2),
    "notes_hist": {"labels": [float(b) for b in hist_notes.index], "values": [int(v) for v in hist_notes.values]},
    "part_bon_match_tit": r((tit["rating"] >= 7).mean() * 100, 1),
    "box_postes": box, "xi_resultat": xi_res,
    "corr": table(corr, 2),
}

# ---------------------------------------------------------------- 4. Clustering
profils, Z = g["profils"], g["Z"]
km = g["km"]
pca = PCA(3, random_state=0).fit(Z)
P3 = pca.transform(Z)
D["clustering"] = {
    "var_profil": g["var_profil"], "n": int(len(profils)), "K": int(g["K_choisi"]),
    "Ks": list(g["Ks"]), "inertie": [r(m.inertia_, 1) for m in km],
    "db": [r(davies_bouldin_score(Z, m.labels_), 3) for m in km],
    "moyennes": table(profils.groupby("kmeans")[g["var_profil"]].mean().round(2).assign(joueurs=profils["kmeans"].value_counts()), 2),
    "crosstab": table(pd.crosstab(profils["kmeans"], profils["poste"]), 0),
    "pca_var": [r(v, 3) for v in pca.explained_variance_ratio_],
    "points": [[str(row.joueur), str(row.equipe), str(row.poste), int(row.kmeans), int(row.dbscan), int(row.hierarchique),
                r(row.passes_total, 1), r(row.shots_total, 2), r(P3[i, 0], 3), r(P3[i, 1], 3), r(P3[i, 2], 3), int(row.nb)]
               for i, row in enumerate(profils.itertuples())],
    "atypiques": profils.loc[profils["dbscan"] == -1, "joueur"].head(14).tolist(),
}
# Tableau de comparaison des 3 algorithmes (recalculé comme dans la cellule 35)
lig = []
for nom in ["kmeans", "hierarchique", "dbscan"]:
    ok = profils[nom] != -1
    n = profils.loc[ok, nom].nunique()
    lig.append({"Algorithme": nom, "Clusters": n, "Bruit": int((~ok).sum()), "Plus grand cluster": int(profils.loc[ok, nom].value_counts().max()),
                "Davies-Bouldin": davies_bouldin_score(Z[ok.values], profils.loc[ok, nom]) if n > 1 else np.nan})
D["clustering"]["comparaison"] = table(pd.DataFrame(lig).set_index("Algorithme"), 2)

# ---------------------------------------------------------------- 5-7. Features, split, régression
data_A, data_B = g["data_A"], g["data_B"]
XA_tr, XA_te, yA_tr, yA_te = g["XA_tr"], g["XA_te"], g["yA_tr"], g["yA_te"]
XB_tr, XB_te, yB_tr, yB_te = g["XB_tr"], g["XB_te"], g["yB_tr"], g["yB_te"]
regression, XR = g["regression"], g["XR"]
note_tr, note_te = g["note_tr"], g["note_te"]
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import cross_val_score
deg = []
for d in [1, 2, 3]:
    m = regression(d)
    cvr = -cross_val_score(m, XA_tr[XR], note_tr, cv=g["cv"], scoring="neg_root_mean_squared_error").mean()
    m.fit(XA_tr[XR], note_tr)
    deg.append([d, r(mean_squared_error(note_tr, m.predict(XA_tr[XR])) ** .5), r(cvr)])
regt = []
for nom, pred in [("Référence : moyenne du train", np.full(len(note_te), note_tr.mean())),
                  ("Régression linéaire multiple", regression(1).fit(XA_tr[XR], note_tr).predict(XA_te[XR])),
                  ("Régression polynomiale (degré 2)", regression(2).fit(XA_tr[XR], note_tr).predict(XA_te[XR]))]:
    regt.append([nom, r(mean_absolute_error(note_te, pred)), r(mean_squared_error(note_te, pred) ** .5), r(r2_score(note_te, pred))])
coef = g["coef"]
lin = regression(1).fit(XA_tr[XR], note_tr)
pred_te = lin.predict(XA_te[XR])
idx = np.random.RandomState(0).choice(len(pred_te), 400, replace=False)
D["features"] = {"XA": g["XA"], "XB": g["XB"], "shape_A": list(data_A.shape), "shape_B": list(data_B.shape)}
D["split"] = {
    "A": {"train": int(len(XA_tr)), "test": int(len(XA_te)), "limite": str(data_A["date"].quantile(.8).date()), "pos": r(yA_te.mean())},
    "B": {"train": int(len(XB_tr)), "test": int(len(XB_te)), "limite": str(data_B["date"].quantile(.8).date()), "pos": r(yB_te.mean())},
    "date_min": str(data_A["date"].min().date()), "date_max": str(data_A["date"].max().date()),
}
D["regression"] = {"degres": deg, "test": regt, "coef": {"names": coef.index.tolist(), "values": [r(v, 4) for v in coef.values]},
                   "scatter": [[r(float(note_te.iloc[i]), 1), r(float(pred_te[i]), 2)] for i in idx]}

# ---------------------------------------------------------------- 8. Classification
cv = g["cv"]
from sklearn.neighbors import KNeighborsClassifier
pipe = g["pipe"]
knn = {}
for nom, X, y in [("A", XA_tr, yA_tr), ("B", XB_tr, yB_tr)]:
    knn[nom] = [r(cross_val_score(pipe(KNeighborsClassifier(k)), X, y, cv=cv, scoring="roc_auc").mean()) for k in g["valeurs_k"]]
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
arbres = []
for nom, m in [("Arbre sans limite", DecisionTreeClassifier(random_state=42)),
               ("Arbre, profondeur 4", DecisionTreeClassifier(max_depth=4, min_samples_leaf=20, random_state=42)),
               ("Random Forest (200 arbres)", RandomForestClassifier(200, min_samples_leaf=20, random_state=42))]:
    p = pipe(m).fit(XB_tr, yB_tr)
    arbres.append([nom, r(p.score(XB_tr, yB_tr)), r(p.score(XB_te, yB_te)), r(roc_auc_score(yB_te, p.predict_proba(XB_te)[:, 1]))])

# Arbre simple (profondeur 2) de la cellule 55, exporté en structure
petit = g["petit"]
t_ = petit.tree_
def noeud(i):
    v = t_.value[i][0]; v = v / v.sum()
    n = {"n": int(t_.n_node_samples[i]), "p": r(float(v[1]), 3)}
    if t_.children_left[i] != -1:
        n["f"] = g["XB"][t_.feature[i]]; n["t"] = r(float(t_.threshold[i]), 3)
        n["l"] = noeud(t_.children_left[i]); n["r"] = noeud(t_.children_right[i])
    return n

from sklearn.model_selection import GridSearchCV
grid = []
grille = {"randomforestclassifier__max_depth": [3, 6, None], "randomforestclassifier__min_samples_leaf": [10, 30, 60]}
for nom, X_tr, X_te, y_tr, y_te in [("A", XA_tr, XA_te, yA_tr, yA_te), ("B", XB_tr, XB_te, yB_tr, yB_te)]:
    gs = GridSearchCV(pipe(RandomForestClassifier(n_estimators=100, random_state=42)), grille, cv=cv, scoring="roc_auc").fit(X_tr, y_tr)
    cells = [[str(p["randomforestclassifier__max_depth"]), int(p["randomforestclassifier__min_samples_leaf"]), r(s)]
             for p, s in zip(gs.cv_results_["params"], gs.cv_results_["mean_test_score"])]
    bp = {c.split("__")[1]: (str(v) if v is None else int(v)) for c, v in gs.best_params_.items()}
    grid.append({"modele": nom, "best": bp, "cv": r(gs.best_score_), "test": r(roc_auc_score(y_te, gs.predict_proba(X_te)[:, 1])), "cells": cells})

D["classification"] = {
    "valeurs_k": g["valeurs_k"], "knn": knn, "meilleur_k": g["meilleur_k"], "arbres": arbres, "petit_arbre": noeud(0),
    "res_A": table(g["res_A"]), "res_B": table(g["res_B"]), "grid": grid,
    "ref_A": r(max(yA_te.mean(), 1 - yA_te.mean())), "ref_B": r(max(yB_te.mean(), 1 - yB_te.mean())),
}

# ---------------------------------------------------------------- 9. Évaluation
nom_A, nom_B, mod_A, mod_B, score_continu = g["nom_A"], g["nom_B"], g["mod_A"], g["mod_B"], g["score_continu"]
ev = {"nom_A": nom_A, "nom_B": nom_B, "roc": {}, "cm": {}}
for t, m, X, y in [("A", mod_A[nom_A], XA_te, yA_te), ("B", mod_B[nom_B], XB_te, yB_te)]:
    ev["cm"][t] = confusion_matrix(y, m.predict(X)).tolist()
    s = score_continu(m, X); fp, vp, _ = roc_curve(y, s)
    k = np.linspace(0, len(fp) - 1, min(len(fp), 120)).astype(int)
    ev["roc"][t] = {"auc": r(roc_auc_score(y, s)), "fpr": [r(v) for v in fp[k]], "tpr": [r(v) for v in vp[k]]}
ev["roc_tous"] = {}
for t, mods, X, y in [("A", mod_A, XA_te, yA_te), ("B", mod_B, XB_te, yB_te)]:
    ev["roc_tous"][t] = {}
    for nom, m in mods.items():
        s = score_continu(m, X); fp, vp, _ = roc_curve(y, s)
        k = np.linspace(0, len(fp) - 1, min(len(fp), 80)).astype(int)
        ev["roc_tous"][t][nom] = {"auc": r(roc_auc_score(y, s)), "fpr": [r(v) for v in fp[k]], "tpr": [r(v) for v in vp[k]]}
ev["importance"] = {}
for t, m, X in [("A", mod_A, g["XA"]), ("B", mod_B, g["XB"])]:
    imp = pd.Series(m["Random Forest"][-1].feature_importances_, X).sort_values(ascending=False)
    ev["importance"][t] = {"names": imp.index.tolist(), "values": [r(v, 4) for v in imp.values]}
tt = g["t"].groupby("groupe").agg(joueurs=("rating", "size"), note_reelle=("rating", "mean"), part_bon_match=("bon_match", "mean")).round(3)
ev["test_pratique"] = table(tt)
D["evaluation"] = ev

# ---------------------------------------------------------------- 10. Application : paramètres des modèles finaux
final_A, final_B = g["final_A"], g["final_B"]
XA, XB, stats, j, equipes = g["XA"], g["XB"], g["stats"], g["j"], g["equipes"]
imp_, sc_, lr_ = final_A[0], final_A[1], final_A[-1]
D["modeleA"] = {"type": nom_A, "features": XA, "median": [float(v) for v in imp_.statistics_],
                "mean": [float(v) for v in sc_.mean_], "scale": [float(v) for v in sc_.scale_],
                "coef": [float(v) for v in lr_.coef_[0]], "intercept": float(lr_.intercept_[0])}

# Forme actuelle de chaque équipe (etat_equipe du notebook)
etat_equipe, id_equipe = g["etat_equipe"], g["id_equipe"]
noms_eq = equipes.drop_duplicates("team_id").set_index("team_id")["team_name"]
_l = pd.concat([fixtures[["home_team_id", "league_name"]].rename(columns={"home_team_id": "tid"}),
                fixtures[["away_team_id", "league_name"]].rename(columns={"away_team_id": "tid"})])
_n = _l[_l["league_name"] != "UEFA Champions League"].groupby("tid")["league_name"].agg(lambda x: x.mode()[0])
lig_eq = {t: "UEFA Champions League" for t in _l["tid"].unique()}
lig_eq.update(_n.to_dict())
formes = {}
for tid, nom in noms_eq.items():
    e = etat_equipe(tid)
    nb = int((equipes["team_id"] == tid).sum())
    der = equipes[equipes["team_id"] == tid].tail(5)
    serie = "".join(np.select([der["bp"] > der["bc"], der["bp"] == der["bc"]], ["V", "N"], "D"))
    formes[nom] = {"id": int(tid), "nb": nb, "serie": serie, "ligue": str(lig_eq.get(tid, "")),
                   **{k: r(v, 4) for k, v in e.items()}}

# Effectifs (même logique que meilleure_equipe, sans le filtre absents qui est fait dans l'interface)
dernier = j.groupby("player_id")["team_id"].last()
effectifs = {}
equipes_joueurs = sorted(joueurs["team_name"].unique())
for nom in equipes_joueurs:
    try:
        ide = id_equipe(nom)
    except ValueError:
        continue
    h = j[j["player_id"].isin(dernier[dernier == ide].index)]
    if h.empty: continue
    gg = h.groupby("player_id")
    s = gg[stats].mean().add_prefix("moy_")
    s["note_3_derniers"] = gg["rating"].apply(lambda x: x.tail(3).mean())
    s["nb_matchs"] = gg.size(); s["joueur"] = gg["player_name"].last()
    s["position"] = gg["position"].agg(lambda x: x.mode()[0])
    s["numero"] = gg["number"].last()
    s["buts_proxy"] = gg["shots_on"].mean()
    s["notes"] = gg["rating"].apply(lambda x: [round(float(v), 1) for v in x.tail(8)])
    s["cartons"] = gg["yellow_cards"].sum()
    effectifs[nom] = [{"id": int(pid), "nom": row["joueur"], "pos": row["position"], "num": int(row["numero"]),
                       "nb": int(row["nb_matchs"]), "notes": row["notes"], "jaunes": int(row["cartons"]),
                       **{c: r(row[c], 4) for c in ["moy_" + st for st in stats] + ["note_3_derniers"]}}
                      for pid, row in s.iterrows()]

# Modèle B (Random Forest) : probabilité de victoire pré-calculée pour chaque couple (équipe, adversaire, domicile)
noms_all = list(formes.keys())
eq_app = [e for e in equipes_joueurs if e in effectifs]
rows, keys = [], []
for e in eq_app:
    fe = formes[e]
    for a in noms_all:
        if a == e: continue
        fa = formes[a]
        for dom in (1, 0):
            rows.append({**{k: fe[k] for k in ["pts_5", "pts_saison", "bp_5", "bp_saison", "bc_5", "bc_saison"]},
                         **{"adv_" + k: fa[k] for k in ["pts_5", "pts_saison", "bp_5", "bp_saison", "bc_5", "bc_saison"]}, "domicile": dom})
            keys.append((e, a, dom))
XBall = pd.DataFrame(rows)[XB].astype(float)
pv = final_B.predict_proba(XBall)[:, 1]
probaB = {}
for (e, a, dom), p in zip(keys, pv):
    probaB.setdefault(e, {}).setdefault(a, [None, None])[1 - dom] = round(float(p), 4)  # [domicile, extérieur]
D["modeleB"] = {"type": nom_B, "proba": probaB}
D["formes"] = formes
D["effectifs"] = effectifs
D["equipes_app"] = eq_app
D["formations"] = {k: list(v) for k, v in g["FORMATIONS"].items()}

# Vérification : l'exemple du notebook Barcelona - Inter
form, xi_b, p_b = g["meilleure_equipe"]("Barcelona", "Inter", domicile=1)
D["verif"] = {"equipe": "Barcelona", "adversaire": "Inter", "formation": form, "p_victoire": round(float(p_b), 4),
              "xi": [[row.joueur, round(float(row.proba), 4)] for row in xi_b.itertuples()]}

# ---------------------------------------------------------------- 11. Écriture
txt = json.dumps(D, ensure_ascii=False, separators=(",", ":"), allow_nan=False, default=lambda o: r(o))
with open(os.path.join(ICI, "data.js"), "w", encoding="utf-8") as f:
    f.write("// Généré automatiquement par export_data.py à partir du notebook. Ne pas modifier à la main.\n")
    f.write("window.DATA = " + txt + ";\n")
print(f"data.js écrit ({len(txt)/1024:.0f} Ko) : {len(eq_app)} équipes, {sum(len(v) for v in effectifs.values())} joueurs.")
print("Vérif Barcelona-Inter :", form, f"p_victoire={p_b:.3f}")
