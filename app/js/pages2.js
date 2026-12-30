/* =====================================================================
   pages2.js — Variables & Régression, Classification, Évaluation, Conclusion
   ===================================================================== */

function rowOf(t, name) { return t.rows[t.index.indexOf(name)]; }
function colOf(t, col) { return t.columns.indexOf(col); }

/* ------------------------------------------------------------- VARIABLES, SPLIT, RÉGRESSION */
registerPage({
  id: 'regression', title: 'Variables & Régression', heading: 'Variables, séparation temporelle et régression', crumb: 'Étapes 5 · 6 · 7', icon: 'regression', sec: 'Analyse', num: '5-7',
  render(el) {
    const F = D.features, S = D.split, R = D.regression;
    const splitBar = (k, lab, c) => {
      const s = S[k], tot = s.train + s.test, w = s.train / tot * 100;
      return `<div style="margin:14px 0 4px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:7px"><b>${lab}</b><span style="color:var(--muted)">limite : <b style="color:#fff;font-family:var(--mono)">${s.limite}</b> · classe 1 dans le test : <b style="color:#fff">${pct(s.pos)}</b></span></div>
        <div style="display:flex;height:34px;border-radius:10px;overflow:hidden;font-size:12px;font-weight:700">
          <div style="width:${w}%;background:linear-gradient(90deg,${c}55,${c}aa);display:flex;align-items:center;padding-left:12px">Train · ${s.train.toLocaleString('fr-FR')} (80 % les plus anciens)</div>
          <div style="flex:1;background:repeating-linear-gradient(45deg,#f9731655,#f9731655 6px,#f9731633 6px,#f9731633 12px);display:flex;align-items:center;justify-content:center">Test · ${s.test}</div></div></div>`;
    };
    el.innerHTML = `<div class="wrap">
      <div class="sec-title"><span class="n">05</span><h2>Création des variables</h2><p>Pour prédire un match, on utilise <b>seulement les matchs précédents</b> (<code>shift()</code>).</p></div>
      <div class="grid g2">
        <div class="card"><h3>Modèle A : historique du joueur <span class="tag green">${F.XA.length} variables</span></h3><div class="sub">Moyennes cumulées des matchs précédents, forme récente, contexte du match, poste (one-hot).</div>
          <div class="chips mt">${F.XA.map(f => `<span class="chip" title="${f}">${fl(f)}</span>`).join('')}</div></div>
        <div class="card"><h3>Modèle B : forme des équipes <span class="tag orange">${F.XB.length} variables</span></h3><div class="sub">Points, buts marqués et encaissés sur les 5 derniers matchs et depuis le début, pour l'équipe et l'adversaire.</div>
          <div class="chips mt">${F.XB.map(f => `<span class="chip" title="${f}">${fl(f)}</span>`).join('')}</div></div>
      </div>
      <div class="note mt"><span class="ico">⏱️</span><div><code>x.shift().rolling(5)</code> et <code>x.shift().expanding()</code> : la ligne du match actuel est <b>exclue</b> du calcul, donc le modèle ne voit jamais le résultat qu'il doit prédire.</div></div>

      <div class="sec-title"><span class="n">06</span><h2>Séparation train / test temporelle</h2><p>On prédit le futur à partir du passé : pas de mélange aléatoire.</p></div>
      <div class="card">${splitBar('A', 'Modèle A (joueur)', COL.green)}${splitBar('B', 'Modèle B (match)', COL.blue)}
        <div class="note mt"><span class="ico">🔁</span><div>Pour la validation croisée on utilise <b>TimeSeriesSplit</b> (5 folds) : chaque fold valide toujours sur des matchs <b>postérieurs</b> à ceux de l'entraînement.</div></div></div>

      <div class="sec-title"><span class="n">07</span><h2>Régression : prédire la note du joueur</h2><p>Régression linéaire multiple puis polynomiale.</p></div>
      <div class="grid g2">
        <div class="card"><h3>Choix du degré du polynôme</h3><div class="sub">Échelle logarithmique : l'erreur de validation explose quand le degré augmente.</div><div class="chart-box"><canvas id="c-deg"></canvas></div></div>
        <div class="card"><h3>Sur-apprentissage</h3><div class="mt">${htmlTable({ index: R.degres.map(d => 'Degré ' + d[0]), columns: ['RMSE train', 'RMSE validation croisée'], rows: R.degres.map(d => [d[1], d[2]]) }, { best: 0, firstLabel: 'Modèle' })}</div>
          <div class="note warn mt"><span class="ico">📉</span><div>Quand le degré augmente, l'erreur <b>baisse sur le train</b> mais <b>augmente en validation</b> (0,65 → 140) : c'est l'<b>overfitting</b>.</div></div></div>
      </div>
      <div class="grid g2 mt">
        <div class="card"><h3>Évaluation sur le test</h3><div class="mt">${htmlTable({ index: R.test.map(t => t[0]), columns: ['MAE', 'RMSE', 'R²'], rows: R.test.map(t => t.slice(1)) }, { best: 1, firstLabel: 'Modèle' })}</div>
          <p class="txt mt">La régression linéaire fait un peu mieux que la moyenne, mais <b>R² ≈ ${fmt(R.test[1][3], 2)}</b> : elle n'explique que ${Math.round(R.test[1][3] * 100)} % de la variation des notes. La note exacte est très difficile à prévoir.</p>
          <div class="note ok mt"><span class="ico">➡️</span><div>Pour l'entraîneur, la note exacte n'est pas nécessaire : il suffit de savoir <b>qui a le plus de chances de faire un bon match</b>. D'où le passage à la <b>classification</b>.</div></div></div>
        <div class="card"><h3>Note réelle vs note prédite</h3><div class="sub">400 joueurs du test. La droite = prédiction parfaite.</div><div class="chart-box tall"><canvas id="c-rscat"></canvas></div></div>
      </div>
      <div class="card mt"><h3>Coefficients de la régression linéaire</h3><div class="sub">Variables normalisées. Signes logiques : domicile et équipe en forme ↑, adversaire fort ↓.</div><div class="chart-box tall"><canvas id="c-coef"></canvas></div></div>
    </div>`;

    chart($('#c-deg', el), { type: 'bar', data: { labels: R.degres.map(d => 'Degré ' + d[0]), datasets: [{ label: 'RMSE train', data: R.degres.map(d => d[1]), backgroundColor: COL.blue }, { label: 'RMSE validation croisée', data: R.degres.map(d => d[2]), backgroundColor: COL.orange }] },
      options: { scales: { y: { type: 'logarithmic', title: { display: true, text: 'RMSE (log)' } }, x: { grid: { display: false } } } } });
    const lo = 4, hi = 9.5;
    chart($('#c-rscat', el), { type: 'scatter', data: { datasets: [{ label: 'Joueurs', data: R.scatter.map(([y, p]) => ({ x: y, y: p })), backgroundColor: '#3b82f699', pointRadius: 3 }, { type: 'line', label: 'Parfait', data: [{ x: lo, y: lo }, { x: hi, y: hi }], borderColor: '#f97316', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { min: lo, max: hi, title: { display: true, text: 'Note réelle' } }, y: { min: 5.5, max: 8.5, title: { display: true, text: 'Note prédite' } } } } });
    chart($('#c-coef', el), { type: 'bar', data: { labels: R.coef.names.map(fl), datasets: [{ data: R.coef.values, backgroundColor: R.coef.values.map(v => v >= 0 ? COL.green : COL.red), barPercentage: .7 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { y: { grid: { display: false } } } } });
  }
});

/* ------------------------------------------------------------- CLASSIFICATION */
registerPage({
  id: 'classification', title: 'Classification', heading: 'Classification : 5 algorithmes comparés', crumb: 'Étape 8 · Apprentissage supervisé', icon: 'classif', sec: 'Analyse', num: '8',
  render(el) {
    const C = D.classification;
    const algos = [['Régression logistique', 'Combinaison linéaire passée dans la sigmoïde → une probabilité.', '∫', COL.green], ['KNN', 'Vote des k voisins les plus proches (k choisi par validation).', '◎', COL.cyan],
      ['SVM', 'Frontière qui maximise la marge entre les classes.', '⫽', COL.violet], ['Arbre de décision', 'Suite de tests si / alors / sinon.', '⑂', COL.amber], ['Random Forest', 'Plusieurs arbres sur des échantillons bootstrap, puis vote.', '♣', COL.orange]];
    const tree = (n) => {
      const node = (x, leaf) => `<div class="tnode" style="${leaf ? 'min-width:105px' : ''}">${x.f ? `<div class="cond">${fl(x.f)} ≤ ${fmt(x.t, 2)}</div>` : `<div class="cond" style="color:${x.p >= .5 ? '#86efac' : '#fca5a5'}">${x.p >= .5 ? 'Victoire' : 'Pas victoire'}</div>`}
        <div class="stat">${x.n} matchs · P(victoire) ${pct(x.p)}</div><div class="pbar"><i style="width:${x.p * 100}%"></i></div></div>`;
      const links = (k) => `<svg class="links" viewBox="0 0 100 34" preserveAspectRatio="none">${Array.from({ length: k }, (_, i) => { const x0 = (2 * i + 1) * 50 / k, d = 25 / k; return `<path d="M${x0} 0 C${x0} 17 ${x0 - d} 17 ${x0 - d} 34 M${x0} 0 C${x0} 17 ${x0 + d} 17 ${x0 + d} 34" stroke="rgba(148,163,184,.4)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`; }).join('')}</svg>`;
      const l1 = [n.l, n.r], l2 = l1.flatMap(x => x.l ? [x.l, x.r] : []);
      return `<div class="tree"><div class="tree-row">${node(n)}</div>${links(1)}<div class="tree-row">${l1.map(x => node(x)).join('')}</div>${l2.length ? links(2) + `<div class="tree-row">${l2.map(x => node(x, true)).join('')}</div>` : ''}</div>`;
    };
    const gridHeat = (g) => {
      const depths = ['3', '6', 'None'], leafs = [10, 30, 60], v = (d, l) => g.cells.find(c => c[0] === d && c[1] === l)[2];
      const all = g.cells.map(c => c[2]), mn = Math.min(...all), mx = Math.max(...all);
      let s = `<div class="heat" style="grid-template-columns:110px repeat(3,1fr)"><div class="h">depth \\ leaf</div>${leafs.map(l => `<div class="h">${l}</div>`).join('')}`;
      depths.forEach(d => { s += `<div class="h l">max_depth ${d}</div>` + leafs.map(l => { const x = v(d, l), best = String(g.best.max_depth) === d && g.best.min_samples_leaf === l; return `<div style="background:rgba(52,211,153,${(.1 + (x - mn) / (mx - mn + 1e-9) * .7).toFixed(2)});font-weight:700;padding:12px 4px;${best ? 'outline:2px solid #fff;' : ''}">${fmt(x, 3)}</div>`; }).join(''); });
      return s + '</div>';
    };
    el.innerHTML = `<div class="wrap">
      <div class="grid g5">${algos.map(([n, d, i, c]) => `<div class="card algo-card"><div class="ac-top"><div class="ac-ico" style="background:${c}22;color:${c}">${i}</div><h4>${n}</h4></div><p>${d}</p></div>`).join('')}</div>
      <div class="note mt"><span class="ico">🧪</span><div>Chaque algorithme est dans un <b>pipeline</b> : imputation (médiane) → normalisation → modèle. Tout est ajusté sur le train seulement, ce qui évite les fuites de données.</div></div>

      <div class="sec-title"><span class="n">8.1</span><h2>Choix de k pour KNN</h2></div>
      <div class="grid g-2-1">
        <div class="card"><h3>AUC en validation croisée selon k</h3><div class="chart-box"><canvas id="c-knn"></canvas></div></div>
        <div class="card"><h3>Résultat</h3><div class="grid g2 mt"><div class="kpi" style="padding:0"><div class="k-label">Meilleur k · modèle A</div><div class="k-val" style="color:#7cb3ff">${C.meilleur_k.A}</div></div><div class="kpi" style="padding:0"><div class="k-label">Meilleur k · modèle B</div><div class="k-val" style="color:#fdba74">${C.meilleur_k.B}</div></div></div>
          <p class="txt mt">Avec <b>k = 1</b> le modèle suit le bruit (sur-apprentissage). Un k plus grand lisse la frontière de décision.</p></div>
      </div>

      <div class="sec-title"><span class="n">8.2</span><h2>Sur-apprentissage d'un arbre et agrégation</h2><p>Sur le modèle B.</p></div>
      <div class="grid g2">
        <div class="card"><h3>Train vs test</h3><div class="chart-box"><canvas id="c-tree"></canvas></div>
          <p class="txt mt">L'arbre sans limite apprend le train <b>par cœur</b> (100 %) mais généralise mal. En agrégeant 200 arbres, le Random Forest réduit la variance et obtient la meilleure AUC.</p></div>
        <div class="card"><h3>Exemple d'arbre simple (profondeur 2)</h3><div class="sub">Lecture : à gauche si la condition est vraie.</div><div class="mt">${tree(C.petit_arbre)}</div></div>
      </div>

      <div class="sec-title"><span class="n">8.3</span><h2>Comparaison des 5 algorithmes</h2><p>Triés par AUC en validation croisée (critère de sélection).</p></div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><div><h3>Modèle A : bon match du joueur</h3><div class="sub">Référence (classe majoritaire) : accuracy ${pct(C.ref_A, 1)}</div></div><span class="tag green">cible équilibrée</span></div>${htmlTable(C.res_A, { best: 0, firstLabel: 'Modèle', bars: { 0: COL.green, 5: COL.blue } })}<div class="chart-box short mt"><canvas id="c-resA"></canvas></div></div>
        <div class="card"><div class="card-head"><div><h3>Modèle B : victoire de l'équipe</h3><div class="sub">Référence (classe majoritaire) : accuracy ${pct(C.ref_B, 1)}</div></div><span class="tag orange">classes déséquilibrées</span></div>${htmlTable(C.res_B, { best: 0, firstLabel: 'Modèle', bars: { 0: COL.orange, 5: COL.blue } })}<div class="chart-box short mt"><canvas id="c-resB"></canvas></div></div>
      </div>

      <div class="sec-title"><span class="n">8.4</span><h2>Optimisation du Random Forest (GridSearchCV)</h2><p>AUC moyenne en validation croisée pour chaque combinaison.</p></div>
      <div class="grid g2">${C.grid.map(g => `<div class="card"><div class="card-head"><div><h3>Modèle ${g.modele}</h3><div class="sub">Meilleur : max_depth = <b style="color:#fff">${g.best.max_depth}</b>, min_samples_leaf = <b style="color:#fff">${g.best.min_samples_leaf}</b></div></div>
        <span class="tag blue">AUC val. ${fmt(g.cv, 3)} · test ${fmt(g.test, 3)}</span></div>${gridHeat(g)}</div>`).join('')}</div>
    </div>`;

    chart($('#c-knn', el), { type: 'line', data: { labels: C.valeurs_k, datasets: [{ label: 'Modèle A', data: C.knn.A, borderColor: COL.blue, backgroundColor: COL.blue, tension: .3 }, { label: 'Modèle B', data: C.knn.B, borderColor: COL.orange, backgroundColor: COL.orange, tension: .3 }] },
      options: { scales: { x: { title: { display: true, text: 'k (nombre de voisins)' } }, y: { title: { display: true, text: 'AUC' } } } } });
    chart($('#c-tree', el), { type: 'bar', data: { labels: C.arbres.map(a => a[0]), datasets: [{ label: 'Accuracy train', data: C.arbres.map(a => a[1]), backgroundColor: '#64748b' }, { label: 'Accuracy test', data: C.arbres.map(a => a[2]), backgroundColor: COL.blue }, { label: 'AUC test', data: C.arbres.map(a => a[3]), backgroundColor: COL.green }] },
      options: { scales: { y: { min: .5, max: 1 }, x: { grid: { display: false } } } } });
    [['#c-resA', C.res_A, COL.green], ['#c-resB', C.res_B, COL.orange]].forEach(([id, t, c]) => chart($(id, el), {
      type: 'bar', data: { labels: t.index, datasets: [{ label: 'AUC validation croisée', data: t.rows.map(r => r[0]), backgroundColor: c }, { label: 'AUC test', data: t.rows.map(r => r[5]), backgroundColor: '#3b82f6aa' }] },
      options: { scales: { y: { min: .5 }, x: { grid: { display: false } } } } }));
  }
});

/* ------------------------------------------------------------- ÉVALUATION */
registerPage({
  id: 'evaluation', title: 'Évaluation', heading: 'Évaluation des modèles retenus', crumb: 'Étape 9', icon: 'eval', sec: 'Analyse', num: '9',
  render(el) {
    const E = D.evaluation, C = D.classification;
    const accA = rowOf(C.res_A, E.nom_A)[colOf(C.res_A, 'Accuracy')], accB = rowOf(C.res_B, E.nom_B)[colOf(C.res_B, 'Accuracy')];
    const recB = rowOf(C.res_B, E.nom_B)[colOf(C.res_B, 'Rappel')];
    const cm = (m, labs, c) => {
      const tot = m.flat().reduce((a, b) => a + b, 0), mx = Math.max(...m.flat());
      const cell = (v, ok) => `<div class="cell" style="background:${ok ? c : '#64748b'}${Math.round(25 + v / mx * 70).toString(16).padStart(2, '0')};border:1px solid ${ok ? c : '#64748b'}55"><b>${v}</b><span>${pct(v / tot, 1)}</span></div>`;
      return `<div class="cm"><div></div><div class="lab">Prédit : ${labs[0]}</div><div class="lab">Prédit : ${labs[1]}</div>
        <div class="lab">Réel : ${labs[0]}</div>${cell(m[0][0], 1)}${cell(m[0][1], 0)}<div class="lab">Réel : ${labs[1]}</div>${cell(m[1][0], 0)}${cell(m[1][1], 1)}</div>`;
    };
    const tp = E.test_pratique, iBon = tp.columns.indexOf('part_bon_match'), iNote = tp.columns.indexOf('note_reelle');
    const best = tp.index.findIndex(x => x.startsWith('Mieux')), worst = 1 - best;
    el.innerHTML = `<div class="wrap">
      <div class="grid g2">
        <div class="card"><div class="card-head"><div><h3>Modèle A retenu : ${E.nom_A}</h3><div class="sub">Choisi par la validation croisée (pas par le test). Le SVM est exclu car il ne donne pas directement une probabilité.</div></div><span class="tag green">joueur</span></div>
          <div class="grid g3"><div class="kpi" style="padding:0"><div class="k-label">Accuracy test</div><div class="k-val">${pct(accA)}</div><div class="k-foot">référence ${pct(C.ref_A)}</div></div>
          <div class="kpi" style="padding:0"><div class="k-label">AUC test</div><div class="k-val">${fmt(E.roc.A.auc, 2)}</div><div class="k-foot">hasard = 0,50</div></div>
          <div class="kpi" style="padding:0"><div class="k-label">Gain vs hasard</div><div class="k-val" style="color:#86efac">+${Math.round((accA - C.ref_A) * 100)}<small>pts</small></div></div></div></div>
        <div class="card"><div class="card-head"><div><h3>Modèle B retenu : ${E.nom_B}</h3><div class="sub">Meilleure AUC en validation croisée parmi les modèles probabilistes.</div></div><span class="tag orange">match</span></div>
          <div class="grid g3"><div class="kpi" style="padding:0"><div class="k-label">Accuracy test</div><div class="k-val">${pct(accB)}</div><div class="k-foot">référence ${pct(C.ref_B)}</div></div>
          <div class="kpi" style="padding:0"><div class="k-label">AUC test</div><div class="k-val">${fmt(E.roc.B.auc, 2)}</div><div class="k-foot">hasard = 0,50</div></div>
          <div class="kpi" style="padding:0"><div class="k-label">Rappel victoire</div><div class="k-val" style="color:#fdba74">${pct(recB)}</div><div class="k-foot">modèle prudent</div></div></div></div>
      </div>

      <div class="sec-title"><span class="n">9.1</span><h2>Matrices de confusion et courbes ROC</h2><p>Sur le jeu de test (matchs les plus récents, jamais vus).</p></div>
      <div class="grid g3">
        <div class="card"><h3>Matrice de confusion · modèle A</h3>${cm(E.cm.A, ['Pas bon', 'Bon'], '#34d399')}</div>
        <div class="card"><h3>Matrice de confusion · modèle B</h3>${cm(E.cm.B, ['Pas vict.', 'Victoire'], '#f97316')}</div>
        <div class="card"><div class="card-head"><h3>Courbes ROC</h3><div class="seg" id="roc-seg"><button class="on" data-m="final">Retenus</button><button data-m="A">Tous A</button><button data-m="B">Tous B</button></div></div><div class="chart-box"><canvas id="c-roc"></canvas></div></div>
      </div>

      <div class="sec-title"><span class="n">9.2</span><h2>Quelles variables comptent le plus ?</h2><p>Importance des variables dans le Random Forest.</p></div>
      <div class="grid g2">
        <div class="card"><h3>Modèle A : joueur</h3><div class="chart-box"><canvas id="c-impA"></canvas></div></div>
        <div class="card"><h3>Modèle B : match</h3><div class="chart-box"><canvas id="c-impB"></canvas></div></div>
      </div>

      <div class="sec-title"><span class="n">9.3</span><h2>Test pratique : le classement des joueurs est-il utile ?</h2><p>Dans chaque équipe du test : moitié haute selon le modèle vs le reste.</p></div>
      <div class="grid g-1-2">
        <div class="card"><h3>Part de « bons matchs » réels</h3>
          <div class="mt2">${[[best, '#34d399'], [worst, '#64748b']].map(([i, c]) => `<div style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:7px"><span>${tp.index[i]}</span><b style="font-family:var(--mono)">${pct(tp.rows[i][iBon], 1)}</b></div>
            <div class="vs-bar" style="height:14px"><i style="width:${tp.rows[i][iBon] * 100}%;background:${c}"></i></div><div style="color:var(--dim);font-size:11.5px;margin-top:5px">${tp.rows[i][0]} joueurs · note réelle moyenne ${fmt(tp.rows[i][iNote], 2)}</div></div>`).join('')}</div></div>
        <div class="card"><h3>Conclusion</h3><p class="txt mt">Les joueurs que le modèle classe en haut font un bon match dans <b>${pct(tp.rows[best][iBon])}</b> des cas, contre <b>${pct(tp.rows[worst][iBon])}</b> pour les autres. Le modèle A est donc utile pour <b>classer</b> les joueurs et composer l'équipe, même si sa précision individuelle reste modeste.</p>
          <div class="note ok mt"><span class="ico">✔️</span><div><b>Reproduction exacte :</b> l'application recalcule le modèle A avec les paramètres exportés du notebook. Pour Barcelona – Inter, elle retrouve la formation <b>${D.verif.formation}</b>, les mêmes 11 joueurs et une probabilité de victoire de <b>${pct(D.verif.p_victoire, 1)}</b>, comme la cellule 73.</div></div>
          <button class="btn btn-primary mt" onclick="go('coach')">${icon('pitch')} Voir le résultat sur le terrain 3D</button></div>
      </div>
    </div>`;

    const roc = chart($('#c-roc', el), { type: 'line', data: { datasets: [] }, options: { parsing: false, plugins: { legend: { labels: { font: { size: 10.5 } } } }, scales: { x: { type: 'linear', min: 0, max: 1, title: { display: true, text: '1 − spécificité' } }, y: { min: 0, max: 1, title: { display: true, text: 'Rappel' } } }, elements: { point: { radius: 0 } } } });
    const pal = [COL.green, COL.blue, COL.violet, COL.amber, COL.orange];
    const setRoc = (m) => {
      const ds = [];
      if (m === 'final') { ds.push({ label: `A · ${E.nom_A} (${fmt(E.roc.A.auc, 2)})`, data: E.roc.A.fpr.map((x, i) => ({ x, y: E.roc.A.tpr[i] })), borderColor: COL.blue, borderWidth: 2.5 }); ds.push({ label: `B · ${E.nom_B} (${fmt(E.roc.B.auc, 2)})`, data: E.roc.B.fpr.map((x, i) => ({ x, y: E.roc.B.tpr[i] })), borderColor: COL.orange, borderWidth: 2.5 }); }
      else Object.entries(E.roc_tous[m]).forEach(([n, r], i) => ds.push({ label: `${n} (${fmt(r.auc, 2)})`, data: r.fpr.map((x, k) => ({ x, y: r.tpr[k] })), borderColor: pal[i], borderWidth: n === (m === 'A' ? E.nom_A : E.nom_B) ? 3 : 1.5 }));
      ds.push({ label: 'Hasard', data: [{ x: 0, y: 0 }, { x: 1, y: 1 }], borderColor: '#64748b', borderDash: [5, 4], borderWidth: 1 });
      roc.data.datasets = ds; roc.update();
    };
    setRoc('final');
    $$('#roc-seg button', el).forEach(b => b.onclick = () => { $$('#roc-seg button', el).forEach(x => x.classList.toggle('on', x === b)); setRoc(b.dataset.m); });
    [['#c-impA', E.importance.A, COL.green], ['#c-impB', E.importance.B, COL.orange]].forEach(([id, imp, c]) => chart($(id, el), {
      type: 'bar', data: { labels: imp.names.slice(0, 8).map(fl), datasets: [{ data: imp.values.slice(0, 8), backgroundColor: (x) => gradient(x.chart.ctx, c, c + '55', false), barPercentage: .7 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { y: { grid: { display: false } } } } }));
  }
});

/* ------------------------------------------------------------- CONCLUSION */
registerPage({
  id: 'conclusion', title: 'Conclusion', heading: 'Conclusion, limites et perspectives', crumb: 'Étape 11 · Synthèse', icon: 'flag', sec: 'Synthèse', num: '11',
  render(el) {
    const E = D.evaluation, C = D.classification;
    const r = (t, n) => rowOf(t, n);
    const accA = r(C.res_A, E.nom_A)[1], accB = r(C.res_B, E.nom_B)[1];
    el.innerHTML = `<div class="wrap">
      <div class="card"><h3>Résultats sur le test <span class="tag">matchs les plus récents, jamais vus pendant l'entraînement</span></h3>
        <div class="mt">${htmlTable({ index: ['A : bon match du joueur', 'B : victoire de l\'équipe'], columns: ['Modèle retenu', 'Accuracy', 'Référence', 'AUC'],
          rows: [[E.nom_A, pct(accA), pct(C.ref_A), fmt(E.roc.A.auc, 2)], [E.nom_B, pct(accB), pct(C.ref_B), fmt(E.roc.B.auc, 2)]] }, { firstLabel: 'Modèle' })}</div></div>
      <div class="grid g3 mt">
        <div class="card"><h3 style="color:#86efac">✓ Ce qu'on retient</h3><ul class="txt mt" style="margin-left:18px;display:grid;gap:8px">
          <li>Les deux modèles font <b>mieux que le hasard</b>, mais restent modestes : le football dépend de blessures, cartons, tactique et chance.</li>
          <li>Le modèle A est utile pour <b>classer</b> : 55 % de bons matchs pour les mieux classés contre 44 %.</li>
          <li>Le modèle B est <b>prudent</b> : il rate beaucoup de victoires (rappel ≈ 31 %), la classe « victoire » étant minoritaire.</li>
          <li>Le Random Forest est plus stable qu'un arbre seul, mais la régression logistique, plus simple, fait presque aussi bien.</li></ul></div>
        <div class="card"><h3 style="color:#fcd34d">⚠ Limites</h3><ul class="txt mt" style="margin-left:18px;display:grid;gap:8px">
          <li>La probabilité de victoire vient de la forme de l'équipe, <b>pas des 11 joueurs choisis</b>.</li>
          <li>Données joueurs limitées à ${D.donnees.nb_matchs_joueurs} matchs sur une seule saison.</li>
          <li>Valeurs manquantes remplacées par la médiane dans les fichiers de départ.</li>
          <li>Blessures et fatigue connues seulement si l'entraîneur les indique.</li></ul></div>
        <div class="card"><h3 style="color:#7cb3ff">→ Améliorations</h3><ul class="txt mt" style="margin-left:18px;display:grid;gap:8px">
          <li>Plus de matchs avec données joueurs, sur plusieurs saisons.</li><li>Données de blessures et de charge de travail.</li>
          <li>Intégrer la qualité du XI choisi dans le modèle B.</li><li>Tenir compte des associations entre joueurs (complémentarité).</li></ul></div>
      </div>
      <div class="hero mt2" style="min-height:0;padding:36px 40px;text-align:center">
        <h1 style="font-size:30px;margin:0 0 10px">Le système <span>aide l'entraîneur</span> à décider, il ne le remplace pas.</h1>
        <p style="margin:0 auto">Merci pour votre attention.</p>
        <div class="hero-actions" style="justify-content:center"><button class="btn btn-primary" onclick="go('coach')">${icon('play')} Démonstration en direct</button><button class="btn btn-sec" onclick="go('accueil')">${icon('home')} Retour à l'accueil</button></div>
      </div>
    </div>`;
  }
});
