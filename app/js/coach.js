/* =====================================================================
   coach.js — application « Coach IA » : composition du meilleur XI
   Reproduit la fonction meilleure_equipe() du notebook (section 10).
   ===================================================================== */

/* Modèle A (régression logistique) : imputation médiane → standardisation → sigmoïde */
function modelAInputs(p, dom, team, opp) {
  const v = { ...p, nb_matchs: p.nb, domicile: dom, pts_saison: D.formes[team].pts_saison, adv_pts_saison: D.formes[opp].pts_saison };
  ['g', 'd', 'm', 'f'].forEach(q => v['poste_' + q] = p.pos === q ? 1 : 0);
  return v;
}
function probaA(p, dom, team, opp) {
  const A = D.modeleA, v = modelAInputs(p, dom, team, opp);
  let z = A.intercept;
  A.features.forEach((f, i) => { const x = (v[f] === null || v[f] === undefined) ? A.median[i] : v[f]; z += A.coef[i] * (x - A.mean[i]) / A.scale[i]; });
  return 1 / (1 + Math.exp(-z));
}
function contributions(p, dom, team, opp) {
  const A = D.modeleA, v = modelAInputs(p, dom, team, opp);
  return A.features.map((f, i) => { const x = (v[f] === null || v[f] === undefined) ? A.median[i] : v[f]; return { f, c: A.coef[i] * (x - A.mean[i]) / A.scale[i], x }; });
}

/* Composition : pour chaque formation, les meilleurs joueurs de chaque poste ; on garde le meilleur total */
function bestXI(team, opp, dom, absents, minM, forced = 'auto') {
  const squad = D.effectifs[team].map(p => ({ ...p, proba: probaA(p, dom, team, opp) }));
  const elig = squad.filter(p => p.nb >= minM && !absents.has(p.id)).sort((a, b) => b.proba - a.proba);
  const scores = {}, picks = {}; let best = null;
  Object.entries(D.formations).forEach(([name, [d, m, f]]) => {
    const pick = []; let ok = true;
    [['g', 1], ['d', d], ['m', m], ['f', f]].forEach(([pos, n]) => { const c = elig.filter(p => p.pos === pos).slice(0, n); if (c.length < n) ok = false; pick.push(...c); });
    const sum = pick.reduce((a, p) => a + p.proba, 0);
    scores[name] = ok ? sum : null; picks[name] = pick;
    if (ok && (!best || sum > best.sum)) best = { name, pick, sum };
  });
  let chosen = best;
  if (forced !== 'auto') chosen = scores[forced] !== null ? { name: forced, pick: picks[forced], sum: scores[forced] } : null;
  if (chosen) { const top = chosen.pick.reduce((a, b) => b.proba > a.proba ? b : a); chosen.pick.forEach(p => p.best = p === top); }
  return { squad, elig, scores, chosen, auto: best };
}
const pWin = (team, opp, dom) => { const r = D.modeleB.proba[team] && D.modeleB.proba[team][opp]; return r ? r[dom ? 0 : 1] : null; };

