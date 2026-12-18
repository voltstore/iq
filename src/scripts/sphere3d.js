import { THREE, clamp, lerp, makeRenderer, envMap, loop, fitCanvas, linkGeometry, LINK_PITCH, chromeMaterial, spikyStar } from './three-common.js';

/* Sphere of black and white cubes, a chrome star poking through, two chains orbiting it.
   Drag to spin; cubes lift away from the cursor. */
export function createSphere(canvas, { lowPower = false, isRTL = true } = {}) {
  const renderer = makeRenderer(canvas, { lowPower });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 17);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2.5); rim.position.set(-6, -2, -6); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const group = new THREE.Group();
  scene.add(group);

  const N = lowPower ? 300 : 620, R = 3.1;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const white = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: 0.55, metalness: 0.05 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.25, metalness: 0.6 });
  const chrome = chromeMaterial();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const sets = [[], [], []];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    const n = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
    const pick = Math.random();
    sets[pick < 0.55 ? 0 : pick < 0.93 ? 1 : 2].push({ n, s: (lowPower ? 0.42 : 0.3) * (0.75 + Math.random() * 0.5), off: 0, spin: Math.random() * 6.28 });
  }
  const meshes = sets.map((list, k) => {
    const m = new THREE.InstancedMesh(geo, [white, black, chrome][k], list.length);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return { m, list };
  });

  const star = spikyStar(chrome, 30, 0.95, 2.55);
  group.add(star);

  // two chains orbiting on tilted rings
  const lg = linkGeometry();
  const rings = [];
  [[R + 0.9, 0.55, 0.3, 0.12], [R + 1.4, -0.9, -0.4, -0.08]].forEach(([rad, tiltX, tiltZ, speed]) => {
    const scale = 0.32;
    const count = Math.floor((Math.PI * 2 * rad) / (LINK_PITCH * scale));
    const im = new THREE.InstancedMesh(lg, chrome, count);
    const holder = new THREE.Group(); holder.rotation.set(tiltX, 0, tiltZ); holder.add(im);
    group.add(holder);
    rings.push({ im, rad, count, scale, speed, off: 0 });
  });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-9, -9), hit = new THREE.Vector3(), local = new THREE.Vector3();
  let hovering = false, dragging = false, lastX = 0, lastY = 0;
  const spin = { x: 0.15, y: 0.25, vx: 0, vy: 0.0025 };
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    hovering = true;
    if (dragging) { spin.vy = (e.clientX - lastX) * 0.0009; spin.vx = (e.clientY - lastY) * 0.0006; lastX = e.clientX; lastY = e.clientY; }
  });
  canvas.addEventListener('pointerleave', () => { hovering = false; });
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  addEventListener('pointerup', () => { dragging = false; });

  let side = 0, vShift = 0;
  fitCanvas(canvas, renderer, camera, () => {
    const narrow = camera.aspect < 0.9;
    side = narrow ? 0 : (isRTL ? 1 : -1) * Math.min(460, 235 * camera.aspect);
    vShift = narrow ? -260 : 0;
    camera.position.z = narrow ? 25 : 23;
    camera.setViewOffset(camera.aspect * 1000, 1000, side, vShift, camera.aspect * 1000, 1000);
  });

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  const tan = new THREE.Vector3(), twist = new THREE.Quaternion();
  let time = 0;
  const lp = loop((dt) => {
    time += dt;
    spin.vy += (0.0025 - spin.vy) * 0.02; spin.vx *= 0.95;
    spin.y += spin.vy * 60 * dt * 60 / 60; spin.x = clamp(spin.x + spin.vx, -0.8, 0.8);
    group.rotation.set(spin.x + Math.sin(time * 0.4) * 0.05, spin.y, 0);

    // where the cursor touches the sphere, in the sphere's own space
    let has = false;
    if (hovering) {
      ray.setFromCamera(ndc, camera);
      const sphere = new THREE.Sphere(new THREE.Vector3(), R + 0.2);
      if (ray.ray.intersectSphere(sphere, hit)) { local.copy(hit); group.worldToLocal(local); local.normalize(); has = true; }
    }
    for (const { m, list } of meshes) {
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const near = has ? clamp((c.n.dot(local) - 0.86) / 0.14) : 0;
        c.off += (near * 1.1 - c.off) * 0.12;
        const breathe = Math.sin(time * 1.3 + c.spin) * 0.04;
        p.copy(c.n).multiplyScalar(R + c.off + breathe);
        q.setFromUnitVectors(up, c.n);
        s.setScalar(c.s * (1 + c.off * 0.25));
        m4.compose(p, q, s); m.setMatrixAt(i, m4);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    star.rotation.y = -time * 0.3; star.rotation.x = time * 0.17;
    for (const r of rings) {
      r.off += r.speed * dt;
      for (let i = 0; i < r.count; i++) {
        const a = (i / r.count + r.off) * Math.PI * 2;
        p.set(Math.cos(a) * r.rad, 0, Math.sin(a) * r.rad);
        tan.set(-Math.sin(a), 0, Math.cos(a));
        q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        twist.setFromAxisAngle(tan, i % 2 ? Math.PI / 2 : 0);
        q.premultiply(twist);
        s.setScalar(r.scale);
        m4.compose(p, q, s); r.im.setMatrixAt(i, m4);
      }
      r.im.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  });
  return { setActive: lp.setActive };
}
