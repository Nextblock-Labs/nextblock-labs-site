// This one is yours: the visitor's name frozen in an ice cube, run by a small Control App.
// Nothing here sends, stores or fetches anything a visitor types: the picture is drawn and shared on their own machine.
import { iceCube, ICE, split } from './ice.js';
import { scene } from './scene.js';

const section = document.querySelector('#yours');
const $ = s => section.querySelector(s), $$ = s => [...section.querySelectorAll(s)];
const HU = document.documentElement.lang === 'hu';
const T = (en, hu) => HU ? hu : en;
const wide = matchMedia('(min-width:1024px)');
const BASE = '/assets/p/yours/';

const KINDS = [
  { name: T('Flora Quill', 'Flora Quill'), sw: [T('Taking bookings', 'Foglalható'), T('Fully booked', 'Betelt')],
    msgs: [T('New book out', 'Kijött a könyvem'), T('Next show Friday', 'Pénteken fellépek'), T('Back in May', 'Májusban újra itt')],
    nums: [[T('86', '86'), T('Visits this week', 'Látogatás a héten')], ['14', T('Book clicks', 'Könyvkattintás')]], colour: 'teal', offMsg: 2 },
  { name: T('Rosa’s Café', 'Rosa Kávézó'), sw: [T('We’re open', 'Nyitva'), T('We’re closed', 'Zárva')],
    msgs: [T('Open till 6', '18-ig nyitva'), T('Taking new work', 'Vállalunk munkát'), T('Back Monday', 'Hétfőn nyitunk')],
    nums: [['340', T('Visits this week', 'Látogatás a héten')], ['27', T('Calls', 'Hívás')]], colour: 'red', offMsg: 2 },
  { name: 'Fernway Hotels', sw: [T('Support open', 'Elérhetők vagyunk'), T('Support closed', 'Nem vagyunk elérhetők')],
    msgs: [T('We’re hiring', 'Kollégát keresünk'), T('New range out', 'Új kollekció'), T('Lines open till 8', 'Hívj este 8-ig')],
    nums: [[T('9,200', '9 200'), T('Visits this week', 'Látogatás a héten')], ['118', T('Enquiries', 'Érdeklődés')]], colour: 'blue', offMsg: null },
].map(k => ({ ...k, on: true, msg: 0, before: 0, own: '' }));

let kind = 0, typed = '';
const now = () => KINDS[kind];
const theName = () => typed.trim() || now().name;
const theMessage = () => now().msg === 3 ? now().own.trim() : now().msgs[now().msg];

/* ---------- the app ---------- */
const nameBox = $('#your-name'), ownBox = $('#your-message'), ownRow = $('.own'), sw = $('.power'), say = $('[role=status]');
const counter = (box, out) => {
  const left = box.maxLength - box.value.length;
  out.textContent = left <= 5 ? T(`${left} left`, `még ${left}`) : '';
};
function paint() {
  const k = now();
  section.dataset.colour = k.colour;
  $$('[data-kind]').forEach((b, i) => b.setAttribute('aria-pressed', i === kind));
  $$('[data-colour-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.colourPick === k.colour));
  nameBox.placeholder = k.name;
  sw.setAttribute('aria-pressed', k.on);
  $('.power b').textContent = k.sw[k.on ? 0 : 1];
  $('.power small').textContent = k.on ? T('Press to switch off', 'Nyomd meg a kikapcsoláshoz') : T('Press to switch on', 'Nyomd meg a bekapcsoláshoz');
  $$('[data-msg]').forEach((b, i) => { if (i < 3) b.textContent = k.msgs[i]; b.setAttribute('aria-pressed', i === k.msg); });
  ownRow.hidden = k.msg !== 3;
  if (ownBox.value !== k.own) ownBox.value = k.own;
  counter(ownBox, $('.own .left'));
  $$('.stat').forEach((n, i) => { n.querySelector('b').textContent = k.nums[i][0]; n.querySelector('span').textContent = k.nums[i][1]; });
}

/* ---------- the picture ---------- */
let ice = null, iceCanvas = null, still = false, started = false, drawn = false, timer = 0, ticket = 0;
const images = {};
const image = src => images[src] || (images[src] = new Promise((yes, no) => {
  const i = new Image();
  i.onload = () => yes(i); i.onerror = () => { delete images[src]; no(new Error(src)); }; i.src = src;
}));
const background = (size, colour) => image(`${BASE}yours-bg-${size}-${colour}.webp`);
const fonts = text => Promise.all([document.fonts.load('700 40px Geist', text), document.fonts.load('680 40px Geist', text)]).catch(() => {});

async function build() {
  iceCanvas = document.createElement('canvas');
  iceCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); still = true; ice = null; draw(); });
  iceCanvas.addEventListener('webglcontextrestored', async () => { still = false; await make(); draw(); });
  await make();
}
// a failed picture or shader ends in the still cube, never in an empty lake
async function make() {
  try { ice = await iceCube(iceCanvas, BASE, ICE); } catch { ice = null; }
  still = !ice;
}

