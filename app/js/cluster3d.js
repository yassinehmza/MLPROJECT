/* =====================================================================
   cluster3d.js — nuage de points 3D (ACP) des profils de joueurs
   ===================================================================== */
if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;

function circleSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.62, 'rgba(255,255,255,1)'); g.addColorStop(.75, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}

class Cluster3D {
  constructor(el, names) {
    this.el = el; this.names = names; this.mode = 'kmeans'; this.running = false;
    const w = el.clientWidth || 800, hh = el.clientHeight || 430;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(w, hh);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    el.prepend(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, w / hh, .1, 200);
    this.camera.position.set(9, 6.5, 11);
    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true; this.controls.autoRotate = true; this.controls.autoRotateSpeed = .8;
    this.controls.minDistance = 4; this.controls.maxDistance = 30;

    const P = D.clustering.points, S = 1.15;
    // centrage
    const m = [0, 1, 2].map(k => P.reduce((a, p) => a + p[8 + k], 0) / P.length);
    this.controls.target.set(0, 0, 0);
    const pos = new Float32Array(P.length * 3);
    P.forEach((p, i) => { pos[i * 3] = (p[8] - m[0]) * S; pos[i * 3 + 1] = (p[10] - m[2]) * S; pos[i * 3 + 2] = (p[9] - m[1]) * S; });
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length * 3), 3));
    this.points = new THREE.Points(this.geo, new THREE.PointsMaterial({ size: .32, vertexColors: true, map: circleSprite(), transparent: true, alphaTest: .2, depthWrite: false }));
    this.scene.add(this.points);

    // sol et axes
    const grid = new THREE.GridHelper(16, 16, 0x334155, 0x1e293b); grid.position.y = -4.2; this.scene.add(grid);
    const axes = [[[ -7, -4.2, 0], [7, -4.2, 0], 0x3b82f6], [[0, -4.2, -7], [0, -4.2, 7], 0x34d399], [[-7, -4.2, -7], [-7, 5, -7], 0xa78bfa]];
    axes.forEach(([a, b, c]) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); this.scene.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .7 }))); });

    // marqueur de survol
    this.marker = new THREE.Mesh(new THREE.RingGeometry(.22, .3, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true }));
    this.marker.visible = false; this.scene.add(this.marker);

    this.ray = new THREE.Raycaster(); this.ray.params.Points.threshold = .18; this.mouse = new THREE.Vector2();
    const cv = this.renderer.domElement;
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      this.ray.setFromCamera(this.mouse, this.camera);
      const hit = this.ray.intersectObject(this.points)[0];
      if (hit) {
        const p = P[hit.index], a = this.geo.attributes.position;
        this.marker.position.set(a.getX(hit.index), a.getY(hit.index), a.getZ(hit.index)); this.marker.visible = true;
        TT.show(`<b>${p[0]}</b><br>${p[1]} · ${p[2]}<br>Cluster K-means : <b style="color:${CLUSTER_COLORS[p[3]]}">${this.names[p[3]]}</b><br>${p[6]} passes · ${p[7]} tirs / match${p[4] === -1 ? '<br><span style="color:#fcd34d">★ profil atypique (DBSCAN)</span>' : ''}`, e.clientX, e.clientY);
        this.controls.autoRotate = false;
      } else { this.marker.visible = false; TT.hide(); }
    });
    cv.addEventListener('pointerleave', () => { this.marker.visible = false; TT.hide(); this.controls.autoRotate = true; });
    new ResizeObserver(() => { const w2 = el.clientWidth, h2 = el.clientHeight; if (!w2) return; this.renderer.setSize(w2, h2); this.camera.aspect = w2 / h2; this.camera.updateProjectionMatrix(); }).observe(el);
    this.setMode('kmeans');
  }
  setMode(mode) {
    this.mode = mode;
    const P = D.clustering.points, col = this.geo.attributes.color, c = new THREE.Color();
    let legend = [];
    P.forEach((p, i) => {
      let hex;
      if (mode === 'kmeans') hex = CLUSTER_COLORS[p[3]];
      else if (mode === 'poste') hex = POSTE_COLORS[p[2]];
      else if (mode === 'dbscan') hex = p[4] === -1 ? '#facc15' : '#475569';
      else hex = CLUSTER_COLORS[(p[5] + 3) % CLUSTER_COLORS.length];
      c.set(hex); col.setXYZ(i, c.r, c.g, c.b);
    });
    col.needsUpdate = true;
    const count = (f) => P.filter(f).length;
    if (mode === 'kmeans') legend = this.names.map((n, k) => [CLUSTER_COLORS[k], `${n} (${count(p => p[3] === k)})`]);
    else if (mode === 'poste') legend = ['Défenseur', 'Milieu', 'Attaquant'].map(n => [POSTE_COLORS[n], `${n} (${count(p => p[2] === n)})`]);
    else if (mode === 'dbscan') legend = [['#475569', `Cluster dense (${count(p => p[4] !== -1)})`], ['#facc15', `Bruit / atypiques (${count(p => p[4] === -1)})`]];
    else legend = [0, 1, 2].map(k => [CLUSTER_COLORS[(k + 3) % CLUSTER_COLORS.length], `Groupe ${k} (${count(p => p[5] === k)})`]);
    this.el.querySelector('.c3d-legend').innerHTML = legend.map(([c2, t]) => `<span><i style="background:${c2}"></i>${t}</span>`).join('');
  }
  start() {
    if (this.running) return; this.running = true;
    const loop = () => { if (!this.running) return; this.controls.update(); this.marker.lookAt(this.camera.position); this.renderer.render(this.scene, this.camera); requestAnimationFrame(loop); };
    loop();
  }
  stop() { this.running = false; TT.hide(); }
}
