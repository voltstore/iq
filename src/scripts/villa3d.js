import { THREE, clamp, lerp, easeOut, easeInOut, makeRenderer, envMap, loop, fitCanvas, textures, boxGeo, markGroup, chromeMaterial } from './three-common.js';

/*
  Home hero: a finished modern villa with a tower crane beside it.
  At the top of the page it floats as an architect's exploded view around the chrome I.Q mark;
  scrolling assembles it piece by piece, bottom to top, then the interior lights come on.
*/

export function createVilla(canvas, { lowPower = false, isRTL = true } = {}) {
  const renderer = makeRenderer(canvas, { lowPower, shadows: true });
  renderer.toneMappingExposure = 0.98;
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  scene.environmentIntensity = 0.42;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8c877e, 0.32));
  const sun = new THREE.DirectionalLight(0xfff3e4, 4.2);
  sun.castShadow = true;
  const sm = lowPower ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // ---------- materials ----------
  const T = (fn, rep = 1) => { const t = fn(); t.repeat.set(rep, rep); return t; };
  const plasterTex = T(textures.plaster);
  const M = {
    plaster: new THREE.MeshStandardMaterial({ color: 0xe8e5de, map: plasterTex, bumpMap: plasterTex, bumpScale: 0.6, roughness: 0.92 }),
    stone: new THREE.MeshStandardMaterial({ map: T(textures.stone), roughness: 0.72 }),
    wood: new THREE.MeshStandardMaterial({ map: T(textures.wood), roughness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.55, roughness: 0.38 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x2a3138, metalness: 0.2, roughness: 0.02, clearcoat: 1, envMapIntensity: 3, transparent: true, opacity: 0.62 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x1b1a18, emissive: 0xf6dcb0, emissiveIntensity: 0, roughness: 1 }),
    paving: new THREE.MeshStandardMaterial({ map: T(textures.paving), roughness: 0.85, alphaMap: textures.fade(), transparent: true, depthWrite: false }),
    concrete: new THREE.MeshStandardMaterial({ map: T(textures.concrete), roughness: 0.9 }),
    crane: new THREE.MeshStandardMaterial({ color: 0xf1f1ee, metalness: 0.35, roughness: 0.42 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2dc, emissiveIntensity: 0 }),
    chrome: chromeMaterial(),
  };
  M.paving.map.repeat.set(40 / 2.4, 40 / 2.4);

  const world = new THREE.Group();
  scene.add(world);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M.paving);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.set(0, 0, 2);
  world.add(ground);
  const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.32 }));
  shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = 0.005; shadowCatcher.receiveShadow = true;
  world.add(shadowCatcher);

  // ---------- villa parts ----------
  const parts = [];
  const tileOf = { plaster: 2, stone: 2.4, wood: 1.6, concrete: 2, black: 1, glass: 1, glow: 1, lamp: 1 };
  function part(mat, w, h, d, x, y, z, o = {}) {
    const mesh = new THREE.Mesh(boxGeo(w, h, d, tileOf[mat] || 1), M[mat]);
    mesh.castShadow = mat !== 'glass' && mat !== 'glow';
    mesh.receiveShadow = mat !== 'glow';
    mesh.position.set(x, y, z);
    world.add(mesh);
    parts.push({ mesh, target: new THREE.Vector3(x, y, z), ...o });
    return mesh;
  }

  const G0 = 0.35, FH = 3.2, S = 0.35;
  const G1 = G0 + FH + S;           // first floor level
  const R = G1 + FH;                // roof slab bottom
  const gy = G0 + FH / 2, fy = G1 + FH / 2;

  // podium
  part('stone', 14.2, G0, 10.6, 0.3, G0 / 2, 0.4, { order: 0 });
  [0, 1, 2].forEach((i) => part('stone', 3.2, 0.12, 0.45, -4.4, 0.06 + i * 0.12 - 0.02, 6.2 - i * 0.45, { order: 0.05 }));

  // ground floor
  part('plaster', 12, FH, 0.3, 0, gy, -4);
  part('plaster', 0.3, FH, 8.3, -6, gy, 0);
  part('plaster', 0.3, FH, 8.3, 6, gy, 0);
  part('plaster', 3.4, FH, 0.3, -4.3, gy, 4);
  part('wood', 1.3, 2.6, 0.08, -4.4, G0 + 1.3, 4.2, { late: true });
  part('black', 1.5, 0.08, 0.14, -4.4, G0 + 2.64, 4.2, { late: true });
  part('glow', 7.4, FH - 0.3, 0.05, 2.1, gy - 0.05, 3.1, { glow: true });
  part('glass', 7.6, FH - 0.2, 0.05, 2.1, gy, 3.7, { late: true, grp: 'gfglass' });
  for (let i = 0; i <= 6; i++) part('black', 0.07, FH - 0.2, 0.14, -1.7 + i * (7.6 / 6), gy, 3.72, { late: true, grp: 'gfglass' });
  part('black', 7.7, 0.09, 0.16, 2.1, G0 + 0.05, 3.72, { late: true, grp: 'gfglass' });
  part('black', 7.7, 0.09, 0.16, 2.1, G0 + FH - 0.12, 3.72, { late: true, grp: 'gfglass' });

  // stone feature wall through both floors
  part('stone', 1.15, FH * 2 + S, 0.7, -2.15, G0 + FH + S / 2, 4.3);

  // first floor slab with overhang + wood soffit
  part('plaster', 13.2, S, 9.6, 0.6, G0 + FH + S / 2, 0.5);
  part('wood', 7.9, 0.05, 1.25, 2.15, G0 + FH - 0.01, 4.55, { late: true });
  // entrance canopy with downlights
  part('plaster', 3.3, 0.2, 2.2, -4.4, G0 + FH - 0.55, 5.2);
  part('black', 3.3, 0.06, 0.06, -4.4, G0 + FH - 0.47, 6.3);
  [-5.2, -4.4, -3.6].forEach((x) => part('lamp', 0.16, 0.02, 0.16, x, G0 + FH - 0.66, 5.4, { lamp: true }));

  // first floor walls
  part('plaster', 12.6, FH, 0.3, 0.6, fy, -4);
  part('plaster', 0.3, FH, 8.6, -5.7, fy, 0.35);
  part('plaster', 0.3, FH, 8.6, 6.9, fy, 0.35);
  part('plaster', 3.8, FH, 0.3, -3.6, fy, 4.35);
  part('glow', 3.2, 0.6, 0.04, -3.6, fy + 0.55, 4.18, { glow: true });
  part('glass', 3.3, 0.72, 0.05, -3.6, fy + 0.55, 4.52, { late: true, grp: 'slot' });
  part('black', 3.45, 0.86, 0.04, -3.6, fy + 0.55, 4.5, { late: true, grp: 'slot' });

  // the picture frame on the upper floor (a nod to the logo frame)
  const fx = 3.05, fw = 7.4, fz = 5.0;
  part('plaster', fw, 0.42, 1.5, fx, G1 + FH - 0.21, fz, { grp: 'frame' });
  part('plaster', fw, 0.42, 1.5, fx, G1 + 0.21, fz, { grp: 'frame' });
  part('plaster', 0.42, FH, 1.5, fx - fw / 2 + 0.21, fy, fz, { grp: 'frame' });
  part('plaster', 0.42, FH, 1.5, fx + fw / 2 - 0.21, fy, fz, { grp: 'frame' });
  part('glow', 6.4, FH - 1.0, 0.04, fx, fy, 4.25, { glow: true });
  part('glass', 6.56, FH - 0.84, 0.05, fx, fy, 4.6, { late: true, grp: 'frame' });
  for (let i = 0; i < 9; i++) part('black', 0.07, FH - 0.84, 0.42, fx + 0.4 + i * 0.36, fy, 5.05, { late: true, grp: 'frame' });
  part('black', 6.56, 0.06, 0.12, fx, G1 + 0.44, 4.62, { late: true, grp: 'frame' });

  // roof
  part('plaster', 13.6, S, 9.8, 0.6, R + S / 2, 0.5);
  part('plaster', 13.6, 0.65, 0.22, 0.6, R + S + 0.32, 5.29);
  part('plaster', 13.6, 0.65, 0.22, 0.6, R + S + 0.32, -4.29);
  part('plaster', 0.22, 0.65, 9.8, -6.09, R + S + 0.32, 0.5);
  part('plaster', 0.22, 0.65, 9.8, 7.29, R + S + 0.32, 0.5);
  part('black', 13.7, 0.05, 0.3, 0.6, R + S + 0.66, 5.29, { late: true });
  part('plaster', 3.6, 2.4, 3.2, -2.6, R + S + 1.2, -1.9);
  [[1.2, -2.8], [2.5, -2.8], [3.8, -2.8]].forEach(([x, z]) => part('concrete', 1.0, 0.7, 0.6, x, R + S + 0.35, z, { late: true }));

  // boundary wall + slatted gate
  part('plaster', 6.4, 1.6, 0.3, -5.6, 0.8, 9.2, { order: 0.1 });
  part('plaster', 4.2, 1.6, 0.3, 7.0, 0.8, 9.2, { order: 0.1 });
  part('plaster', 0.3, 1.6, 14, -8.95, 0.8, 2.2, { order: 0.1 });
  part('plaster', 0.3, 1.6, 14, 9.25, 0.8, 2.2, { order: 0.1 });
  for (let i = 0; i < 22; i++) part('black', 0.1, 1.45, 0.06, -2.2 + i * 0.32, 0.78, 9.25, { order: 0.1, grp: 'gate' });
  part('black', 7.2, 0.08, 0.1, 1.15, 1.52, 9.25, { order: 0.1, grp: 'gate' });

  // ---------- tower crane (built once, slews with the scroll) ----------
  const crane = new THREE.Group();
  crane.position.set(-13.5, 0, -8);
  world.add(crane);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const bars = [];
  const bar = (a, b, t = 0.09) => bars.push([a.clone(), b.clone(), t]);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mastH = 19, seg = 1.6, mw = 1.5;
  for (let y = 0; y < mastH; y += seg) {
    const c = [V(-mw / 2, y, -mw / 2), V(mw / 2, y, -mw / 2), V(mw / 2, y, mw / 2), V(-mw / 2, y, mw / 2)];
    const u = c.map((p) => V(p.x, p.y + seg, p.z));
    for (let i = 0; i < 4; i++) {
      bar(c[i], u[i], 0.13);
      bar(u[i], u[(i + 1) % 4], 0.07);
      bar(c[i], u[(i + 1) % 4], 0.05);
    }
  }
  const top = mastH;
  // jib (toward the building) and counter-jib
  const jibL = 21, cjL = 7, jw = 1.0, jh = 1.1;
  for (let x = 0; x < jibL; x += 1.5) {
    const a = V(x, top, -jw / 2), b = V(x, top, jw / 2), a2 = V(x + 1.5, top, -jw / 2), b2 = V(x + 1.5, top, jw / 2);
    const t1 = V(x, top + jh * (1 - x / jibL * 0.6), 0), t2 = V(x + 1.5, top + jh * (1 - (x + 1.5) / jibL * 0.6), 0);
    bar(a, a2, 0.09); bar(b, b2, 0.09); bar(t1, t2, 0.08); bar(a, b, 0.05);
    bar(a, t2, 0.04); bar(b, t2, 0.04);
  }
  for (let x = 0; x > -cjL; x -= 1.4) { bar(V(x, top, -0.7), V(x - 1.4, top, -0.7), 0.11); bar(V(x, top, 0.7), V(x - 1.4, top, 0.7), 0.11); bar(V(x, top, -0.7), V(x, top, 0.7), 0.06); }
  // apex + pendant ties
  const apex = V(0, top + 4.2, 0);
  [V(-mw / 2, top, -mw / 2), V(mw / 2, top, -mw / 2), V(mw / 2, top, mw / 2), V(-mw / 2, top, mw / 2)].forEach((p) => bar(p, apex, 0.1));
  bar(apex, V(jibL * 0.62, top + jh * 0.63, 0), 0.035);
  bar(apex, V(-cjL + 0.4, top + 0.1, 0), 0.035);

  const slew = new THREE.Group();
  slew.position.set(0, 0, 0);
  crane.add(slew);
  const mastBars = [], slewBars = [];
  bars.forEach((b) => ((b[0].y < top - 0.01 || b[1].y < top - 0.01) && Math.abs(b[0].x) < mw && Math.abs(b[1].x) < mw ? mastBars : slewBars).push(b));
  function barMesh(list, parent) {
    const im = new THREE.InstancedMesh(unit, M.crane, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3();
    list.forEach(([a, b, t], i) => {
      dir.subVectors(b, a); const len = dir.length(); dir.normalize();
      q.setFromUnitVectors(V(0, 1, 0), dir);
      mid.addVectors(a, b).multiplyScalar(0.5);
      s.set(t, len, t);
      m.compose(mid, q, s); im.setMatrixAt(i, m);
    });
    im.castShadow = true; im.receiveShadow = true;
    parent.add(im);
  }
  barMesh(mastBars, crane);
  barMesh(slewBars, slew);
  slew.position.y = 0;
  // counterweights, cab, trolley, hook
  const cw = new THREE.Mesh(boxGeo(2.2, 2.2, 1.5, 2), M.concrete); cw.position.set(-cjL + 1.3, top - 0.9, 0); cw.castShadow = true; slew.add(cw);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 1.2), M.black); cab.position.set(0.9, top - 0.85, 1.15); cab.castShadow = true; slew.add(cab);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 1.0), M.glass); cabGlass.position.set(1.62, top - 0.8, 1.15); slew.add(cabGlass);
  const trolley = new THREE.Group(); slew.add(trolley);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.2), M.black); tb.position.y = top - 0.15; tb.castShadow = true; trolley.add(tb);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), M.black); trolley.add(cable);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.4), M.black); hook.castShadow = true; trolley.add(hook);
  const load = new THREE.Mesh(boxGeo(2.4, 0.3, 1.2, 2), M.concrete); load.castShadow = true; trolley.add(load);
  // base footing
  const foot = new THREE.Mesh(boxGeo(4, 0.6, 4, 2), M.concrete); foot.position.y = 0.3; foot.receiveShadow = true; foot.castShadow = true; crane.add(foot);
  const slewBase = Math.atan2(8, 13.5); // point the jib at the villa

  // ---------- dust in the air ----------
  let dust = null;
  if (!lowPower) {
    const n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 16; pos[i * 3 + 2] = (Math.random() - 0.5) * 30; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8c8a85, size: 0.06, transparent: true, opacity: 0.5, depthWrite: false }));
    world.add(dust);
  }

  // ---------- the I.Q mark: floats above the exploded villa, lands on the boundary wall as the site sign ----------
  const mark = markGroup(M.chrome);
  world.add(mark);
  const markStart = new THREE.Vector3(0.6, 17.5, 3);
  const markEnd = new THREE.Vector3(-5.6, 0.95, 9.42);

  // ---------- exploded-view start positions + timing ----------
  // A clean architectural exploded view: each storey is lifted as a layer, pieces of one assembly move together.
  const layerOf = (y) => (y < G0 + 0.01 ? 0 : y < G1 - S ? 1 : y < G1 ? 2 : y < R ? 3 : y < R + S + 0.01 ? 4 : 5);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const groupOff = new Map();
  parts.forEach((p) => {
    const t = p.target;
    const L = layerOf(t.y);
    const key = p.grp || `${L}|${Math.round(t.x / 3)}|${Math.round(t.z / 3)}`;
    if (!groupOff.has(key)) {
      const out = new THREE.Vector3(t.x - 0.6, 0, t.z - 0.5); out.normalize().multiplyScalar(rnd(0.4, 1.1));
      groupOff.set(key, { off: new THREE.Vector3(out.x, 1.2 + L * 1.9, out.z), rot: new THREE.Euler(rnd(-0.05, 0.05), rnd(-0.08, 0.08), rnd(-0.05, 0.05)), phase: rnd(0, 6.3) });
    }
    const g = groupOff.get(key);
    p.start = t.clone().add(g.off);
    if (t.z > 8.5) p.start.z += 3; // boundary wall slides in from the street
    p.startRot = g.rot; p.phase = g.phase;
    p.delay = p.order ?? (p.last ? 0.8 : p.glow ? 0.8 : p.late ? 0.12 + L * 0.13 + 0.06 : 0.05 + L * 0.13);
    p.dur = 0.2;
  });

  // ---------- state ----------
  let target = 0, prog = 0, time = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  let narrowView = false, shiftX = 0, dist = 1;
  fitCanvas(canvas, renderer, camera, () => {
    narrowView = camera.aspect < 0.9;
    dist = narrowView ? 1.55 : camera.aspect < 1.35 ? 1.2 : 1;
    shiftX = narrowView ? 0 : (isRTL ? -1 : 1) * Math.min(260, 110 * camera.aspect);
  });

  const camA = new THREE.Vector3(36, 26, 50), camB = new THREE.Vector3(31, 6, 31);
  const lookA = new THREE.Vector3(-2, 7.5, 0), lookB = new THREE.Vector3(-1.5, 4.6, 1);
  const cp = new THREE.Vector3(), lk = new THREE.Vector3(), e = new THREE.Euler(), q = new THREE.Quaternion();

  function update(dt) {
    time += dt;
    prog += (target - prog) * Math.min(1, dt * 4.5);
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);
    const bp = clamp((prog - 0.06) / 0.78);
    const camT = easeInOut(clamp(prog / 0.95));

    cp.lerpVectors(camA, camB, camT).multiplyScalar(dist);
    cp.x += mouse.sx * 1.6; cp.y += -mouse.sy * 0.8;
    lk.lerpVectors(lookA, lookB, camT);
    camera.position.copy(cp); camera.lookAt(lk);
    const sx = lerp(shiftX, shiftX * 0.85, camT);
    const sy = narrowView ? lerp(-330, -190, camT) : lerp(-70, -40, camT);
    camera.setViewOffset(camera.aspect * 1000, 1000, -sx, sy, camera.aspect * 1000, 1000);

    // the sun swings a little so the shadows move
    const sa = lerp(0.35, -0.25, camT);
    sun.position.set(-20 + sa * 10, 21, 15 + sa * 6);
    sun.target.position.set(0, 0, 1);

    for (const p of parts) {
      const l = clamp((bp - p.delay) / p.dur);
      const k = easeOut(l);
      p.mesh.position.lerpVectors(p.start, p.target, k);
      const idle = 1 - k;
      if (idle > 0) {
        p.mesh.position.y += Math.sin(time * 0.7 + p.phase) * 0.12 * idle;
        e.set(p.startRot.x * idle, p.startRot.y * idle, p.startRot.z * idle);
        p.mesh.quaternion.setFromEuler(e);
      } else p.mesh.quaternion.identity();
    }
    const glowK = clamp((bp - 0.86) / 0.12);
    M.glow.emissiveIntensity = 0.15 + glowK * 1.8;
    M.lamp.emissiveIntensity = glowK * 3;

    const mk = easeInOut(clamp((bp - 0.05) / 0.75));
    mark.position.lerpVectors(markStart, markEnd, mk);
    mark.position.y += Math.sin(time * 1.1) * 0.25 * (1 - mk) + Math.sin(mk * Math.PI) * 3;
    mark.scale.setScalar(lerp(1.9, 0.27, mk));
    q.setFromEuler(e.set(mouse.sy * 0.25 * (1 - mk), (Math.sin(time * 0.5) * 0.6 + mouse.sx * 0.7 - 0.5) * (1 - mk), 0));
    mark.quaternion.copy(q);

    // crane slews toward the villa and lowers its load as the build goes on
    slew.rotation.y = slewBase + lerp(-0.9, 0.15, easeInOut(bp)) + Math.sin(time * 0.25) * 0.03;
    const tx = lerp(17, 9, bp);
    trolley.position.x = tx;
    const drop = lerp(6, 11.5, easeInOut(clamp(bp * 1.2))) + Math.sin(time * 0.9) * 0.15;
    cable.scale.y = drop; cable.position.y = top - 0.3 - drop / 2;
    hook.position.y = top - 0.3 - drop - 0.35;
    load.position.y = hook.position.y - 0.6; load.rotation.y = Math.sin(time * 0.5) * 0.15;
    load.visible = bp < 0.92;

    if (dust) { dust.rotation.y = time * 0.01; dust.position.y = Math.sin(time * 0.2) * 0.3; }
    world.rotation.y = mouse.sx * 0.05;
  }

  const lp = loop((dt) => { update(dt); renderer.render(scene, camera); });
  return {
    setProgress(p) { target = p; },
    setActive: lp.setActive,
    renderAt(p, t = 0) { target = prog = p; time = t; update(0); renderer.render(scene, camera); },
  };
}
