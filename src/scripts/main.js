import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const narrow = () => innerWidth < 860;
const isRTL = root.dir === 'rtl';
if (reduced) root.classList.add('reduced');

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const can3d = hasWebGL() && !reduced;
if (!can3d) root.classList.add('no3d');
const mem = navigator.deviceMemory || 8;
const lowPower = coarse || narrow() || (navigator.hardwareConcurrency || 8) <= 4 || mem <= 4;
const opts = { lowPower, isRTL };

/* ---------- page transition curtain ---------- */
const curtain = $('.curtain');
function reveal() {
  if (!root.classList.contains('entering')) return;
  root.classList.remove('entering');
  curtain.classList.remove('in');
  if (!reduced) curtain.classList.add('out');
  intro();
}
requestAnimationFrame(() => setTimeout(reveal, 60));
addEventListener('pageshow', (e) => { if (e.persisted) { curtain.classList.remove('in'); curtain.classList.add('out'); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
  if (url.pathname === location.pathname) return;
  e.preventDefault();
  closeMenu();
  if (reduced) { location.href = a.href; return; }
  curtain.classList.remove('out'); curtain.classList.add('in');
  setTimeout(() => { location.href = a.href; }, 520);
});

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true, syncTouch: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href*="#"]');
  if (!a) return;
  const url = new URL(a.href, location.href);
  if (url.pathname !== location.pathname || !url.hash) return;
  const el = document.getElementById(url.hash.slice(1));
  if (!el) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: 'smooth' });
});
if (location.hash) addEventListener('load', () => { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => (lenis ? lenis.scrollTo(el, { offset: -90, immediate: true }) : el.scrollIntoView()), 100); });

/* ---------- nav: hide on scroll down, colour over dark ---------- */
const nav = $('#nav');
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  nav.classList.toggle('hide', y > lastY && y > 200 && !root.classList.contains('menu-open'));
  lastY = y;
}, { passive: true });
$$('.dark').forEach((sec) => ScrollTrigger.create({
  trigger: sec, start: 'top 50px', end: 'bottom 50px',
  onToggle: (s) => nav.classList.toggle('on-dark', s.isActive),
}));

/* ---------- mobile menu ---------- */
const burger = $('#burger');
function closeMenu() { root.classList.remove('menu-open'); burger?.setAttribute('aria-expanded', 'false'); lenis?.start(); }
burger?.addEventListener('click', () => {
  const open = !root.classList.contains('menu-open');
  root.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  $('#menu').setAttribute('aria-hidden', String(!open));
  open ? lenis?.stop() : lenis?.start();
});

/* ---------- split headings ---------- */
$$('.split').forEach((el) => {
  el.innerHTML = el.textContent.split('\n')
    .map((line) => line.trim().split(/\s+/).filter(Boolean).map((w) => `<span class="w"><span>${w}</span></span>`).join(' '))
    .join('<br>');
});
const stmts = $$('.statement');
stmts.forEach((st) => { st.innerHTML = st.textContent.trim().split(/\s+/).map((w) => `<span class="sw">${w}</span>`).join(' '); });

function intro() {
  if (reduced) return;
  const first = $('.hero-copy .split, .phero .split');
  if (first) gsap.to(first.querySelectorAll('.w > span'), { y: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.07, delay: 0.25 });
  const heroBits = $$('.hero-copy .chip, .hero-copy .sub, .hero-copy .actions, .hcard');
  if (heroBits.length) gsap.fromTo(heroBits, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.08, delay: 0.45 });
  const word = $('.hero-word span:last-child');
  if (word) gsap.fromTo(word, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.6, ease: 'expo.out', delay: 0.2 });
  const line = $('.phero-line i');
  if (line) gsap.to(line, { scaleX: 1, duration: 1.6, ease: 'expo.inOut', delay: 0.3 });
}

