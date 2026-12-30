// The lake under the cube: its light in the air and its reflection. Places are in CSS px of the 1440x900 (computer) or 390x610 (phone) scene.
export const PLACE = { w: { W: 1440, H: 900, x: 56, foot: 714, cw: 512, lake: 722 }, p: { W: 390, H: 610, x: 72, foot: 360, cw: 246, lake: 365 } };
export const GLOW = { teal: [90, 190, 172], red: [205, 52, 46], blue: [50, 110, 225], gold: [206, 140, 44] };
export function scene(el, src, size, colour, on, dpr = 2) {
  const cube = document.createElement('canvas'); cube.width = src.width; cube.height = src.height; cube.getContext('2d').drawImage(src, 0, 0);      // one copy, so the rows below never read the 3D canvas
  const p = PLACE[size], x = el.getContext('2d'), k = dpr, h = p.cw * cube.height / cube.width, top = p.foot - h; el.width = p.W * k; el.height = p.H * k; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, p.W, p.H);
  const g = GLOW[colour], cx = p.x + p.cw / 2, cy = top + h * .55, r = p.cw * 1.25, m = on ? .20 : .06; x.globalCompositeOperation = 'lighter'; const a = x.createRadialGradient(cx, cy, 0, cx, cy, r); for (let i = 0; i <= 8; i++) { const t = i / 8; a.addColorStop(t, `rgba(${g},${i === 8 ? 0 : m * Math.exp(-t * t * 2.6)})`); } x.fillStyle = a; x.fillRect(0, 0, p.W, p.H); x.globalCompositeOperation = 'source-over';
  const y0 = 2 * p.lake - p.foot, n = Math.min(h, p.H - y0), sy = cube.height / h;      // reflection, row by row: calm swell, softer and fainter the further out it runs
  for (let i = 0; i < n; i += .5) { const f = Math.pow(Math.max(0, 1 - i / (h * .78)), 1.25) * .52; if (f < .004) break; const s = (Math.sin(i * .55) * .7 + Math.sin(i * .21 + 1) * 1.5) * (1 + i / 110) * (p.cw / 512 * .5 + .35);
    for (const [d, q] of [[-5, .22], [-2.4, .30], [0, .40], [2.4, .30], [5, .22]]) { const v = h - i - 1 + d * (1 + i / 160); if (v < 0 || v >= h - .5) continue; x.globalAlpha = f * q * .92; x.drawImage(cube, 0, v * sy, cube.width, sy * .6, p.x + s + d * .45, y0 + i, p.cw, .55); } }
  x.globalAlpha = 1; x.drawImage(cube, p.x, top, p.cw, h);
}
