// The logo blocks, the three demos, "type your name", the software jobs and the questions.
// Nothing here sends, stores or fetches anything a visitor types.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');

/* ---------- the logo: one press, one transform, the light changes at the deepest point ---------- */
const lw = $('.lw');
if (lw) {
  // The finished still is on screen first. Only then are the moving layers fetched, and they take
  // over unseen once every one is in. decode() can refuse a picture that did arrive, so arrival counts.
  const arrived = i => i.decode().catch(() => i.complete && i.naturalWidth ? null : new Promise((yes, no) => { i.onload = yes; i.onerror = no; }));
  arrived($('.st img', lw)).catch(() => {}).then(() => {
    // the top is in: now everything further down loads behind it, so whoever gets there finds it finished
    for (const i of $$('img[loading=lazy]')) i.loading = 'eager';
    const layers = $('.layers', lw);
    layers.append($('template.later', lw).content.cloneNode(true));
    for (const hit of $$('.logo-hit', layers)) hit.addEventListener('click', () => press(+hit.dataset.k, hit));
    return Promise.all($$('img', layers).map(arrived)).then(() => lw.classList.add('ready'));
  }).catch(() => {});
  const want = [false, false, false, false], up = [];
  function press(k, hit) {
    const block = $(`.gb.b${k}`, lw);
    const on = want[k] = !want[k];
    hit.setAttribute('aria-pressed', on);
    clearTimeout(up[k]);
    block.classList.add('down');
    up[k] = setTimeout(() => {
      $('.lt', block).classList.toggle('on', want[k]);
      $(`.ref.b${k}`, lw).classList.toggle('on', want[k]);
      block.classList.remove('down');
    }, 130);
  }
}

/* ---------- software jobs ---------- */
const jobs = $$('.jobs button'), panels = $$('.jb');
jobs.forEach((b, i) => b.addEventListener('click', () => {
  jobs.forEach((o, j) => o.setAttribute('aria-pressed', i === j));
  panels.forEach((p, j) => p.classList.toggle('on', i === j));
}));

/* ---------- questions: folded on a phone, open on a computer ---------- */
const wide = matchMedia('(min-width:1024px)');
const fold = () => $$('details.q').forEach(d => {
  d.open = wide.matches;
  $('summary', d).tabIndex = wide.matches ? -1 : 0;
});
wide.addEventListener('change', fold);
fold();
$$('.q summary').forEach(s => s.addEventListener('click', e => { if (wide.matches) e.preventDefault(); }));

