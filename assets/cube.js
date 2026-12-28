// The blocks. One WebGL layer draws the cube at the top, its pieces travelling down to become Carol's website as the page
// scrolls, the pictures of the other two websites building themselves, and the cube at the final call.
//
// Rules this file keeps:
// - the browser does all the scrolling. Nothing here listens to the wheel or moves the page; the scene only reads scrollY.
// - the layer is positioned in the page, not fixed to the window, so a landed piece cannot drift from the picture it became.
// - all sizes come from the page's own boxes (.cube, .shot), in page pixels.
import { paintHome, paintShop } from './faces.js';

const root = document.documentElement;
const canvas = document.getElementById('stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;
const EDGE = 130;          // extra canvas above and below the window, so a fast scroll never shows its edge
const TRAVEL = 0.93;       // share of the scene each piece spends travelling; the rest is the stagger between pieces
const FACE = 1024;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- small quaternion kit: [x, y, z, w] ---------- */
const turnBy = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const times = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const unit = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); };
const towards = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  if (d < 0) { b = b.map(v => -v); d = -d; }
  if (d > 0.9999) return b;
  const o = Math.acos(d), s = Math.sin(o), p = Math.sin((1 - t) * o) / s, r = Math.sin(t * o) / s;
  return unit(a.map((v, i) => v * p + b[i] * r));
};
const rotate = (q, v) => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const back = q => [-q[0], -q[1], -q[2], q[3]];
const angleOf = q => { const s = q[3] < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]); return l < 1e-5 ? [0, 1, 0, 0] : [q[0] * s / l, q[1] * s / l, q[2] * s / l, 2 * Math.atan2(l, q[3] * s)]; };

/* ---------- the pieces: the outside of a 6 by 6 by 6 cube ---------- */
const home = [], seed = [];
{
  let n = 20261228;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) for (let z = 0; z < 6; z++) {
    if (![x, y, z].some(v => v === 0 || v === 5)) continue;
    home.push([x, y, z].map(v => (v - 2.5) / 3));
    seed.push([rnd(), rnd(), rnd(), 0]);
  }
  // the lowest pieces leave first
  seed.forEach((s, i) => { s[3] = clamp((home[i][1] + 1) / 2 * 0.7 + s[0] * 0.3); });
}
const COUNT = home.length;

