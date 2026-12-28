// The sample website on the front of the cube, and the shop page with the visitor's price on it. Drawn on a 1024 square.
const SIZE = 1024, FONT = 'Geist, system-ui, sans-serif';
const DAY = { sky: [[0, '#fdfaf1'], [.55, '#fbf0d9'], [.84, '#f8d7a0'], [1, '#f2b872']], glow: ['#ffe2b0', '#ffd595b0', '#ffd79a00'], sun: '#ff9f45', hills: ['#2f8177', '#15524d'], water: [[0, '#1f6a62'], [.3, '#0d4443'], [1, '#052527']], light: '#ffe3b4', ink: '#06282a', line: '#0a8079', sub: '#2a4b4a', pill: '#06282a', onPill: '#ffffff', marker: '#ffd65c' };
const NIGHT = { sky: [[0, '#07131c'], [.55, '#0c2430'], [.84, '#14404a'], [1, '#1f5f5e']], glow: ['#dfeee6', '#9fd0c850', '#9fd0c800'], sun: '#f3f0de', hills: ['#17504d', '#0b3233'], water: [[0, '#0d3a3a'], [.3, '#072426'], [1, '#02100f']], light: '#e9efe0', ink: '#effdfa', line: '#5eead4', sub: '#a8cdc7', pill: '#5eead4', onPill: '#04211f', marker: '#8a7431' };

export function paintHome(x, { name, price, night, mark }, age) {
  const c = night ? NIGHT : DAY, title = name.trim() || 'Your business name';
  const fade = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(...s)); return g; };
  const flash = mark && age < 1 ? (age < .15 ? age / .15 : 1 - (age - .15) / .85) : 0;
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.globalAlpha = 1;

  x.fillStyle = fade(0, 840, c.sky); x.fillRect(0, 0, SIZE, 840);
  const glow = x.createRadialGradient(772, 742, 20, 772, 742, 400);
  glow.addColorStop(0, c.glow[0]); glow.addColorStop(.3, c.glow[1]); glow.addColorStop(1, c.glow[2]);
  x.fillStyle = glow; x.fillRect(0, 300, SIZE, 540);
  x.fillStyle = c.sun; x.beginPath(); x.arc(772, 742, 98, 0, 7); x.fill();
  const hill = (base, height, f, shift, fill) => {
    x.fillStyle = fill; x.beginPath(); x.moveTo(0, SIZE);
    for (let i = 0; i <= 64; i++) { const u = i / 64; x.lineTo(u * SIZE, base - height * (.5 + .5 * Math.sin(u * f + shift)) - height * .35 * Math.sin(u * f * 2.3 + shift * 2)); }
    x.lineTo(SIZE, SIZE); x.fill();
  };
  hill(806, 70, 6.4, 1.1, c.hills[0]); hill(832, 52, 8.2, 3.4, c.hills[1]);
  x.fillStyle = fade(836, SIZE, c.water); x.fillRect(0, 836, SIZE, 188);
  x.fillStyle = c.light;
  for (let i = 0; i < 9; i++) { const w = 130 * (1 - i / 14) * (.55 + .45 * Math.abs(Math.sin(i * 2.1))); x.globalAlpha = .8 * (1 - i / 10); x.fillRect(772 - w / 2 + Math.sin(i * 3) * 14, 850 + i * 18, w, 6); }
  x.globalAlpha = 1;

  // the menu row
  x.fillStyle = c.ink; x.font = `600 36px ${FONT}`;
  let small = title; while (x.measureText(small).width > 500) small = small.replace(/.?…?$/, '').replace(/.$/, '') + '…';
  x.fillText(small, 64, 92);
  x.font = `600 30px ${FONT}`; x.textAlign = 'right';
  x.fillText('Contact', 960, 92); x.fillText('Prices', 824, 92); x.fillText('Home', 712, 92);
  x.fillStyle = c.line; x.fillRect(632, 110, 80, 5); x.textAlign = 'left';

  // the name, as large as fits on three lines
  let size = 136, lines;
  for (;; size -= 6) {
    x.font = `700 ${size}px ${FONT}`; lines = [''];
    for (const word of title.split(/\s+/)) { const t = (lines.at(-1) + ' ' + word).trim(); if (x.measureText(t).width < 650 || !lines.at(-1)) lines[lines.length - 1] = t; else lines.push(word); }
    if (size <= 40 || (lines.length <= 3 && lines.every(l => x.measureText(l).width <= (lines.length > 2 ? 760 : 860)))) break;
  }
  const lineY = i => 146 + size * .86 + i * size * .98;
  x.letterSpacing = '-3px';
  if (mark === 'name' && flash) { x.globalAlpha = flash * .85; x.fillStyle = c.marker; lines.forEach((l, i) => { x.beginPath(); x.roundRect(44, lineY(i) - size * .8, x.measureText(l).width + 34, size * .98, 18); x.fill(); }); x.globalAlpha = 1; }
  x.fillStyle = c.ink; lines.forEach((l, i) => x.fillText(l, 60, lineY(i)));
  x.letterSpacing = '0px';

  const y = Math.min(596, Math.max(470, 196 + lines.length * size * .98)), wide = 250 + String(price).length * 30;
  x.fillStyle = c.sub; x.font = `500 40px ${FONT}`; x.fillText('What you do, in your own words.', 64, y);
  if (mark === 'price' && flash) { const g = 10 + 34 * age; x.globalAlpha = flash * .9; x.fillStyle = '#ffd65c'; x.beginPath(); x.roundRect(64 - g, y + 36 - g, wide + 2 * g, 108 + 2 * g, 54 + g); x.fill(); x.globalAlpha = 1; }
  x.fillStyle = c.pill; x.beginPath(); x.roundRect(64, y + 36, wide, 108, 54); x.fill();
  x.fillStyle = c.onPill; x.font = `700 46px ${FONT}`; x.fillText('From £' + price, 112, y + 106);
}

export function paintShop(x, sheet, { price }) {
  x.textAlign = 'left'; x.globalAlpha = 1;
  x.drawImage(sheet, 0, 0, SIZE, SIZE);
  x.fillStyle = '#fff'; x.fillRect(500, 436, 240, 100); x.fillRect(100, 730, 270, 104);
  x.fillStyle = '#0b1f1e'; x.font = `700 88px ${FONT}`; x.fillText('£' + price, 504, 514);
  x.font = `700 84px ${FONT}`; x.fillText('£' + price * 7, 108, 812);
}
