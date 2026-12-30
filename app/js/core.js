/* =====================================================================
   core.js — utilitaires communs, navigation, thème des graphiques
   ===================================================================== */
const D = window.DATA;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 0) => (v === null || v === undefined) ? '—' : (v * 100).toFixed(d).replace('.', ',') + ' %';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const COL = { green: '#34d399', blue: '#3b82f6', cyan: '#22d3ee', orange: '#f97316', amber: '#f59e0b', red: '#ef4444', violet: '#a78bfa', grey: '#64748b', pink: '#f472b6' };
const CLUSTER_COLORS = ['#3b82f6', '#f97316', '#34d399', '#a78bfa', '#f472b6', '#facc15'];
const POSTE_COLORS = { 'Défenseur': '#3b82f6', 'Milieu': '#34d399', 'Attaquant': '#ef4444', 'Gardien': '#f59e0b' };
const POS_NAME = { g: 'Gardien', d: 'Défenseur', m: 'Milieu', f: 'Attaquant' };

/* Couleur selon une probabilité (rouge → ambre → vert) */
function probColor(p) {
  const stops = [[0.40, [239, 68, 68]], [0.50, [245, 158, 11]], [0.58, [132, 204, 22]], [0.66, [34, 197, 94]]];
  if (p <= stops[0][0]) return `rgb(${stops[0][1]})`;
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i], t = (p - a) / (b - a);
      return `rgb(${ca.map((c, k) => Math.round(c + (cb[k] - c) * t)).join(',')})`;
    }
  }
  return `rgb(${stops[stops.length - 1][1]})`;
}

/* Couleur d'équipe générée à partir du nom (aucun logo officiel) */
function teamColor(name) {
  let hsh = 0; for (const c of name) hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0;
  const palette = ['#3b82f6', '#ef4444', '#f59e0b', '#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fb923c', '#60a5fa', '#e879f9', '#facc15', '#2dd4bf'];
  return palette[hsh % palette.length];
}
const initials = (n) => n.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 3).toUpperCase();

/* Libellés lisibles des variables */
const FEAT_LABEL = {
  moy_rating: 'Note moyenne', moy_minutes: 'Minutes / match', moy_titulaire: 'Taux de titularisation',
  moy_passes_total: 'Passes / match', moy_duels_won: 'Duels gagnés / match', moy_shots_on: 'Tirs cadrés / match',
  moy_assists: 'Passes déc. / match', moy_tackles_total: 'Tacles / match', note_3_derniers: 'Forme (3 derniers)',
  nb_matchs: 'Matchs joués', domicile: 'Joue à domicile', pts_saison: 'Points / match équipe', adv_pts_saison: 'Points / match adversaire',
  poste_g: 'Poste : gardien', poste_d: 'Poste : défenseur', poste_m: 'Poste : milieu', poste_f: 'Poste : attaquant',
  pts_5: 'Points (5 derniers)', bp_5: 'Buts marqués (5 der.)', bc_5: 'Buts encaissés (5 der.)',
  bp_saison: 'Buts marqués (saison)', bc_saison: 'Buts encaissés (saison)',
  adv_pts_5: 'Adv. points (5 der.)', adv_bp_5: 'Adv. buts marqués (5)', adv_bc_5: 'Adv. buts encaissés (5)',
  adv_bp_saison: 'Adv. buts marqués', adv_bc_saison: 'Adv. buts encaissés',
};
const fl = (f) => FEAT_LABEL[f] || f;

/* Icônes (SVG en ligne) */
const ICON = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>',
  data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  cluster: '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="7" r="2.5"/><circle cx="12" cy="17" r="3.5"/>',
  regression: '<path d="M4 20L20 4M4 4v16h16"/><circle cx="8" cy="14" r="1"/><circle cx="12" cy="11" r="1"/><circle cx="16" cy="7" r="1"/>',
  classif: '<path d="M12 3v6M12 9l-6 5M12 9l6 5"/><rect x="3" y="14" width="6" height="6" rx="1.5"/><rect x="15" y="14" width="6" height="6" rx="1.5"/><circle cx="12" cy="3" r="1"/>',
  eval: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
  pitch: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/><path d="M2 9h3v6H2M22 9h-3v6h3"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 6h3v2a3 3 0 01-3 3M7 6H4v2a3 3 0 003 3"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  book: '<path d="M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24">${ICON[n] || ''}</svg>`;