/* ---------- reveals ---------- */
if (!reduced) {
  $$('.rv').forEach((el) => {
    if (el.closest('.phero') && el.closest('.phero-copy')) {
      gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', delay: 0.6 });
      return;
    }
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  $$('.split').forEach((el) => {
    if (el.closest('.hero-copy') || el.closest('.phero')) return;
    gsap.to(el.querySelectorAll('.w > span'), { y: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  // image mask + parallax
  $$('.pimg').forEach((box) => {
    const img = box.querySelector('img');
    gsap.fromTo(box, { clipPath: 'inset(12% 12% 12% 12% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'expo.out', duration: 1.6, scrollTrigger: { trigger: box, start: 'top 85%' } });
    if (img) gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  stmts.forEach((st) => {
    const words = st.querySelectorAll('.sw');
    ScrollTrigger.create({
      trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: (s) => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); },
    });
  });
  // marquee drifts with scroll velocity
  $$('.marquee .track').forEach((tr) => {
    ScrollTrigger.create({ trigger: tr, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { tr.style.animationDuration = `${Math.max(12, 40 - Math.abs(s.getVelocity()) / 60)}s`; } });
  });
} else {
  $$('.sw').forEach((w) => w.classList.add('on'));
}

$$('.why-item').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => el.classList.add('in') }));

/* ---------- magnetic buttons ---------- */
if (!coarse && !reduced) {
  $$('.btn, .go, .wa, .lang').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.5, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, .4)' }));
  });
}

/* ---------- services list: image follows the cursor ---------- */
const follow = $('#follow');
if (follow && !coarse) {
  const img = follow.querySelector('img');
  const pos = { x: 0, y: 0 };
  const qx = gsap.quickTo(follow, 'left', { duration: 0.6, ease: 'power3' });
  const qy = gsap.quickTo(follow, 'top', { duration: 0.6, ease: 'power3' });
  $$('.row a').forEach((a) => {
    a.addEventListener('pointerenter', () => { if (a.dataset.img) { img.src = a.dataset.img; follow.classList.add('on'); } });
    a.addEventListener('pointerleave', () => follow.classList.remove('on'));
    a.addEventListener('pointermove', (e) => { pos.x = e.clientX; pos.y = e.clientY; qx(pos.x); qy(pos.y); });
  });
}

/* ---------- process timeline ---------- */
const pline = $('#processLine');
if (pline) {
  const items = $$('li', pline);
  ScrollTrigger.create({
    trigger: pline, start: 'top 85%', end: 'top 30%', scrub: reduced ? false : 0.6,
    onUpdate: (s) => { pline.querySelector('.fill').style.transform = `scaleX(${s.progress})`; items.forEach((el, i) => el.classList.toggle('on', s.progress >= i / items.length)); },
  });
}

/* ---------- counters ---------- */
$$('.count').forEach((el) => {
  const to = parseFloat(el.dataset.to) || 0;
  const dec = (el.dataset.to.split('.')[1] || '').length;
  const o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: to, duration: reduced ? 0 : 2, ease: 'power3.out', onUpdate: () => { el.textContent = o.v.toFixed(dec); } }) });
});

/* ---------- project filters + cards ---------- */
$$('.filters button').forEach((b) => b.addEventListener('click', () => {
  $$('.filters button').forEach((x) => x.classList.toggle('on', x === b));
  const f = b.dataset.f;
  $$('#pgrid .pcard').forEach((card) => {
    const show = f === 'all' || card.dataset.status === f;
    if (show) { card.classList.remove('hidden'); gsap.fromTo(card, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }); }
    else card.classList.add('hidden');
  });
  ScrollTrigger.refresh();
}));
$$('.pcard').forEach((el) => {
  if (!coarse && !reduced) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }
  const open = () => openLightbox(el.dataset);
  el.addEventListener('click', open);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
});