// no 3D: the blank cube of the same size, with the words written plainly on its front
async function stillCube({ name, message, colour, on }) {
  const im = await image(`${BASE}still-${colour}-${on ? 'on' : 'off'}.webp`);
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = ICE.W; c.height = ICE.H;
  x.drawImage(im, 0, 0, ICE.W, ICE.H);
  const font = (s, w) => { x.font = `${w} ${s}px Geist, sans-serif`; };
  const lines = split(name, q => { font(100, 700); return x.measureText(q).width / 100; });
  let s = 150;
  const widest = () => { font(s, 700); return Math.max(...lines.map(q => x.measureText(q).width)); };
  while (s > 30 && (widest() > 540 || lines.length * s > 390)) s -= 4;
  const small = Math.min(60, s * .7);
  let y = 523 - (lines.length * s + (message ? small * 1.5 : 0)) / 2 + s * .8;
  x.textAlign = 'center';
  x.fillStyle = on ? '#04191a' : '#000000b0';
  for (const q of lines) { font(s, 700); x.fillText(q, 615, y); y += s; }
  if (message) {
    let m = small;
    font(m, 680);
    while (m > 24 && x.measureText(message).width > 540) font(m -= 2, 680);
    x.fillStyle = on ? '#fff' : '#000000b0';
    if (on) { x.shadowColor = '#000a'; x.shadowBlur = 10; }
    x.fillText(message, 615, y + small * .3);
  }
  return c;
}

const cubeCanvas = document.createElement('canvas');   // the last cube drawn, held for the share picture
const sceneCanvas = $('canvas.sc'), bg = $('.yscene .bg');
let shown = null;                                      // what is on screen now
async function draw() {
  if (!started) return;
  const mine = ++ticket, k = now();
  const state = { name: theName(), message: theMessage(), colour: k.colour, on: k.on };
  await fonts(state.name + state.message);
  const size = wide.matches ? 'w' : 'p';
  const sky = await background(size, state.colour).catch(() => null);
  if (mine !== ticket) return;
  let source = null;
  if (ice && !still && ice.draw(state)) source = iceCanvas;
  else { still = true; source = await stillCube(state).catch(() => null); }
  if (mine !== ticket || !source) return;
  cubeCanvas.width = source.width; cubeCanvas.height = source.height;
  cubeCanvas.getContext('2d').drawImage(source, 0, 0);
  // the picture now follows the colour, so the static choice by width leaves
  if (sky) { bg.parentElement.querySelector('source')?.remove(); bg.src = sky.src; }
  scene(sceneCanvas, cubeCanvas, size, state.colour, state.on, Math.min(size === 'w' ? 2 : 3, devicePixelRatio || 1));
  sceneCanvas.setAttribute('aria-label', T(`A block of ice on the lake with ${state.name} frozen inside it${state.message ? ` and ${state.message} under the name` : ''}, ${state.on ? 'lit from inside' : 'with its light off'}`,
    `Jégkocka a tavon, benne befagyasztva: ${state.name}${state.message ? `, alatta: ${state.message}` : ''}, ${state.on ? 'belülről világít' : 'a fénye kikapcsolva'}`));
  shown = state;
  sceneCanvas.dataset.drawn = JSON.stringify({ ...state, still });
  sceneCanvas.dataset.count = +(sceneCanvas.dataset.count || 0) + 1;
  if (drawn) say.textContent = [state.name, state.message, k.sw[state.on ? 0 : 1]].filter(Boolean).join('. ');
  drawn = true;
  prepare();
}
const change = () => { clearTimeout(timer); paint(); draw(); };