/* --------------------------------------------------------- thème Chart.js */
Chart.defaults.color = '#8b9ab3';
Chart.defaults.borderColor = 'rgba(148,163,184,.10)';
Chart.defaults.font.family = '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif';
Chart.defaults.font.size = 11.5;
Chart.defaults.plugins.legend.labels.boxWidth = 10;
Chart.defaults.plugins.legend.labels.boxHeight = 10;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(9,14,25,.95)';
Chart.defaults.plugins.tooltip.borderColor = 'rgba(148,163,184,.25)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.plugins.tooltip.titleColor = '#fff';
Chart.defaults.plugins.tooltip.bodyColor = '#cbd5e1';
Chart.defaults.animation.duration = 900;
Chart.defaults.maintainAspectRatio = false;
Chart.defaults.elements.bar.borderRadius = 5;
Chart.defaults.scale.grid.drawTicks = false;
Chart.defaults.scale.ticks.padding = 6;

const charts = [];
function chart(canvas, cfg) { const c = new Chart(canvas, cfg); charts.push(c); return c; }
function gradient(ctx, c1, c2, vertical = true) {
  const g = vertical ? ctx.createLinearGradient(0, 0, 0, ctx.canvas.height) : ctx.createLinearGradient(0, 0, ctx.canvas.width, 0);
  g.addColorStop(0, c1); g.addColorStop(1, c2); return g;
}

/* Tooltip global (pour éléments HTML / SVG / 3D) */
const TT = {
  el: null,
  show(html, x, y) { this.el = this.el || $('#tooltip'); this.el.innerHTML = html; this.el.classList.add('on'); this.move(x, y); },
  move(x, y) { if (!this.el) return; const w = this.el.offsetWidth, hh = this.el.offsetHeight; this.el.style.left = Math.min(x + 14, innerWidth - w - 8) + 'px'; this.el.style.top = Math.min(y + 14, innerHeight - hh - 8) + 'px'; },
  hide() { this.el && this.el.classList.remove('on'); },
};

/* Tableau HTML à partir d'un objet {index, columns, rows} */
function htmlTable(t, opt = {}) {
  const { best = -1, bars = {}, fmtCol = {}, firstLabel = '' } = opt;
  const maxes = {};
  Object.keys(bars).forEach(ci => { maxes[ci] = Math.max(...t.rows.map(r => +r[ci] || 0)); });
  let s = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${firstLabel}</th>${t.columns.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>`;
  t.rows.forEach((r, i) => {
    s += `<tr class="${i === best ? 'best' : ''}"><td>${t.index[i]}</td>`;
    r.forEach((v, ci) => {
      const f = fmtCol[ci] ? fmtCol[ci](v) : (typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('fr-FR') : fmt(v, 3)) : (v ?? '—'));
      if (bars[ci] !== undefined && typeof v === 'number') s += `<td><span class="cellbar">${f}<i style="width:${(v / maxes[ci] * 100).toFixed(0)}%;background:${bars[ci]}"></i></span></td>`;
      else s += `<td>${f}</td>`;
    });
    s += '</tr>';
  });
  return s + '</tbody></table></div>';
}

/* Boxplot SVG */
function boxplotSVG(items, { min = 3, max = 10, w = 520, hh = 240, color = '#3b82f6', ref = null } = {}) {
  const pad = { l: 36, r: 12, t: 14, b: 30 }, iw = w - pad.l - pad.r, ih = hh - pad.t - pad.b;
  const y = v => pad.t + ih - (v - min) / (max - min) * ih;
  const bw = Math.min(70, iw / items.length * .45);
  let s = `<svg class="boxplot" viewBox="0 0 ${w} ${hh}" style="width:100%;height:auto;stroke-linecap:butt">`;
  for (let v = Math.ceil(min); v <= max; v += (max - min > 3 ? 1 : .25)) s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(148,163,184,.10)" stroke-width="1"/><text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${(+v.toFixed(2)).toString().replace('.', ',')}</text>`;
  if (ref !== null) s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(ref)}" y2="${y(ref)}" stroke="#f97316" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${w - pad.r}" y="${y(ref) - 6}" text-anchor="end" style="fill:#fdba74">seuil 7</text>`;
  items.forEach((it, i) => {
    const cx = pad.l + iw * (i + .5) / items.length, [mn, q1, md, q3, mx] = it.q, c = it.color || color;
    s += `<g class="bx" data-i="${i}"><line x1="${cx}" x2="${cx}" y1="${y(mx)}" y2="${y(q3)}" stroke="${c}" stroke-width="1.5" opacity=".7"/><line x1="${cx}" x2="${cx}" y1="${y(q1)}" y2="${y(mn)}" stroke="${c}" stroke-width="1.5" opacity=".7"/>
      <line x1="${cx - bw / 4}" x2="${cx + bw / 4}" y1="${y(mx)}" y2="${y(mx)}" stroke="${c}" stroke-width="1.5"/><line x1="${cx - bw / 4}" x2="${cx + bw / 4}" y1="${y(mn)}" y2="${y(mn)}" stroke="${c}" stroke-width="1.5"/>
      <rect x="${cx - bw / 2}" y="${y(q3)}" width="${bw}" height="${Math.max(1, y(q1) - y(q3))}" rx="6" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="1.5"/>
      <line x1="${cx - bw / 2}" x2="${cx + bw / 2}" y1="${y(md)}" y2="${y(md)}" stroke="#fff" stroke-width="2.5"/>
      ${it.mean !== undefined ? `<circle cx="${cx}" cy="${y(it.mean)}" r="3.5" fill="#fff" stroke="none"/>` : ''}
      <text x="${cx}" y="${hh - 8}" text-anchor="middle" style="fill:#cbd5e1;font-weight:600">${it.label}</text></g>`;
  });
  return s + '</svg>';
}