/* ---------- lightbox (single photo, video, or a whole catalogue) ---------- */
const lb = $('#lightbox');
const lbMedia = $('#lbMedia');
const lbThumbs = $('#lbThumbs');
const lbCount = $('#lbCount');
function esc(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
let gal = null, gi = 0;
function showGal(i, dir = 0) {
  if (!gal) return;
  gi = (i + gal.length) % gal.length;
  const img = new Image();
  img.alt = ''; img.decoding = 'async'; img.src = gal[gi];
  lbMedia.replaceChildren(img);
  if (!reduced) gsap.fromTo(img, { opacity: 0, x: dir * 60 * (isRTL ? -1 : 1), scale: 0.97 }, { opacity: 1, x: 0, scale: 1, duration: 0.6, ease: 'expo.out' });
  lbCount.textContent = `${gi + 1} / ${gal.length}`;
  [...lbThumbs.children].forEach((b, k) => b.classList.toggle('on', k === gi));
  const on = lbThumbs.children[gi];
  if (on) lbThumbs.scrollTo({ left: on.offsetLeft - lbThumbs.clientWidth / 2 + on.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
  [gal[gi + 1], gal[gi - 1]].forEach((src) => { if (src) { const p = new Image(); p.src = src; } });
}
export function openLightbox(d) {
  gal = null;
  lb.classList.remove('gal');
  lbThumbs.innerHTML = ''; lbCount.textContent = '';
  if (d.gallery) {
    try { gal = JSON.parse(d.gallery).filter(Boolean); } catch { gal = null; }
    if (!gal || !gal.length) return;
    lb.classList.toggle('gal', gal.length > 1);
    if (gal.length > 1) {
      lbThumbs.innerHTML = gal.map((src, k) => `<button type="button" aria-label="${k + 1}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async"></button>`).join('');
      [...lbThumbs.children].forEach((b, k) => b.addEventListener('click', () => showGal(k, k > gi ? 1 : -1)));
    }
    showGal(parseInt(d.start, 10) || 0);
  } else if (d.yt) lbMedia.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(d.yt)}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  else if (d.img) lbMedia.innerHTML = `<img src="${esc(d.img)}" alt="">`;
  else return;
  $('#lbTitle').textContent = d.title || '';
  $('#lbDesc').textContent = d.desc || '';
  lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  lenis?.stop();
}
function closeLightbox() {
  if (!lb.classList.contains('open')) return;
  lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); gal = null;
  setTimeout(() => { lbMedia.innerHTML = ''; lbThumbs.innerHTML = ''; }, 400); lenis?.start();
}
$('#lbClose').addEventListener('click', closeLightbox);
$('#lbNext').addEventListener('click', () => showGal(gi + 1, 1));
$('#lbPrev').addEventListener('click', () => showGal(gi - 1, -1));
lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeLightbox(); closeMenu(); }
  if (!gal || !lb.classList.contains('open')) return;
  const fwd = isRTL ? 'ArrowLeft' : 'ArrowRight', back = isRTL ? 'ArrowRight' : 'ArrowLeft';
  if (e.key === fwd) showGal(gi + 1, 1);
  if (e.key === back) showGal(gi - 1, -1);
});
let tx = null;
lbMedia.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
lbMedia.addEventListener('touchend', (e) => {
  if (tx === null || !gal) return;
  const dx = e.changedTouches[0].clientX - tx; tx = null;
  if (Math.abs(dx) < 45) return;
  const next = isRTL ? dx > 0 : dx < 0;
  showGal(gi + (next ? 1 : -1), next ? 1 : -1);
});
// anything with data-gallery opens its photos: catalogue cards, featured work, service buttons, tips
$$('[data-gallery]').forEach((el) => {
  const open = (e) => { e?.preventDefault(); openLightbox(el.dataset); };
  el.addEventListener('click', open);
  if (el.tabIndex >= 0 && el.tagName !== 'A' && el.tagName !== 'BUTTON') el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); });
});
// arriving from the home page on a catalogue link opens that catalogue
if (/^#cat-/.test(location.hash)) {
  const card = $(location.hash);
  if (card) setTimeout(() => { card.scrollIntoView({ block: 'center' }); setTimeout(() => openLightbox(card.dataset), 700); }, 900);
}

/* ---------- catalogue decks: fan out when they come into view ---------- */
if (!reduced) {
  $$('.kcard').forEach((card) => {
    const l1 = card.querySelector('.l1'), l2 = card.querySelector('.l2');
    const layers = [l1, l2].filter(Boolean);
    if (!layers.length) return;
    gsap.from(layers, { rotate: 0, x: 0, y: 0, duration: 1.4, ease: 'expo.out', stagger: 0.08, clearProps: 'transform', scrollTrigger: { trigger: card, start: 'top 85%' } });
  });
}

