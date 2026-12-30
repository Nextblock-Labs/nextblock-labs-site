// The logo blocks brighten under the mouse, and the whole face of each big block opens it.
const lw = document.querySelector('.lw');
if (matchMedia('(hover:hover)').matches) {
  const wait = setInterval(() => {
    if (!lw.classList.contains('ready')) return;
    clearInterval(wait);
    for (const h of lw.querySelectorAll('.logo-hit')) {
      const g = lw.querySelector(`.gb.b${h.dataset.k}`);
      h.addEventListener('pointerenter', () => g.classList.add('hov'));
      h.addEventListener('pointerleave', () => g.classList.remove('hov'));
    }
  }, 60);
  const P = { work: [[756, 66], [790, 56], [1090, 74], [1122, 100], [1134, 400], [1108, 430], [790, 432], [748, 400]], tnb: [[190, 62], [270, 55], [500, 80], [556, 112], [558, 345], [535, 400], [455, 455], [230, 450], [178, 405], [182, 130]], why: [[754, 82], [786, 62], [1096, 78], [1124, 108], [1130, 380], [1090, 400], [1030, 450], [790, 424], [746, 392]], yours: [[188, 90], [205, 60], [240, 50], [520, 80], [555, 120], [562, 390], [530, 430], [230, 425], [182, 390]] };
  if (matchMedia('(min-width:1024px)').matches) for (const [id, p] of Object.entries(P)) {
    const f = document.querySelector(`#${id} .frame`), t = f.querySelector('.tap'), h = document.createElement('div'), X = p.map(q => q[0]), Y = p.map(q => q[1]);
    const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    h.className = 'blockhit';
    Object.assign(h.style, { inset: 'auto', left: `${x0 / 14.4}%`, top: `${y0 / 9}%`, width: `${(x1 - x0) / 14.4}%`, height: `${(y1 - y0) / 9}%`, clipPath: `polygon(${p.map(([a, b]) => `${(a - x0) / (x1 - x0) * 100}% ${(b - y0) / (y1 - y0) * 100}%`).join(',')})` });
    f.append(h);
    if (t) t.style.pointerEvents = 'none';
    h.addEventListener('click', () => { if (t) t.click(); else document.querySelector('#your-name').focus(); });
  }
}
