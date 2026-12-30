/* =====================================================================
   main.js — démarrage de l'application
   ===================================================================== */
(function () {
  const ORDER = ['accueil', 'eda', 'clustering', 'regression', 'classification', 'evaluation', 'coach', 'conclusion'];
  PAGES.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  buildNav();
  const start = location.hash.slice(1);
  go(PAGES.some(p => p.id === start) ? start : 'accueil');

  // Navigation clavier (mode présentation) : ← →
  document.addEventListener('keydown', (e) => {
    if (['SELECT', 'INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { step(-1); e.preventDefault(); }
  });

  // Mode présentation : plein écran + barre latérale masquée
  $('#btn-present').onclick = () => {
    const app = document.body;
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); app.classList.add('present'); }
    else document.exitFullscreen();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('present'); });
})();
