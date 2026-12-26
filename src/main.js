import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { CAMERA_KEYS } from './keys.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ─── Capability + preference detection ─────────────────────
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let stored = null;
try { stored = localStorage.getItem('sj-motion'); } catch { /* storage blocked */ }
const reduced = stored ? stored === 'off' : prefersReduced;
if (reduced) root.classList.add('reduced');

function hasWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
function pickTier() {
  const w = Math.min(window.innerWidth, window.innerHeight);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (coarse && (w < 500 || cores <= 4 || mem <= 3)) return 'low';
  if (coarse || cores <= 4 || mem <= 4) return 'mid';
  return 'high';
}

const motionBtn = $('#motion-toggle');
motionBtn.setAttribute('aria-pressed', String(reduced));
$('.motion-label', motionBtn).textContent = reduced ? 'Motion off' : 'Motion on';
motionBtn.addEventListener('click', () => {
  try { localStorage.setItem('sj-motion', reduced ? 'on' : 'off'); } catch { /* storage blocked */ }
  location.reload();
});

// ─── Loader ────────────────────────────────────────────────
const loader = $('#loader');
const loaderNum = $('#loader-num');
const loaderFill = $('#loader-fill');
const shown = { v: 0 };
function setLoad(p) {
  gsap.to(shown, {
    v: p, duration: reduced ? 0 : 0.6, ease: 'power2.out', overwrite: true,
    onUpdate: () => {
      loaderNum.textContent = Math.round(shown.v);
      loaderFill.style.width = `${shown.v}%`;
    },
  });
}

// ─── Smooth scroll ─────────────────────────────────────────
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop(); // until the intro finishes
}
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 && $(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView();
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });
});

// ─── Scroll → camera key mapping ───────────────────────────
const keyEls = CAMERA_KEYS.map((k) => $(`[data-key="${k.id}"]`));
let keyY = [];
function measureKeys() {
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  keyY = keyEls.map((el, i) => {
    if (i === 0) return 0;
    if (i === keyEls.length - 1) return max;
    const r = el.getBoundingClientRect();
    const top = r.top + window.scrollY;
    return Math.min(max, Math.max(0, top + r.height / 2 - vh / 2));
  });
  for (let i = 1; i < keyY.length; i++) keyY[i] = Math.max(keyY[i], keyY[i - 1] + 1);
}
function scrollToKeyT(y) {
  if (y <= keyY[0]) return 0;
  for (let i = 0; i < keyY.length - 1; i++) {
    if (y <= keyY[i + 1]) {
      const u = (y - keyY[i]) / (keyY[i + 1] - keyY[i]);
      // ease so the camera lingers at each station
      const e = u * u * (3 - 2 * u);
      return i + e;
    }
  }
  return keyY.length - 1;
}

