/* 3D county map for "Market vs. its neighbors".
   Drawn inside #map3dHost on the map screen. Counties are raised blocks:
   height = loans made in the selected year, color = the measure picked on the screen
   (same colors as the legend). Clicking a county pins it, like the old flat map did.
   Uses the county-stats rows the page already loaded (no new query).
   three.js r147 and OrbitControls are vendored in /vendor. */
(function () {
  'use strict';
  const VENDOR = ['/vendor/three.min.js', '/vendor/OrbitControls.js'];
  const CX = 210, CY = 388; // centre of the 420 x 776 map drawing
  const DIM = '#24353B';
  let loading = null, V = null, last = null;

  function loadScripts() {
    if (window.THREE && window.THREE.OrbitControls) return Promise.resolve();
    if (loading) return loading;
    loading = VENDOR.reduce((p, src) => p.then(() => new Promise((ok, fail) => {
      const s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = () => { loading = null; fail(new Error('Could not load ' + src)); }; document.head.appendChild(s);
    })), Promise.resolve());
    return loading;
  }

  function css() {
    if (document.getElementById('m3d-css')) return;
    const st = document.createElement('style'); st.id = 'm3d-css';
    st.textContent = `
.map3d-host{position:relative;height:clamp(460px,72vh,720px);background:#0B1418;border-radius:14px;overflow:hidden;color:#EEF3F2;font-family:'Public Sans',system-ui,sans-serif}
.map3d-host canvas{display:block;width:100%;height:100%;touch-action:none}
.m3-msg{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:#9DB0B4;font-size:15px}
.m3-cl{position:absolute;transform:translate(-50%,-100%);font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7);pointer-events:none;white-space:nowrap;transition:opacity .4s}
.m3-cl.on{font-size:14px;color:#F5C979}
.m3-tip{position:absolute;pointer-events:none;padding:6px 10px;border-radius:8px;background:rgba(14,26,31,.92);border:1px solid rgba(255,255,255,.16);font-size:13px;font-weight:600;display:none;white-space:nowrap;z-index:2}
.m3-bar{position:absolute;left:12px;right:12px;bottom:12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;z-index:2}
.m3-bar button{font:600 14px 'Public Sans',sans-serif;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(14,26,31,.86);color:#EEF3F2;cursor:pointer}
.m3-bar button[aria-pressed=true]{background:#EEF3F2;color:#0B1418;border-color:#EEF3F2}
.m3-bar .m3-play{background:#F5B54A;color:#1B1405;border-color:#F5B54A;min-width:84px}
.m3-bar button:focus-visible{outline:3px solid #F5B54A;outline-offset:2px}
.m3-year{position:absolute;right:16px;top:10px;font:500 clamp(36px,6vw,64px)/1 'Newsreader',Georgia,serif;color:rgba(238,243,242,.9);pointer-events:none;text-shadow:0 4px 30px rgba(0,0,0,.6)}
.m3-home{position:absolute;left:12px;top:12px;z-index:2;font:600 14px 'Public Sans',sans-serif;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(14,26,31,.86);color:#EEF3F2;cursor:pointer}
.m3-home:focus-visible{outline:3px solid #F5B54A;outline-offset:2px}
@media(prefers-reduced-motion:reduce){.m3-cl{transition:none}}`;
    document.head.appendChild(st);
  }

  function unmount() {
    if (!V) return;
    V.dead = true; cancelAnimationFrame(V.raf); clearInterval(V.timer); clearTimeout(V.firstFly);
    if (V.ro) V.ro.disconnect();
    if (V.renderer) { V.renderer.dispose(); V.renderer.forceContextLoss(); }
    V = null;
  }

  // Called after every render of the map screen.
  function sync(d) {
    last = d;
    if (!d.host) { unmount(); return; }
    if (V && V.host !== d.host) unmount();
    if (!V) {
      css();
      V = { host: d.host, dead: false, ready: false };
      const v = V;
      d.host.innerHTML = '<div class="m3-msg">Loading the 3D map…</div>';
      loadScripts().then(() => { if (!v.dead) { build(v, last); update(v, last); } })
        .catch(() => { if (!v.dead) d.host.querySelector('.m3-msg').textContent = 'The 3D map could not load. Check your connection and reload the page.'; });
      return;
    }
    if (V.ready) update(V, d);
  }

  function build(v, d) {
    const THREE = window.THREE, host = v.host;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch (e) { host.querySelector('.m3-msg').textContent = 'This browser cannot show 3D graphics.'; v.dead = true; return; }
    host.innerHTML = '';
    v.renderer = renderer;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches; v.still = still;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1418'); scene.fog = new THREE.Fog('#0B1418', 800, 1700);
    const camera = new THREE.PerspectiveCamera(40, 1, 1, 4000);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: true, dampingFactor: .08, maxPolarAngle: 1.35, minDistance: 80, maxDistance: 1200 });
    scene.add(new THREE.HemisphereLight('#DCEFF2', '#0B1418', .6));
    const sun = new THREE.DirectionalLight('#FFF1DC', 1.0);
    sun.position.set(-260, 520, 300); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1400 });
    scene.add(sun);
    const rim = new THREE.DirectionalLight('#5FB8C8', .35); rim.position.set(300, 200, -400); scene.add(rim);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: '#0E1D23', roughness: .9 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -.5; sea.receiveShadow = true; scene.add(sea);
    const grid = new THREE.GridHelper(2400, 80, '#1D3640', '#142A31'); grid.position.y = -.3; scene.add(grid);

    function shapes(path) {
      const out = []; let s = null;
      path.replace(/([MLZ])([^MLZ]*)/g, (_, c, a) => {
        const n = a.trim() ? a.trim().split(/[ ,]+/).map(Number) : [];
        if (c === 'M') { s = new THREE.Shape(); out.push(s); s.moveTo(n[0] - CX, -(n[1] - CY)); for (let i = 2; i < n.length; i += 2) s.lineTo(n[i] - CX, -(n[i + 1] - CY)); }
        else if (c === 'L') for (let i = 0; i < n.length; i += 2) s.lineTo(n[i] - CX, -(n[i + 1] - CY));
        return '';
      });
      return out;
    }
    function box(path) {
      const n = path.match(/-?\d+(\.\d+)?/g).map(Number); let b = [1e9, 1e9, -1e9, -1e9];
      for (let i = 0; i < n.length; i += 2) b = [Math.min(b[0], n[i]), Math.min(b[1], n[i + 1]), Math.max(b[2], n[i]), Math.max(b[3], n[i + 1])];
      return b;
    }
    (d.backdrop || []).forEach(p => {
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes(p), { depth: 1.5, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#1A2B31', roughness: 1 }));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
    });

    const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; (parent || host).appendChild(e); return e; };
    const labels = el('div'); labels.setAttribute('aria-hidden', 'true');
    const tip = el('div', 'm3-tip');
    const year = el('div', 'm3-year'); year.setAttribute('aria-hidden', 'true');
    const home = el('button', 'm3-home'); home.type = 'button'; home.textContent = 'Show all of New Jersey';
    const bar = el('div', 'm3-bar'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Year');
    const play = el('button', 'm3-play', bar); play.type = 'button'; play.textContent = 'Play';
    d.years.forEach(y => { const b = el('button', '', bar); b.type = 'button'; b.dataset.y = y; b.textContent = y; b.onclick = () => { stopPlay(); last.onYear(y); }; });
    v.ui = { year, bar, home };

    const C = {}, pickables = [];
    Object.keys(d.counties).forEach(id => {
      const path = d.counties[id].path;
      const geo = new THREE.ExtrudeGeometry(shapes(path), { depth: 1, bevelEnabled: false });
      const mat = new THREE.MeshStandardMaterial({ color: '#8DB8C3', roughness: .5, metalness: .05 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.id = id;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .4 }));
      mesh.add(edges); scene.add(mesh); pickables.push(mesh);
      const b = box(path), lab = el('div', 'm3-cl', labels);
      lab.textContent = d.counties[id].n;
      C[id] = { mesh, mat, edges, lab, b, cx: (b[0] + b[2]) / 2 - CX, cz: (b[1] + b[3]) / 2 - CY,
        lx: d.counties[id].x - CX, lz: d.counties[id].y - CY, h: 1, th: 1, col: new THREE.Color('#8DB8C3'), tcol: new THREE.Color('#8DB8C3'), op: 1, top: 1 };
    });
    v.C = C;

    // camera flights
    v.flight = null;
    const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const fly = (p1, t1, ms) => { v.flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, start: performance.now(), ms: still ? 1 : ms }; };
    const HOME_P = new THREE.Vector3(40, 600, 640), HOME_T = new THREE.Vector3(0, 0, -10);
    v.flyTo = id => {
      if (!id || !C[id]) { fly(HOME_P.clone(), HOME_T.clone(), 1500); return; }
      const c = C[id], span = Math.max(c.b[2] - c.b[0], c.b[3] - c.b[1]), dist = Math.max(400, span * 4);
      fly(new THREE.Vector3(c.cx + dist * .2, c.th + dist * 1.0, c.cz + dist * .75), new THREE.Vector3(c.cx, c.th * .5, c.cz), 1600);
    };
    home.onclick = () => { v.autoSpin = false; last.onPick(null); };

    // play through the years
    function stopPlay() { v.playing = false; clearInterval(v.timer); play.textContent = 'Play'; }
    play.onclick = () => {
      if (v.playing) { stopPlay(); return; }
      v.playing = true; play.textContent = 'Pause';
      const ys = last.years; let i = last.year === ys.at(-1) ? 0 : ys.indexOf(last.year) + 1;
      last.onYear(ys[i]);
      v.timer = setInterval(() => { i++; if (i >= ys.length || v.dead) { stopPlay(); return; } last.onYear(ys[i]); }, 2200);
    };

    // hover and click
    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), cv = renderer.domElement;
    let downAt = null;
    v.autoSpin = !still; v.hover = null;
    const hit = e => {
      const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData.id : null;
    };
    cv.addEventListener('pointermove', e => {
      const id = hit(e); v.hover = id; cv.style.cursor = id ? 'pointer' : 'grab';
      if (id && e.pointerType === 'mouse') {
        const r = host.getBoundingClientRect();
        tip.style.display = 'block'; tip.textContent = last.tips[id] || '';
        tip.style.left = Math.max(8, Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 8)) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px';
      } else tip.style.display = 'none';
    });
    cv.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; v.autoSpin = false; });
    cv.addEventListener('pointerup', e => {
      if (!downAt) return; const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]); downAt = null;
      if (moved < 6) { const id = hit(e); if (id) last.onPick(id); }
    });
    cv.addEventListener('pointerleave', () => { v.hover = null; tip.style.display = 'none'; });

    const resize = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    v.ro = new ResizeObserver(resize); v.ro.observe(host); resize();

    camera.position.set(0, 1300, 60); controls.target.set(0, 0, 0);
    fly(HOME_P.clone(), HOME_T.clone(), 2800);
    v.pin = undefined;

    const tmp = new THREE.Vector3(), dim = new THREE.Color(DIM);
    function frame(now) {
      if (v.dead) return;
      v.raf = requestAnimationFrame(frame);
      if (v.flight) {
        const f = v.flight, k = Math.min(1, (now - f.start) / f.ms), e = ease(k);
        camera.position.lerpVectors(f.p0, f.p1, e); controls.target.lerpVectors(f.t0, f.t1, e); if (k >= 1) v.flight = null;
      }
      controls.autoRotate = v.autoSpin && !v.flight && !v.pinned; controls.autoRotateSpeed = .3;
      const k = still ? 1 : .07;
      Object.keys(C).forEach(id => {
        const c = C[id];
        c.h += (c.th - c.h) * k; c.mesh.scale.z = c.h; c.col.lerp(c.tcol, k); c.op += (c.top - c.op) * k;
        c.mat.color.copy(c.col).lerp(dim, (1 - c.op) * .85); c.edges.material.opacity = .4 * c.op;
        c.mat.emissive.set(id === v.pinned ? '#3A2A10' : id === v.hover ? '#1E3A40' : '#000000');
      });
      controls.update(); renderer.render(scene, camera);
      const w = host.clientWidth, h = host.clientHeight;
      Object.keys(C).forEach(id => {
        const c = C[id]; tmp.set(c.lx, c.h + 2, c.lz).project(camera);
        c.lab.style.opacity = tmp.z < 1 && c.op > .5 ? 1 : 0;
        c.lab.style.left = ((tmp.x + 1) / 2 * w) + 'px'; c.lab.style.top = ((1 - tmp.y) / 2 * h) + 'px';
        c.lab.classList.toggle('on', id === v.pinned);
      });
    }
    v.raf = requestAnimationFrame(frame);
    v.ready = true;
  }

  function update(v, d) {
    if (v.dead || !v.ready) return;
    const H = 80 / Math.max(1, d.maxLoans);
    Object.keys(v.C).forEach(id => {
      const c = v.C[id];
      c.th = Math.max(1.5, (d.loans[id] || 0) * H);
      c.tcol.set(d.fills[id] || '#3A4A50');
      c.top = !d.pin || id === d.pin || (d.near || []).includes(id) ? 1 : .2;
    });
    v.ui.year.textContent = d.year;
    v.ui.bar.querySelectorAll('[data-y]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.y === d.year)));
    v.ui.home.style.display = d.pin ? 'block' : 'none';
    v.pinned = d.pin || null;
    // fly only when the pinned county changes after the first draw
    if (v.pin === undefined && d.pin) {
      // first draw: sweep in over the whole state, then fly to the county the panel is showing
      const p = d.pin; v.firstFly = setTimeout(() => { if (!v.dead && v.pin === p) { v.autoSpin = false; v.flyTo(p); } }, v.still ? 0 : 3000);
    } else if (v.pin !== undefined && v.pin !== d.pin) { clearTimeout(v.firstFly); v.autoSpin = false; v.flyTo(d.pin); }
    v.pin = d.pin;
  }

  window.MME3D = { sync, unmount };
})();
