// Every page: the year in the foot sets itself, and test copies say so.
for (const el of document.querySelectorAll('[data-year]')) el.textContent = new Date().getFullYear();

const testCopy = /\.nextblock-labs-site\.pages\.dev$/.test(location.hostname);
if (testCopy) {
  const strip = document.createElement('div');
  strip.className = 'test-strip';
  strip.setAttribute('role', 'region');
  strip.setAttribute('aria-label', 'Test version');
  strip.textContent = 'TEST VERSION';
  strip.style.cssText = 'position:fixed;z-index:999;top:0;left:0;right:0;height:26px;background:#ffd21f;color:#111;font:700 15px/26px system-ui,sans-serif;letter-spacing:.08em;text-align:center';
  document.body.style.paddingTop = '26px';
  document.body.prepend(strip);
  document.documentElement.classList.add('is-test');
}

// The menu on a phone: closes on Escape, on a press outside it and when a link is chosen.
const menu = document.querySelector('.menu');
if (menu) {
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  addEventListener('click', e => {
    if (menu.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false;
  });
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });
}

// Shared by every page: the language switch and the menu that stays on screen
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
/* ---------- ENG / HUN: the block slides across, then the same place on the page opens in the other language ---------- */
const PLACE = 'nbl-place', spot = () => $$('main > section').find(s => s.getBoundingClientRect().bottom > innerHeight * .4) || $$('main > section').at(-1);
for (const sw of $$('.lg')) sw.addEventListener('click', e => {
  e.stopPropagation();                    // the phone menu stays open while the block slides
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  if (sw.dataset.go) return;
  sw.dataset.go = 1;
  const all = $$('main > section'), s = spot(), r = s?.getBoundingClientRect();
  try { sessionStorage.setItem(PLACE, JSON.stringify([all.indexOf(s), r ? -r.top / r.height : 0])); } catch {}
  sw.classList.toggle('hu');
  setTimeout(() => location.assign(sw.href), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 480);
});
try {
  const p = JSON.parse(sessionStorage.getItem(PLACE)); sessionStorage.removeItem(PLACE);
  const s = p && $$('main > section')[p[0]];
  if (s && scrollY < 5) { const go = () => scrollTo({ top: s.offsetTop + p[1] * s.offsetHeight, behavior: 'instant' }); go(); addEventListener('load', go, { once: true }); }
} catch {}
// Back from the other language: the switch shows this page's language again
addEventListener('pageshow', e => { if (e.persisted) $$('.lg').forEach(s => { delete s.dataset.go; s.classList.toggle('hu', root.lang === 'hu'); }); });

/* ---------- the menu stays on screen; it gets its dark ground once the page moves under it ---------- */
const bar = $('.bar');
const ground = () => bar.classList.toggle('on', scrollY > 24);
addEventListener('scroll', ground, { passive: true });
ground();
// The menu's call button shows only while no big one is on screen
const seen = new Set(), big = $$('main .btn.a[href*="outlook.office.com"]');
const watch = new IntersectionObserver(list => {
  for (const e of list) seen[e.isIntersecting ? 'add' : 'delete'](e.target);
  bar.classList.toggle('solo', seen.size > 0);
}, { rootMargin: '-60px 0px 0px' });
big.forEach(b => watch.observe(b));

/* ---------- the menu lands each section where it looks right: centred under the menu when it fits, heading first when it is taller ---------- */
const PARTS = { software: ['.sl', '.sr'], prices: ['h2', '.two'], questions: ['h2', 'div:last-child'] };
// the menu's height once it has its ground: read with its change switched off, never half way through it
function barHeight() {
  const b = $('.bar'), was = b.classList.contains('on');
  b.style.transition = 'none'; b.classList.add('on');
  const h = b.offsetHeight;
  b.classList.toggle('on', was); b.offsetHeight; b.style.transition = '';
  return h;
}
function landing(s) {
  const top = $('.bar').getBoundingClientRect().top + barHeight(), room = innerHeight - top;
  let a, b;
  if (s.id === 'top') return 0;
  if (s.classList.contains('blk') && innerWidth >= 1024) { const f = s.getBoundingClientRect(), h = innerWidth ? f.height : 0; a = f.top + h * .04; b = f.top + h * .78; }
  else { const r = (PARTS[s.id] || [':scope > *']).flatMap(q => [...s.querySelectorAll(q.startsWith(':') ? q : `:scope > ${q}`)]).filter(e => !e.classList.contains('nb')).map(e => e.getBoundingClientRect()).filter(r => r.height); a = Math.min(...r.map(r => r.top)); b = Math.max(...r.map(r => r.bottom)); }
  const stacked = innerWidth < 1024 && s.classList.contains('blk');   // a phone: the block above its words
  if (stacked) { b = Math.max(...[...s.children].map(e => e.getBoundingClientRect().bottom)); if (b - a > room) return Math.max(0, scrollY + Math.min(Math.max(a - top, b - innerHeight + 24), a + 78 - top)); }   // taller than the screen: block and its words both in view
  const gap = stacked || b - a <= room - 32 ? (room - (b - a)) / 2 : Math.min(40, Math.max(16, room * .05));
  return Math.max(0, scrollY + a - top - gap);
}
const land = (hash, how) => { const s = hash.length > 1 && document.getElementById(hash.slice(1)); if (!s) return false; scrollTo({ top: landing(s), behavior: how }); return true; };
addEventListener('click', e => {
  const l = e.target.closest?.('a[href*="#"]');
  if (!l || e.metaKey || e.ctrlKey || e.shiftKey || l.pathname !== location.pathname || !document.getElementById(l.hash.slice(1))) return;
  e.preventDefault();
  if (l.hash !== location.hash) history.pushState(null, '', l.hash);
  const m = $('.menu'); if (m) m.open = false;
  land(l.hash, matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth');
  const s = document.getElementById(l.hash.slice(1)); s.tabIndex = -1; s.focus({ preventScroll: true });
});
// Arriving by address: Safari can make its own jump after ours. Land again only when the page sits exactly where
// that jump leaves it, so a scroll of the visitor's own is never taken back.
addEventListener('load', () => {
  const s = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (!s) return;
  const theirs = () => Math.abs(s.getBoundingClientRect().top - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) - (parseFloat(getComputedStyle(s).scrollMarginTop) || 0)) < 2;
  const again = () => theirs() && land(location.hash, 'instant');
  requestAnimationFrame(() => { land(location.hash, 'instant'); addEventListener('scroll', again, { passive: true }); again(); });
  setTimeout(() => removeEventListener('scroll', again), 1500);
});
