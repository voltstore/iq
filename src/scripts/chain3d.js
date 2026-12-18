import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/*
  Chrome chain that runs through the page.
  - one link = TorusGeometry(0.5, 0.12) stretched y * 1.6
  - all links in one InstancedMesh (one draw call)
  - path = CatmullRomCurve3 through points at every section, in page pixels
  - link i sits at t = (i / N + offset) % 1, every second link turned 90deg around the tangent
  - scroll moves the offset, so the chain slides as if someone pulls it
  - light colour changes per section (data-light on sections)
*/

const LINK_SCALE = 19;                     // px per unit
const SPACING = 2 * (0.5 - 0.12) * 1.6 * LINK_SCALE * 1.02; // inner length of a link

export function createChain(canvas, { lowPower = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 4000);
  camera.position.z = 2000;

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(0.4, 0.8, 1);
  scene.add(keyLight);
  const rim = new THREE.PointLight(0xffffff, 3, 0, 0);
  scene.add(rim);

  const geo = new THREE.TorusGeometry(0.5, 0.12, 12, 32);
  geo.scale(1, 1.6, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });

  let mesh = null, curve = null, N = 0, pathLen = 1;
  let W = 1, H = 1;
  const sections = [];

  function pageTop(el) { const r = el.getBoundingClientRect(); return r.top + scrollY; }

  function buildPath() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
    camera.updateProjectionMatrix();

    sections.length = 0;
    document.querySelectorAll('[data-light]').forEach((el) => {
      sections.push({ el, top: pageTop(el), h: el.offsetHeight, color: new THREE.Color(el.dataset.light) });
    });

    const hero = document.getElementById('hero');
    const startY = hero ? pageTop(hero) + hero.offsetHeight - H * 0.35 : 0;
    const endEl = document.querySelector('.footer');
    const endY = endEl ? pageTop(endEl) + 200 : document.body.scrollHeight;
    const side = W / 2 - Math.max(18, Math.min(52, W * 0.03));
    const out = W / 2 + 120;

    // sections between hero and footer, in order
    const stops = [...document.querySelectorAll('main > section, main > .marquee')]
      .map((el) => ({ top: pageTop(el), bottom: pageTop(el) + el.offsetHeight }))
      .filter((s) => s.top >= startY - H);

    const pts = [];
    let dir = 1;            // 1 = right edge, -1 = left edge
    pts.push(new THREE.Vector3(out, -startY + 80, 0));
    pts.push(new THREE.Vector3(side, -startY - 120, 40));
    stops.forEach((s, i) => {
      const y0 = Math.max(s.top, startY) + 140;
      const y1 = s.bottom - 120;
      if (y1 - y0 > 200) {
        pts.push(new THREE.Vector3(dir * side, -y0, i % 2 ? -60 : 60));
        pts.push(new THREE.Vector3(dir * (side + 26), -(y0 + y1) / 2, 0));
        pts.push(new THREE.Vector3(dir * side, -y1, i % 2 ? 60 : -60));
      }
      // cross over at the boundary to the next section, with a sag
      if (i < stops.length - 1) {
        const yb = s.bottom;
        pts.push(new THREE.Vector3(dir * side * 0.45, -yb + 30, 120));
        pts.push(new THREE.Vector3(0, -yb - 40, 160));
        pts.push(new THREE.Vector3(-dir * side * 0.45, -yb + 10, 120));
        dir *= -1;
      }
    });
    pts.push(new THREE.Vector3(dir * side, -endY + 160, 0));
    pts.push(new THREE.Vector3(dir * out, -endY, 0));

    curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    pathLen = curve.getLength();
    const count = Math.max(10, Math.floor(pathLen / SPACING));
    if (!mesh || count !== N) {
      if (mesh) { scene.remove(mesh); mesh.dispose(); }
      N = count;
      mesh = new THREE.InstancedMesh(geo, mat, N);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      scene.add(mesh);
    }
    curve.arcLengthDivisions = Math.min(20000, N * 4);
    curve.updateArcLengths();
  }

  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const twist = new THREE.Quaternion();
  const face = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.6);
  const scl = new THREE.Vector3(LINK_SCALE, LINK_SCALE, LINK_SCALE);
  const mtx = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const targetColor = new THREE.Color(0xffffff);

  let raf = 0, active = true, smoothY = scrollY, frameNo = 0, layoutSig = '';
  const sig = () => [...document.querySelectorAll('main > section, main > .marquee, .footer')].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)).join(',') + '|' + innerWidth;

  function update() {
    if (++frameNo % 45 === 0) { const g = sig(); if (g !== layoutSig) { layoutSig = g; buildPath(); } }
    smoothY = scrollY; // Lenis already smooths the scroll; the chain must stay glued to the page
    camera.position.y = -smoothY - H / 2;
    rim.position.set(W * 0.3, -smoothY - H * 0.2, 400);

    // light colour of the section in the middle of the screen
    const mid = smoothY + H / 2;
    for (const s of sections) if (mid >= s.top && mid < s.top + s.h) { targetColor.copy(s.color); break; }
    keyLight.color.lerp(targetColor, 0.06);
    rim.color.lerp(targetColor, 0.06);
    mat.color.lerp(targetColor, 0.06);

    const offset = (smoothY * 0.45) / pathLen;
    const viewTop = -smoothY + 200, viewBot = -smoothY - H - 200;
    for (let i = 0; i < N; i++) {
      const t = (((i / N) + offset) % 1 + 1) % 1;
      curve.getPointAt(t, pos);
      if (pos.y > viewTop || pos.y < viewBot) { mesh.setMatrixAt(i, hidden); continue; }
      curve.getTangentAt(t, tan);
      q.setFromUnitVectors(up, tan);
      // turn every second link 90deg around the tangent so they lock together
      twist.setFromAxisAngle(tan, i % 2 ? Math.PI / 2 + 0.6 : 0.6);
      q.premultiply(twist);
      mtx.compose(pos, q, scl);
      mesh.setMatrixAt(i, mtx);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function frame() {
    raf = 0;
    update();
    renderer.render(scene, camera);
    if (active && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }

  buildPath(); layoutSig = sig();
  document.fonts?.ready.then(() => { buildPath(); layoutSig = sig(); });
  let rt = 0;
  const rebuild = () => { clearTimeout(rt); rt = setTimeout(buildPath, 150); };
  addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(document.body);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && active) start(); });
  start();

  return {
    rebuild: buildPath,
    setActive(a) { active = a; if (a) start(); },
    renderNow() { smoothY = scrollY; update(); renderer.render(scene, camera); },
  };
}
