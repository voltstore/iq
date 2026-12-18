import { THREE, clamp, lerp, makeRenderer, envMap, loop, fitCanvas, linkGeometry, LINK_PITCH, chromeMaterial } from './three-common.js';

/*
  Project photos hanging from a chrome chain. Scroll slides along the chain;
  the cards swing with the scroll speed and lift when the cursor is over them. Click opens the photo.
*/
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

function cardTexture(img, n, title, desc, isRTL) {
  const W = 768, H = 1040;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  const pad = 34, ih = 790;
  g.fillStyle = '#e0e0dd'; g.fillRect(pad, pad, W - pad * 2, ih);
  if (img) {
    const r = Math.max((W - pad * 2) / img.width, ih / img.height);
    const w = img.width * r, h = img.height * r;
    g.save(); g.beginPath(); g.rect(pad, pad, W - pad * 2, ih); g.clip();
    g.drawImage(img, pad + (W - pad * 2 - w) / 2, pad + (ih - h) / 2, w, h); g.restore();
  }
  g.fillStyle = '#0a0a0a'; g.textBaseline = 'alphabetic';
  g.font = '400 30px "Archivo Black", sans-serif';
  g.textAlign = isRTL ? 'right' : 'left';
  g.direction = isRTL ? 'rtl' : 'ltr';
  const x = isRTL ? W - pad : pad;
  g.fillText(n, x, ih + pad + 62);
  g.font = '800 46px "Almarai", "Manrope", sans-serif';
  g.fillText(title, x, ih + pad + 128);
  g.fillStyle = '#6b6b68'; g.font = '500 30px "Almarai", "Manrope", sans-serif';
  g.fillText(desc, x, ih + pad + 176);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createHang(canvas, { lowPower = false, isRTL = true, onPick } = {}) {
  const items = JSON.parse(canvas.dataset.items || '[]');
  const renderer = makeRenderer(canvas, { lowPower, shadows: !lowPower });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  scene.environmentIntensity = 0.8;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(4, 8, 10); key.castShadow = !lowPower;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -30, right: 30, top: 10, bottom: -10 });
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.6));
  const chrome = chromeMaterial();

  const gap = 4.6, CW = 3.0, CH = 4.06;
  const L = Math.max(1, items.length) * gap + 6;
  const dir = isRTL ? -1 : 1;              // RTL starts from the right
  const world = new THREE.Group(); scene.add(world);

  // backdrop that catches the card shadows
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(L + 60, 30), new THREE.ShadowMaterial({ opacity: 0.12 }));
  wall.position.z = -1.6; wall.receiveShadow = true; world.add(wall);

  // main chain: a gentle catenary between pins, one pin every two cards
  const chainY = 3.2;
  const pts = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; const x = -L / 2 + t * L;
    const local = ((t * L) % (gap * 2)) / (gap * 2);
    pts.push(new THREE.Vector3(x, chainY - Math.sin(local * Math.PI) * 0.55, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const scale = 0.24;
  const count = Math.floor(curve.getLength() / (LINK_PITCH * scale));
  const chain = new THREE.InstancedMesh(linkGeometry(), chrome, count);
  chain.castShadow = !lowPower;
  world.add(chain);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tw = new THREE.Quaternion(), p = new THREE.Vector3(), tan = new THREE.Vector3(), s = new THREE.Vector3(scale, scale, scale), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const t = i / count; curve.getPointAt(t, p); curve.getTangentAt(t, tan);
    q.setFromUnitVectors(up, tan); tw.setFromAxisAngle(tan, i % 2 ? Math.PI / 2 : 0); q.premultiply(tw);
    m4.compose(p, q, s); chain.setMatrixAt(i, m4);
  }

  // cards
  const cardGeo = new THREE.BoxGeometry(CW, CH, 0.04);
  const edge = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const hangLinks = new THREE.InstancedMesh(linkGeometry(), chrome, items.length * 3);
  world.add(hangLinks);
  const cards = items.map((it, i) => {
    const x = dir * (-L / 2 + 3 + i * gap + gap / 2);
    const tAt = (x + L / 2) / L;
    const top = new THREE.Vector3(); curve.getPointAt(clamp(tAt), top);
    const pivot = new THREE.Group(); pivot.position.copy(top); world.add(pivot);
    const front = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const mesh = new THREE.Mesh(cardGeo, [edge, edge, edge, edge, front, edge]);
    mesh.position.y = -0.95 - CH / 2; mesh.castShadow = !lowPower; mesh.userData = { i };
    pivot.add(mesh);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.6, roughness: 0.3 }));
    clip.position.y = -0.95; pivot.add(clip);
    loadImg(it.img).then(async (img) => {
      try { await document.fonts.ready; } catch {}
      front.map = cardTexture(img, it.n, it.title, it.desc, isRTL); front.needsUpdate = true;
    });
    return { it, pivot, mesh, angle: 0, vel: 0, lift: 0, phase: Math.random() * 6.28 };
  });

  // short chains from the main chain to each card
  cards.forEach((c, i) => {
    for (let k = 0; k < 3; k++) {
      p.set(0, -0.18 - k * LINK_PITCH * 0.2, 0);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k % 2 ? Math.PI / 2 : 0);
      m4.compose(p, q, new THREE.Vector3(0.2, 0.2, 0.2));
      c.linkLocal = c.linkLocal || [];
      c.linkLocal.push(m4.clone());
    }
  });

  let target = 0, prog = 0, vel = 0, time = 0, narrow = false, viewW = 20;
  fitCanvas(canvas, renderer, camera, () => {
    narrow = camera.aspect < 0.9;
    camera.position.set(0, -0.6, narrow ? 19 : 15.5);
    const h = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    viewW = h * camera.aspect;
    camera.setViewOffset(camera.aspect * 1000, 1000, 0, narrow ? -150 : -170, camera.aspect * 1000, 1000);
  });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let hoverI = -1, downX = 0, downY = 0;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  canvas.addEventListener('pointerleave', () => ndc.set(9, 9));
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
  canvas.addEventListener('click', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cards.map((c) => c.mesh), false)[0];
    if (hit) { const it = cards[hit.object.userData.i].it; onPick?.({ img: it.img, yt: it.yt, title: it.title, desc: it.desc }); }
  });

  const lp = loop((dt) => {
    time += dt;
    const prev = prog;
    prog += (target - prog) * Math.min(1, dt * 6);
    const speed = (prog - prev) / Math.max(dt, 1e-3);
    // slide the gallery so the first card starts in view and the last one ends in view
    const travel = Math.max(0, L - viewW + 2);
    world.position.x = dir * (travel / 2 - prog * travel);

    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cards.map((c) => c.mesh), false)[0];
    hoverI = hit ? hit.object.userData.i : -1;
    canvas.style.cursor = hoverI >= 0 ? 'pointer' : 'default';

    cards.forEach((c, i) => {
      // pendulum pushed by scroll speed
      const force = -clamp(speed, -0.6, 0.6) * dir * 2.2 - c.angle * 10;
      c.vel += force * dt; c.vel *= 0.93; c.angle += c.vel * dt;
      c.angle = clamp(c.angle, -0.22, 0.22);
      c.lift += ((hoverI === i ? 1 : 0) - c.lift) * Math.min(1, dt * 8);
      c.pivot.rotation.z = c.angle + Math.sin(time * 0.9 + c.phase) * 0.025;
      c.pivot.rotation.y = Math.sin(time * 0.6 + c.phase) * 0.12 + c.lift * 0.15;
      c.mesh.position.z = c.lift * 0.5;
      c.mesh.scale.setScalar(1 + c.lift * 0.04);
      for (let k = 0; k < 3; k++) {
        m4.copy(c.pivot.matrixWorld).multiply(c.linkLocal[k]);
        m4.premultiply(new THREE.Matrix4().copy(world.matrixWorld).invert());
        hangLinks.setMatrixAt(i * 3 + k, m4);
      }
    });
    world.updateMatrixWorld();
    hangLinks.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  });
  return { setProgress(v) { target = v; }, setActive: lp.setActive };
}
