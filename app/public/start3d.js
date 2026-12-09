/* Turning 3D New Jersey map: behind the start page cards, and the top 5 map on "A loan like mine".
   Options: wide (true = start page, map pushed right on wide screens), labels ({id: text} to label
   only some counties; left out = every county by name).
   Each county is a raised block: height = loans made in the selected year,
   color = denial rate (same colors as the 3D map on "Market vs. its neighbors").
   Uses the county-stats rows the page already loaded (no new query).
   Not clickable: it is a picture behind the page. three.js r147 is vendored in /vendor. */
(function () {
  'use strict';
  const CX = 210, CY = 388; // centre of the 420 x 776 map drawing
  let loading = null, V = null;

  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((ok, fail) => {
      const s = document.createElement('script'); s.src = '/vendor/three.min.js'; s.onload = ok;
      s.onerror = () => { loading = null; fail(new Error('Could not load three.js')); }; document.head.appendChild(s);
    });
    return loading;
  }

  function webgl() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }

  function shapes(d) {
    const T = window.THREE, out = []; let s = null;
    d.replace(/([MLZ])([^MLZ]*)/g, (_, c, a) => {
      const n = a.trim() ? a.trim().split(/[ ,]+/).map(Number) : [];
      if (c === 'M') { s = new T.Shape(); out.push(s); s.moveTo(n[0] - CX, -(n[1] - CY)); for (let i = 2; i < n.length; i += 2) s.lineTo(n[i] - CX, -(n[i + 1] - CY)); }
      else if (c === 'L') for (let i = 0; i < n.length; i += 2) s.lineTo(n[i] - CX, -(n[i + 1] - CY));
      return '';
    });
    return out;
  }

  function build(d) {
    const T = window.THREE, host = d.host;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    const labels = document.createElement('div'); host.appendChild(labels);

    const scene = new T.Scene(); scene.background = new T.Color('#0B1418'); scene.fog = new T.Fog('#0B1418', 900, 1800);
    const camera = new T.PerspectiveCamera(38, 1, 1, 4000);
    scene.add(new T.HemisphereLight('#DCEFF2', '#0B1418', 0.6));
    const sun = new T.DirectionalLight('#FFF1DC', 1); sun.position.set(-260, 520, 300); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -460, right: 460, top: 460, bottom: -460, near: 10, far: 1500 }); scene.add(sun);
    const rim = new T.DirectionalLight('#5FB8C8', 0.35); rim.position.set(300, 200, -400); scene.add(rim);
    const sea = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.MeshStandardMaterial({ color: '#0E1D23', roughness: 0.9 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -0.5; sea.receiveShadow = true; scene.add(sea);
    const grid = new T.GridHelper(2400, 80, '#1D3640', '#142A31'); grid.position.y = -0.3; scene.add(grid);
    const world = new T.Group(); scene.add(world);

    d.backdrop.forEach(p => {
      const m = new T.Mesh(new T.ExtrudeGeometry(shapes(p), { depth: 1.5, bevelEnabled: false }), new T.MeshStandardMaterial({ color: '#1A2B31', roughness: 1 }));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true; world.add(m);
    });
    const blocks = Object.keys(d.counties).map((id, i) => {
      const c = d.counties[id];
      const geo = new T.ExtrudeGeometry(shapes(c.path), { depth: 1, bevelEnabled: false });
      const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#3A4A50', roughness: 0.5, metalness: 0.05 }));
      mesh.rotation.x = -Math.PI / 2; mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35 })));
      world.add(mesh);
      const el = document.createElement('div'); el.className = 's3-cl'; el.textContent = c.n; labels.appendChild(el);
      return { id, mesh, el, target: 2, delay: i * 70, lx: c.x - CX, lz: c.y - CY };
    });

    const target = new T.Vector3(0, 0, d.wide ? -10 : 30);
    function resize() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      if (d.wide && w > 900) camera.setViewOffset(w, h, -w * 0.2, h * 0.03, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      const far = d.wide && w > 900; camera.position.set(0, far ? 700 : d.wide ? 760 : 740, far ? 820 : d.wide ? 900 : 860); camera.lookAt(target);
    }
    const ro = new ResizeObserver(resize); ro.observe(host); resize();

    const t0 = performance.now(), v = new T.Vector3(); let raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const t = now - t0;
      world.rotation.y = still ? 0 : d.wide ? t * 0.00006 : Math.sin(t * 0.0002) * 0.5;
      blocks.forEach(b => {
        const k = still ? 1 : Math.min(1, Math.max(0, (t - 400 - b.delay) / 1400)), e = 1 - Math.pow(1 - k, 3);
        b.mesh.scale.z += ((1 + (b.target - 1) * e) - b.mesh.scale.z) * (k < 1 ? 1 : 0.08);
      });
      renderer.render(scene, camera);
      const w = host.clientWidth, h = host.clientHeight;
      blocks.forEach(b => {
        v.set(b.lx, b.mesh.scale.z + 2, b.lz); world.localToWorld(v); v.project(camera);
        b.el.style.left = ((v.x + 1) / 2 * w) + 'px'; b.el.style.top = ((1 - v.y) / 2 * h) + 'px'; b.el.style.opacity = v.z < 1 ? 1 : 0;
      });
    }
    raf = requestAnimationFrame(frame);

    return {
      host,
      update(d) {
        blocks.forEach(b => {
          b.target = Math.max(2, (d.loans[b.id] || 0) * 80 / d.maxLoans);
          b.mesh.material.color.set(d.fills[b.id] || '#3A4A50');
          const txt = d.labels ? d.labels[b.id] : d.counties[b.id].n;
          b.el.textContent = txt || ''; b.el.hidden = !txt; b.el.style.zIndex = txt && d.labels ? String(10 - parseInt(txt, 10)) : ''; b.el.classList.toggle('s3-rank', !!d.labels);
        });
      },
      destroy() {
        cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose();
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        host.replaceChildren();
      }
    };
  }

  function unmount() { if (V) { V.destroy(); V = null; } }

  function sync(d) {
    if (V && V.host !== d.host) unmount();
    if (V) { V.update(d); return; }
    if (!webgl()) return; // the page reads fine without the picture
    loadThree().then(() => {
      if (V || !d.host.isConnected) { if (V) V.update(d); return; }
      V = build(d); V.update(d);
    }).catch(() => {});
  }

  window.MMEStart3D = { sync, unmount };
})();
