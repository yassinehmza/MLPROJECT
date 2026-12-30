/* =====================================================================
   stadium.js — stade 3D (Three.js) : terrain, tribunes, joueurs animés
   Repère : x = longueur (−52,5 → 52,5), z = largeur (−34 → 34), y = hauteur
   ===================================================================== */
const PITCH_L = 105, PITCH_W = 68;

function canvasTex(w, hh, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = hh;
  draw(c.getContext('2d'), w, hh);
  const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; return t;
}

function pitchTexture() {
  const M = 4, S = 18, W = (PITCH_L + 2 * M) * S, H = (PITCH_W + 2 * M) * S;
  return canvasTex(W, H, (x) => {
    const X = (m) => (m + M) * S, Y = (m) => (m + M) * S;
    // bandes de tonte
    const n = 18, bw = W / n;
    for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#1f5f26' : '#27702e'; x.fillRect(i * bw, 0, bw + 1, H); }
    // grain
    for (let i = 0; i < 60000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .045})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    // vignette légère
    const g = x.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, W * .7); g.addColorStop(0, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.22)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // lignes
    x.strokeStyle = 'rgba(255,255,255,.93)'; x.fillStyle = 'rgba(255,255,255,.93)'; x.lineWidth = .14 * S; x.lineCap = 'round';
    const line = (a, b, c, d) => { x.beginPath(); x.moveTo(X(a), Y(b)); x.lineTo(X(c), Y(d)); x.stroke(); };
    const rect = (a, b, w, hh) => x.strokeRect(X(a), Y(b), w * S, hh * S);
    const arc = (cx, cy, r, a0, a1) => { x.beginPath(); x.arc(X(cx), Y(cy), r * S, a0, a1); x.stroke(); };
    const dot = (cx, cy) => { x.beginPath(); x.arc(X(cx), Y(cy), .28 * S, 0, Math.PI * 2); x.fill(); };
    rect(0, 0, PITCH_L, PITCH_W); line(52.5, 0, 52.5, 68); arc(52.5, 34, 9.15, 0, Math.PI * 2); dot(52.5, 34);
    const a = Math.acos((16.5 - 11) / 9.15);
    rect(0, 34 - 20.16, 16.5, 40.32); rect(0, 34 - 9.16, 5.5, 18.32); dot(11, 34); arc(11, 34, 9.15, -a, a);
    rect(105 - 16.5, 34 - 20.16, 16.5, 40.32); rect(105 - 5.5, 34 - 9.16, 5.5, 18.32); dot(94, 34); arc(94, 34, 9.15, Math.PI - a, Math.PI + a);
    arc(0, 0, 1, 0, Math.PI / 2); arc(105, 0, 1, Math.PI / 2, Math.PI); arc(0, 68, 1, -Math.PI / 2, 0); arc(105, 68, 1, Math.PI, Math.PI * 1.5);
  });
}

function crowdTexture() {
  return canvasTex(1024, 256, (x, W, H) => {
    x.fillStyle = '#101726'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 16; r++) { x.fillStyle = r % 2 ? '#0d1320' : '#131b2c'; x.fillRect(0, r * 16, W, 16); }
    x.globalAlpha = .55;
    const cols = ['#cbd5e1', '#b91c1c', '#1d4ed8', '#b45309', '#15803d', '#6d28d9', '#334155', '#475569', '#64748b', '#94a3b8'];
    for (let r = 0; r < 16; r++) for (let c = 0; c < 128; c++) {
      if (Math.random() < .1) continue;
      x.fillStyle = cols[Math.floor(Math.random() * cols.length)];
      const px = c * 8 + Math.random() * 2, py = r * 16 + 3 + Math.random() * 2;
      x.fillRect(px, py + 5, 5, 7); x.beginPath(); x.arc(px + 2.5, py + 3, 2, 0, 7); x.fillStyle = '#8a6a50'; x.fill();
    }
  });
}

