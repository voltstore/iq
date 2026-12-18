import { THREE, clamp, makeRenderer, envMap, loop, fitCanvas, markGroup, chromeMaterial, linkGeometry, LINK_PITCH } from './three-common.js';

/* Chrome I.Q mark for the inner pages: turns with the mouse, drag to spin, a chain circles it. */
export function createMark(canvas, { lowPower = false } = {}) {
  const renderer = makeRenderer(canvas, { lowPower });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(3, 5, 6); scene.add(key);
  const chrome = chromeMaterial({ roughness: 0.08 });
  const mark = markGroup(chrome, 0.5);
  const holder = new THREE.Group(); holder.add(mark); scene.add(holder);

  const lg = linkGeometry();
  const rad = 3.1, scale = 0.26;
  const count = Math.floor((Math.PI * 2 * rad) / (LINK_PITCH * scale));
  const ring = new THREE.InstancedMesh(lg, chrome, count);
  const ringHolder = new THREE.Group(); ringHolder.rotation.set(1.2, 0, 0.35); ringHolder.add(ring); scene.add(ringHolder);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(scale, scale, scale), tan = new THREE.Vector3(), tw = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

  fitCanvas(canvas, renderer, camera);
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  let drag = false, lx = 0, vel = 0, extra = 0;
  canvas.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; });
  addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', (e) => { if (drag) { vel = (e.clientX - lx) * 0.01; lx = e.clientX; } });

  let time = 0, intro = 0;
  const lp = loop((dt) => {
    time += dt; intro = Math.min(1, intro + dt * 0.8);
    vel *= 0.95; extra += vel;
    const e = 1 - Math.pow(1 - intro, 3);
    holder.rotation.set(mouse.y * 0.25 + Math.sin(time * 0.6) * 0.05, mouse.x * 0.5 + Math.sin(time * 0.4) * 0.35 + extra + (1 - e) * 3, 0);
    holder.scale.setScalar(0.6 + e * 0.4);
    holder.position.y = Math.sin(time) * 0.12;
    for (let i = 0; i < count; i++) {
      const a = (i / count + time * 0.03) * Math.PI * 2;
      p.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
      tan.set(-Math.sin(a), 0, Math.cos(a));
      q.setFromUnitVectors(up, tan); tw.setFromAxisAngle(tan, i % 2 ? Math.PI / 2 : 0); q.premultiply(tw);
      m4.compose(p, q, s); ring.setMatrixAt(i, m4);
    }
    ring.instanceMatrix.needsUpdate = true;
    ringHolder.rotation.y = time * 0.1;
    renderer.render(scene, camera);
  });
  return { setActive: lp.setActive };
}