/* ---------- share: one 1200 x 630 picture of the scene as it is now ---------- */
let ready = null, making = 0, quiet = 0;
async function compose(state) {
  const [sky, logo] = await Promise.all([background('w', state.colour), image('/assets/nbl-logo.svg')]);
  const cube = document.createElement('canvas');
  cube.width = cubeCanvas.width; cube.height = cubeCanvas.height;
  cube.getContext('2d').drawImage(cubeCanvas, 0, 0);
  const lit = document.createElement('canvas');
  scene(lit, cube, 'w', state.colour, state.on, 1200 / 1440);
  const out = document.createElement('canvas'), x = out.getContext('2d');
  out.width = 1200; out.height = 630;
  x.fillStyle = '#04090b'; x.fillRect(0, 0, 1200, 630);
  x.drawImage(sky, 0, -60, 1200, 750);
  x.drawImage(lit, 0, -60, 1200, 750);
  x.drawImage(logo, 62, 49, 262, 262 * 171 / 869);
  const blob = await new Promise((yes, no) => out.toBlob(b => b ? yes(b) : no(new Error('no picture')), 'image/jpeg', .92));
  return new File([blob], 'nextblock-labs.jpg', { type: 'image/jpeg' });
}
// made ahead, so the press that asks for it can open the share menu at once
function prepare() {
  ready = null;
  clearTimeout(quiet);
  const mine = ++making, state = shown;
  quiet = setTimeout(() => compose(state).then(f => { if (mine === making) ready = f; }, () => {}), 400);
}
const note = $('.note'), private_ = note.textContent;
async function share() {
  if (!shown) return;
  const url = 'https://nextblocklabs.com';
  let file = ready;
  if (!file) file = await compose(shown).catch(() => null);
  if (!file) return;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'), href = URL.createObjectURL(file);
  a.href = href; a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
  const copied = await navigator.clipboard?.writeText(url).then(() => true, () => false);
  note.textContent = copied ? T('Picture saved. Link copied.', 'Kép mentve, link másolva.') : T('Picture saved.', 'Kép mentve.');
  say.textContent = note.textContent;
  setTimeout(() => { note.textContent = private_; }, 6000);
}

/* ---------- presses ---------- */
$$('[data-kind]').forEach((b, i) => b.addEventListener('click', () => { kind = i; change(); }));
$$('[data-colour-pick]').forEach(b => b.addEventListener('click', () => { now().colour = b.dataset.colourPick; change(); }));
$$('[data-msg]').forEach((b, i) => b.addEventListener('click', () => {
  now().msg = now().before = i;
  change();
  if (i === 3) ownBox.focus({ preventScroll: true });
}));
sw.addEventListener('click', () => {
  const k = now();
  k.on = !k.on;
  // closed for the day also picks the "back later" line, and opening again returns to the one before
  if (k.offMsg !== null) {
    if (!k.on) { k.before = k.msg; k.msg = k.offMsg; } else k.msg = k.before;
  }
  change();
});
const later = () => { clearTimeout(timer); timer = setTimeout(draw, 250); };
nameBox.addEventListener('input', () => { typed = nameBox.value; counter(nameBox, $('.name .left')); later(); });
ownBox.addEventListener('input', () => { now().own = ownBox.value; counter(ownBox, $('.own .left')); later(); });
function lightUp() {
  const k = now();
  typed = nameBox.value;
  if (!k.on) { k.on = true; if (k.offMsg !== null) k.msg = k.before; }
  change();
  nameBox.blur();
  // on a phone the cube is above the app: go and show it
  const at = sceneCanvas.getBoundingClientRect();
  if (!wide.matches && at.top < 0) section.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
}
$('#light').addEventListener('click', lightUp);
nameBox.addEventListener('keydown', e => { if (e.key === 'Enter') lightUp(); });
$('.share').addEventListener('click', share);

/* ---------- the app is drawn as a phone beside the cube on a computer; its buttons stay 44px to press ---------- */
const app = $('.app');
function fit() {
  const z = wide.matches ? Math.max(.9, section.clientWidth / 1440) : 1;
  const f = wide.matches ? .8821 * z : 1;
  app.style.setProperty('--z', z);
  app.style.setProperty('--press', `${Math.ceil(44 / f)}px`);
}
new ResizeObserver(fit).observe(section);
fit();
paint();

// loads only when the visitor is one screen away
new IntersectionObserver(async (list, o) => {
  if (!list.some(e => e.isIntersecting)) return;
  o.disconnect();
  await build();
  started = true;
  draw();
}, { rootMargin: '100% 0px' }).observe(section);
wide.addEventListener('change', () => { fit(); draw(); });