/* --------------------------------------------------------- navigation */
const PAGES = [];   // {id, title, crumb, icon, sec, render, onShow, onHide, full}
let current = null;
function registerPage(p) { PAGES.push(p); }

function buildNav() {
  const nav = $('#nav'); let sec = null;
  PAGES.forEach((p, i) => {
    if (p.sec !== sec) { sec = p.sec; nav.appendChild(h(`<div class="nav-sec">${sec}</div>`)); }
    const b = h(`<button class="nav-item ${p.star ? 'star' : ''}" data-id="${p.id}" title="${p.title}">${icon(p.icon)}<span>${p.title}</span>${p.star ? '<span class="nav-badge">3D</span>' : (p.num ? `<span class="nav-num">${p.num}</span>` : '')}</button>`);
    b.onclick = () => go(p.id);
    nav.appendChild(b);
  });
  const pipe = $('#pipeline');
  PAGES.forEach(p => { const s = h(`<div class="pipe-step" title="${p.title}"></div>`); s.onclick = () => go(p.id); pipe.appendChild(s); });
}

function go(id) {
  const p = PAGES.find(x => x.id === id); if (!p || p === current) return;
  if (current) { current.el.classList.remove('active'); current.onHide && current.onHide(); }
  if (!p.el) {
    p.el = h(`<section class="page ${p.full ? 'full' : ''}" id="page-${p.id}"></section>`);
    $('#pages').appendChild(p.el);
    p.render(p.el);
  }
  current = p;
  document.body.classList.toggle('rail', !!p.full);
  requestAnimationFrame(() => p.el.classList.add('active'));
  p.onShow && p.onShow();
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.id === id));
  const idx = PAGES.indexOf(p);
  $$('.pipe-step').forEach((s, i) => { s.classList.toggle('done', i < idx); s.classList.toggle('cur', i === idx); });
  $('#crumb').textContent = p.crumb; $('#page-title').textContent = p.heading || p.title;
  history.replaceState(null, '', '#' + id);
  TT.hide();
}
function step(d) { const i = PAGES.indexOf(current); const n = PAGES[clamp(i + d, 0, PAGES.length - 1)]; go(n.id); }

/* Lance une fonction quand l'élément devient visible (graphiques animés à l'affichage) */
function whenVisible(el, fn) {
  const io = new IntersectionObserver((es) => { es.forEach(e => { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: .15 });
  io.observe(el);
}