function adTexture() {
  return canvasTex(2048, 64, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0b1324'); g.addColorStop(.5, '#0e1e36'); g.addColorStop(1, '#0b1324'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.font = '800 34px Segoe UI, sans-serif'; x.textBaseline = 'middle';
    const items = [['XI PREDICT', '#34d399'], ['MACHINE LEARNING', '#60a5fa'], ['RÉGRESSION LOGISTIQUE', '#f9a8d4'], ['RANDOM FOREST', '#fdba74'], ['K-MEANS', '#c4b5fd']];
    let px = 20, i = 0; while (px < W) { const [t, c] = items[i++ % items.length]; x.fillStyle = c; x.fillText(t, px, H / 2 + 2); px += x.measureText(t).width + 70; x.fillStyle = '#334155'; x.fillText('•', px - 42, H / 2); }
  });
}

function glowTexture() {
  return canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
}

const shortName = (n) => {
  const t = n.split(' '); if (t.length === 1) return n;
  const parts = ['de', 'van', 'da', 'di', 'dos', 'del', 'der', 'el', 'le', 'von', 'ten', 'la'];
  let k = t.length - 1; while (k > 0 && parts.includes(t[k - 1].toLowerCase())) k--;
  const s = t.slice(k).join(' '); return s.length > 15 ? s.slice(0, 14) + '.' : s;
};