/* ---------- type your name ---------- */
const input = $('#your-name');
if (input) {
  const yours = $('#yours'), named = $('.named', yours);
  const fit = () => {
    const span = named.firstElementChild;
    if (!span) return;
    const frame = named.parentElement.clientWidth;
    let size = frame * (wide.matches ? .065 : .116);
    const fits = () => span.scrollWidth <= named.clientWidth && span.offsetHeight <= size * 2.2;
    named.style.fontSize = `${size}px`;
    while (!fits() && size > 7) named.style.fontSize = `${size -= 1}px`;
  };
  const light = () => {
    const name = input.value.trim().slice(0, 24);
    named.textContent = '';
    yours.classList.toggle('lit', !!name);
    if (!name) return;
    const span = document.createElement('span');
    span.textContent = name.replace(/\S{13,}/g, w => `${w.slice(0, Math.ceil(w.length / 2))}\u200b${w.slice(Math.ceil(w.length / 2))}`);
    named.append(span);
    fit();
  };
  // on a phone the glass is above the box, often off the screen: go and show it
  const lightAndShow = () => {
    light();
    input.blur();
    const at = named.getBoundingClientRect();
    if (!input.value.trim() || (at.top >= 70 && at.bottom <= innerHeight)) return;
    named.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  $('#light').addEventListener('click', lightAndShow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') lightAndShow(); });
  addEventListener('resize', fit);
}

/* ---------- the demos ---------- */
// Positions are the design pack's demo/geometry.json: 1440 x 900 on a computer, 390 x 844 on a phone.
const DESK = { w: 1440, h: 900, hole: [58, 56, 988, 828], title: [1205, 112, 34], sub: [1205, 152, 17], label: [1076, 23], visit: [1205, 776, 17, 234, 52], tip: [64, 38, 19.5] };
const PHONE = { w: 390, h: 844, hole: [12, 52, 378, 462], title: [195, 506, 26], label: [46, 19], visit: [195, 820, 16, 234, 44], tip: [30, 27, 16] };
const knob = (x, y, w, h) => [x, y, w, h];
const DEMOS = {
  carol: {
    name: 'Carol Sapiano', sub: 'Carol’s website', slab: 'wax', url: 'https://carolsapiano.com', bg: '#fff7f0', pad: 10,
    said: ['Read this one twice.', 'Sent it to my sister.'], mark: 'Sample comment',
    price: { start: 50, step: 5, min: 30, max: 90 },
    desk: [
      { kind: 'count', label: 'Comments', y: 244, row: [1048, 190, 314, 108], knob: knob(1288, 223, 50, 42), act: 'say' },
      { kind: 'price', label: 'Poem price', y: 358, minus: knob(1078, 402, 52, 52), plus: knob(1284, 402, 52, 52), value: [1207, 428, 34] },
      { kind: 'switch', label: 'Taking orders', y: 556, row: [1048, 502, 314, 108], well: [1266, 535, 72, 42], act: 'orders' }],
    phone: [
      { kind: 'count', label: 'Comments', y: 575, row: [24, 536, 342, 78], knob: knob(304, 556, 44, 38), act: 'say' },
      { kind: 'price', label: 'Poem price', y: 665, minus: knob(194, 643, 44, 44), plus: knob(304, 643, 44, 44), value: [271, 665, 23] },
      { kind: 'switch', label: 'Taking orders', y: 755, row: [24, 716, 342, 78], well: [286, 736, 62, 38], act: 'orders' }],
  },
  tnb: {
    name: 'Traders Newsbox', sub: 'Traders Newsbox', slab: 'stone', url: 'https://tradersnewsbox.com', bg: '#0d0d0d', pad: 22,
    desk: [
      { kind: 'count', label: 'Free sign-ups', y: 244, row: [1048, 190, 314, 108], knob: knob(1288, 223, 50, 42), start: 3, act: 'free' },
      { kind: 'switch', label: 'Deal banner', y: 370, row: [1048, 316, 314, 108], well: [1266, 349, 72, 42], act: 'deal' },
      { kind: 'count', label: 'Paid members', y: 496, row: [1048, 442, 314, 108], knob: knob(1288, 475, 50, 42), start: 2, act: 'free' }],
    phone: [
      { kind: 'count', label: 'Free sign-ups', y: 575, row: [24, 536, 342, 78], knob: knob(304, 556, 44, 38), start: 3, act: 'free' },
      { kind: 'switch', label: 'Deal banner', y: 665, row: [24, 626, 342, 78], well: [286, 646, 62, 38], act: 'deal' },
      { kind: 'count', label: 'Paid members', y: 755, row: [24, 716, 342, 78], knob: knob(304, 736, 44, 38), start: 2, act: 'free' }],
  },
  why: {
    name: 'Whyora', sub: 'Whyora', slab: 'sand', url: 'https://whyora.io', bg: '#fbf6ef', pad: 10,
    said: ['Can I use this on my phone?', 'Is it in Hungarian too?'], mark: 'Sample message',
    price: { start: 19, step: 1, min: 9, max: 39 },
  },
};
// Whyora's controls sit exactly where Carol's do; only the words differ.
for (const v of ['desk', 'phone']) {
  DEMOS.why[v] = DEMOS.carol[v].map((c, i) => ({ ...c, label: ['Messages', 'Price', 'Taking sign-ups'][i], act: i === 2 ? 'join' : c.act }));
}
const SITE = { carol: 'carol', tnb: 'tnb', why: 'why' };

let sites, current = null;
const warm = [];   // held, so the decoded demo pictures stay ready
const loadSites = () => sites || (sites = import('./demo-sites.js').then(m => m.default));

const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent?.append(e);
  return e;
};
const place = (e, x, y, w, h) => {
  Object.assign(e.style, { left: `${x}px`, top: `${y}px` });
  if (w != null) Object.assign(e.style, { width: `${w}px`, height: `${h}px` });
  return e;
};
const words = (parent, cls, x, y, size, text, weight = 600) => {
  const e = place(el('span', cls, parent, text), x, y);
  e.style.fontSize = `${size}px`;
  e.style.fontWeight = weight;
  return e;
};

function build(k, markup) {
  const d = DEMOS[k], tall = innerWidth / innerHeight < 1.1;
  const g = tall ? PHONE : DESK, view = tall ? 'phone' : 'desk';
  const dlg = el('dialog', `demo d-${d.slab}`, document.body);
  dlg.setAttribute('aria-label', `${d.name} demo`);
  const stage = el('div', tall ? 'stage tall' : 'stage', dlg);
  place(stage, 0, 0, g.w, g.h);
  const box = el('div', 'slabbox', stage);
  place(box, 0, 0, g.w, g.h);
  if (!tall) box.style.transform = 'translate(54px,67.5px) scale(.925)';

  // the website, under the slab, showing through its hole
  const [x0, y0, x1, y1] = g.hole, pd = d.pad;
  const win = el('div', `dw w-s${tall ? 'p' : 'd'}_${SITE[k]}`, box);
  place(win, x0 - pd, y0 - pd, x1 - x0 + 2 * pd, y1 - y0 + 2 * pd);
  win.style.padding = `${pd}px`;
  win.style.background = d.bg;
  const move = el('div', 'dw-in', win), page = el('div', 'dw-page', move);
  page.innerHTML = markup[`s${tall ? 'p' : 'd'}_${k}`];
  const holeH = y1 - y0;

  const slab = el('picture', 'slab', box);
  const source = el('source', '', slab);
  source.type = 'image/avif';
  source.srcset = `/assets/p/slab-${tall ? 'p' : 'd'}-${d.slab}.avif`;
  el('img', '', slab).src = `/assets/p/slab-${tall ? 'p' : 'd'}-${d.slab}.webp`;
  $('img', slab).alt = '';

  words(box, 't mid', g.title[0], g.title[1], g.title[2], 'Control App');
  if (g.sub) words(box, 't mid', g.sub[0], g.sub[1], g.sub[2], d.sub, 500);
  const tip = words(stage, 'tip t', g.tip[0], g.tip[1], g.tip[2], tall ? 'Demo. Press anything.' : 'Demo. Press anything and watch the website change.', tall ? 600 : 500);
  tip.style.pointerEvents = 'auto';

  // move the website to what changed and light it in the block's material
  const show = (target, keep) => {
    let y = page.classList.contains('no-deal') ? -parseFloat(page.style.getPropertyValue('--deal-h')) : 0;
    for (let n = target; n && n !== page; n = n.offsetParent) y += n.offsetTop;
    const top = Math.max(0, Math.min(y + target.offsetHeight / 2 - holeH / 2, Math.max(0, page.offsetHeight - holeH)));
    move.style.transform = `translateY(${-top}px)`;
    $$('.glow-ring', page).forEach(r => r.remove());
    const ring = el('i', 'glow-ring', target.offsetParent || page);
    place(ring, target.offsetLeft - 4, target.offsetTop - 4, target.offsetWidth + 8, target.offsetHeight + 8);
    if (keep) ring.addEventListener('animationend', () => ring.remove());
  };

  // what each demo website can change
  const site = {};
  if (k === 'carol') {
    site.price = $('[data-p]', page);
    site.order = $('.b', page);
    site.orderWords = site.order.textContent;
    site.under = site.order.closest('.dw-page > div') || page.lastElementChild;
    site.says = text => { const n = saying(text); page.append(n); return n; };
  }
  if (k === 'why') {
    if (tall) {
      site.join = $('[data-p]', page);
      site.price = el('span', 'cost', null, '£19');
      site.join.before(site.price);
    } else {
      site.join = el('span', 'join', page, 'Join the waitlist');
      site.price = el('span', 'cost', page, '£19');
    }
    site.price.style.visibility = 'hidden';
    site.joinWords = site.join.textContent;
    site.says = text => {
      const n = saying(text);
      if (tall) page.firstElementChild.after(n); else page.append(n);
      return n;
    };
  }
  if (k === 'tnb') {
    const banner = page.firstElementChild;
    banner.classList.add('deal');
    const rest = el('div', 'rest', null);
    while (banner.nextSibling) rest.append(banner.nextSibling);
    page.append(rest);
    page.style.setProperty('--deal-h', tall ? '48px' : '58px');
    site.start = tall ? $$('span', rest).find(s => s.textContent === 'Start free') : el('i', 'spot', rest);
    if (!tall) site.start.style.top = '26px';
  }
  function saying(text) {
    const n = el('p', 'said', null);
    el('small', '', n, d.mark);
    el('span', '', n, text);
    return n;
  }

  for (const c of d[view]) {
    words(box, 't', g.label[0], c.y, g.label[1], c.label);
    if (c.kind === 'count') {
      const b = place(el('button', 'ctl', box), ...c.row);
      b.type = 'button';
      let left = c.start ?? d.said.length, sent = 0;
      const num = place(el('span', 'num', box, left), ...c.knob);
      Object.assign(num.style, { fontSize: `${g.label[1]}px`, color: 'var(--num)', background: 'var(--knob)' });
      const name = () => b.setAttribute('aria-label', `${c.label} ${left}`);
      name();
      b.addEventListener('click', () => {
        if (c.act === 'free') {
          site.start.classList.add('lit');
          show(site.start, false);
          return;
        }
        if (!left) return;
        const n = site.says(d.said[sent++]);
        num.textContent = --left;
        name();
        show(n, true);
      });
    } else if (c.kind === 'price') {
      const p = d.price;
      let v = p.start;
      const value = words(box, 't mid', c.value[0], c.value[1], c.value[2], `£${v}`, 650);
      value.setAttribute('aria-live', 'polite');
      for (const [dir, r, label] of [[-1, c.minus, 'Lower the price'], [1, c.plus, 'Raise the price']]) {
        const [x, y, w, h] = r;
        const b = place(el('button', 'ctl', box), x - 30, y - 18, w + 60, h + 36);   // big enough for a thumb when the stage is small
        b.type = 'button';
        b.setAttribute('aria-label', `${label}: ${c.label}`);
        const s = place(el('span', `sign ${dir > 0 ? 'plus' : 'minus'}`, box), x, y, w, h);
        Object.assign(s.style, { color: 'var(--num)', background: 'var(--knob)', borderRadius: '50%' });
        el('i', '', s);
        if (dir > 0) el('i', '', s);
        b.addEventListener('click', () => {
          v = Math.min(p.max, Math.max(p.min, v + dir * p.step));
          value.textContent = site.price.textContent = `£${v}`;
          site.price.style.visibility = '';
          show(site.price, true);
        });
      }
    } else {
      const b = place(el('button', 'ctl', box), ...c.row);
      b.type = 'button';
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', 'true');
      b.setAttribute('aria-label', c.label);
      const [x, y, w, h] = c.well;
      const sw = place(el('span', 'sw', box), x, y, w, h);
      sw.style.setProperty('--run', `${w - h}px`);
      el('i', '', sw);
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', on);
        if (c.act === 'orders') {
          site.order.textContent = on ? site.orderWords : 'Not taking orders just now';
          site.order.classList.toggle('order-off', !on);
          site.order.setAttribute('aria-disabled', !on);
          show(site.order, true);
        } else if (c.act === 'join') {
          site.join.textContent = on ? site.joinWords : 'Opening soon';
          site.join.classList.toggle('off', !on);
          show(site.join, true);
        } else {
          page.classList.toggle('no-deal', !on);
          move.style.transform = 'translateY(0)';
          $$('.glow-ring', page).forEach(r => r.remove());
          place(el('i', 'glow-ring', page), 4, 4, page.offsetWidth - 8, tall ? 40 : 50);
        }
      });
    }
  }

  const [vx, vy, vs, vw, vh] = g.visit;
  const a = place(el('a', 'visit', box, 'Visit the real site'), vx, vy, vw, vh);
  a.href = d.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.fontSize = `${vs}px`;

  const x = el('button', 'x', dlg);
  x.type = 'button';
  x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.append('Close');
  x.addEventListener('click', requestClose);

  // one scale for the whole stage, centred; Close keeps a thumb-sized height whatever the scale
  const size = () => {
    const W = dlg.clientWidth, H = dlg.clientHeight, s = Math.min(W / g.w, H / g.h);
    const left = (W - g.w * s) / 2, top = (H - g.h * s) / 2;
    stage.style.transform = `translate(${left}px,${top}px) scale(${s})`;
    const hh = Math.max(44, (tall ? 44 : 50) * s), ww = tall ? Math.max(92, 96 * s) : Math.max(104, 131 * s);
    place(x, left + (tall ? 274 : 1245) * s - (ww - (tall ? 96 : 131) * s), Math.max(4, top + (tall ? 5 : 13) * s), ww, hh);
    x.style.fontSize = `${Math.max(16, (tall ? 18 : 20) * s)}px`;
  };

  dlg.addEventListener('cancel', e => { e.preventDefault(); requestClose(); });
  dlg.addEventListener('close', () => { if (current?.dlg === dlg) requestClose(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); requestClose(); } });
  return { dlg, size, tall, focus: x };
}

