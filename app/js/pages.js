/* =====================================================================
   pages.js — Accueil, Données & EDA, Clustering
   ===================================================================== */

/* ------------------------------------------------------------- ACCUEIL */
registerPage({
  id: 'accueil', title: 'Accueil', heading: 'Prédiction du meilleur XI', crumb: 'Présentation du projet', icon: 'home', sec: 'Présentation',
  render(el) {
    const d = D.donnees, ev = D.evaluation;
    const nbJ = Object.values(D.effectifs).reduce((a, b) => a + b.length, 0);
    const steps = [['Données', 'eda'], ['Nettoyage', 'eda'], ['EDA', 'eda'], ['Clustering', 'clustering'], ['Variables', 'regression'], ['Train / test', 'regression'],
      ['Régression', 'regression'], ['Classification', 'classification'], ['Évaluation', 'evaluation'], ['Application', 'coach'], ['Conclusion', 'conclusion']];
    el.innerHTML = `<div class="wrap">
      <div class="hero">
        <svg class="hero-pitch" viewBox="0 0 105 68" style="stroke-width:.35">
          <rect x="0" y="0" width="105" height="68" fill="rgba(34,197,94,.25)" stroke="rgba(255,255,255,.7)"/>
          ${Array.from({ length: 6 }, (_, i) => `<rect x="${i * 17.5}" y="0" width="8.75" height="68" fill="rgba(255,255,255,.04)" stroke="none"/>`).join('')}
          <line x1="52.5" y1="0" x2="52.5" y2="68" stroke="rgba(255,255,255,.7)"/><circle cx="52.5" cy="34" r="9.15" stroke="rgba(255,255,255,.7)"/>
          <rect x="0" y="13.84" width="16.5" height="40.32" stroke="rgba(255,255,255,.7)"/><rect x="88.5" y="13.84" width="16.5" height="40.32" stroke="rgba(255,255,255,.7)"/>
          ${[[5, 34], [18, 12], [16, 27], [16, 41], [18, 56], [33, 18], [31, 34], [33, 50], [46, 14], [48, 34], [46, 54]].map(([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="1.9" fill="${i ? '#34d399' : '#f59e0b'}" stroke="#fff" stroke-width=".4"><animate attributeName="r" values="1.9;2.4;1.9" dur="${2 + i % 3 * .4}s" repeatCount="indefinite"/></circle>`).join('')}
        </svg>
        <div class="hero-content">
          <span class="eyebrow"><i></i> Projet Machine Learning · Saison 2024-2025</span>
          <h1>Quels <span>11 joueurs</span> aligner pour gagner le prochain match ?</h1>
          <p>Avant un match, l'entraîneur doit choisir 11 joueurs parmi plus de 20. Notre système prédit quels joueurs ont le plus de chances de
          faire un bon match, compose automatiquement la meilleure formation et estime la probabilité de victoire.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" onclick="go('coach')">${icon('play')} Lancer le Coach IA 3D</button>
            <button class="btn btn-sec" onclick="go('eda')">${icon('book')} Parcourir l'analyse</button>
          </div>
        </div>
      </div>

      <div class="grid g4 mt">
        ${[['Matchs analysés', d.fixtures[0].toLocaleString('fr-FR'), '7 compétitions européennes + Botola Pro', COL.blue],
           ['Lignes joueur-match', d.players[0].toLocaleString('fr-FR'), `${d.joueurs_gardes.toLocaleString('fr-FR')} conservées après nettoyage`, COL.green],
           ['Joueurs dans l\'application', nbJ.toLocaleString('fr-FR'), `${D.equipes_app.length} équipes disponibles`, COL.violet],
           ['AUC du modèle de victoire', fmt(ev.roc.B.auc, 2), `Modèle joueur : AUC ${fmt(ev.roc.A.auc, 2)}`, COL.orange]].map(([l, v, f, c]) =>
          `<div class="card kpi"><div class="k-label"><i class="k-dot" style="background:${c};box-shadow:0 0 10px ${c}"></i>${l}</div><div class="k-val">${v}</div><div class="k-foot">${f}</div></div>`).join('')}
      </div>

      <div class="sec-title"><span class="n">PROBLÈME</span><h2>Un problème découpé en 4 sous-problèmes</h2><p>Il n'existe pas de colonne « meilleure équipe » dans les données.</p></div>
      <div class="grid g4">
        ${[['Clustering', 'Non supervisé', 'Quels sont les profils de joueurs ?', 'aucune', 'K-means, hiérarchique, DBSCAN', COL.violet, 'cluster', 'clustering'],
           ['Régression', 'Supervisé', 'Quelle note aura le joueur ?', 'note (continue)', 'Linéaire, polynomiale', COL.cyan, 'regression', 'regression'],
           ['Modèle A', 'Classification binaire', 'Le joueur va-t-il faire un bon match ?', '1 si note ≥ 7', ev.nom_A, COL.green, 'user', 'classification'],
           ['Modèle B', 'Classification binaire', 'L\'équipe va-t-elle gagner ?', '1 si victoire', ev.nom_B, COL.orange, 'trophy', 'classification']].map(([t, ty, q, y, m, c, ic, pg]) =>
          `<div class="card problem-card" style="cursor:pointer" onclick="go('${pg}')"><div class="pc-ico" style="background:${c}22;color:${c}">${icon(ic)}</div>
           <h4>${t}</h4><div class="tag" style="margin-top:6px">${ty}</div><div class="q">${q}</div>
           <dl><dt>Cible y</dt><dd>${y}</dd><dt>Modèle</dt><dd>${m}</dd></dl></div>`).join('')}
      </div>
      <div class="note ok mt"><span class="ico">⚽</span><div>À la fin, le <b>modèle A</b> classe les joueurs et compose le meilleur XI parmi 5 formations, et le <b>modèle B</b> estime la probabilité de victoire à partir de la forme des deux équipes.</div></div>

      <div class="sec-title"><span class="n">DÉMARCHE</span><h2>Le pipeline du projet</h2><p>Cliquez sur une étape pour l'ouvrir.</p></div>
      <div class="card"><div class="timeline">${steps.map(([s, pg], i) => `<div class="tl-step" onclick="go('${pg}')"><div class="tl-dot">${i + 1}</div><span>${s}</span></div>`).join('')}</div></div>
    </div>`;
  }
});

/* ------------------------------------------------------------- DONNÉES & EDA */
registerPage({
  id: 'eda', title: 'Données & EDA', heading: 'Données, nettoyage et analyse exploratoire', crumb: 'Étapes 1 · 2 · 3', icon: 'data', sec: 'Analyse', num: '1-3',
  render(el) {
    const d = D.donnees, e = D.eda;
    el.innerHTML = `<div class="wrap">
      <div class="sec-title"><span class="n">01</span><h2>Les données</h2><p>Trois fichiers CSV, saison 2024-2025.</p></div>
      <div class="grid g3">
        ${[['fixtures', d.fixtures, 'Une ligne = un match', COL.blue, '7 compétitions : ' + d.competitions.join(', ')],
           ['players', d.players, 'Une ligne = un joueur dans un match', COL.green, `Seulement ${d.nb_matchs_joueurs} matchs (Ligue des Champions et début de Premier League)`],
           ['standings', d.standings, 'Classement final de chaque compétition', COL.orange, 'Utilisé uniquement pour l\'EDA (sinon fuite de données)']].map(([n, s, t, c, f]) =>
          `<div class="card kpi"><div class="k-label"><i class="k-dot" style="background:${c}"></i><span style="font-family:var(--mono)">${n}.csv</span></div>
          <div class="k-val">${s[0].toLocaleString('fr-FR')}<small>lignes · ${s[1]} col.</small></div><div class="k-foot" style="color:#b6c2d6">${t}</div><div class="k-foot">${f}</div></div>`).join('')}
      </div>

      <div class="sec-title"><span class="n">02</span><h2>Nettoyage : un problème caché</h2></div>
      <div class="grid g-2-1">
        <div class="card"><p class="txt">Les fichiers étaient déjà « nettoyés », mais les valeurs manquantes avaient été remplacées par la <b>médiane</b> :</p>
          <ul class="txt" style="margin:10px 0 0 18px"><li><b>goals</b> ne vaut jamais 0 (minimum = 1) : la colonne est inutilisable et supprimée.</li>
          <li>Les remplaçants <b>non entrés en jeu</b> avaient des statistiques fictives (81 min, note 6,9, 26 passes…). On les détecte et on les supprime.</li>
          <li>Colonnes supprimées : <code>penalty_committed</code>, <code>penalty_won</code>, <code>goals</code>, <code>passes_key</code>, <code>season</code>.</li></ul></div>
        <div class="card"><h3>Lignes joueurs</h3><div class="chart-box short"><canvas id="c-clean"></canvas></div></div>
      </div>

      <div class="sec-title"><span class="n">03</span><h2>Analyse exploratoire</h2></div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><div><h3>Résultats des matchs</h3><div class="sub">L'équipe à domicile gagne plus souvent → variable « domicile » utile.</div></div></div><div class="chart-box"><canvas id="c-res"></canvas></div></div>
        <div class="card"><div class="card-head"><div><h3>Nombre de buts par match</h3><div class="sub">Distribution sur les ${d.fixtures[0].toLocaleString('fr-FR')} matchs.</div></div></div><div class="chart-box"><canvas id="c-buts"></canvas></div></div>
      </div>
      <div class="card mt"><div class="card-head"><div><h3>Agrégation par compétition <span class="tag">groupby</span></h3><div class="sub">Buts moyens, % de victoires à domicile et % de nuls.</div></div></div>
        ${htmlTable(e.ligues, { bars: { 0: COL.grey, 1: COL.blue, 2: COL.green, 3: COL.orange }, firstLabel: 'Compétition', fmtCol: { 0: v => v, 2: v => fmt(v, 1) + ' %', 3: v => fmt(v, 1) + ' %' } })}</div>
      <div class="grid g2 mt">
        <div class="card"><div class="card-head"><div><h3>Distribution des notes</h3><div class="sub">En vert : « bon match » (note ≥ 7). ${fmt(e.part_bon_match_tit, 1)} % des titulaires → cible du modèle A <b>équilibrée</b>.</div></div></div><div class="chart-box"><canvas id="c-notes"></canvas></div></div>
        <div class="card"><div class="card-head"><div><h3>Notes des titulaires par poste</h3><div class="sub">Boîte = 50 % central, trait blanc = médiane, point = moyenne.</div></div></div>
          ${boxplotSVG(Object.entries(e.box_postes).map(([k, v]) => ({ label: k, q: v.slice(0, 5), mean: v[5], color: POSTE_COLORS[k] })), { min: 3, max: 10, ref: 7 })}</div>
      </div>
      <div class="grid g-1-2 mt">
        <div class="card"><h3>Les bons joueurs font-ils gagner ?</h3><div class="sub">Note moyenne des 11 titulaires selon le résultat.</div>
          ${boxplotSVG(Object.entries(e.xi_resultat).map(([k, v]) => ({ label: `${k} (${v.count})`, q: v.q, mean: v.mean, color: { 'Défaite': COL.red, 'Nul': COL.grey, 'Victoire': COL.green }[k] })), { min: 6, max: 8, hh: 260 })}</div>
        <div class="card"><h3>Pourquoi c'est la question clé</h3>
          <div class="grid g3 mt">${Object.entries(e.xi_resultat).map(([k, v]) => `<div class="kpi" style="padding:0"><div class="k-label">${k}</div><div class="k-val" style="color:${{ 'Défaite': '#fca5a5', 'Nul': '#cbd5e1', 'Victoire': '#86efac' }[k]}">${fmt(v.mean, 2)}</div><div class="k-foot">écart-type ${fmt(v.std, 2)}</div></div>`).join('')}</div>
          <p class="txt mt">Les équipes qui gagnent ont un XI nettement mieux noté : choisir les joueurs susceptibles de faire un bon match est donc un objectif logique.</p>
          <div class="note warn mt"><span class="ico">⚠️</span><div>La note est donnée <b>après</b> le match, et la victoire elle-même augmente les notes : c'est une <b>corrélation</b>, pas une preuve de causalité.</div></div></div>
      </div>
      <div class="grid g-1-2 mt">
        <div class="card"><h3>Corrélations dans le classement</h3><div class="sub">Valeurs ramenées par match.</div><div id="heat-corr" class="mt"></div></div>
        <div class="card"><h3>Ce qu'on en retient</h3><p class="txt mt">La <b>différence de buts</b> est très liée aux points : buts marqués et encaissés sont de bons indicateurs de la force d'une équipe. On les réutilise pour la <b>forme</b> des équipes dans le modèle B.</p>
          <div class="note warn mt"><span class="ico">🚫</span><div><b>Fuite de données évitée :</b> le classement est celui de la <b>fin de saison</b>. L'utiliser pour prédire un match d'octobre reviendrait à connaître le futur : il sert uniquement à l'EDA.</div></div></div>
      </div>
    </div>`;

    chart($('#c-clean', el), { type: 'doughnut', data: { labels: ['Conservées', 'Remplaçants non entrés (supprimés)'], datasets: [{ data: [d.joueurs_gardes, d.pas_joue], backgroundColor: [COL.green, COL.red], borderWidth: 0, hoverOffset: 6 }] },
      options: { cutout: '68%', plugins: { legend: { position: 'bottom' } } } });
    chart($('#c-res', el), { type: 'bar', data: { labels: e.resultats.labels, datasets: [{ data: e.resultats.pct, backgroundColor: [COL.blue, COL.grey, COL.orange], barPercentage: .55 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmt(c.raw, 1) + ' % des matchs' } } }, scales: { y: { ticks: { callback: v => v + ' %' } }, x: { grid: { display: false } } } } });
    chart($('#c-buts', el), { type: 'bar', data: { labels: e.buts.labels, datasets: [{ data: e.buts.values, backgroundColor: c => gradient(c.chart.ctx, '#60a5fa', '#1d4ed8'), barPercentage: .9, categoryPercentage: .95 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, title: { display: true, text: 'Buts' } }, y: { title: { display: true, text: 'Matchs' } } } } });
    chart($('#c-notes', el), { type: 'bar', data: { labels: e.notes_hist.labels, datasets: [{ data: e.notes_hist.values, backgroundColor: e.notes_hist.labels.map(v => v >= 7 ? COL.green : '#3b82f6aa'), barPercentage: 1, categoryPercentage: .9, borderRadius: 2 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { title: c => 'Note ' + c[0].label } } }, scales: { x: { grid: { display: false }, ticks: { autoSkip: false, callback: (v, i) => e.notes_hist.labels[i] % 1 === 0 ? e.notes_hist.labels[i] : '' } }, y: {} } } });

    const c = e.corr, n = c.columns.length, hc = $('#heat-corr', el);
    let s = `<div class="heat" style="grid-template-columns:96px repeat(${n},1fr)"><div class="h"></div>${c.columns.map(x => `<div class="h">${x.replace('goals_', 'b_')}</div>`).join('')}`;
    c.rows.forEach((r, i) => { s += `<div class="h l">${c.index[i]}</div>` + r.map(v => `<div style="background:${v >= 0 ? `rgba(59,130,246,${Math.abs(v) * .85})` : `rgba(249,115,22,${Math.abs(v) * .85})`};color:${Math.abs(v) > .5 ? '#fff' : '#cbd5e1'}">${fmt(v, 2)}</div>`).join(''); });
    hc.innerHTML = s + '</div>';
  }
});

/* ------------------------------------------------------------- CLUSTERING */
function clusterNames() {
  const m = D.clustering.moyennes, cols = m.columns, iS = cols.indexOf('shots_total'), iT = cols.indexOf('tackles_total');
  const off = m.rows.reduce((b, r, i) => r[iS] > m.rows[b][iS] ? i : b, 0);
  const rec = m.rows.reduce((b, r, i) => (i !== off && r[iT] > m.rows[b === off ? (off + 1) % m.rows.length : b][iT]) ? i : b, (off + 1) % m.rows.length);
  return m.index.map((_, i) => i === off ? 'Offensifs' : i === rec ? 'Récupérateurs' : 'Intermédiaires');
}
registerPage({
  id: 'clustering', title: 'Clustering', heading: 'Clustering : les profils de joueurs', crumb: 'Étape 4 · Apprentissage non supervisé', icon: 'cluster', sec: 'Analyse', num: '4',
  render(el) {
    const C = D.clustering, names = clusterNames();
    el.innerHTML = `<div class="wrap">
      <div class="grid g-2-1">
        <div class="card"><div class="card-head"><div><h3>Nuage 3D des ${C.n} joueurs <span class="tag violet">ACP 3 composantes</span></h3>
          <div class="sub">Projection des 6 variables normalisées (${fmt((C.pca_var[0] + C.pca_var[1] + C.pca_var[2]) * 100, 0)} % de variance expliquée). Faites tourner, survolez un point.</div></div>
          <div class="seg" id="c3d-mode"><button class="on" data-m="kmeans">K-means</button><button data-m="poste">Poste réel</button><button data-m="dbscan">DBSCAN</button><button data-m="hier">Hiérarchique</button></div></div>
          <div class="c3d" id="c3d"><div class="c3d-legend" id="c3d-legend"></div></div></div>
        <div class="card"><h3>La démarche</h3>
          <p class="txt mt">On regroupe les joueurs qui se ressemblent <b>sans utiliser leur poste</b>, puis on vérifie si les groupes correspondent aux postes.</p>
          <p class="txt mt">Variables : ${C.var_profil.map(v => `<code>${v}</code>`).join(', ')} (moyennes par match, titulaires avec ≥ 4 matchs, gardiens exclus).</p>
          <div class="note mt"><span class="ico">📏</span><div>On <b>normalise</b> (StandardScaler) car ces algorithmes utilisent des distances : sinon les passes (jusqu'à 150) écraseraient les tirs (0 à 8).</div></div>
          <h3 class="mt2">Joueurs atypiques (bruit DBSCAN)</h3><div class="chips mt">${C.atypiques.map(n => `<span class="chip">${n}</span>`).join('')}</div></div>
      </div>

      <div class="sec-title"><span class="n">4.1</span><h2>K-means : choix de K</h2><p>Inertie (méthode du coude) et indice de Davies-Bouldin (plus bas = mieux).</p></div>
      <div class="grid g2">
        <div class="card"><h3>Inertie</h3><div class="chart-box"><canvas id="c-inertie"></canvas></div></div>
        <div class="card"><h3>Indice de Davies-Bouldin</h3><div class="chart-box"><canvas id="c-db"></canvas></div></div>
      </div>
      <div class="note ok mt"><span class="ico">✅</span><div>L'indice chute fortement jusqu'à <b>K = 3</b> puis baisse lentement : c'est le coude, et c'est le plus interprétable (défense, milieu, attaque).</div></div>

      <div class="grid g2 mt">
        <div class="card"><h3>Profil moyen de chaque cluster</h3><div class="sub">Moyennes par match.</div><div class="mt">${htmlTable({ ...C.moyennes, index: C.moyennes.index.map((k, i) => `<span style="color:${CLUSTER_COLORS[i]}">●</span> ${k} · ${names[i]}`) }, { firstLabel: 'Cluster', fmtCol: { 6: v => v } })}</div></div>
        <div class="card"><h3>Clusters × postes réels</h3><div class="sub">Les groupes ne correspondent pas exactement aux postes : un milieu peut être offensif ou défensif.</div><div id="heat-ct" class="mt"></div></div>
      </div>
      <div class="grid g2 mt">
        <div class="card"><h3>Passes vs tirs par match</h3><div class="chart-box tall"><canvas id="c-scat"></canvas></div></div>
        <div class="card"><h3>Comparaison des 3 algorithmes</h3><div class="mt">${htmlTable(C.comparaison, { best: 0, firstLabel: 'Algorithme', fmtCol: { 0: v => v, 1: v => v, 2: v => v } })}</div>
          <ul class="txt mt" style="margin-left:18px"><li><b>K-means</b> retrouve des profils logiques : offensifs, récupérateurs et intermédiaires.</li>
          <li><b>Hiérarchique</b> (lien complet) met la grande majorité des joueurs dans un seul cluster.</li>
          <li><b>DBSCAN</b> ne trouve qu'un seul cluster dense (nuage continu) mais repère les <b>profils atypiques</b>.</li></ul>
          <div class="note ok mt"><span class="ico">🏆</span><div><b>K-means</b> est le plus adapté ici.</div></div></div>
      </div>
    </div>`;

    chart($('#c-inertie', el), { type: 'line', data: { labels: C.Ks, datasets: [{ data: C.inertie, borderColor: COL.blue, backgroundColor: c => gradient(c.chart.ctx, '#3b82f640', '#3b82f600'), fill: true, tension: .35, pointRadius: C.Ks.map(k => k === C.K ? 7 : 4), pointBackgroundColor: C.Ks.map(k => k === C.K ? COL.green : COL.blue) }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: 'K' } } } } });
    chart($('#c-db', el), { type: 'line', data: { labels: C.Ks, datasets: [{ data: C.db, borderColor: COL.violet, backgroundColor: c => gradient(c.chart.ctx, '#a78bfa40', '#a78bfa00'), fill: true, tension: .35, pointRadius: C.Ks.map(k => k === C.K ? 7 : 4), pointBackgroundColor: C.Ks.map(k => k === C.K ? COL.green : COL.violet) }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: 'K' } } } } });
    chart($('#c-scat', el), { type: 'scatter', data: { datasets: C.moyennes.index.map((k, i) => ({ label: `Cluster ${k} · ${names[i]}`, data: C.points.filter(p => p[3] === i).map(p => ({ x: p[6], y: p[7], n: p[0], t: p[1] })), backgroundColor: CLUSTER_COLORS[i] + 'cc', pointRadius: 4, pointHoverRadius: 7 })) },
      options: { plugins: { tooltip: { callbacks: { label: c => `${c.raw.n} (${c.raw.t}) : ${c.raw.x} passes, ${c.raw.y} tirs` } } }, scales: { x: { title: { display: true, text: 'Passes par match' } }, y: { title: { display: true, text: 'Tirs par match' } } } } });

    const ct = C.crosstab, mx = Math.max(...ct.rows.flat());
    let s = `<div class="heat" style="grid-template-columns:150px repeat(${ct.columns.length},1fr)"><div class="h"></div>${ct.columns.map(x => `<div class="h">${x}</div>`).join('')}`;
    ct.rows.forEach((r, i) => { s += `<div class="h l"><span style="color:${CLUSTER_COLORS[i]}">●&nbsp;</span>${names[i]}</div>` + r.map(v => `<div style="background:rgba(52,211,153,${(v / mx * .8).toFixed(2)});font-weight:700;font-size:14px;padding:14px 4px">${v}</div>`).join(''); });
    $('#heat-ct', el).innerHTML = s + '</div>';

    this.c3d = new Cluster3D($('#c3d', el), names);
    $$('#c3d-mode button', el).forEach(b => b.onclick = () => { $$('#c3d-mode button', el).forEach(x => x.classList.toggle('on', x === b)); this.c3d.setMode(b.dataset.m); });
  },
  onShow() { this.c3d && this.c3d.start(); },
  onHide() { this.c3d && this.c3d.stop(); },
});
