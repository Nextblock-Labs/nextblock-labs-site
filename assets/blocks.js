// The top of the page: four ice cubes over moving water. A press lights a cube; the water shows the light.
// On a computer the whole face of each big client block opens its demo.
const tank = document.querySelector('.tank');

if (tank) {
  const lit = [0, 0, 0, 0], up = [];
  let redraw = () => {};
  for (const cube of tank.querySelectorAll('.ice')) {
    const k = +cube.dataset.k, hit = cube.querySelector('button');
    hit.disabled = false;               // without this script a cube is a picture, not a button
    hit.addEventListener('click', () => {
      lit[k] = 1 - lit[k];
      hit.setAttribute('aria-pressed', !!lit[k]);
      cube.classList.toggle('on', !!lit[k]);
      cube.classList.add('down');
      clearTimeout(up[k]);
      up[k] = setTimeout(() => cube.classList.remove('down'), 240);
      redraw();
    });
  }

  // the still picture is in first: then everything further down loads behind it
  const still = tank.querySelector('.still img');
  still.decode().catch(() => {}).then(() => { for (const i of document.querySelectorAll('img[loading=lazy]')) i.loading = 'eager'; });

  water(tank.querySelector('canvas'), lit, f => { redraw = f; });
}

// Moving water. Draws only while on screen and while the tab is shown, at 2x at most; one still frame for
// people who ask for less motion. Without it, or if it is lost, the still picture underneath stays.
function water(canvas, lit, onPress) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width:1024px)');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return;
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D B,F,N;uniform vec2 S;uniform vec4 M;uniform vec4 L;uniform float T,D;uniform vec3 C0,C1,C2,C3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float w(vec2 p){float z=1./(p.y+D*.05);vec2 q=vec2(p.x*z*2.4,z*D*.9);return (n(q*vec2(.055,2.6)+vec2(T*.10,T*.55))-.5)*.62+(n(q*vec2(.13,5.4)+vec2(-T*.16,T*.85))-.5)*.38;}
vec3 at(sampler2D t,vec2 p){vec2 u=(p-M.xy)/M.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec3(0);return texture2D(t,vec2(u.x,1.-u.y)).rgb;}
void main(){vec2 p=vec2(v.x*S.x,(1.-v.y)*S.y);float e=.8;float a=w(p),b=w(p+vec2(e*4.,0)),c=w(p+vec2(0,e));float dp=p.y/M.w;float A=clamp(p.y/(D*.05),0.,1.);
float z=1./(p.y+D*.05);float f1=n(vec2(p.x*.018,D*z*7.+T*.7))-.5,f2=n(vec2(p.x*.045+9.,D*z*17.-T*1.0))-.5;vec2 o=vec2((a*9.+(b-a)*26.+f1*15.+f2*8.)*(.40+dp*1.5),a*20.*(.25+dp*1.3))*A*(D/500.+.30);
vec3 g=texture2D(B,vec2((p.x+o.x*.55)/S.x,1.-clamp((p.y+o.y*.35+4.)/(S.y+4.),.0,1.))).rgb;
vec3 r=vec3(0),l=vec3(0);float s=0.;for(int i=0;i<7;i++){float k=float(i)-3.;float q=exp(-k*k*.16);vec2 y=p+o+vec2(o.x*k*.10,k*(1.2+dp*7.)*(D/500.+.3));r+=at(F,y)*q;l+=at(N,y)*q;s+=q;}r/=s;l/=s;
float X=(p.x+o.x-M.x)/M.z,Y=(p.y+o.y)/M.w;float R=smoothstep(.485,.515,X),U=smoothstep(.505,.54,Y);
float k=mix(mix(L.z,L.w,R),mix(L.x,L.y,R),U);float fall=pow(clamp(1.-dp*.92,0.,1.),1.15);
float br=1.+(f1*.55+f2*.35)*A;vec3 l2=l*l*.55+l*.52;vec3 c0=mix(r*.72,l2,k)*fall*br;g*=1.-.80*clamp(max(c0.r,max(c0.g,c0.b)),0.,1.);g=1.-(1.-g)*(1.-c0);
float gl=smoothstep(.03,.26,a+f2*.12)*(.35+.65*fall);vec3 lp=(C0*L.x*exp(-pow((X-.28)/.20,2.))+C1*L.y*exp(-pow((X-.72)/.20,2.))+C2*L.z*exp(-pow((X-.28)/.20,2.))+C3*L.w*exp(-pow((X-.72)/.20,2.)))*fall;
g+=lp*(.07+gl*.26)*A;g+=vec3(.16,.55,.52)*gl*.085*A*exp(-pow((X-.5)/.75,2.));gl_FragColor=vec4(g,smoothstep(0.,D*.02,p.y));}`;
  const SHAPE = { w: { W: 1440, H: 212, M: [692.5, 0, 562.5, 460] }, p: { W: 390, H: 431, M: [21.7, 0, 353.3, 272.7] } };
  let glow = [0, 0, 0, 0], u, uT, uL, ready = false, seen = false, raf = 0, last = 0, tm = 20, gen = 0;

  function build() {
    const mine = ++gen, v = wide.matches ? 'w' : 'p', g = SHAPE[v];
    ready = false; canvas.classList.remove('on');
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(P);
    // where the browser can compile off the main thread, wait for it rather than stall the page
    const par = gl.getExtension('KHR_parallel_shader_compile');
    const linked = () => {
      if (mine !== gen || gl.isContextLost()) return;
      if (par && !gl.getProgramParameter(P, par.COMPLETION_STATUS_KHR)) return requestAnimationFrame(linked);
      if (gl.getProgramParameter(P, gl.LINK_STATUS)) draw(P, mine, v, g);
    };
    linked();
  }

  function draw(P, mine, v, g) {
    gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(P, 'a');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    u = n => gl.getUniformLocation(P, n);
    uT = u('T'); uL = u('L');
    gl.uniform2f(u('S'), g.W, g.H); gl.uniform1f(u('D'), g.H); gl.uniform4f(u('M'), ...g.M);
    gl.uniform3f(u('C0'), 1, .435, .616); gl.uniform3f(u('C1'), .847, 1, .98); gl.uniform3f(u('C2'), 1, .231, .157); gl.uniform3f(u('C3'), 1, .714, .247);
    size();
    Promise.all(['water', 'moff', 'mon'].map(n => new Promise((yes, no) => {
      const im = new Image();
      im.onload = () => yes(im); im.onerror = no; im.src = `/assets/p/${v}${n}.jpg`;
    }))).then(list => {
      if (mine !== gen || gl.isContextLost()) return;
      list.forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
        for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
        gl.uniform1i(u('BFN'[i]), i);
      });
      ready = true;
      frame(0);                 // the first frame, moving or not
      canvas.classList.add('on');
      run();
    }, () => {});               // a picture that failed: the still stays
  }

  function size() {
    const k = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }
  function frame(dt) {
    glow = glow.map((g, i) => calm.matches ? lit[i] : g + (lit[i] - g) * Math.min(1, dt * 4.2));
    gl.uniform1f(uT, tm); gl.uniform4f(uL, ...glow); gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.frames = +(canvas.dataset.frames || 0) + 1;
  }
  const moving = () => ready && seen && !document.hidden && !calm.matches;
  function tick(now) {
    raf = 0;
    if (!moving()) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now; tm += dt; frame(dt);
    raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf && moving()) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  onPress(() => { if (ready && calm.matches) frame(0); });
  new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  wide.addEventListener('change', build);
  addEventListener('resize', () => { if (ready) { size(); frame(0); } });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; canvas.classList.remove('on'); });
  canvas.addEventListener('webglcontextrestored', build);
  // the still picture and the words come first; the water starts once the page is in
  const start = () => setTimeout(build);
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
}

if (matchMedia('(hover:hover)').matches) {
  const P = { work: [[756, 66], [790, 56], [1090, 74], [1122, 100], [1134, 400], [1108, 430], [790, 432], [748, 400]], tnb: [[190, 62], [270, 55], [500, 80], [556, 112], [558, 345], [535, 400], [455, 455], [230, 450], [178, 405], [182, 130]], why: [[754, 82], [786, 62], [1096, 78], [1124, 108], [1130, 380], [1090, 400], [1030, 450], [790, 424], [746, 392]] };
  if (matchMedia('(min-width:1024px)').matches) for (const [id, p] of Object.entries(P)) {
    const f = document.querySelector(`#${id} .frame`), t = f.querySelector('.tap'), h = document.createElement('div'), X = p.map(q => q[0]), Y = p.map(q => q[1]);
    const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    h.className = 'blockhit';
    Object.assign(h.style, { inset: 'auto', left: `${x0 / 14.4}%`, top: `${y0 / 9}%`, width: `${(x1 - x0) / 14.4}%`, height: `${(y1 - y0) / 9}%`, clipPath: `polygon(${p.map(([a, b]) => `${(a - x0) / (x1 - x0) * 100}% ${(b - y0) / (y1 - y0) * 100}%`).join(',')})` });
    f.append(h);
    if (t) t.style.pointerEvents = 'none';
    h.addEventListener('click', () => { if (t) t.click();  });
  }
}