function requestClose() {
  if (!current || current.closing) return;
  current.closing = true;
  history.back();                       // our own entry, so this never leaves the site
}

function teardown() {
  const c = current;
  if (!c) return;
  current = null;
  clearTimeout(c.timer);
  c.press?.classList.remove('press');
  if (c.dlg) {
    removeEventListener('resize', c.resize);
    c.dlg.close();
    c.dlg.remove();
  }
  root.style.overflow = '';
  scrollTo({ top: c.y, behavior: 'instant' });
  c.opener.focus({ preventScroll: true });
}

function open(k, opener) {
  if (current) return;
  const press = $('.pressed', opener.parentElement);
  const me = current = { opener, press, y: scrollY };
  const at = opener.getBoundingClientRect();          // read before anything on the page changes
  press?.classList.add('press');
  history.pushState({ demo: k }, '');
  const pressed = new Promise(done => { me.timer = setTimeout(done, 180); });
  const frame = () => new Promise(done => requestAnimationFrame(() => setTimeout(done)));
  // Three small steps, a frame apart, so a slow phone never gets one long stall:
  // draw it while the button is still going down, put it up, then zoom.
  loadSites().then(async markup => {
    await frame();
    if (current !== me || me.closing) return;
    const made = build(k, markup);
    Object.assign(me, made);
    await pressed;
    if (current !== me || me.closing) return;
    root.style.overflow = 'hidden';
    made.dlg.style.transformOrigin = `${at.x + at.width / 2}px ${at.y + at.height / 2}px`;
    made.dlg.showModal();
    made.size();
    me.resize = () => {
      if (innerWidth / innerHeight < 1.1 === me.tall) return me.size();
      const old = me.dlg;
      Object.assign(me, build(k, markup));
      old.close();
      old.remove();
      me.dlg.classList.add('shown');
      me.dlg.showModal();
      me.size();
      me.focus.focus({ preventScroll: true });
    };
    addEventListener('resize', me.resize);
    made.focus.focus({ preventScroll: true });
    await frame();
    made.dlg.classList.add('shown');
  }, () => { location.assign(DEMOS[k].url); });
}