// ─── Rail + nav state ──────────────────────────────────────
const sections = ['hero', 'about', 'skills', 'fed', 'projects', 'experience', 'contact'];
const rail = $('#rail');
sections.forEach(() => rail.appendChild(document.createElement('li')));
const navLinks = $$('#topbar nav a');
function sectionForKey(k) {
  const id = CAMERA_KEYS[Math.round(k)].id;
  if (id.startsWith('fed')) return 'fed';
  if (id.startsWith('proj')) return 'projects';
  if (id.startsWith('exp')) return 'experience';
  return id;
}
let lastSection = '';
function updateChrome(k, y) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  $('#progress i').style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  const s = sectionForKey(k);
  if (s === lastSection) return;
  lastSection = s;
  const idx = sections.indexOf(s);
  [...rail.children].forEach((li, i) => li.classList.toggle('on', i === idx));
  navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${s}`));
}

// ─── Text reveals ──────────────────────────────────────────
function setupReveals() {
  if (reduced) return;
  $$('.reveal').forEach((el) => {
    gsap.from(el, {
      y: 70, opacity: 0, rotateX: -8, transformPerspective: 900, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
    });
  });
  $$('.split-words').forEach((h) => {
    const split = SplitText.create(h, { type: 'words', wordsClass: 'word' });
    gsap.from(split.words, {
      yPercent: 110, opacity: 0, rotate: 4, stagger: 0.045, duration: 1, ease: 'expo.out',
      scrollTrigger: { trigger: h, start: 'top 85%', toggleActions: 'play none none reverse' },
    });
  });
  $$('.chips li, .tags li, .timeline li, .stats > div').forEach((el) => {
    gsap.from(el, {
      opacity: 0, y: 16, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: 'play none none reverse' },
    });
  });
  // Hero fades and drifts up as you leave it
  gsap.to('.hero-inner', {
    yPercent: -30, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.scroll-cue', { opacity: 0, scrollTrigger: { trigger: '#hero', start: 'top top', end: '20% top', scrub: true } });
}

function heroIntro() {
  if (reduced) return;
  const parts = $$('.hero-name .split').map((el) => SplitText.create(el, { type: 'chars', charsClass: 'char' }));
  // keep the gradient continuous across split letters
  $$('.hero-name .grad').forEach((line) => {
    const w = line.getBoundingClientRect().width;
    $$('.char', line).forEach((c) => {
      c.style.backgroundSize = `${w}px 100%`;
      c.style.backgroundPosition = `${-c.offsetLeft}px 0`;
    });
  });
  const tl = gsap.timeline({ delay: 0.15 });
  parts.forEach((sp, i) => {
    tl.from(sp.chars, {
      yPercent: 120, rotateX: -90, opacity: 0, transformOrigin: '50% 100% -40px',
      stagger: 0.05, duration: 1.3, ease: 'expo.out',
    }, i * 0.18);
  });
  tl.from('.reveal-hero', { y: 24, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out' }, 0.6);
  tl.from('#topbar', { y: -30, opacity: 0, duration: 1, ease: 'power3.out' }, 0.8);
  tl.from('.scroll-cue', { opacity: 0, duration: 1 }, 1.3);
}

// ─── 3D labels ─────────────────────────────────────────────
const labelLayer = $('#labels');
let labelEls = [];
let labelScreen = [];
function buildLabels(world) {
  labelEls = world.labels.map((L) => {
    const el = document.createElement('span');
    el.className = `lbl ${L.kind}${L.group !== undefined ? ` g${L.group}` : ''}`;
    el.textContent = L.text;
    labelLayer.appendChild(el);
    return el;
  });
}
function sectionWeight(section, k) {
  // how "present" a section's labels should be at camera progress k
  const centers = { skills: [2, 2], fed: [3, 5.2], experience: [10, 11] };
  const [a, b] = centers[section];
  const d = k < a ? a - k : k > b ? k - b : 0;
  return Math.max(0, 1 - d / 0.55);
}
function updateLabels(world, k) {
  world.projectLabels(labelScreen);
  const narrow = window.innerWidth < 820;
  for (let i = 0; i < labelEls.length; i++) {
    const L = world.labels[i];
    const s = labelScreen[i];
    let o = sectionWeight(L.section, k);
    if (!s.visible || !s.revealed) o = 0;
    if (narrow && L.kind === 'axis') o = 0;
    if (o > 0) o *= Math.min(1, Math.max(0.25, 1.6 - s.dist / 40));
    const el = labelEls[i];
    if (o < 0.01) {
      if (el._o !== 0) { el.style.opacity = 0; el._o = 0; }
      continue;
    }
    el.style.opacity = o.toFixed(3);
    el._o = o;
    el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
  }
}

// ─── Boot ──────────────────────────────────────────────────
async function boot() {
  setLoad(12);
  if (!hasWebGL2()) {
    root.classList.add('no-webgl');
    loader.classList.add('done');
    measureKeys();
    setupReveals();
    heroIntro();
    lenis?.start();
    window.addEventListener('scroll', () => { const y = window.scrollY; updateChrome(scrollToKeyT(y), y); }, { passive: true });
    return;
  }

  const fontsReady = document.fonts?.ready?.catch(() => {}) ?? Promise.resolve();
  const { World } = await import('./world.js');
  setLoad(40);
  const tier = pickTier();
  const world = new World($('#world'), { tier, reducedMotion: reduced });
  setLoad(65);
  try { await world.renderer.compileAsync(world.scene, world.camera); } catch { /* older drivers: compile on first frame */ }
  setLoad(85);
  await fontsReady;
  buildLabels(world);
  measureKeys();
  world.setTarget(scrollToKeyT(window.scrollY));
  world.update(0.016, { force: true });
  setLoad(100);

  await new Promise((r) => setTimeout(r, reduced ? 0 : 650));
  loader.classList.add('done');
  heroIntro();
  setupReveals();
  ScrollTrigger.refresh();
  measureKeys();
  setTimeout(() => lenis?.start(), reduced ? 0 : 900);

  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { world.resize(); ScrollTrigger.refresh(); measureKeys(); if (reduced) renderOnce(); }, 120);
  });
  ScrollTrigger.addEventListener('refresh', measureKeys);

  // ── Reduced motion: no camera flight, jump-cut between stations, render on demand
  let lastKey = -1;
  function renderOnce() {
    const y = window.scrollY;
    const k = Math.round(scrollToKeyT(y));
    updateChrome(k, y);
    if (k === lastKey) return;
    lastKey = k;
    world.setTarget(k);
    world.update(0.016, { force: true });
    updateLabels(world, k);
  }
  if (reduced) {
    window.addEventListener('scroll', renderOnce, { passive: true });
    lastKey = -1;
    renderOnce();
    return;
  }

  // ── Full motion: one render loop on GSAP's ticker
  let frames = 0, acc = 0, checks = 0;
  let last = performance.now();
  gsap.ticker.add(() => {
    if (document.hidden) return;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const y = lenis ? lenis.scroll : window.scrollY;
    const k = scrollToKeyT(y);
    world.setTarget(k);
    world.update(dt);
    updateLabels(world, world.progress);
    updateChrome(world.progress, y);

    // Frame-time watchdog: step quality down if the device struggles
    frames++; acc += dt;
    if (frames >= 90) {
      const avg = acc / frames;
      if (avg > 0.024 && checks < 4 && world.degrade()) checks++;
      frames = 0; acc = 0;
    }
  });
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
}

boot().catch((err) => {
  console.error(err);
  root.classList.add('no-webgl');
  loader.classList.add('done');
  lenis?.start();
});
