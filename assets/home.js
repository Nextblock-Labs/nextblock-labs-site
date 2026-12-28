// The home page's controls: the remote at the top, the three remotes beside the websites, the software picker, the full-size view.
import './common.js';
import { cube, used, plain } from './cube.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- the remote at the top drives the cube. Nothing typed here is stored or sent ---------- */
const name = $('#r-name'), price = $('#r-price'), hue = $('#r-hue'), night = $('#r-night'), read = $('#r-read');
let pounds = 40;
const tabs = $$('.r-tabs button');
const turnTo = face => { used(); cube.show(face); };
cube.onFace(face => tabs.forEach(t => t.setAttribute('aria-pressed', Number(t.dataset.face) === face)));
tabs.forEach(t => t.addEventListener('click', () => turnTo(Number(t.dataset.face))));
$$('[data-go]').forEach(b => b.addEventListener('click', () => turnTo(Number(b.dataset.go))));

name.addEventListener('input', () => { turnTo(0); cube.set({ name: name.value }, 'name'); });
name.addEventListener('keydown', e => { if (e.key === 'Enter') name.blur(); });
const charge = by => {
  pounds = Math.min(995, Math.max(5, pounds + by));
  price.textContent = '£' + pounds;
  turnTo(0); cube.set({ price: pounds }, 'price');
};
$('#r-less').addEventListener('click', () => charge(-5));
$('#r-more').addEventListener('click', () => charge(5));
hue.addEventListener('input', () => {
  used(); cube.set({ hue: Number(hue.value) });
  document.documentElement.style.setProperty('--accent', `hsl(${171 + Number(hue.value)} 77% 72%)`);
});
night.addEventListener('click', () => {
  const on = night.getAttribute('aria-checked') !== 'true';
  night.setAttribute('aria-checked', on);
  used(); cube.set({ night: on });
});
const markRead = on => {
  read.setAttribute('aria-pressed', on);
  read.textContent = on ? 'Mark as unread' : 'Mark as read';
  $('#r-kind').textContent = on ? 'Message · from Jo · read' : 'Message · from Jo · 1 hour ago';
};
read.addEventListener('click', () => markRead(read.getAttribute('aria-pressed') !== 'true'));
$('.r-main').addEventListener('click', () => markRead(true));

/* ---------- the three remotes: one control on each changes the website for real ---------- */
const img = f => `/assets/img/${f}.webp`;
const WORK = {
  carol: { title: 'Carol Sapiano', url: 'https://carolsapiano.com', control: 'Change', said: ['Her website now shows £50.', 'Her website now shows £60.'] },
  tnb: { title: 'Traders Newsbox', url: 'https://tradersnewsbox.com', control: 'Christmas look', said: ['The website is back in its everyday look.', 'The website is wearing its Christmas look.'] },
  whyora: { title: 'Whyora', url: '', control: 'Taking sign-ups', said: ['Sign-ups are closed on the website.', 'Sign-ups are open: the website now says Start free.'] },
};
const full = $('#full');
let opened = null;