registerPage({
  id: 'coach', title: 'Coach IA 3D', heading: 'Coach IA : composition du meilleur XI', crumb: 'Étape 10 · Application', icon: 'pitch', sec: 'Application', star: true, full: true,
  render(el) {
    const S = this.state = { team: 'Barcelona', opp: 'Inter', dom: 1, form: 'auto', minM: 3, showOpp: true, absents: new Map(), sel: null };
    if (!D.effectifs[S.team]) S.team = D.equipes_app[0];
    const leagueOf = (t) => D.formes[t] ? D.formes[t].ligue : 'Autres';
    const ORDER = ['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1', 'Botola Pro', 'UEFA Champions League'];
    const groupOpts = (teams) => {
      const g = {}; teams.forEach(t => { const l = leagueOf(t); (g[l] = g[l] || []).push(t); });
      return Object.keys(g).sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99).map(l =>
        `<optgroup label="${l === 'UEFA Champions League' ? 'Autres clubs (Ligue des Champions)' : l}">${g[l].sort().map(t => `<option value="${t}">${t}</option>`).join('')}</optgroup>`).join('');
    };
    el.innerHTML = `<div id="coach">
      <div class="c-panel">
        <div class="c-sec">
          <h4>Configuration du match</h4>
          <div class="field"><label>Mon équipe</label><select class="sel" id="s-team">${groupOpts(D.equipes_app)}</select></div>
          <div class="field"><label>Adversaire</label><select class="sel" id="s-opp">${groupOpts(Object.keys(D.formes))}</select></div>
          <div class="field"><label>Lieu du match</label><div class="toggle2" id="t-dom"><button data-v="1" class="on">🏠 Domicile</button><button data-v="0">✈️ Extérieur</button></div></div>
          <div class="field"><label>Formation</label><div class="form-pills" id="f-pills"><button data-f="auto" class="on">IA auto</button>${Object.keys(D.formations).map(f => `<button data-f="${f}">${f}</button>`).join('')}</div></div>
          <div class="field" style="margin-bottom:4px"><label style="display:flex;justify-content:space-between">Matchs joués minimum <b id="v-min" style="color:#fff;font-family:var(--mono)">3</b></label><input type="range" class="range" id="r-min" min="1" max="6" value="3"></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted);cursor:pointer;margin-top:8px"><input type="checkbox" id="c-opp" checked style="accent-color:#34d399"> Afficher l'XI adverse (si données disponibles)</label>
        </div>
        <div class="sq-head"><span id="sq-count">EFFECTIF</span><span>clic = détail · ● = absent</span></div>
        <div class="squad" id="squad"></div>
      </div>

      <div class="stage" id="stage">
        <div class="loading3d" id="loading3d">Chargement du stade 3D…</div>
        <div class="scoreboard" id="scoreboard"></div>
        <div class="verif-badge" id="verif" style="opacity:0"></div>
        <div class="legend-prob">Probabilité de « bon match » (note ≥ 7)<div class="grad"></div><div class="ticks"><span>40 %</span><span>50 %</span><span>58 %</span><span>66 %+</span></div></div>
        <div class="view-ctrl" id="views"><button data-v="broadcast" class="on">🎥 TV</button><button data-v="top">⬇ Dessus</button><button data-v="tactic">🥅 Tactique</button><button data-v="close">🔍 Proche</button><button data-v="rotate">⟳ Rotation</button></div>
      </div>

      <div class="c-panel right">
        <div class="right-scroll">
          <div class="pdetail" id="pdetail"></div>
          <div id="summary"></div>
        </div>
      </div>
    </div>`;

    $('#s-team', el).value = S.team; $('#s-opp', el).value = S.opp;
    $('#s-team', el).onchange = e => { S.team = e.target.value; if (S.opp === S.team) { S.opp = Object.keys(D.formes).find(t => t !== S.team); $('#s-opp', el).value = S.opp; } S.sel = null; this.update(); };
    $('#s-opp', el).onchange = e => { S.opp = e.target.value; if (S.opp === S.team) { S.opp = Object.keys(D.formes).find(t => t !== S.team); e.target.value = S.opp; } S.sel = null; this.update(); };
    $$('#t-dom button', el).forEach(b => b.onclick = () => { S.dom = +b.dataset.v; $$('#t-dom button', el).forEach(x => x.classList.toggle('on', x === b)); this.update(); });
    $$('#f-pills button', el).forEach(b => b.onclick = () => { S.form = b.dataset.f; $$('#f-pills button', el).forEach(x => x.classList.toggle('on', x === b)); this.update(); });
    $('#r-min', el).oninput = e => { S.minM = +e.target.value; $('#v-min', el).textContent = S.minM; this.update(); };
    $('#c-opp', el).onchange = e => { S.showOpp = e.target.checked; this.update(); };
    $$('#views button', el).forEach(b => b.onclick = () => {
      if (b.dataset.v === 'rotate') { const on = !b.classList.contains('on'); b.classList.toggle('on', on); this.stadium.setAutoRotate(on); return; }
      $$('#views button', el).forEach(x => { if (x.dataset.v !== 'rotate') x.classList.toggle('on', x === b); }); this.stadium.view(b.dataset.v);
    });
    this.el = el;
  },
  onShow() {
    if (!this.stadium) {
      // création différée : le conteneur doit avoir sa taille réelle
      requestAnimationFrame(() => {
        try {
          this.stadium = new Stadium($('#stage', this.el), { onSelect: (pid, side) => this.select(pid, side) });
          this.stadium.start(); this.stadium.view('broadcast', 2.8);
          $('#loading3d', this.el).style.opacity = 0;
          this.update();
        } catch (err) {
          console.error(err);
          $('#loading3d', this.el).innerHTML = `<div class="note warn" style="max-width:420px"><span class="ico">⚠️</span><div>Impossible d'initialiser la 3D (WebGL). Essayez avec Chrome ou Edge à jour.<br><small>${err.message}</small></div></div>`;
          this.update();
        }
      });
    } else this.stadium.start();
  },
  onHide() { this.stadium && this.stadium.stop(); },

  absSet() { const S = this.state; if (!S.absents.has(S.team)) S.absents.set(S.team, new Set()); return S.absents.get(S.team); },

  update() {
    const S = this.state, el = this.el, abs = this.absSet();
    const R = this.res = bestXI(S.team, S.opp, S.dom, abs, S.minM, S.form);
    // XI adverse
    this.resOpp = null;
    if (S.showOpp && D.effectifs[S.opp]) { const r2 = bestXI(S.opp, S.team, 1 - S.dom, new Set(), S.minM, 'auto'); if (r2.chosen) this.resOpp = r2; }
    const inXI = new Set(R.chosen ? R.chosen.pick.map(p => p.id) : []);
    const cHome = teamColor(S.team); let cAway = teamColor(S.opp); if (cAway === cHome) cAway = '#e5e7eb';
    this.colors = { home: cHome, away: cAway };

    // ---------- liste de l'effectif
    const order = { g: 0, d: 1, m: 2, f: 3 };
    const sq = [...R.squad].sort((a, b) => order[a.pos] - order[b.pos] || b.proba - a.proba);
    $('#sq-count', el).textContent = `EFFECTIF · ${R.squad.length} JOUEURS · ${abs.size} ABSENT${abs.size > 1 ? 'S' : ''}`;
    $('#squad', el).innerHTML = sq.map(p => {
      const cls = abs.has(p.id) ? 'out' : inXI.has(p.id) ? 'in' : p.nb < S.minM ? 'lowdata' : '';
      const selC = S.sel && S.sel.side === 'home' && S.sel.pid === p.id ? ' sel-p' : '';
      return `<div class="sq-row ${cls}${selC}" data-id="${p.id}" title="${p.nb < S.minM ? 'Moins de ' + S.minM + ' matchs : non sélectionnable' : ''}"><span class="pos pos-${p.pos}">${p.pos.toUpperCase()}</span>
        <span class="nm">${p.nom}<small>${p.nb} m.</small></span><span class="pr" style="color:${probColor(p.proba)}">${Math.round(p.proba * 100)}%</span><button class="st" title="Déclarer absent / disponible"></button></div>`;
    }).join('');
    $$('#squad .sq-row', el).forEach(r => {
      const id = +r.dataset.id;
      r.onclick = () => this.select(id, 'home');
      r.querySelector('.st').onclick = (e) => { e.stopPropagation(); abs.has(id) ? abs.delete(id) : abs.add(id); this.update(); };
    });

    // ---------- tableau d'affichage
    const pw = pWin(S.team, S.opp, S.dom);
    const crest = (n, c) => `<span class="crest" style="background:${c}">${initials(n)}</span>`;
    $('#scoreboard', el).innerHTML = `<div class="sb-team">${crest(S.team, cHome)}${S.team}</div>
      <div class="sb-mid"><b>${R.chosen ? R.chosen.name : '—'}</b><span>${S.dom ? 'Domicile' : 'Extérieur'}</span></div>
      <div class="sb-team">${S.opp}${crest(S.opp, cAway)}</div>`;

    // ---------- vérification notebook
    const V = D.verif, isRef = S.team === V.equipe && S.opp === V.adversaire && S.dom === 1 && S.form === 'auto' && S.minM === 3 && abs.size === 0;
    let same = false;
    if (isRef && R.chosen) { const m = new Map(R.chosen.pick.map(p => [p.nom, p.proba])); same = R.chosen.name === V.formation && V.xi.every(([n, pr]) => m.has(n) && Math.abs(m.get(n) - pr) < 1e-3); }
    $('#verif', el).style.opacity = same ? 1 : 0;
    $('#verif', el).textContent = '✓ Résultat identique au notebook (cellule 73) : même XI, mêmes probabilités';

    // ---------- terrain
    if (this.stadium) {
      this.stadium.setTeams(R.chosen ? { name: S.team, color: cHome, xi: R.chosen.pick } : { name: S.team, color: cHome, xi: [] },
        this.resOpp ? { name: S.opp, color: cAway, xi: this.resOpp.chosen.pick } : null);
      this.stadium.highlight(S.sel ? S.sel.pid : null, S.sel ? S.sel.side : null);
    }
    this.renderSummary(pw);
    if (S.sel) this.renderPlayer(); else $('#pdetail', el).classList.remove('on');
  },

  renderSummary(pw) {
    const S = this.state, R = this.res, el = this.el, fe = D.formes[S.team], fa = D.formes[S.opp];
    const pOpp = pWin(S.opp, S.team, 1 - S.dom);
    const C = 2 * Math.PI * 52, prev = this.prevPw ?? 0; this.prevPw = pw;
    let html = '';
    if (!R.chosen) {
      html += `<div class="err-box note warn"><span class="ico">⚠️</span><div><b>Pas assez de joueurs</b> pour former un XI ${S.form !== 'auto' ? 'en ' + S.form : 'complet'} avec au moins ${S.minM} matchs joués. Réduisez le minimum de matchs, réintégrez des absents ou choisissez « IA auto ».</div></div>`;
    }
    html += `<div class="c-sec"><h4>Probabilité de victoire <span class="tag orange">Modèle B · ${D.modeleB.type}</span></h4>
      <div class="gauge-wrap"><div class="gauge"><svg viewBox="0 0 120 120"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
        <circle cx="60" cy="60" r="52" stroke="rgba(148,163,184,.12)" stroke-width="10"/>
        <circle id="g-arc" cx="60" cy="60" r="52" stroke="url(#gg)" stroke-width="10" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - prev)}" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)"/></svg>
        <div class="g-val"><b id="g-num">${pw === null ? '—' : Math.round(prev * 100) + '%'}</b><span>victoire</span></div></div>
        <div class="g-side"><div class="t">Probabilité que <b style="color:#fff">${S.team}</b> gagne ${S.dom ? 'à domicile' : 'à l\'extérieur'} contre ${S.opp}, d'après la forme des deux équipes.</div>
        ${pOpp !== null ? `<div class="opp-p">Vue de ${S.opp} : <b>${pct(pOpp)}</b></div>` : ''}</div></div>
      <div class="note" style="margin-top:12px;font-size:11.5px;padding:10px 12px"><span class="ico" style="font-size:14px">ℹ️</span><div>Le modèle B utilise la forme des équipes, <b>pas</b> la liste des 11 : changer le XI ne change pas cette probabilité (limite discutée en conclusion).</div></div></div>`;

    const vals = Object.values(R.scores).filter(v => v !== null), mx = Math.max(...vals, 1), mn = Math.min(...vals, mx) - .15;
    html += `<div class="c-sec"><h4>Choix de la formation <span class="tag green">Modèle A</span></h4>
      <div class="sub" style="font-size:11.5px;color:var(--muted);margin:-4px 0 8px">Somme des probabilités des 11 joueurs. L'IA garde le meilleur total.</div>
      ${Object.entries(R.scores).map(([f, v]) => `<div class="fbar ${R.chosen && R.chosen.name === f ? 'win' : ''} ${v === null ? 'na' : ''}"><span class="lab">${f}</span><span class="trk"><i style="width:${v === null ? 0 : ((v - mn) / (mx - mn) * 100).toFixed(1)}%"></i></span><span class="val">${v === null ? 'n/d' : fmt(v, 2)}</span></div>`).join('')}
      ${R.chosen && R.auto && S.form !== 'auto' && R.auto.name !== S.form ? `<div style="font-size:11.5px;color:#fcd34d;margin-top:8px">L'IA aurait choisi ${R.auto.name} (+${fmt(R.auto.sum - R.chosen.sum, 2)}).</div>` : ''}</div>`;

    if (R.chosen) {
      const top = R.chosen.pick.find(p => p.best), avg = R.chosen.sum / 11;
      html += `<div class="c-sec"><h4>Résumé du XI</h4><div class="pd-stats" style="margin-top:0">
        <div class="pd-stat"><span>Proba moyenne</span><b style="color:${probColor(avg)}">${pct(avg)}</b></div>
        <div class="pd-stat"><span>Note moy. XI</span><b>${fmt(R.chosen.pick.reduce((a, p) => a + p.moy_rating, 0) / 11, 2)}</b></div>
        <div class="pd-stat"><span>Absents</span><b>${this.absSet().size}</b></div></div>
        ${top ? `<div style="margin-top:10px;font-size:12px;color:var(--muted);cursor:pointer" id="top-p">★ Joueur clé prédit : <b style="color:#fcd34d">${top.nom}</b> (${pct(top.proba)})</div>` : ''}</div>`;
    }
    const row = (lab, a, b, better) => { const t = Math.max(a, b, .01); return `<span class="cl" style="color:${better === 'l' ? '#86efac' : '#cbd5e1'}">${fmt(a, 2)}</span><span class="cm-lab">${lab}</span><span class="cr" style="color:${better === 'r' ? '#86efac' : '#cbd5e1'}">${fmt(b, 2)}</span>
      <span class="bar-l" style="background:linear-gradient(270deg,${this.colors.home},transparent);width:${a / t * 100}%;justify-self:end"></span><span></span><span class="bar-r" style="background:linear-gradient(90deg,${this.colors.away},transparent);width:${b / t * 100}%"></span>`; };
    const cmpR = (k, lowBetter) => { const a = fe[k], b = fa[k]; return a === b ? '' : ((a > b) !== !!lowBetter ? 'l' : 'r'); };
    html += `<div class="c-sec"><h4>Forme des équipes</h4>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px"><div><b>${S.team}</b><div class="serie" style="margin-top:5px">${fe.serie.split('').map(c => `<i class="${c}">${c}</i>`).join('')}</div></div>
      <div style="text-align:right"><b>${S.opp}</b><div class="serie" style="margin-top:5px;justify-content:flex-end">${fa.serie.split('').map(c => `<i class="${c}">${c}</i>`).join('')}</div></div></div>
      <div class="cmp">${row('Points (5 der.)', fe.pts_5, fa.pts_5, cmpR('pts_5'))}${row('Buts marqués (5)', fe.bp_5, fa.bp_5, cmpR('bp_5'))}${row('Buts encaissés (5)', fe.bc_5, fa.bc_5, cmpR('bc_5', true))}${row('Points / match saison', fe.pts_saison, fa.pts_saison, cmpR('pts_saison'))}</div>
      <div style="font-size:11px;color:var(--dim);margin-top:10px">Forme après le dernier match connu (${fe.nb} et ${fa.nb} matchs). V = victoire, N = nul, D = défaite.</div></div>`;
    $('#summary', el).innerHTML = html;
    const tp = $('#top-p', el); if (tp) tp.onclick = () => { const t = R.chosen.pick.find(p => p.best); this.select(t.id, 'home'); };
    // animation de la jauge
    requestAnimationFrame(() => {
      const arc = $('#g-arc', el); if (arc && pw !== null) arc.style.strokeDashoffset = C * (1 - pw);
      const num = $('#g-num', el); if (!num || pw === null) return;
      const t0 = performance.now(); const anim = (t) => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); num.textContent = Math.round((prev + (pw - prev) * e) * 100) + '%'; if (k < 1) requestAnimationFrame(anim); }; requestAnimationFrame(anim);
    });
  },

  select(pid, side = 'home') {
    const S = this.state;
    if (pid === null || (S.sel && S.sel.pid === pid && S.sel.side === side)) S.sel = null; else S.sel = { pid, side };
    $$('#squad .sq-row', this.el).forEach(r => r.classList.toggle('sel-p', !!S.sel && S.sel.side === 'home' && +r.dataset.id === S.sel.pid));
    this.stadium && this.stadium.highlight(S.sel ? S.sel.pid : null, S.sel ? S.sel.side : null);
    if (S.sel) { this.renderPlayer(); this.el.querySelector('.right-scroll').scrollTop = 0; } else $('#pdetail', this.el).classList.remove('on');
  },

  renderPlayer() {
    const S = this.state, home = S.sel.side === 'home';
    const team = home ? S.team : S.opp, opp = home ? S.opp : S.team, dom = home ? S.dom : 1 - S.dom;
    const res = home ? this.res : this.resOpp; if (!res) return;
    const p = res.squad.find(x => x.id === S.sel.pid); if (!p) { S.sel = null; return; }
    const color = home ? this.colors.home : this.colors.away;
    const abs = home && this.absSet().has(p.id), inXI = res.chosen && res.chosen.pick.some(x => x.id === p.id);
    const status = abs ? ['Absent (déclaré par l\'entraîneur)', 'red'] : inXI ? ['Titulaire dans le XI de l\'IA', 'green'] : p.nb < S.minM ? [`Données insuffisantes (< ${S.minM} matchs)`, ''] : ['Remplaçant', 'blue'];
    const ctr = contributions(p, dom, team, opp).filter(c => Math.abs(c.c) > .0005).sort((a, b) => Math.abs(b.c) - Math.abs(a.c)).slice(0, 8);
    const cm = Math.max(...ctr.map(c => Math.abs(c.c)), .01);
    const st = (l, v) => `<div class="pd-stat"><span>${l}</span><b>${v}</b></div>`;
    const el = $('#pdetail', this.el);
    el.innerHTML = `<div class="c-sec" style="background:linear-gradient(180deg,${color}1f,transparent)">
      <div class="pd-head"><div class="pd-num" style="background:${color}">${p.num}</div><div><div class="pd-name">${p.nom}</div><div class="pd-meta">${POS_NAME[p.pos]} · ${team}</div></div><button class="pd-close" title="Fermer">${icon('close')}</button></div>
      <div style="margin-top:12px"><span class="tag ${status[1]}">${status[0]}</span></div>
      <div class="pd-stats">
        <div class="pd-stat" style="grid-column:span 3;display:flex;align-items:center;justify-content:space-between"><div><span>Probabilité de bon match contre ${opp}</span><b style="font-size:24px;color:${probColor(p.proba)}">${pct(p.proba, 1)}</b></div><div style="text-align:right"><span>Modèle A</span><b style="font-size:12px;color:var(--muted)">${D.modeleA.type}</b></div></div>
        ${st('Note moyenne', fmt(p.moy_rating, 2))}${st('Forme (3 der.)', fmt(p.note_3_derniers, 2))}${st('Matchs', p.nb)}
        ${st('Minutes / m.', fmt(p.moy_minutes, 0))}${st('Titulaire', pct(p.moy_titulaire))}${st('Passes / m.', fmt(p.moy_passes_total, 1))}
        ${st('Duels gagnés', fmt(p.moy_duels_won, 1))}${st('Tirs cadrés', fmt(p.moy_shots_on, 2))}${st('Tacles', fmt(p.moy_tackles_total, 1))}
      </div>
      <h4 style="margin-top:16px">Dernières notes</h4><div class="mini-chart"><canvas id="pd-chart"></canvas></div>
      <h4 style="margin-top:14px">Pourquoi cette probabilité ?</h4>
      <div style="font-size:11px;color:var(--muted);margin:-4px 0 8px">Contribution de chaque variable au score de la régression logistique (vert = augmente, rouge = diminue).</div>
      ${ctr.map(c => `<div class="contrib"><span class="cn" title="${c.f}">${fl(c.f)}</span><span class="ct"><i style="${c.c >= 0 ? 'left:50%' : 'right:50%'};width:${Math.abs(c.c) / cm * 50}%;background:${c.c >= 0 ? '#22c55e' : '#ef4444'}"></i></span><span class="cv" style="color:${c.c >= 0 ? '#86efac' : '#fca5a5'}">${c.c >= 0 ? '+' : ''}${fmt(c.c, 2)}</span></div>`).join('')}
      ${home ? `<button class="btn btn-sec" id="pd-abs" style="width:100%;justify-content:center;margin-top:14px;padding:9px">${abs ? '✓ Réintégrer dans l\'effectif' : '✕ Déclarer absent (blessé, suspendu…)'}</button>` : ''}
    </div>`;
    el.classList.add('on');
    el.querySelector('.pd-close').onclick = () => this.select(null);
    const b = el.querySelector('#pd-abs'); if (b) b.onclick = () => { const a = this.absSet(); a.has(p.id) ? a.delete(p.id) : a.add(p.id); this.update(); };
    if (this.pdChart) this.pdChart.destroy();
    this.pdChart = new Chart(el.querySelector('#pd-chart'), {
      type: 'line', data: { labels: p.notes.map((_, i) => i + 1), datasets: [{ data: p.notes, borderColor: color, backgroundColor: color + '33', fill: true, tension: .3, pointRadius: 3, pointBackgroundColor: p.notes.map(v => v >= 7 ? '#22c55e' : '#ef4444') },
        { data: p.notes.map(() => 7), borderColor: '#f97316', borderDash: [4, 4], borderWidth: 1, pointRadius: 0 }] },
      options: { animation: { duration: 500 }, plugins: { legend: { display: false }, tooltip: { filter: i => i.datasetIndex === 0 } }, scales: { x: { display: false }, y: { suggestedMin: 5.5, suggestedMax: 8.5, ticks: { stepSize: 1 } } } }
    });
  },
});
