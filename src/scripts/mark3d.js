import { THREE, makeRenderer, envMap, loop, fitCanvas, markGroup, chromeMaterial } from './three-common.js';

/* Chrome I.Q mark for the inner pages: turns slowly with the mouse, drag to spin. */
export function createMark(canvas, { lowPower = false } = {}) {
  const renderer = makeRenderer(canvas, { lowPower });
  const scene = new THREE.Scene();
  scene.environment = envMap(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 11);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(-5, -2, -4); scene.add(rim);
  const chrome = chromeMaterial({ roughness: 0.07 });
  const mark = markGroup(chrome, 0.5);
  const holder = new THREE.Group(); holder.add(mark); scene.add(holder);

  fitCanvas(canvas, renderer, camera);
  const mouse = { x: 0, y: 0 }, sm = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  let drag = false, lx = 0, vel = 0, extra = 0;
  canvas.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; });
  addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', (e) => { if (drag) { vel = (e.clientX - lx) * 0.01; lx = e.clientX; } });

  let time = 0, intro = 0;
  const lp = loop((dt) => {
    time += dt; intro = Math.min(1, intro + dt * 0.6);
    vel *= 0.94; extra += vel;
    sm.x += (mouse.x - sm.x) * 0.05; sm.y += (mouse.y - sm.y) * 0.05;
    const e = 1 - Math.pow(1 - intro, 4);
    holder.rotation.set(sm.y * 0.2 + Math.sin(time * 0.5) * 0.04, sm.x * 0.45 + Math.sin(time * 0.3) * 0.4 + extra + (1 - e) * 2.4, 0);
    holder.scale.setScalar(0.7 + e * 0.3);
    holder.position.y = Math.sin(time * 0.8) * 0.1;
    renderer.render(scene, camera);
  });
  return { setActive: lp.setActive };
}