for (const [key, work] of Object.entries(WORK)) {
  const section = $('#' + key), kit = $('.kit', section), answer = $('.answer', section), main = $('[data-main]', kit);
  const shot = $('.shot', section), source = $('source', shot), picture = $('img', shot);
  let on = false, hide = 0;
  work.kit = kit; work.on = () => on; work.section = section;

  const say = (words, button, proof) => {
    const phone = $('.phone', section).getBoundingClientRect(), b = button.getBoundingClientRect(), inFull = opened === key;
    const box = inFull ? kit.getBoundingClientRect() : phone;
    (inFull ? $('#full-remote') : $('.phone', section)).append(answer);
    answer.textContent = words;
    if (proof && !inFull && matchMedia('(max-width: 899px)').matches) answer.prepend(Object.assign(new Image(), { src: proof, alt: '' }));
    const below = b.bottom - box.top + 10, above = b.top - box.top - answer.offsetHeight - 10;
    answer.style.setProperty('--answer-y', (below + answer.offsetHeight > box.height ? above : below) + 'px');
    answer.classList.add('on');
    clearTimeout(hide); hide = setTimeout(() => answer.classList.remove('on'), 4000);
  };
  const flip = () => {
    on = !on;
    section.classList.add('changed'); kit.classList.add('used');
    clearTimeout(work.glow); work.glow = setTimeout(() => section.classList.remove('changed'), 1600);
    if (key === 'carol') {
      $$('[data-price]', kit).forEach(p => { p.textContent = on ? '£60' : '£50'; });
      const card = $('.now img', section);
      card.src = img(on ? 'price-60' : 'price-50');
      card.alt = `A card on Carol’s website: a poem for a new baby, ${on ? '£60' : '£50'}`;
    } else {
      plain(shot);
      main.setAttribute('aria-checked', on);
      source.srcset = img(`${key}-m-${Number(on)}`);
      picture.src = img(`${key}-d-${Number(on)}`);
    }
    if (opened === key) fill(key);
    say(work.said[Number(on)], main, key === 'carol' ? img(on ? 'price-60' : 'price-50') : img(`${key}-m-${Number(on)}`));
  };

  kit.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === main) { flip(); return; }
    if (b.classList.contains('k-open')) {
      if (opened !== key) shot.scrollIntoView({ block: 'nearest' });
      say('This is the website the remote changes.', b); return;
    }
    const label = b.getAttribute('aria-labelledby') ? $('#' + b.getAttribute('aria-labelledby')).textContent : (b.querySelector('span:not(.k-count):not([data-price])') || b.firstChild).textContent.trim();
    if (b.classList.contains('on')) { say('You are on Home. This is a sample.', b); return; }
    say(`“${label.replace(/ ·$/, '')}” does nothing in this sample. “${work.control}” does. Try it.`, b);
  });
}
/* have the second picture ready before it is asked for */
const soon = new IntersectionObserver(seen => seen.forEach(s => {
  if (!s.isIntersecting) return;
  soon.unobserve(s.target);
  const key = s.target.id, phone = matchMedia('(max-width: 899px)').matches;
  new Image().src = img(key === 'carol' ? 'price-60' : `${key}-${phone ? 'm' : 'd'}-1`);
}), { rootMargin: '400px' });
Object.keys(WORK).forEach(k => soon.observe($('#' + k)));

/* ---------- see it full size: the website, and its remote still working beside it ---------- */
function fill(key) {
  const work = WORK[key], phone = matchMedia('(max-width: 899px)').matches, pic = $('#full-pic'), now = $('.shot img', work.section);
  pic.src = phone && !work.on() ? $('[data-full]', work.section).dataset.tall : key === 'carol' ? now.currentSrc : img(`${key}-${phone ? 'm' : 'd'}-${Number(work.on())}`);
  pic.alt = now.alt;
}
$$('[data-full]').forEach(b => b.addEventListener('click', () => {
  const key = b.dataset.full, work = WORK[key];
  opened = key;
  $('#full-h').textContent = work.title;
  $('#full-visit').hidden = !work.url;
  if (work.url) $('#full-visit').href = work.url;
  fill(key);
  $('#full-remote').append(work.kit);
  document.documentElement.classList.add('has-full');
  full.showModal(); $('.full-in').scrollTop = 0; full.scrollTop = 0;
}));
$('#full-close').addEventListener('click', () => full.close());
full.addEventListener('close', () => {
  const work = WORK[opened];
  $('.phone-in', work.section).append(work.kit);
  const answer = $('.answer', full);
  if (answer) { answer.classList.remove('on'); $('.phone', work.section).insertBefore(answer, $('figcaption', $('.phone', work.section))); }
  opened = null;
  document.documentElement.classList.remove('has-full');
});

/* ---------- software: pick a job ---------- */
const jobs = $$('.jobs button');
jobs.forEach(b => b.addEventListener('click', () => {
  jobs.forEach(x => x.setAttribute('aria-pressed', x === b));
  for (const k of ['happened', 'sent', 'got']) $('#job-' + k).textContent = b.dataset[k];
}));
