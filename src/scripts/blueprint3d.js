import { THREE, clamp, lerp, easeOut, easeInOut, makeRenderer, envMap, loop, fitCanvas } from './three-common.js';

/*
  "From drawing to building": a plan is drawn on a blueprint grid, then the footings,
  columns and slabs rise floor by floor, and the white model fills in at the end.
  Scroll drives it through setProgress(0..1).
*/
export function createBlueprint(canvas, { lowPower = false, isRTL = false } = {}) {
  const renderer = makeRenderer(canvas, { lowPower, shadows: !lowPower });
  renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-14, 22, 12);
  if (!lowPower) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
    sun.shadow.bias = -0.0008;
  }
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);

  /* ---------- blueprint grid ---------- */
  const gridLines = (size, step, opacity) => {
    const pts = [];
    for (let v = -size; v <= size + 0.001; v += step) { pts.push(-size, 0, v, size, 0, v, v, 0, -size, v, 0, size); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false });
    return new THREE.LineSegments(g, m);
  };
  const gridFine = gridLines(28, 1, 0.045), gridMajor = gridLines(28, 4, 0.11);
  world.add(gridFine, gridMajor);

  // soft floor that catches the shadow of the finished model
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0, transparent: true }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true;
  world.add(floor);

  /* ---------- plan drawing (walls, partitions, dimension lines) ---------- */
  const W = 16, D = 11, hx = W / 2, hz = D / 2;
  const seg = [];
  const L = (x1, z1, x2, z2) => seg.push(x1, 0.02, z1, x2, 0.02, z2);
  // outer walls, double line
  [[0], [0.25]].forEach(([o]) => { L(-hx + o, -hz + o, hx - o, -hz + o); L(hx - o, -hz + o, hx - o, hz - o); L(hx - o, hz - o, -hx + o, hz - o); L(-hx + o, hz - o, -hx + o, -hz + o); });
  // partitions
  L(-2.67, -hz, -2.67, 1.2); L(-2.67, 2.6, -2.67, hz);
  L(2.67, -hz, 2.67, -1.4); L(2.67, 0.4, 2.67, hz);
  L(-hx, 0, -4.2, 0); L(-1.2, 0, 2.67, 0); L(2.67, 1.8, hx, 1.8);
  // stair
  for (let i = 0; i <= 8; i++) L(3.2 + i * 0.5, -hz + 0.6, 3.2 + i * 0.5, -hz + 3.0);
  // door swings (quarter arcs)
  const arc = (cx, cz, r, a0) => { const n = 10; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI / 2, b = a0 + ((i + 1) / n) * Math.PI / 2; L(cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cz + Math.sin(b) * r); } };
  arc(-2.67, 1.2, 1.4, 0); arc(2.67, -1.4, 1.8, Math.PI / 2); arc(-4.2, 0, 1.2, -Math.PI / 2);
  // dimension lines with ticks
  const dz = hz + 1.6, dx = -hx - 1.6;
  L(-hx, dz, hx, dz); [-hx, -2.67, 2.67, hx].forEach((x) => L(x - 0.25, dz + 0.25, x + 0.25, dz - 0.25));
  L(dx, -hz, dx, hz); [-hz, 0, hz].forEach((z) => L(dx - 0.25, z + 0.25, dx + 0.25, z - 0.25));
  const planGeo = new THREE.BufferGeometry(); planGeo.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  const planMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const plan = new THREE.LineSegments(planGeo, planMat);
  world.add(plan);
  const planCount = seg.length / 3;

  /* ---------- building elements ---------- */
  const solidMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e5, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.04, depthWrite: false });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6, transparent: true, opacity: 0.04, depthWrite: false });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x14181b, roughness: 0.05, metalness: 0.6, envMapIntensity: 1.6, transparent: true, opacity: 0.05, depthWrite: false });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const items = [];
  // kind: 'up' grows in height, 'spread' grows in plan, 'fade' only fades in
  function add(w, h, d, x, y, z, t0, t1, kind = 'up', mat = solidMat) {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = !lowPower;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat.clone());
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.add(mesh, edges);
    grp.visible = false;
    world.add(grp);
    items.push({ grp, edges, t0, t1, kind });
  }
  const colX = [-hx, -2.67, 2.67, hx], colZ = [-hz, 0, hz];
  const H1 = 3.4, S = 0.32, base = 0.45;
  // footings + grade beams
  colX.forEach((x, i) => colZ.forEach((z, j) => add(1.5, base, 1.5, x, 0, z, 0.2 + (i + j) * 0.012, 0.3 + (i + j) * 0.012)));
  colZ.forEach((z) => add(W, 0.35, 0.35, 0, 0.05, z, 0.28, 0.36, 'spread'));
  colX.forEach((x) => add(0.35, 0.35, D, x, 0.05, 0, 0.29, 0.37, 'spread'));
  // ground floor columns + slab
  colX.forEach((x, i) => colZ.forEach((z, j) => add(0.42, H1, 0.42, x, base, z, 0.34 + i * 0.02 + j * 0.008, 0.46 + i * 0.02 + j * 0.008)));
  const y1 = base + H1;
  add(W + 1.2, S, D + 1.2, 0, y1, 0, 0.47, 0.56, 'spread');
  // first floor (set back on the stair side, with a cantilever box at the front)
  const fx = [-hx, -2.67, 2.67];
  fx.forEach((x, i) => colZ.forEach((z, j) => add(0.42, H1, 0.42, x, y1 + S, z, 0.56 + i * 0.02 + j * 0.008, 0.66 + i * 0.02 + j * 0.008)));
  const y2 = y1 + S + H1;
  add(11.6, S, D + 1.2, -2.6, y2, 0, 0.66, 0.74, 'spread');
  add(5.2, 3.0, 2.2, -5.4, y1 + S, hz + 1.7, 0.7, 0.78, 'up');
  // roof annex + parapets
  add(4.6, 2.8, 4.2, -5.2, y2 + S, -2.4, 0.76, 0.84, 'up');
  add(11.6, 0.9, 0.18, -2.6, y2 + S, hz + 0.51, 0.8, 0.86, 'up');
  add(11.6, 0.9, 0.18, -2.6, y2 + S, -hz - 0.51, 0.8, 0.86, 'up');
  add(5.2, 0.9, 0.18, hx + 0.51 - 2.6 - 0.9, y1 + S, hz + 0.51, 0.8, 0.86, 'up');
  add(0.18, 0.9, D + 1.2, hx + 0.51, y1 + S, 0, 0.8, 0.86, 'up');
  // infill walls and glass
  const bay = (x0, x1, z, y, t, mat, h = H1 - 0.1) => add(Math.abs(x1 - x0) - 0.42, h, 0.22, (x0 + x1) / 2, y, z, t, t + 0.08, 'up', mat);
  const bayZ = (z0, z1, x, y, t, mat, h = H1 - 0.1) => add(0.22, h, Math.abs(z1 - z0) - 0.42, x, y, (z0 + z1) / 2, t, t + 0.08, 'up', mat);
  bay(-hx, -2.67, hz, base, 0.8, solidMat); bay(-2.67, 2.67, hz, base, 0.82, glassMat); bay(2.67, hx, hz, base, 0.84, solidMat);
  bay(-hx, -2.67, -hz, base, 0.8, solidMat); bay(-2.67, 2.67, -hz, base, 0.82, solidMat); bay(2.67, hx, -hz, base, 0.84, glassMat);
  bayZ(-hz, 0, hx, base, 0.82, solidMat); bayZ(0, hz, hx, base, 0.84, glassMat);
  bayZ(-hz, 0, -hx, base, 0.81, glassMat); bayZ(0, hz, -hx, base, 0.83, solidMat);
  bay(-hx, -2.67, hz, y1 + S, 0.85, glassMat); bay(-2.67, 2.67, hz, y1 + S, 0.86, solidMat);
  bay(-hx, -2.67, -hz, y1 + S, 0.85, solidMat); bay(-2.67, 2.67, -hz, y1 + S, 0.86, glassMat);
  bayZ(-hz, 0, -hx, y1 + S, 0.86, solidMat); bayZ(0, hz, -hx, y1 + S, 0.87, glassMat);
  bayZ(-hz, 0, 2.67, y1 + S, 0.86, glassMat); bayZ(0, hz, 2.67, y1 + S, 0.87, solidMat);
  // a dark entrance canopy
  add(4.4, 0.16, 2.2, 0, y1 - 0.5, hz + 1.3, 0.88, 0.93, 'spread', darkMat);

  /* ---------- camera ---------- */
  const target = new THREE.Vector3();
  let vw = 1, vh = 1;
  fitCanvas(canvas, renderer, camera, (w, h) => {
    vw = w; vh = h;
    const wide = w > 860;
    // keep the model clear of the text: to the side on desktop, lower on phones
    const ox = wide ? (isRTL ? 0.2 : -0.2) * w : 0;
    const oy = wide ? 0 : -0.2 * h;
    camera.setViewOffset(w, h, ox, oy, w, h);
  });
  const mouse = { x: 0, y: 0 }, sm = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  let goal = 0, prog = 0, time = 0;
  const col = new THREE.Color(), white = new THREE.Color(0xffffff), ink = new THREE.Color(0x3a3a3a);

  function apply(p) {
    // plan draws on, then fades back a little once the model stands
    const pd = clamp(p / 0.22);
    planGeo.setDrawRange(0, Math.floor(easeInOut(pd) * planCount / 2) * 2);
    planMat.opacity = lerp(0.9, 0.35, clamp((p - 0.5) / 0.4));
    for (const it of items) {
      const k = clamp((p - it.t0) / (it.t1 - it.t0));
      it.grp.visible = k > 0.001;
      if (!it.grp.visible) continue;
      const e = easeOut(k);
      if (it.kind === 'up') it.grp.scale.set(1, Math.max(0.001, e), 1);
      else if (it.kind === 'spread') it.grp.scale.set(Math.max(0.001, e), 1, Math.max(0.001, e));
      it.edges.material.opacity = 0.9 * k;
    }
    // final fill: wireframe model turns into a white maquette
    const solid = easeInOut(clamp((p - 0.84) / 0.16));
    solidMat.opacity = lerp(0.05, 0.97, solid);
    darkMat.opacity = lerp(0.05, 0.95, solid);
    glassMat.opacity = lerp(0.06, 0.9, solid);
    const dw = solid > 0.5;
    solidMat.depthWrite = darkMat.depthWrite = glassMat.depthWrite = dw;
    col.copy(white).lerp(ink, solid);
    for (const it of items) it.edges.material.color.copy(col);
    floor.material.opacity = 0.5 * solid;
    gridFine.material.opacity = 0.045 * (1 - solid * 0.5);
    gridMajor.material.opacity = 0.11 * (1 - solid * 0.4);
  }

  const lp = loop((dt) => {
    time += dt;
    prog += (goal - prog) * (1 - Math.exp(-dt * 5));
    sm.x += (mouse.x - sm.x) * 0.04; sm.y += (mouse.y - sm.y) * 0.04;
    apply(prog);
    const ang = lerp(-0.95, 0.5, easeInOut(prog)) + sm.x * 0.08 + Math.sin(time * 0.15) * 0.03;
    const elev = lerp(1.2, 0.42, easeInOut(clamp(prog / 0.75))) - sm.y * 0.04;
    const asp = vw / vh;
    const rad = lerp(54, 46, easeInOut(prog)) * (asp < 1.1 ? Math.min(2.3, 1.05 / asp) : 1);
    target.set(0, lerp(0, 3.6, clamp((prog - 0.15) / 0.6)), 0);
    camera.position.set(target.x + Math.sin(ang) * Math.cos(elev) * rad, target.y + Math.sin(elev) * rad, target.z + Math.cos(ang) * Math.cos(elev) * rad);
    camera.lookAt(target);
    renderer.render(scene, camera);
  });
  apply(0);

  return {
    setActive: lp.setActive,
    setProgress(p) { goal = clamp(p); },
  };
}