history.scrollRestoration = 'manual';
if (history.state?.demo) history.replaceState(null, '');
addEventListener('popstate', () => { if (current && !history.state?.demo) teardown(); });
for (const tap of $$('[data-demo]')) {
  tap.setAttribute('role', 'button');
  tap.removeAttribute('target');
  tap.addEventListener('click', e => { e.preventDefault(); open(tap.dataset.demo, tap); });
  tap.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); tap.click(); } });
}
// History restores the scroll of a reload only when asked to; put it back for ordinary visits.
addEventListener('pagehide', () => { if (!current) history.scrollRestoration = 'auto'; });
addEventListener('pageshow', () => { history.scrollRestoration = 'manual'; });

/* ---------- after the page is in: fetch what the demos need, so one opens at once ---------- */
addEventListener('load', () => {
  if (!$('[data-demo]')) return;
  const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
  idle(async () => {
    const v = innerWidth / innerHeight < 1.1 ? 'p' : 'd';
    const markup = await loadSites();
    for (const font of ['400 16px dSp', '500 16px dSp', '400 16px dDM', '800 16px dM', '400 16px dI', '400 16px dJ']) document.fonts.load(font);
    const wanted = ['wax', 'stone', 'sand'].map(m => `/assets/p/slab-${v}-${m}.avif`);
    for (const [k, html] of Object.entries(markup)) if (k.startsWith(`s${v}_`)) wanted.push(...[...html.matchAll(/src='([^']+)'/g)].map(x => x[1]));
    for (const src of wanted) {                // one at a time, so it never gets in a press's way
      const i = new Image();
      i.src = src;
      await i.decode().catch(() => {});
      warm.push(i);
    }
  });
});