class Stadium {
  constructor(el, { onSelect } = {}) {
    this.el = el; this.onSelect = onSelect; this.players = new Map(); this.running = false; this.clock = new THREE.Clock();
    const w = el.clientWidth || 1000, hh = el.clientHeight || 700;
    const R = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(w, hh);
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .82;
    el.appendChild(R.domElement);
    this.labels = new THREE.CSS2DRenderer(); this.labels.setSize(w, hh); this.labels.domElement.className = 'label-layer'; el.appendChild(this.labels.domElement);

    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color(0x050913); sc.fog = new THREE.Fog(0x050913, 170, 330);
    this.camera = new THREE.PerspectiveCamera(38, w / hh, .5, 800);
    this.camera.position.set(0, 190, 250);
    const C = this.controls = new THREE.OrbitControls(this.camera, R.domElement);
    C.enableDamping = true; C.dampingFactor = .08; C.maxPolarAngle = Math.PI / 2.12; C.minDistance = 25; C.maxDistance = 260; C.target.set(0, 0, 4); C.autoRotateSpeed = .5;

    this.buildLights(); this.buildPitch(); this.buildStands(); this.buildGoals();
    this.glowTex = glowTexture();
    this.shared = {
      leg: new THREE.CylinderGeometry(.1, .085, .82, 10).translate(0, -.41, 0), shorts: new THREE.CylinderGeometry(.28, .25, .32, 14),
      torso: new THREE.CapsuleGeometry(.25, .42, 6, 14), arm: new THREE.CapsuleGeometry(.075, .48, 4, 8).translate(0, -.24, 0),
      head: new THREE.SphereGeometry(.14, 18, 14), hair: new THREE.SphereGeometry(.145, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      ring: new THREE.RingGeometry(.95, 1.25, 48), disc: new THREE.CircleGeometry(2.3, 32),
      skin: new THREE.MeshStandardMaterial({ color: 0xd9a77e, roughness: .7 }), hairM: new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: .9 }),
      sock: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: .6 }),
    };

    // interactions
    this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(); let down = null;
    R.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; this.stopAnim(); });
    R.domElement.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) this.pick(e); down = null; });
    R.domElement.addEventListener('pointermove', e => { const p = this.hit(e); R.domElement.style.cursor = p ? 'pointer' : 'grab'; });
    new ResizeObserver(() => this.resize()).observe(el);
  }

  /* ---------------------------------------------------------- décor */
  buildLights() {
    const sc = this.scene;
    sc.add(new THREE.HemisphereLight(0xcfe3ff, 0x0d2410, .4));
    const sun = this.sun = new THREE.DirectionalLight(0xfff6e8, 1.25);
    sun.position.set(45, 95, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 55, bottom: -55, near: 10, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    sc.add(sun);
    const fill = new THREE.DirectionalLight(0x9cc4ff, .35); fill.position.set(-60, 50, -50); sc.add(fill);
    // pylônes d'éclairage
    const glow = glowTexture();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const g = new THREE.Group(); g.position.set(sx * 72, 0, sz * 54);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(.5, .9, 46, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: .6, roughness: .4 })); mast.position.y = 23; g.add(mast);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7e0, emissiveIntensity: 2.2 }));
      panel.position.y = 47; panel.lookAt(new THREE.Vector3(-sx * 72, 0, -sz * 54).add(new THREE.Vector3(0, 47, 0))); panel.rotation.x -= .4; g.add(panel);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfff3d6, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.set(28, 28, 1); halo.position.y = 47; g.add(halo);
      sc.add(g);
    });
  }
  buildPitch() {
    const tex = pitchTexture(); tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(PITCH_L + 8, PITCH_W + 8), new THREE.MeshStandardMaterial({ map: tex, roughness: .92 }));
    pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; this.scene.add(pitch); this.pitch = pitch;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ color: 0x0f1f17, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; this.scene.add(ground);
    // panneaux LED autour du terrain
    const ad = adTexture(); ad.wrapS = THREE.RepeatWrapping;
    const adMat = new THREE.MeshStandardMaterial({ map: ad, emissive: 0xffffff, emissiveMap: ad, emissiveIntensity: .9, roughness: .5 });
    const mk = (len, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, .9, .25), adMat); m.position.set(x, .45, z); m.rotation.y = ry; this.scene.add(m); };
    mk(PITCH_L + 6, 0, -(PITCH_W / 2 + 5), 0); mk(PITCH_L + 6, 0, PITCH_W / 2 + 5, Math.PI);
    mk(PITCH_W - 10, -(PITCH_L / 2 + 6), 0, Math.PI / 2); mk(PITCH_W - 10, PITCH_L / 2 + 6, 0, -Math.PI / 2);
  }
  buildStands() {
    const crowd = crowdTexture(); crowd.wrapS = crowd.wrapT = THREE.RepeatWrapping; crowd.repeat.set(6, 1);
    const mat = new THREE.MeshStandardMaterial({ map: crowd, roughness: .95 });
    const conc = new THREE.MeshStandardMaterial({ color: 0x1a2233, roughness: .9 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: .4, roughness: .5, side: THREE.DoubleSide });
    const sides = [{ len: 128, d0: PITCH_W / 2 + 8, ry: 0 }, { len: 128, d0: PITCH_W / 2 + 8, ry: Math.PI }, { len: 86, d0: PITCH_L / 2 + 9, ry: -Math.PI / 2 }, { len: 86, d0: PITCH_L / 2 + 9, ry: Math.PI / 2 }];
    sides.forEach(({ len, d0, ry }) => {
      const g = new THREE.Group(); g.rotation.y = ry;
      const tiers = 14, step = 2.1, rise = 1.25;
      for (let t = 0; t < tiers; t++) {
        const L = len + t * 3.2;
        const m = new THREE.Mesh(new THREE.BoxGeometry(L, rise, step), [conc, conc, mat, conc, conc, mat]);
        m.position.set(0, .6 + t * rise, d0 + t * step); m.receiveShadow = true; g.add(m);
      }
      const back = new THREE.Mesh(new THREE.BoxGeometry(len + tiers * 3.2, tiers * rise + 6, 1), conc); back.position.set(0, (tiers * rise + 6) / 2, d0 + tiers * step + .5); g.add(back);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len + tiers * 3.2, .5, 22), roofM); roof.position.set(0, tiers * rise + 8, d0 + tiers * step - 9); roof.rotation.x = -.08; g.add(roof);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len + tiers * 3.2, .35, .35), new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x34d399, emissiveIntensity: 1.6 }));
      strip.position.set(0, tiers * rise + 7.6, d0 + tiers * step - 20); g.add(strip);
      // la rotation autour de y amène le côté local +z vers l'extérieur
      this.scene.add(g);
    });
  }
  buildGoals() {
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .2 });
    const net = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .28 });
    [-1, 1].forEach(s => {
      const g = new THREE.Group(); g.position.x = s * PITCH_L / 2;
      const post = new THREE.CylinderGeometry(.07, .07, 2.44, 10);
      [-3.66, 3.66].forEach(z => { const p = new THREE.Mesh(post, white); p.position.set(0, 1.22, z); p.castShadow = true; g.add(p); });
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 7.46, 10), white); bar.rotation.x = Math.PI / 2; bar.position.y = 2.44; bar.castShadow = true; g.add(bar);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44, 28, 9), net); back.position.set(s * 2, 1.22, 0); back.rotation.y = Math.PI / 2; g.add(back);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(2, 7.32, 7, 28), net); top.rotation.x = Math.PI / 2; top.position.set(s, 2.44, 0); g.add(top);
      [-3.66, 3.66].forEach(z => { const sd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.44, 7, 9), net); sd.position.set(s, 1.22, z); g.add(sd); });
      this.scene.add(g);
    });
  }

  /* ---------------------------------------------------------- joueurs */
  makePlayer(p, team) {
    const S = this.shared, g = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color: team.color, roughness: .55 });
    const shortsM = new THREE.MeshStandardMaterial({ color: p.pos === 'g' ? 0x111827 : 0x0f172a, roughness: .6 });
    const keeper = p.pos === 'g';
    const body = new THREE.Group(); g.add(body);
    const legs = [-.12, .12].map(x => { const l = new THREE.Mesh(S.leg, S.sock); l.position.set(x, .82, 0); l.castShadow = true; body.add(l); return l; });
    const sh = new THREE.Mesh(S.shorts, shortsM); sh.position.y = .92; sh.castShadow = true; body.add(sh);
    const torsoM = keeper ? new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: .55 }) : shirt;
    const torso = new THREE.Mesh(S.torso, torsoM); torso.position.y = 1.36; torso.castShadow = true; body.add(torso);
    const arms = [-1, 1].map(s => { const a = new THREE.Mesh(S.arm, torsoM); a.position.set(s * .35, 1.6, 0); a.rotation.z = s * .12; a.castShadow = true; body.add(a); return a; });
    const head = new THREE.Mesh(S.head, S.skin); head.position.y = 1.8; head.castShadow = true; body.add(head);
    const hair = new THREE.Mesh(S.hair, S.hairM); hair.position.y = 1.82; body.add(hair);
    body.scale.setScalar(2.1);
    const col = new THREE.Color(probColor(p.proba));
    const ring = new THREE.Mesh(S.ring, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .95, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .04; g.add(ring);
    const disc = new THREE.Mesh(S.disc, new THREE.MeshBasicMaterial({ map: this.glowTex, color: col, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = .03; g.add(disc);
    // étiquette HTML
    const div = document.createElement('div');
    div.className = 'ptag' + (team.side === 'away' ? ' opp' : '');
    div.addEventListener('pointerdown', e => e.stopPropagation());
    div.addEventListener('click', e => { e.stopPropagation(); this.onSelect && this.onSelect(p.id, team.side); });
    const label = new THREE.CSS2DObject(div); label.position.set(0, 4.6, 0); g.add(label);
    g.traverse(o => { o.userData.pid = p.id; o.userData.side = team.side; });
    const obj = { g, body, legs, arms, ring, disc, div, label, data: p, side: team.side, target: new THREE.Vector3(), face: 0, phase: Math.random() * 6, leaving: false, beam: null };
    this.updateLabel(obj, team);
    return obj;
  }
  updateLabel(o, team) {
    const p = o.data, pc = probColor(p.proba);
    o.div.innerHTML = `<div class="pt-card">${p.best ? '<span class="pt-star">★</span>' : ''}<span class="pt-num" style="background:${team.color}">${p.num}</span><span class="pt-name">${shortName(p.nom)}</span><span class="pt-prob" style="background:${pc}">${Math.round(p.proba * 100)}%</span></div>`;
    o.div.classList.toggle('best', !!p.best);
    const col = new THREE.Color(pc); o.ring.material.color.copy(col); o.disc.material.color.copy(col);
    if (p.best && !o.beam) {
      o.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 16, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      o.beam.position.y = 8; o.g.add(o.beam);
    } else if (!p.best && o.beam) { o.g.remove(o.beam); o.beam = null; }
  }

  /* Positions : chaque ligne (g, d, m, f) est répartie sur la largeur */
  layout(xi, side, both) {
    const X = both ? { g: -48, d: -35, m: -20, f: -6 } : { g: -46, d: -28, m: -8, f: 14 };
    const out = {};
    ['g', 'd', 'm', 'f'].forEach(pos => {
      const line = xi.filter(p => p.pos === pos), n = line.length, sp = n <= 1 ? 0 : Math.min(16, 58 / n);
      line.forEach((p, k) => {
        const z = (k - (n - 1) / 2) * sp, wing = n > 2 ? Math.abs(z) / 29 : 0;
        let x = X[pos] + (pos === 'd' ? wing * 4 : pos === 'm' ? -wing * 1.5 + (n >= 5 && Math.abs(z) < 8 ? (k % 2 ? 3 : -2) : 0) : 0);
        out[p.id] = side === 'home' ? [x, z] : [-x, -z];
      });
    });
    return out;
  }

  /* home/away = { name, color, side, xi: [...] } ; away peut être null */
  setTeams(home, away) {
    const both = !!(away && away.xi.length);
    const wanted = new Map();
    [[home, 'home'], [both ? away : null, 'away']].forEach(([t, side]) => {
      if (!t) return; t.side = side;
      const pos = this.layout(t.xi, side, both);
      t.xi.forEach(p => wanted.set(side + ':' + p.id, { p, t, xz: pos[p.id] }));
    });
    // départs
    this.players.forEach((o, key) => { if (!wanted.has(key) && !o.leaving) { o.leaving = true; o.target.set(o.side === 'home' ? -8 : 8, 0, PITCH_W / 2 + 6); o.div.style.opacity = '.0'; } });
    // arrivées / mises à jour
    let i = 0;
    wanted.forEach(({ p, t, xz }, key) => {
      let o = this.players.get(key);
      if (o && o.leaving) { this.scene.remove(o.g); o.label.element.remove(); this.players.delete(key); o = null; }
      if (!o) {
        o = this.makePlayer(p, t); this.players.set(key, o);
        o.g.position.set((t.side === 'home' ? -4 : 4) + (i % 3) * .8, 0, PITCH_W / 2 + 6 + Math.floor(i / 3) * 1.2);   // sortie du tunnel
        o.delay = i * .07; this.scene.add(o.g);
      } else { o.data = p; this.updateLabel(o, t); o.delay = 0; }
      o.idleFace = t.side === 'home' ? Math.PI / 2 : -Math.PI / 2;
      o.target.set(xz[0], 0, xz[1]); i++;
    });
  }
  highlight(pid, side) {
    this.players.forEach(o => {
      const sel = pid !== null && o.data.id === pid && o.side === side;
      o.div.classList.toggle('picked', sel); o.div.classList.toggle('dimmed', pid !== null && !sel);
      o.ring.scale.setScalar(sel ? 1.35 : 1);
    });
  }
  hit(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    this.ray.setFromCamera(this.mouse, this.camera);
    const objs = []; this.players.forEach(o => { if (!o.leaving) objs.push(o.body); });
    const h2 = this.ray.intersectObjects(objs, true)[0];
    return h2 ? h2.object.userData : null;
  }
  pick(e) { const u = this.hit(e); if (u && u.pid !== undefined) this.onSelect && this.onSelect(u.pid, u.side); else this.onSelect && this.onSelect(null); }

  /* ---------------------------------------------------------- caméra */
  /* distance minimale pour que tout le terrain (et les étiquettes) tienne dans l'image */
  fit(pos, target) {
    const dir = pos.clone().sub(target).normalize(), cam = this.camera.clone(), pts = [];
    [-55, 55].forEach(x => [-36, 36].forEach(z => [0, 5].forEach(y => pts.push(new THREE.Vector3(x, y, z)))));
    const ok = (d) => { cam.position.copy(target).addScaledVector(dir, d); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      return pts.every(p => { const v = p.clone().project(cam); return Math.abs(v.x) < .94 && v.y < .80 && v.y > -.92 && v.z < 1; }); };
    let lo = 20, hi = 420; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; }
    return target.clone().addScaledVector(dir, Math.max(hi, pos.distanceTo(target)));
  }
  view(name, dur = 1.6) {
    const V = { broadcast: [[0, 70, 60], [0, 0, 3]], top: [[0, 100, .1], [0, 0, 0]], tactic: [[-92, 34, 0], [4, 0, 0]], close: [[-30, 18, 34], [-22, 2, 0]], intro: [[0, 190, 250], [0, 0, 0]] }[name];
    if (!V) return;
    let p1 = new THREE.Vector3(...V[0]); const t1 = new THREE.Vector3(...V[1]);
    if (name === 'broadcast' || name === 'top') { const d0 = p1.distanceTo(t1); p1 = this.fit(p1.clone().sub(t1).setLength(1).add(t1), t1); if (p1.distanceTo(t1) < d0) p1 = new THREE.Vector3(...V[0]); }
    this.lastView = name; this.userMoved = false;
    this.anim = { p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1, t1, s: performance.now(), d: dur * 1000 };
  }
  stopAnim() { this.anim = null; this.userMoved = true; }
  setAutoRotate(on) { this.controls.autoRotate = on; }

  /* ---------------------------------------------------------- boucle */
  resize() {
    const w = this.el.clientWidth, hh = this.el.clientHeight; if (!w || !hh) return;
    this.renderer.setSize(w, hh); this.labels.setSize(w, hh); this.camera.aspect = w / hh; this.camera.updateProjectionMatrix();
    if (this.lastView && !this.userMoved && !this.anim) { clearTimeout(this._rz); this._rz = setTimeout(() => this.view(this.lastView, .6), 150); }
  }
  start() { if (this.running) return; this.running = true; this.clock.getDelta(); this.resize(); const loop = () => { if (!this.running) return; this.tick(); requestAnimationFrame(loop); }; loop(); }
  stop() { this.running = false; }
  tick() {
    const dt = Math.min(this.clock.getDelta(), .05), t = this.clock.elapsedTime;
    if (this.anim) {
      const k = clamp((performance.now() - this.anim.s) / this.anim.d, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.camera.position.lerpVectors(this.anim.p0, this.anim.p1, e); this.controls.target.lerpVectors(this.anim.t0, this.anim.t1, e);
      if (k >= 1) this.anim = null;
    }
    this.controls.update();
    const remove = [];
    this.players.forEach((o, key) => {
      if (o.delay > 0) { o.delay -= dt; return; }
      const pos = o.g.position, dx = o.target.x - pos.x, dz = o.target.z - pos.z, dist = Math.hypot(dx, dz);
      let face;
      if (dist > .15) {
        const sp = Math.min(dist, 16 * dt * (dist > 3 ? 1 : dist / 3 + .2));
        pos.x += dx / dist * sp; pos.z += dz / dist * sp; face = Math.atan2(dx, dz);
        const sw = Math.sin(t * 13 + o.phase) * .65; o.legs[0].rotation.x = sw; o.legs[1].rotation.x = -sw; o.arms[0].rotation.x = -sw * .8; o.arms[1].rotation.x = sw * .8;
        o.body.position.y = Math.abs(Math.sin(t * 13 + o.phase)) * .18;
      } else {
        if (o.leaving) { remove.push(key); return; }
        face = o.idleFace; o.legs.forEach(l => l.rotation.x *= .85); o.arms.forEach(a => a.rotation.x *= .85);
        o.body.position.y = Math.sin(t * 2 + o.phase) * .04;
      }
      let da = face - o.face; da = Math.atan2(Math.sin(da), Math.cos(da)); o.face += da * Math.min(1, dt * 8); o.body.rotation.y = o.face;
      o.disc.material.opacity = .45 + Math.sin(t * 2.5 + o.phase) * .12;
      if (o.beam) o.beam.material.opacity = .08 + Math.sin(t * 3) * .04;
    });
    remove.forEach(k => { const o = this.players.get(k); this.scene.remove(o.g); o.label.element.remove(); this.players.delete(k); });
    this.renderer.render(this.scene, this.camera); this.labels.render(this.scene, this.camera);
  }
}