/* ---------- contact form (opens the visitor's email app) ---------- */
const form = $('#cform');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    const check = (id, test) => {
      const el = $(id, form); const lab = el.closest('label');
      const good = test(el.value.trim());
      lab.classList.toggle('bad', !good);
      lab.querySelector('span').dataset.err = el.dataset.err;
      if (!good && ok) el.focus();
      ok = ok && good;
    };
    check('#f-name', (v) => v.length >= 2);
    check('#f-phone', (v) => v.replace(/\D/g, '').length >= 9);
    check('#f-msg', (v) => v.length >= 5);
    if (!ok) return;
    const body = `${$('#f-name', form).value}\n${$('#f-phone', form).value}\n${$('#f-type', form).value}\n\n${$('#f-msg', form).value}`;
    location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent($('#f-type', form).value)}&body=${encodeURIComponent(body)}`;
    $('#fmsg').textContent = form.dataset.ok;
    form.reset();
  });
}

/* ---------- 3D: load each scene only when it is near the screen ---------- */
function lazy3d(el, loader, { margin = '200%' } = {}) {
  if (!el || !can3d) return;
  let inst = null, loading = false;
  ScrollTrigger.create({
    trigger: el, start: `top ${margin}`, end: 'bottom -60%',
    onToggle: async (s) => {
      if (s.isActive && !inst && !loading) { loading = true; try { inst = await loader(); } catch (err) { console.warn(err); } }
      inst?.setActive?.(s.isActive);
    },
  });
}

// hero villa + scroll story
const heroCanvas = $('#villa3d');
if (heroCanvas && can3d) {
  const copyA = $('#copyA'), copyB = $('#copyB'), cards = $('#heroCards'), hint = $('#scrollHint');
  const steps = $$('#stepsMini span');
  const word = $('.hero-word');
  let scene = null, p0 = 0;
  ScrollTrigger.create({
    trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => {
      const p = s.progress; p0 = p; scene?.setProgress(p);
      const a = gsap.utils.clamp(0, 1, 1 - p / 0.16);
      gsap.set(copyA, { opacity: a, y: (1 - a) * -50, visibility: a < 0.02 ? 'hidden' : 'visible' });
      if (cards) gsap.set(cards, { opacity: a, y: (1 - a) * -30 });
      if (hint) hint.style.opacity = gsap.utils.clamp(0, 1, 1 - p / 0.05);
      const b = gsap.utils.clamp(0, 1, (p - 0.5) / 0.14);
      gsap.set(copyB, { opacity: b, y: (1 - b) * 30, visibility: b < 0.02 ? 'hidden' : 'visible' });
      const act = Math.floor(gsap.utils.clamp(0, 0.999, (p - 0.2) / 0.72) * steps.length);
      steps.forEach((el, i) => el.classList.toggle('on', p > 0.2 && i <= act));
      gsap.set(word, { yPercent: p * 60 });
    },
  });
  import('./villa3d.js').then(({ createVilla }) => {
    scene = createVilla(heroCanvas, opts);
    scene.setProgress(p0);
    ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => scene.setActive(s.isActive) });
  }).catch((e) => { console.warn(e); root.classList.add('no3d'); ScrollTrigger.refresh(); });
} else {
  $$('#stepsMini span').forEach((el) => el.classList.add('on'));
}

lazy3d($('#mark3d'), async () => (await import('./mark3d.js')).createMark($('#mark3d'), opts), { margin: '300%' });

// blueprint -> building, pinned while it rises floor by floor
const bpCanvas = $('#bp3d');
if (bpCanvas) {
  let bp = null, bpp = 0;
  const steps = $$('#bpSteps li');
  ScrollTrigger.create({
    trigger: '#bp', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => {
      bpp = s.progress; bp?.setProgress(bpp);
      steps.forEach((li, i) => {
        const k = Math.min(1, Math.max(0, bpp * steps.length - i));
        li.style.setProperty('--k', k.toFixed(3));
        li.classList.toggle('on', k > 0.02);
      });
    },
  });
  if (can3d) lazy3d($('#bp'), async () => { const { createBlueprint } = await import('./blueprint3d.js'); bp = createBlueprint(bpCanvas, opts); bp.setProgress(bpp); return bp; });
}

// featured villa: the photo opens from a framed card to full bleed, copy and side photos follow
const show = $('#show');
if (show && !reduced) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: show, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  const wide = innerWidth > 860;
  tl.fromTo('#showMain', { clipPath: wide ? 'inset(18% 30% 18% 30% round 28px)' : 'inset(22% 12% 22% 12% round 22px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
    .fromTo('#showMain img', { scale: 1.25 }, { scale: 1.02, ease: 'power2.out', duration: 1.6 }, 0)
    .fromTo('.show-shade', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.55)
    .fromTo('.show-copy > *', { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.5, ease: 'power3.out' }, 0.75)
    .fromTo('.show-side .sfig', { yPercent: 120, rotate: (i) => (i ? -6 : 5) }, { yPercent: 0, rotate: (i) => (i ? -2 : 2), stagger: 0.12, duration: 0.7, ease: 'power3.out' }, 1.05)
    .to('.show-count', { opacity: 1, duration: 0.3 }, 1.2)
    .to({}, { duration: 0.4 });
}

// project rail: pinned, scroll moves the photos sideways with a 3D turn towards the centre
const rail = $('#rail'), track = $('#railTrack');
if (rail && track) {
  const cards = $$('.rcard', track);
  const prog = $('#railProg');
  const dist = () => Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
  const tilt = () => {
    const mid = innerWidth / 2;
    cards.forEach((card) => {
      const r = card.getBoundingClientRect();
      const d = Math.max(-1.4, Math.min(1.4, (r.left + r.width / 2 - mid) / innerWidth));
      card.style.setProperty('--ry', `${(-d * 22).toFixed(2)}deg`);
      card.style.setProperty('--tz', `${(-Math.abs(d) * 120).toFixed(1)}px`);
      card.style.setProperty('--pi', `${(Math.max(-1, Math.min(1, d)) * -7).toFixed(2)}%`);
    });
  };
  gsap.to(track, {
    x: () => (isRTL ? 1 : -1) * dist(), ease: 'none',
    scrollTrigger: {
      trigger: rail, start: 'top top', end: () => `+=${dist() + innerHeight * 0.25}`, pin: '.rail-stage', scrub: 0.6, invalidateOnRefresh: true,
      onUpdate: (s) => { if (prog) prog.style.transform = `scaleX(${s.progress})`; if (!reduced) tilt(); },
    },
  });
  if (!reduced) tilt();
  cards.filter((c) => c.dataset.img).forEach((card) => {
    const open = () => openLightbox(card.dataset);
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}

addEventListener('load', () => ScrollTrigger.refresh());