/* which piece becomes which part of a picture: nearest row, then nearest column, so paths do not cross */
function cellsFor(cols, rows) {
  const cells = new Float32Array(COUNT * 3), order = home.map((h, i) => i).sort((a, b) => home[b][1] - home[a][1] || home[b][2] - home[a][2]);
  for (let r = 0; r < rows; r++) {
    order.slice(r * cols, r * cols + cols).sort((a, b) => home[a][0] - home[b][0] || home[a][2] - home[b][2])
      .forEach((i, c) => cells.set([c, r, 1], i * 3));
  }
  return cells;
}

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 corner;
layout(location=1) in vec3 bulge;
layout(location=2) in vec3 home;
layout(location=3) in vec4 seed;
layout(location=4) in vec3 cell;
uniform vec4 uView, uSpin, uPicture, uPoke, uWave;
uniform vec3 uCube;
uniform vec2 uGrid, uEye;
uniform float uProgress, uBurst, uFocal;
out vec3 vNormal, vLocal, vHome, vSelf, vTo;
out vec2 vPicture, vEdge;
out float vTravel, vAbove, vLoose;
flat out float vSeed;
mat3 spin(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1. - c;
  return mat3(a.x*a.x*k+c, a.x*a.y*k+a.z*s, a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s, a.y*a.y*k+c, a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, a.z*a.z*k+c);
}
void main() {
  float travel = ${TRAVEL.toFixed(2)};
  float e = uBurst > .5
    ? clamp((uProgress - (cell.x / uGrid.x * .5 + seed.x * .5) * .45) / .55, 0., 1.)
    : clamp((uProgress - (1. - travel) * seed.w) / travel, 0., 1.);
  if (uBurst > .5) e = 1. - pow(1. - e, 3.);
  float mid = sin(3.14159 * e), turn = smoothstep(0., 1., e);
  vec2 part = uPicture.zw / uGrid;
  mat3 cubeTurn = spin(uSpin.xyz, uSpin.w);

  // where it starts: its place in the cube, pushed out a little under the pointer and by a passing wave
  vec3 out_ = normalize(step(.8, abs(home)) * sign(home));
  float near = distance(home, uPoke.xyz), ring = distance(home, uWave.xyz) - uWave.w * 2.6;
  float push = uPoke.w * .34 * exp(-near * near / .3) + (uWave.w > 0. ? .26 * exp(-ring * ring / .08) * exp(-uWave.w * 1.6) : 0.);
  vec3 a = cubeTurn * (home + out_ * push) * uCube.z;
  a = vec3(uCube.x + a.x, uCube.y - a.y, a.z);

  // where it lands: its own part of the picture, front face exactly on the page
  vec3 b = vec3(uPicture.xy + (cell.xy + .5) * part, 0.);
  if (uBurst > .5) a = b + vec3((seed.x - .5) * 420., 90. + (seed.y - .3) * 260., 120. + 260. * seed.z);

  float size = uBurst > .5 ? part.x * .5 : uCube.z / 5.97;
  float flat_ = smoothstep(.55, 1., e);
  vec3 h = mix(vec3(size), vec3(part * .5 + .3, 3.), flat_) * (1. - .22 * mid);
  if (uBurst > .5) h *= smoothstep(0., .25, e);
  if (cell.z < .5) h *= 1. - smoothstep(.45, .8, e);
  b.z = -h.z;

  vec3 p = mix(a, b, e);
  if (uBurst < .5) {
    vec3 stray = cubeTurn * out_ * .7 + (seed.xyz - .5) * vec3(2.6, 1.5, 1.2);
    p += mid * uCube.z * vec3(stray.x, -stray.y, stray.z * .8);
  }

  // at rest the pieces close up into one smooth cube; their soft edges appear as they come apart
  vLoose = uBurst > .5 ? 1. : clamp(mid * 4. + push * 6., 0., 1.);
  float r = min(h.x, h.y) * mix(.05, .17, mid) * vLoose * (1. - smoothstep(.8, 1., e));
  vec3 self = corner * (h - r) + bulge * r;
  vec3 axis = normalize(seed.xyz - .5);
  float whole = seed.y > .5 ? 6.28319 : -6.28319;
  mat3 q = spin(axis, turn * whole);
  if (uBurst < .5) q = q * spin(uSpin.xyz, uSpin.w * (1. - turn));
  vec3 o = q * self;
  p += vec3(o.x, -o.y, o.z);

  vNormal = q * bulge;
  vSelf = bulge;
  vHome = home;
  vLocal = home + self / uCube.z;
  vEdge = abs(self.xy / h.xy);
  vPicture = (cell.xy + .5 + .5 * vec2(self.x, -self.y) / h.xy) / uGrid;
  vTravel = e;
  vAbove = uBurst > .5 ? 0. : clamp((uPicture.y + 6. - p.y + h.y) / 40., 0., 1.);
  vSeed = seed.x;
  vTo = vec3(uEye.x - p.x, p.y - uEye.y, uFocal - p.z);

  float w = (uFocal - p.z) / uFocal;
  vec2 s = (uEye - uView.xy) * w + p.xy - uEye;
  gl_Position = vec4(s.x / uView.z * 2. - w, w - s.y / uView.w * 2., -p.z / 4000. * w, w);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 vNormal, vLocal, vHome, vSelf, vTo;
in vec2 vPicture, vEdge;
in float vTravel, vAbove, vLoose;
flat in float vSeed;
uniform sampler2DArray uFaces;
uniform sampler2D uShot, uRock;
uniform vec4 uPicture;
uniform float uHue, uNight, uBurst, uRound;
out vec4 colour;
vec3 dress(vec3 c, float side) {           // the visitor's colour turns only the greens; night turns the plain sides dark
  float green = clamp((min(c.g, c.b) - c.r) * 7., 0., 1.) * step(.001, uHue);
  float cs = cos(uHue), sn = sin(uHue);
  vec3 k = vec3(.57735), turned = c * cs + cross(k, c) * sn + k * dot(k, c) * (1. - cs);
  c = mix(c, clamp(turned, 0., 1.), green);
  vec3 dark = clamp(c + 1. - 2. * dot(c, vec3(.3333)), 0., 1.) * .9 + vec3(.035, .055, .07);
  return mix(c, dark, uNight * step(.5, side));
}
void main() {
  vec3 n = normalize(vNormal), v = normalize(vTo), light = normalize(vec3(-.45, .7, .6));
  float lit = max(dot(n, light), 0.), rim = pow(1. - max(dot(n, v), 0.), 3.), shine = pow(max(dot(n, normalize(light + v)), 0.), 40.);

  // the block itself: dark teal stone, quiet enough to read white words over
  vec3 rock = texture(uRock, vEdge * .22 + vSeed * 7. + vSelf.xy * .1).rgb;
  vec3 stone = mix(vec3(.028, .13, .135), vec3(.075, .34, .33), rock.b * .55 + .45 * lit) * (.62 + .5 * lit);
  stone = dress(stone + vec3(.10, .34, .31) * rim * .7 + vec3(.5, .8, .78) * shine * .16, 0.);

  // in the cube, each outside side shows a page of the visitor's website
  vec3 side = max(vec3(0.), vSelf * sign(vHome)) * step(.8, abs(vHome));
  float most = max(side.x, max(side.y, side.z));
  // the closed cube has no inside: a hidden face showing through a join would draw a thin dark line
  if (uBurst < .5 && vLoose < .001 && vTravel < .001 && most < .01) discard;
  if (uBurst < .5 && most > .3 && vTravel < .5) {
    int f; vec2 t;
    if (side.z >= most) { f = vHome.z > 0. ? 0 : 2; t = vec2(vHome.z > 0. ? vLocal.x : -vLocal.x, vLocal.y); }
    else if (side.x >= most) { f = vHome.x > 0. ? 1 : 3; t = vec2(vHome.x > 0. ? -vLocal.z : vLocal.z, vLocal.y); }
    else { f = vHome.y > 0. ? 4 : 5; t = vec2(vLocal.x, vHome.y > 0. ? -vLocal.z : vLocal.z); }
    t = vec2(t.x, -t.y) * .5 + .5;
    vec3 page = dress(texture(uFaces, vec3(clamp(t, .002, .998), float(f)), -.6).rgb, float(f));
    float seam = 1. - .06 * vLoose * smoothstep(.94, 1., max(vEdge.x, vEdge.y));
    float rimOfCube = smoothstep(.945, 1., max(abs(t.x - .5), abs(t.y - .5)) * 2.);
    page *= (.80 + .22 * max(dot(n, normalize(vec3(-.25, .35, .9))), 0.)) * seam * (1. - .30 * rimOfCube);
    page += shine * .10;
    stone = mix(stone, page, smoothstep(.3, .62, most) * (1. - smoothstep(.05, .30, vTravel + (vSeed - .5) * .08)));
  }

  // on the way down its front takes its own part of the finished website
  float front = smoothstep(.55, .9, vSelf.z) * smoothstep(uBurst > .5 ? .15 : .42, uBurst > .5 ? .5 : .78, vTravel);
  vec3 shot = texture(uShot, clamp(vPicture, .0005, .9995)).rgb;
  float settle = smoothstep(.8, 1., vTravel);
  // above the picture it passes behind the heading, so it stays dark there and the words stay readable
  vec3 c = mix(stone, shot * mix(.55 + .5 * lit, 1., settle) * mix(1., .26, vAbove), front);

  float alpha = 1.;
  if (vTravel > .97) {                     // the picture has rounded corners
    vec2 px = abs((vPicture - .5) * uPicture.zw) - uPicture.zw * .5 + uRound;
    alpha = clamp(.5 - (length(max(px, 0.)) - uRound), 0., 1.);
  }
  colour = vec4(c * alpha, alpha);
}`;

/* a cube with soft edges: each corner is an eighth of a ball, the flats are stretched between them */
function pieceShape() {
  const steps = [[-1, 1], [-1, .5], [-1, 0], [1, 0], [1, .5], [1, 1]], verts = [], index = [];
  for (let f = 0; f < 6; f++) {
    const w = f >> 1, u = (w + 1) % 3, t = (w + 2) % 3, sign = f & 1 ? -1 : 1, base = verts.length / 6;
    for (const [su, au] of steps) for (const [sv, av] of steps) {
      const c = [0, 0, 0], n = [0, 0, 0];
      c[w] = n[w] = sign; c[u] = su; c[t] = sv; n[u] = su * au; n[t] = sv * av;
      const l = Math.hypot(...n);
      verts.push(...c, ...n.map(x => x / l));
    }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const a = base + i * 6 + j, b = a + 6;
      index.push(...(sign > 0 ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]));
    }
  }
  return { verts: new Float32Array(verts), index: new Uint16Array(index) };
}

/* ---------- what the page tells the cube ---------- */
const shop = { name: '', price: 40, hue: 0, night: false, mark: null, marked: 0 };
const listeners = [];
export const cube = {
  onFace: f => listeners.push(f),
  set(change, mark) {
    Object.assign(shop, change);
    if (mark && !calm.matches) { shop.mark = mark; shop.marked = performance.now(); }
    repaint();
  },
  show(face) { face_ = face; for (const c of cubes) c.goTo(face); tell(face); flatPaint(); wake(); },
};
let face_ = 0;
const tell = f => { face_ = f; listeners.forEach(l => l(f)); };

/* ---------- a cube on the page ---------- */
class Cube {
  constructor(el) {
    this.el = el; this.turn = this.rest(0); this.speed = [0, 0]; this.held = null; this.face = 0; this.seen = false;
    this.poke = [0, 0, 9, 0]; this.pokeTo = 0; this.wave = [0, 0, 1, 0]; this.free = false;
    const on = (k, f) => el.addEventListener(k, f);
    on('pointerdown', e => {
      if (e.button || !gl) return;
      this.held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0 };
      try { el.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ }
      this.speed = [0, 0]; this.free = true; this.point(e); wake();
    });
    on('pointermove', e => {
      const h = this.held;
      if (!h) { if (e.pointerType === 'mouse') { this.point(e); wake(); } return; }
      if (e.pointerId !== h.id) return;
      const dx = e.clientX - h.x, dy = e.clientY - h.y, dt = Math.max(4, e.timeStamp - h.t) / 1000, k = 2.6 / this.box.w;
      this.spin(dx * k, dy * k);
      this.speed = [this.speed[0] * .5 + dx * k / dt * .5, this.speed[1] * .5 + dy * k / dt * .5];
      h.x = e.clientX; h.y = e.clientY; h.t = e.timeStamp; h.moved += Math.abs(dx) + Math.abs(dy);
      this.point(e); wake();
    });
    const drop = (e, cancelled) => {
      const h = this.held;
      if (!h || (e.pointerId !== undefined && e.pointerId !== h.id)) return;
      this.held = null; this.pokeTo = 0;
      if (e.timeStamp - h.t > 90 || cancelled) this.speed = [0, 0];
      if (!cancelled && h.moved < 8) {               // a tap: back to the website, with a wave from the finger
        this.speed = [0, 0];
        if (!calm.matches) this.wave = [...this.poke.slice(0, 3), .001];
        cube.show(0);
      }
      wake();
    };
    on('pointerup', e => drop(e, false));
    on('pointercancel', e => drop(e, true));
    on('lostpointercapture', e => drop(e, false));
    on('pointerleave', () => { if (!this.held) { this.pokeTo = 0; wake(); } });
    on('keydown', e => {
      const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
      if (step) { e.preventDefault(); cube.show((this.face + step + 4) % 4); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cube.show(0); }
    });
  }
  rest(face, sway = 0) { return turnBy(0, 1, 0, -.27 - face * Math.PI / 2 + sway); }
  goTo(face) { this.face = face; this.free = false; this.speed = [0, 0]; }
  spin(ax, ay) {
    const l = Math.hypot(ax, ay);
    if (l > 1e-6) this.turn = unit(times(turnBy(ay / l, ax / l, 0, l), this.turn));
  }
  measure() {
    const r = this.el.getBoundingClientRect();
    this.box = { x: r.left + r.width / 2, y: r.top + scrollY - pageTop + r.height / 2, w: r.width };
  }
  /* where the pointer touches the cube, in the cube's own space */
  point(e) {
    const half = this.box.w * .4, focal = this.box.w * 4, from = [0, 0, focal / half];
    const at = [(e.clientX - this.box.x) / half, -(e.clientY + scrollY - pageTop - this.box.y) / half, 0];
    const inv = back(this.turn), o = rotate(inv, from), d = rotate(inv, [at[0] - from[0], at[1] - from[1], -from[2]]);
    let near = -1e9, far = 1e9;
    for (let i = 0; i < 3; i++) { let a = (-1 - o[i]) / d[i], b = (1 - o[i]) / d[i]; if (a > b) [a, b] = [b, a]; near = Math.max(near, a); far = Math.min(far, b); }
    if (near < far) { this.poke = [...o.map((v, i) => v + d[i] * near), this.poke[3]]; this.pokeTo = calm.matches ? 0 : 1; } else if (!this.held) this.pokeTo = 0;
  }
  /* moves the cube on by dt seconds; true while it is still moving */
  step(dt, time) {
    let moving = !!this.held;
    const push = this.poke[3] + (this.pokeTo - this.poke[3]) * (1 - Math.exp(-dt * 12));
    if (Math.abs(push - this.poke[3]) > .001) moving = true;
    this.poke[3] = push < .002 ? 0 : push;
    if (this.wave[3] > 0) { this.wave[3] = this.wave[3] > 1.7 ? 0 : this.wave[3] + dt; moving = true; }
    if (this.held) return true;
    const fast = Math.hypot(...this.speed);
    if (this.free && fast > .9) {
      this.spin(this.speed[0] * dt, this.speed[1] * dt);
      const f = Math.exp(-dt * 2.4); this.speed = this.speed.map(v => v * f);
      return true;
    }
    if (this.free) {                                 // let go: settle on whichever side faces the visitor most
      let best = -2, side = 0;
      [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]].forEach((n, i) => { const z = rotate(this.turn, n)[2]; if (z > best) { best = z; side = i; } });
      this.goTo(side); tell(side);
    }
    const plain = calm.matches || still;             // no idle movement: one frame, then rest
    this.turn = towards(this.turn, this.rest(this.face, plain ? 0 : .07 * Math.sin(time * .6)), plain ? 1 : 1 - Math.exp(-dt * 5));
    return !plain || moving;
  }
}
const cubes = [...document.querySelectorAll('.cube')].map(el => new Cube(el));
const [top_, end_] = cubes;

/* ---------- the three pictures the blocks build ---------- */
const shots = [...document.querySelectorAll('.shot')].map((el, i) => ({ el, img: el.querySelector('img'), scroll: i === 0, state: 'plain', t: 0, tex: null }));
const carol = shots[0];

/* ---------- WebGL ---------- */
let gl = null, prog, at = {}, faces = null, pen = null, sheets = [], rock = null, blank = null, vao;
let pageTop = 0, viewW = 0, viewH = 0, ratio = 1, live = false, still = false;

function start() {
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  // 3D drawn by the processor instead of a graphics chip is too slow to be worth having
  let chip = gl.getParameter(gl.RENDERER);
  if (/^webkit/i.test(chip)) { const info = gl.getExtension('WEBGL_debug_renderer_info'); if (info) chip = gl.getParameter(info.UNMASKED_RENDERER_WEBGL); }
  if (/swiftshader|llvmpipe|softpipe|basic render/i.test(chip)) { gl = null; return false; }
  prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
  gl.useProgram(prog);
  for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name; at[n] = gl.getUniformLocation(prog, n); }
  const { verts, index } = pieceShape();
  pieceShape.count = index.length;
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const put = (data, attrs, stride, each) => {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [loc, size, off] of attrs) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(loc, each); }
    return b;
  };
  put(verts, [[0, 3, 0], [1, 3, 12]], 24, 0);
  put(new Float32Array(home.flat()), [[2, 3, 0]], 0, 1);
  put(new Float32Array(seed.flat()), [[3, 4, 0]], 0, 1);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  gl.uniform1i(at.uFaces, 0); gl.uniform1i(at.uShot, 1); gl.uniform1i(at.uRock, 2);
  blank = picture(new ImageData(1, 1), false);
  return true;
}
function picture(src, repeat) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, repeat ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
  return t;
}
const load = async url => { const i = new Image(); i.src = url; await i.decode(); return i; };
const bitmap = async url => { const i = await load(url); try { return await createImageBitmap(i); } catch { return i; } };

/* the six sides. Side 0 is painted here, so a name or a price is on it the moment it changes */
async function loadFaces() {
  pen = Object.assign(document.createElement('canvas'), { width: FACE, height: FACE }).getContext('2d', { willReadFrequently: false });
  const [stone, ...pages] = await Promise.all([bitmap('/assets/img/rock.webp'), ...[1, 2, 3, 4, 5].map(i => load(`/assets/img/face-${i}.webp`)),
    ...[600, 700].map(w => document.fonts.load(w + ' 40px Geist').catch(() => 0))]);
  sheets = [null, ...pages.slice(0, 5)];
  if (!gl) return;
  rock = picture(stone, true);
  faces = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, faces);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, FACE, FACE, 6);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharp) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  for (let i = 1; i < 6; i++) sheet(i, sheets[i]);
}
function sheet(layer, src) {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, faces);
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, FACE, FACE, 1, gl.RGBA, gl.UNSIGNED_BYTE, src);
}
let shownPrice = null;
function repaint() {
  if (!pen || !sheets[2]) return;
  if (gl && faces) {
    const age = (performance.now() - shop.marked) / 1700;
    if (age > 1) shop.mark = null;
    paintHome(pen, shop, age); sheet(0, pen.canvas);
    if (shownPrice !== shop.price) { paintShop(pen, sheets[2], shop); sheet(2, pen.canvas); shownPrice = shop.price; }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  flatPaint(); wake();
}
/* no 3D here: once a control is used, the same pages are shown flat */
function flatPaint() {
  if (gl || !root.classList.contains('flat') || !pen) return;
  for (const c of cubes) {
    let f = c.el.querySelector('canvas');
    if (!f) { f = Object.assign(document.createElement('canvas'), { width: FACE, height: FACE }); c.el.append(f); }
    const x = f.getContext('2d');
    if (face_ === 0) paintHome(x, { ...shop, mark: null }, 0); else if (face_ === 2) paintShop(x, sheets[2], shop); else x.drawImage(sheets[face_], 0, 0, FACE, FACE);
    f.style.filter = `hue-rotate(${shop.hue}deg)`;
  }
}

/* ---------- sizes, in page pixels ---------- */
function measure() {
  const page = document.querySelector('.page');
  pageTop = page.getBoundingClientRect().top + scrollY;
  cubes.forEach(c => c.measure());
  for (const s of shots) {
    const r = s.img.getBoundingClientRect(), wide = r.width > r.height * 1.3;
    s.box = { x: r.left, y: r.top + scrollY - pageTop, w: r.width, h: r.height };
    s.grid = wide ? [16, 9] : r.height > r.width * 1.15 ? [10, 15] : [12, 12];
    s.round = parseFloat(getComputedStyle(s.img).borderRadius) || 0;
    if (gl && String(s.grid) !== s.gridKey) {
      s.gridKey = String(s.grid);
      if (s.cells) gl.deleteBuffer(s.cells);
      s.cells = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, s.cells); gl.bufferData(gl.ARRAY_BUFFER, cellsFor(...s.grid), gl.STATIC_DRAW);
    }
  }
  const h = innerHeight;
  // the scene is over just before the place where the menu's "Our work" link stops: between one screen and one and a half
  const section = carol.el.closest('section'), gap = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  scene.end = clamp(section.getBoundingClientRect().top + scrollY - pageTop - gap - 4, h, h * 1.48);
  if (!gl) return;
  const w = root.clientWidth, tall = innerWidth === viewW ? Math.max(viewH, h) : h;    // a phone's address bar must not resize it
  if (w === size.w && tall === viewH) return;
  viewW = innerWidth; viewH = tall; size.w = w; size.h = tall + EDGE * 2;
  ratio = Math.min(devicePixelRatio || 1, 3, Math.sqrt(15e6 / (w * size.h)));
  canvas.width = Math.round(w * ratio); canvas.height = Math.round(size.h * ratio);
  canvas.style.height = size.h + 'px';
  gl.viewport(0, 0, canvas.width, canvas.height);
}
const size = { w: 0, h: 0 };
const scene = { end: 1, p: 0 };

/* how much of Carol's website is built, for tests: the average distance covered by the pieces */
const built = p => seed.reduce((sum, s) => sum + clamp((p - (1 - TRAVEL) * s[3]) / TRAVEL), 0) / COUNT;

/* ---------- drawing ---------- */
function drawPieces({ c, s, progress, burst, view }) {
  gl.bindBuffer(gl.ARRAY_BUFFER, s.cells); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, faces);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.tex || blank);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rock);
  const half = c.box.w * .4, b = s.box, k = burst ? 1 : progress;
  gl.uniform4f(at.uView, 0, view, size.w, size.h);
  gl.uniform3f(at.uCube, c.box.x, c.box.y, half);
  gl.uniform4fv(at.uSpin, angleOf(c.turn)); gl.uniform4fv(at.uPoke, c.poke); gl.uniform4fv(at.uWave, c.wave);
  gl.uniform4f(at.uPicture, b.x, b.y, b.w, b.h); gl.uniform2fv(at.uGrid, s.grid);
  gl.uniform2f(at.uEye, c.box.x + (b.x + b.w / 2 - c.box.x) * k, c.box.y + (b.y + b.h / 2 - c.box.y) * k);
  gl.uniform1f(at.uFocal, burst ? 1400 : c.box.w * 4 + (1400 - c.box.w * 4) * k);
  gl.uniform1f(at.uProgress, progress); gl.uniform1f(at.uBurst, burst ? 1 : 0); gl.uniform1f(at.uRound, s.round);
  gl.uniform1f(at.uHue, shop.hue * Math.PI / 180); gl.uniform1f(at.uNight, shop.night ? 1 : 0);
  gl.drawElementsInstanced(gl.TRIANGLES, pieceShape.count, gl.UNSIGNED_SHORT, 0, COUNT);
}
const inView = (b, y, h) => b.y + (b.h || b.w) / (b.h ? 1 : 2) > y && b.y - (b.h ? 0 : b.w / 2) < y + h;

let raf = 0, last = 0, clock = 0;
const wake = () => { if (live && !raf) raf = requestAnimationFrame(frame); };
function frame(now) {
  raf = 0;
  const dt = last ? clamp((now - last) / 1000, .001, .05) : .016;
  if (last) pace(now - last);
  last = now;
  const y = scrollY - pageTop, h = innerHeight, moves = !calm.matches && !still;
  scene.p = moves && carol.tex ? clamp(y / scene.end) : 0;
  const p = scene.p;
  canvas.dataset.built = Math.round((moves ? built(p) : y > 0 ? 1 : 0) * 1000) / 10;

  const jobs = [];
  let moving = false;
  if (p < 1 && (p > 0 || inView(top_.box, y, h))) {
    clock += dt; moving = top_.step(dt, clock) && inView(top_.box, y, h) || !!top_.held;
    jobs.push({ c: top_, s: carol, progress: p });
  }
  const landed = p >= 1 || !moves || !carol.tex;
  if (landed !== scene.landed) { scene.landed = landed; carol.el.classList.toggle('building', !landed); }

  for (const s of shots.slice(1)) {
    if (s.state === 'ready' && s.box.y < y + h * .8) { if (s.box.y + s.box.h < y || !moves) reveal(s); else { s.state = 'going'; s.t = 0; } }
    if (s.state === 'going') {
      s.t += dt / .85;
      if (s.t >= 1) { jobs.push({ c: top_, s, progress: 1, burst: true }); reveal(s); }
      else jobs.push({ c: top_, s, progress: s.t, burst: true });
      moving = true;
    }
  }
  if (inView(end_.box, y, h)) { clock += p < 1 ? 0 : dt; moving = end_.step(dt, clock) || moving; jobs.push({ c: end_, s: carol, progress: 0 }); }

  const view = Math.round(y - EDGE);
  canvas.style.transform = `translateY(${view}px)`;
  canvas.style.visibility = jobs.length ? 'visible' : 'hidden';
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  for (const j of jobs) drawPieces({ ...j, view });

  if (shop.mark) repaint();
  if (moving) wake(); else last = 0;
}
function reveal(s) { s.state = 'done'; s.el.classList.remove('building'); }

/* a device that cannot hold the scene gets the cube as a still and the pictures as they are; asked again at the top of the page */
let spent = 0, frames = 0, bad = 0, wait = 0;
function pace(ms) {
  if (still || calm.matches) return;
  spent += ms; frames++;
  if (spent < 900) return;
  bad = spent / frames > 34 ? bad + 1 : 0;
  spent = frames = 0;
  if (bad >= 2) { still = true; bad = 0; wait = performance.now() + 20000; shots.slice(1).forEach(reveal); root.classList.add('still'); }
}

/* ---------- start: words and the still picture first, then the 3D ---------- */
async function begin() {
  const ok = start();
  await loadFaces();
  if (!ok) { root.classList.add('no3d'); return; }
  measure(); repaint();
  live = true; frame(performance.now());
  root.classList.add('live');
  // Carol's picture joins the scene when it is ready; if the visitor is already past it, it is simply there
  await carol.img.decode().catch(() => 0);
  carol.tex = picture(await bitmap(carol.img.currentSrc), false); wake();
  for (const s of shots.slice(1)) {
    s.img.loading = 'eager';
    await s.img.decode().catch(() => 0);
    s.tex = picture(await bitmap(s.img.currentSrc), false);
    measure();
    if (!calm.matches && !still && s.box.y > scrollY - pageTop + innerHeight && !s.touched) { s.state = 'ready'; s.el.classList.add('building'); }
  }
}
/* the first time a control is used without 3D, the flat page replaces the still cube */
export function used() { if (root.classList.contains('no3d')) { root.classList.add('flat'); flatPaint(); } }
/* a remote changed this picture before it was built: show the picture itself */
export function plain(el) { const s = shots.find(x => x.el === el); if (s && s.state !== 'done' && !s.scroll) { s.touched = true; reveal(s); } }

canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); live = false; gl = null; root.classList.remove('live'); root.classList.add('no3d');
  shots.forEach(s => s.el.classList.remove('building'));
});
addEventListener('scroll', () => {
  if (still && scrollY < 10 && performance.now() > wait) { still = false; root.classList.remove('still'); }
  wake();
}, { passive: true });
new ResizeObserver(() => { if (live) { measure(); wake(); } }).observe(document.querySelector('main'));
addEventListener('resize', () => { if (live) { measure(); wake(); } });
calm.addEventListener('change', () => { shots.slice(1).forEach(reveal); wake(); });
document.addEventListener('visibilitychange', () => { last = 0; spent = frames = 0; wake(); });

if (document.readyState === 'complete') begin(); else addEventListener('load', () => setTimeout(begin, 30), { once: true });
