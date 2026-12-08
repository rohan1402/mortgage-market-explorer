/* 3D county view for "Market vs. its neighbors".
   Opens full screen over the page. Counties are raised blocks: height = loans made,
   color = denial rate. Uses the county-stats rows the page already loaded (no new query).
   three.js r147 and OrbitControls are vendored in /vendor and loaded only when opened. */
(function () {
  'use strict';
  const VENDOR = ['/vendor/three.min.js', '/vendor/OrbitControls.js'];
  const STOPS = ['#1F8A99', '#4FB3A3', '#E9C46A', '#F4A261', '#E76F51'];
  const NO_DATA = '#3A4A50', DIM = '#1A2B31';
  const CX = 210, CY = 388; // centre of the 420 x 776 map drawing
  let loading = null, view = null;

  function loadScripts() {
    if (window.THREE && window.THREE.OrbitControls) return Promise.resolve();
    if (loading) return loading;
    loading = VENDOR.reduce((p, src) => p.then(() => new Promise((ok, fail) => {
      const s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = () => fail(new Error('Could not load ' + src)); document.head.appendChild(s);
    })), Promise.resolve());
    return loading;
  }

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtN = n => Number.isFinite(n) ? n.toLocaleString('en-US') : 'Not available';
  const fmtP = n => Number.isFinite(n) ? n.toFixed(1) + '%' : 'Not enough data';

  function css() {
    if (document.getElementById('m3d-css')) return;
    const st = document.createElement('style'); st.id = 'm3d-css';
    st.textContent = `
#m3d{position:fixed;inset:0;z-index:50;background:#0B1418;color:#EEF3F2;font:16px/1.5 'Public Sans',system-ui,sans-serif;overflow:hidden}
#m3d *{box-sizing:border-box}
#m3d .scene{position:absolute;inset:0}#m3d canvas{display:block;width:100%;height:100%;touch-action:none}
#m3d .pnl{position:absolute;background:rgba(14,26,31,.86);border:1px solid rgba(255,255,255,.14);border-radius:14px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#m3d .top{left:16px;top:16px;padding:16px 18px;max-width:min(430px,calc(100vw - 32px))}
#m3d h2{margin:0;font:500 clamp(22px,3vw,30px)/1.1 'Newsreader',Georgia,serif}
#m3d .top p{margin:6px 0 0;font-size:14px;color:#9DB0B4}
#m3d button{font:600 15px 'Public Sans',sans-serif;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#EEF3F2;cursor:pointer}
#m3d button[aria-pressed=true]{background:#EEF3F2;color:#0B1418;border-color:#EEF3F2}
#m3d button:focus-visible{outline:3px solid #F5B54A;outline-offset:2px}
#m3d .ctrl{left:50%;bottom:16px;transform:translateX(-50%);padding:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;max-width:calc(100vw - 32px)}
#m3d .play{background:#F5B54A;color:#1B1405;border-color:#F5B54A;min-width:110px}
#m3d .close{right:16px;top:16px;background:#EEF3F2;color:#0B1418}
#m3d .legend{right:16px;top:76px;padding:14px 16px;font-size:13px;width:220px}
#m3d .legend b{display:block;margin-bottom:8px}
#m3d .ramp{height:10px;border-radius:5px;background:linear-gradient(90deg,${STOPS.join(',')})}
#m3d .ends{display:flex;justify-content:space-between;color:#9DB0B4;margin-top:4px}
#m3d .legend p{margin:8px 0 0;color:#9DB0B4}
#m3d .nd{display:inline-block;width:10px;height:10px;border-radius:2px;background:${NO_DATA};margin-right:6px;vertical-align:-1px}
#m3d .year{position:absolute;right:24px;bottom:84px;font:500 clamp(48px,8vw,96px)/1 'Newsreader',Georgia,serif;color:rgba(238,243,242,.9);pointer-events:none;text-shadow:0 4px 30px rgba(0,0,0,.6)}
#m3d .tip{position:absolute;pointer-events:none;padding:6px 10px;border-radius:8px;background:rgba(14,26,31,.92);border:1px solid rgba(255,255,255,.14);font-size:14px;font-weight:600;display:none;white-space:nowrap}
#m3d .card{right:16px;top:262px;width:300px;padding:16px 18px;display:none;box-shadow:0 20px 50px rgba(0,0,0,.5)}
#m3d .card h3{margin:0 0 4px;padding-right:56px;font:500 26px/1.1 'Newsreader',Georgia,serif}
#m3d .row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.14);font-size:14px}
#m3d .row span:last-child{font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
#m3d .note{margin:8px 0 0;font-size:13px;color:#9DB0B4}
#m3d .card .x{position:absolute;right:6px;top:6px;min-height:36px;padding:4px 10px;border:none;font-size:13px;color:#9DB0B4}
#m3d .back{left:16px;top:170px;display:none}
#m3d .cl{position:absolute;transform:translate(-50%,-100%);font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7);pointer-events:none;white-space:nowrap;transition:opacity .4s}
#m3d .cl.on{font-size:14px;color:#F5C979}
#m3d .msg{position:absolute;inset:0;display:grid;place-items:center;color:#9DB0B4;text-align:center;padding:24px}
@media(max-width:700px){#m3d .legend{display:none}#m3d .top p{display:none}#m3d .year{bottom:auto;top:150px;right:16px;font-size:44px}#m3d .card{top:auto;bottom:84px;left:16px;right:16px;width:auto}#m3d .back{top:130px}}
@media(prefers-reduced-motion:reduce){#m3d .cl{transition:none}}`;
    document.head.appendChild(st);
  }

  function shell(d) {
    const el = document.createElement('div'); el.id = 'm3d';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '3D county map');
    el.innerHTML = `<div class="scene"></div><div class="labels" aria-hidden="true"></div>
<div class="top pnl"><h2>New Jersey home loans, in 3D</h2>
<p>${esc(d.purposeLabel)} loans. Taller block = more loans made. Color = denial rate. Drag to spin, scroll to zoom, click a county to fly in.</p></div>
<button class="close pnl" type="button">Close 3D view</button>
<div class="legend pnl"><b>Denial rate</b><div class="ramp"></div><div class="ends"><span>${d.lo}%</span><span>${d.hi}%</span></div>
<p>Block height shows loans made that year.</p><p><span class="nd"></span>Fewer than ${esc(d.minSample)} decided applications</p></div>
<button class="back pnl" type="button">← All of New Jersey</button>
<div class="card pnl" aria-live="polite"></div><div class="tip"></div><div class="year"></div>
<div class="ctrl pnl" role="group" aria-label="Year"><button class="play" type="button">▶ Play</button></div>
<div class="msg">Loading the 3D map…</div>`;
    document.body.appendChild(el);
    return el;
  }

  function open(d) {
    if (view) return;
    css();
    const el = shell(d), q = s => el.querySelector(s), prevFocus = document.activeElement;
    document.documentElement.style.overflow = 'hidden';
    const state = { closed: false };
    view = { el, close };
    q('.close').addEventListener('click', close);
    const onKey = e => { if (e.key === 'Escape') { if (state.sel) state.home(); else close(); } };
    window.addEventListener('keydown', onKey);
    q('.close').focus();
    function close() {
      if (state.closed) return; state.closed = true;
      cancelAnimationFrame(state.raf); clearInterval(state.timer);
      if (state.ro) state.ro.disconnect();
      if (state.renderer) { state.renderer.dispose(); state.renderer.forceContextLoss(); }
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      el.remove(); view = null;
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      if (d.onClose) d.onClose();
    }
    loadScripts().then(() => { if (!state.closed) build(d, el, state); })
      .catch(() => { q('.msg').textContent = 'The 3D view could not load. Close it to use the regular map.'; });
  }

  function build(d, el, S) {
    const q = s => el.querySelector(s), THREE = window.THREE;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch (e) { q('.msg').textContent = 'This browser cannot show 3D graphics. Close this to use the regular map.'; return; }
    q('.msg').remove();
    S.renderer = renderer;
    const host = q('.scene'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const IDS = Object.keys(d.counties), NAMES = Object.fromEntries(IDS.map(id => [id, d.counties[id].n]));
    const NB = Object.fromEntries(IDS.map(id => [id, d.counties[id].nb || []]));

    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1418'); scene.fog = new THREE.Fog('#0B1418', 700, 1500);
    const camera = new THREE.PerspectiveCamera(42, 1, 1, 4000);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: true, dampingFactor: .08, maxPolarAngle: 1.35, minDistance: 80, maxDistance: 1100 });
    scene.add(new THREE.HemisphereLight('#BFE3EA', '#0B1418', .55));
    const sun = new THREE.DirectionalLight('#FFF1DC', 1.05);
    sun.position.set(-260, 520, 300); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1400 });
    scene.add(sun);
    const rim = new THREE.DirectionalLight('#5FB8C8', .35); rim.position.set(300, 200, -400); scene.add(rim);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: '#0E1D23', roughness: .9 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -.5; sea.receiveShadow = true; scene.add(sea);
    const grid = new THREE.GridHelper(2400, 80, '#1D3640', '#142A31'); grid.position.y = -.3; scene.add(grid);

    // SVG path (M/L/Z) -> THREE shapes; svg x,y -> world x,z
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

    // Height scale: the biggest county-year for this purpose reaches 80 units, so years compare fairly.
    let maxLoans = 1;
    d.years.forEach(y => IDS.forEach(id => { maxLoans = Math.max(maxLoans, d.stats(y, [id]).loans || 0); }));
    const H = 80 / maxLoans;

    const C = {}, pickables = [], labels = q('.labels');
    IDS.forEach(id => {
      const path = d.counties[id].path;
      const geo = new THREE.ExtrudeGeometry(shapes(path), { depth: 1, bevelEnabled: false });
      const mat = new THREE.MeshStandardMaterial({ color: NO_DATA, roughness: .45, metalness: .1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.id = id;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .35 }));
      mesh.add(edges); scene.add(mesh); pickables.push(mesh);
      const b = box(path), lab = document.createElement('div');
      lab.className = 'cl'; lab.textContent = NAMES[id]; labels.appendChild(lab);
      C[id] = { mesh, mat, edges, lab, b, cx: (b[0] + b[2]) / 2 - CX, cz: (b[1] + b[3]) / 2 - CY,
        lx: d.counties[id].x - CX, lz: d.counties[id].y - CY, h: 1, th: 1, col: new THREE.Color(NO_DATA), tcol: new THREE.Color(NO_DATA), op: 1, top: 1 };
    });

    const ramp = v => {
      if (!Number.isFinite(v)) return new THREE.Color(NO_DATA);
      const t = Math.max(0, Math.min(1, (v - d.lo) / (d.hi - d.lo))) * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(t));
      return new THREE.Color(STOPS[i]).lerp(new THREE.Color(STOPS[i + 1]), t - i);
    };
    const denOf = s => s.decisions >= d.minSample ? s.den : null;

    let year = d.year, playing = false, hover = null;
    S.sel = null;
    function applyYear() {
      IDS.forEach(id => { const s = d.stats(year, [id]); C[id].th = Math.max(1.5, (s.loans || 0) * H); C[id].tcol.copy(ramp(denOf(s))); });
      q('.year').textContent = year;
      el.querySelectorAll('[data-y]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.y === year)));
      if (S.sel) fillCard(S.sel);
    }
    function focus() { IDS.forEach(id => { C[id].top = !S.sel || id === S.sel || NB[S.sel].includes(id) ? 1 : .15; }); }

    d.years.forEach(y => { const b = document.createElement('button'); b.type = 'button'; b.dataset.y = y; b.textContent = y; b.onclick = () => { stop(); year = y; applyYear(); }; q('.ctrl').appendChild(b); });
    const playBtn = q('.play');
    function stop() { playing = false; clearInterval(S.timer); playBtn.textContent = '▶ Play'; }
    playBtn.onclick = () => {
      if (playing) { stop(); return; }
      playing = true; playBtn.textContent = '❚❚ Pause';
      let i = year === d.years.at(-1) ? 0 : d.years.indexOf(year) + 1; year = d.years[i]; applyYear();
      S.timer = setInterval(() => { i++; if (i >= d.years.length) { stop(); return; } year = d.years[i]; applyYear(); }, 1600);
    };

    let flight = null;
    const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const fly = (p1, t1, ms) => { flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, start: performance.now(), ms: still ? 1 : ms }; };
    const HOME_P = new THREE.Vector3(60, 640, 700), HOME_T = new THREE.Vector3(0, 0, -20);
    function pick(id) {
      S.sel = id; focus(); fillCard(id); autoSpin = false;
      const c = C[id], span = Math.max(c.b[2] - c.b[0], c.b[3] - c.b[1]), dist = Math.max(330, span * 3.4);
      fly(new THREE.Vector3(c.cx + 70 + dist * .25, c.th + dist * 1.05, c.cz + dist * .7), new THREE.Vector3(c.cx + 70, c.th * .5, c.cz), 1800);
      q('.back').style.display = 'block';
    }
    S.home = function () { S.sel = null; focus(); q('.card').style.display = 'none'; q('.back').style.display = 'none'; fly(HOME_P.clone(), HOME_T.clone(), 1600); };
    q('.back').onclick = S.home;

    function fillCard(id) {
      const s = d.stats(year, [id]), nb = d.stats(year, NB[id]), prior = d.years.includes(year - 1) ? d.stats(year - 1, [id]) : null;
      const ranked = IDS.map(c => ({ c, n: d.stats(year, [c]).loans || 0 })).filter(r => r.n >= d.minSample).sort((a, b) => b.n - a.n);
      const rank = ranked.findIndex(r => r.c === id);
      const chg = prior ? d.change(s, prior, d.minSample) : null;
      const card = q('.card');
      card.innerHTML = `<button class="x" type="button">Close</button><h3>${esc(NAMES[id])} County</h3>
<div class="row"><span>Loans made in ${year}</span><span>${fmtN(s.loans)}</span></div>
<div class="row"><span>Denial rate</span><span>${fmtP(denOf(s))}</span></div>
<div class="row"><span>Neighbors' denial rate</span><span>${fmtP(denOf(nb))}</span></div>
<div class="row"><span>Rank for loans in NJ</span><span>${rank < 0 ? 'Not ranked' : (rank + 1) + ' of ' + ranked.length}</span></div>
${prior ? `<div class="row"><span>Loans vs. ${year - 1}</span><span>${Number.isFinite(chg) ? (chg > 0 ? '+' : '') + chg.toFixed(1) + '%' : 'Not enough data'}</span></div>` : ''}
<p class="note">Click a lit neighbor to fly over to it. Counts below ${esc(d.minSample)} are not ranked or rated.</p>`;
      card.querySelector('.x').onclick = S.home;
      card.style.display = 'block';
    }

    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), tip = q('.tip');
    let downAt = null, autoSpin = !still;
    const cv = renderer.domElement;
    function hit(e) {
      const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData.id : null;
    }
    cv.addEventListener('pointermove', e => {
      const id = hit(e); hover = id; cv.style.cursor = id ? 'pointer' : 'grab';
      if (id && e.pointerType === 'mouse') {
        const s = d.stats(year, [id]);
        tip.style.display = 'block'; tip.textContent = `${NAMES[id]} · ${fmtN(s.loans)} loans · ${fmtP(denOf(s))} denied`;
        tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px';
      } else tip.style.display = 'none';
    });
    cv.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; autoSpin = false; });
    cv.addEventListener('pointerup', e => { if (!downAt) return; const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]); downAt = null; if (moved < 6) { const id = hit(e); if (id) pick(id); } });
    cv.addEventListener('pointerleave', () => { hover = null; tip.style.display = 'none'; });

    function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    S.ro = new ResizeObserver(resize); S.ro.observe(host); resize();

    camera.position.set(0, 1300, 60); controls.target.set(0, 0, 0);
    applyYear(); IDS.forEach(id => C[id].col.copy(C[id].tcol));
    fly(HOME_P.clone(), HOME_T.clone(), 3200);
    if (d.selected && C[d.selected]) setTimeout(() => { if (!S.closed) pick(d.selected); }, still ? 0 : 2600);

    const v = new THREE.Vector3(), dim = new THREE.Color(DIM);
    function frame(now) {
      S.raf = requestAnimationFrame(frame);
      if (flight) { const k = Math.min(1, (now - flight.start) / flight.ms), e = ease(k); camera.position.lerpVectors(flight.p0, flight.p1, e); controls.target.lerpVectors(flight.t0, flight.t1, e); if (k >= 1) flight = null; }
      controls.autoRotate = autoSpin && !S.sel && !flight; controls.autoRotateSpeed = .35;
      const k = still ? 1 : .07;
      IDS.forEach(id => {
        const c = C[id];
        c.h += (c.th - c.h) * k; c.mesh.scale.z = c.h; c.col.lerp(c.tcol, k); c.op += (c.top - c.op) * k;
        c.mat.color.copy(c.col).lerp(dim, 1 - c.op); c.edges.material.opacity = .35 * c.op;
        c.mat.emissive.set(id === S.sel ? '#3A2A10' : id === hover ? '#1E3A40' : '#000000');
      });
      controls.update(); renderer.render(scene, camera);
      const r = cv.getBoundingClientRect();
      IDS.forEach(id => {
        const c = C[id]; v.set(c.lx, c.h + 2, c.lz).project(camera);
        c.lab.style.opacity = v.z < 1 && c.op > .5 ? 1 : 0;
        c.lab.style.left = (r.left + (v.x + 1) / 2 * r.width) + 'px'; c.lab.style.top = (r.top + (1 - v.y) / 2 * r.height) + 'px';
        c.lab.classList.toggle('on', id === S.sel);
      });
    }
    S.raf = requestAnimationFrame(frame);
  }

  window.MME3D = { open };
})();
