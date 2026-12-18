import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const rootPath = () => document.documentElement.dataset.root || '/';

export function makeRenderer(canvas, { lowPower = false, alpha = true, shadows = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.5 : 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1;
  if (shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; }
  return r;
}

const envCache = new WeakMap();
export function envMap(renderer) {
  if (envCache.has(renderer)) return envCache.get(renderer);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  envCache.set(renderer, tex);
  return tex;
}

/* Render loop that only runs while the scene is on screen and the tab is visible. */
export function loop(fn) {
  let raf = 0, active = true, last = performance.now();
  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    fn(dt);
    if (active && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && active) start(); });
  start();
  return { setActive(a) { active = a; if (a) start(); }, start };
}

export function fitCanvas(canvas, renderer, camera, onResize) {
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    onResize?.(w, h);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
}

/* ---------- procedural textures (no downloads, so the site stays fast) ---------- */
function canvasTex(size, draw, { repeat = 1, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}
function noise(g, s, amt, base) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  const img = g.getImageData(0, 0, s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
export const textures = {
  plaster: () => canvasTex(512, (g, s) => {
    noise(g, s, 14, '#eeede9');
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.035})`; g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  }),
  stone: () => canvasTex(512, (g, s) => {
    noise(g, s, 18, '#d3ccc0');
    for (let y = 0; y < s; y += 2) { g.fillStyle = `rgba(120,105,85,${Math.random() * 0.07})`; g.fillRect(0, y, s, 1 + Math.random() * 2); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(110,95,75,${0.08 + Math.random() * 0.12})`; g.beginPath(); g.ellipse(Math.random() * s, Math.random() * s, 2 + Math.random() * 14, 1 + Math.random() * 2, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(90,80,65,.45)'; g.lineWidth = 2;
    for (let y = 0; y <= s; y += s / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * s / 4; x <= s; x += s / 2) { g.beginPath(); g.moveTo(x, r * s / 4); g.lineTo(x, (r + 1) * s / 4); g.stroke(); }
  }),
  wood: () => canvasTex(512, (g, s) => {
    g.fillStyle = '#7d5d40'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 1) { g.fillStyle = `rgba(${40 + Math.random() * 40},${25 + Math.random() * 25},10,${0.12 + Math.random() * 0.18})`; g.fillRect(x, 0, 1, s); }
    for (let x = 0; x < s; x += s / 8) { g.fillStyle = 'rgba(20,12,5,.55)'; g.fillRect(x, 0, 3, s); }
  }),
  paving: () => canvasTex(512, (g, s) => {
    noise(g, s, 16, '#d9d8d4');
    g.strokeStyle = 'rgba(80,80,78,.35)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
  }),
  concrete: () => canvasTex(256, (g, s) => {
    noise(g, s, 30, '#bdbab4');
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.beginPath(); g.arc(Math.random() * s, Math.random() * s, Math.random() * 2, 0, 7); g.fill(); }
  }),
  fade: () => canvasTex(256, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, s * 0.18, s / 2, s / 2, s / 2);
    grd.addColorStop(0, '#fff'); grd.addColorStop(1, '#000');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }, { color: false }),
};

/* Box with UVs scaled to its real size, so textures keep the same scale on every wall. */
export function boxGeo(w, h, d, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
    }
  }
  return g;
}

/* The I.Q mark from the logo, extruded in chrome. */
export function markGroup(material, depth = 0.34) {
  const grp = new THREE.Group();
  const ext = { depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 48 };
  const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
  const shapes = [rect(-1.18, -0.82, -0.84, 0.82), rect(-0.64, -0.82, -0.38, -0.56)];
  const q = new THREE.Shape(); q.absellipse(0.5, 0, 0.64, 0.82, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absellipse(0.5, 0, 0.33, 0.5, 0, Math.PI * 2, true); q.holes.push(hole);
  shapes.push(q, rect(0.62, -0.82, 1.3, -0.56));
  shapes.forEach((s) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, ext), material); m.position.z = -depth / 2; m.castShadow = true; grp.add(m); });
  const fw = 1.62, fh = 1.98, ft = 0.07;
  const f = rect(-fw, -fh, fw, fh);
  const fh2 = new THREE.Path(); fh2.moveTo(-fw + ft, -fh + ft); fh2.lineTo(-fw + ft, fh - ft); fh2.lineTo(fw - ft, fh - ft); fh2.lineTo(fw - ft, -fh + ft); fh2.closePath(); f.holes.push(fh2);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.08, bevelEnabled: false }), material);
  frame.position.set(0.06, 0.18, -0.04); frame.castShadow = true; grp.add(frame);
  return grp;
}

/* One chain link: torus stretched along Y. */
export function linkGeometry() {
  const g = new THREE.TorusGeometry(0.5, 0.12, 12, 32);
  g.scale(1, 1.6, 1);
  return g;
}
export const LINK_PITCH = 2 * (0.5 - 0.12) * 1.6 * 1.02; // distance between linked links, in link units

export function chromeMaterial(extra = {}) {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.16, envMapIntensity: 1.3, ...extra });
}

/* Spiky chrome star, like a sea urchin of steel. */
export function spikyStar(material, spikes = 26, r = 0.55, len = 1.15) {
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), material));
  const cone = new THREE.ConeGeometry(0.16, len, 4);
  cone.translate(0, len / 2 + r * 0.7, 0);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < spikes; i++) {
    const y = 1 - (i / (spikes - 1)) * 2, rad = Math.sqrt(1 - y * y), th = golden * i;
    const dir = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad);
    const m = new THREE.Mesh(cone, material);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    grp.add(m);
  }
  return grp;
}
