// Freezes any words inside the Yours cube. Working example for the live page: same method and numbers as name.py.
export const ICE = {"W": 1108, "H": 1022, "z": 1.1227777824601275, "bmax": 0.9234395623207092, "M": [[0.0012089751293805873, 1.507257388410121e-20, -0.2557959747003507], [-1.9961454581692327e-05, 0.0011752379171295513, -0.11464940794709011], [-3.992286398956051e-05, -0.0, 1.0]], "mid": [615.0, 523.0], "asc": 1.005};
export async function iceCube(canvas, base = './', cfg = ICE) {
  const lost = { yes: false }; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost.yes = true; });
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const K = 2048, C = 442, W = cfg.W, H = cfg.H; canvas.width = W; canvas.height = H;
  const V = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const F = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D A,B,O,T;uniform vec2 S;uniform mat3 M;uniform float z,on,msg,bm;uniform vec4 X;uniform vec4 G[4];
#define Q(m,x,y) texture(m,(v+vec2(x,y))*.5).r
vec2 f(vec2 p){vec3 q=M*vec3(p,1.);return q.xy/q.z;}
vec2 t(vec2 p,float s){float px=s*1.72;float l=max(0.,log2(max(px*.62,1.)));vec2 c=f(p);float r=px*.95/${K}.;vec2 u=vec2(0);float w=0.;
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float g=exp(-float(i*i+j*j)*.5*.9);vec2 q=c+vec2(i,j)*r;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)u+=textureLod(T,q,l).rg*g;w+=g;}return u/w;}
float ramp(int k,float q){vec4 g=vec4(0.,.35,.7,1.);q=clamp(q,0.,1.);vec4 c=G[k];return q<g.y?mix(c.x,c.y,q/g.y):q<g.z?mix(c.y,c.z,(q-g.y)/(g.z-g.y)):mix(c.z,c.w,(q-g.z)/(g.w-g.z));}
void main(){vec2 p=v*S;float b=Q(A,0,0)*(.5+.5*on),th=Q(A,1,0),al=Q(A,0,1),ve=(Q(A,1,1)-.5)*.7;vec2 d=(vec2(Q(B,0,0),Q(B,1,0))-.5)*6.*z;float n4=(Q(B,0,1)-.5)*8.,cl=Q(B,1,1)*.4;
 float g=step(.001,on)*msg;float dk=0.;vec2 e0=t(p+d,.9*z),e1=t(p+d,2.4*z);float so=clamp(.5+n4*.5,0.,1.);
 #define N(q) max(q.r,q.g*(1.-g))
 float fr=mix(N(e0),N(e1),so),D=0.,bk=0.;
 for(int k=0;k<9;k++){float u=float(k)/8.;vec2 q=t(p+d*(1.+u*.6)-vec2(-11.,3.)*z*u,(1.+4.5*u)*z);D=max(D,N(q)*(1.-.62*u));bk=max(bk,q.g*(1.-.60*u));}
 dk=max(fr,D)*(1.-cl)*(1.-th*.7);vec2 h1=t(p+d-vec2(1.6,2.4)*z,1.2*z),h2=t(p+d+vec2(1.6,2.4)*z,1.2*z);float up=clamp(fr-N(h1),0.,1.),lo=clamp(fr-N(h2),0.,1.);
 float w9=N(t(p+d,9.*z)),w2=N(t(p+d,3.2*z));float q=b*(1.-dk*.80);q*=1.-clamp(w9*(1.-cl)-dk,0.,1.)*.22;q=clamp(q+lo*.22*(1.-th)-up*.12,0.,1.);q=max(q,th*w2*(1.-cl)*.62*bm*(.5+.5*on));
 float wh=0.;if(g>.5){float L=t(p+d*.9,.8*z).g,L3=t(p+d*.9,3.3*z).g,L9=t(p+d*.9,9.*z).g,L30=t(p+d*.9,30.*z).g;float fo=clamp(.86+n4*.075,.62,1.);float bo=L*clamp(.86+.2*L3,0.,1.)*fo*(1.-th*.30)+ve*L*.35;
  vec2 c=f(p);vec2 y=max(vec2(X.x-c.x,X.y-c.y),vec2(c.x-X.z,c.y-X.w));float dd=length(max(y,0.))*830.;float sh=1.-smoothstep(-40.*z,70.*z,dd-15.*z+min(max(y.x,y.y),0.)*830.);
  q*=1.-sh*.44;q+=(1.-q)*clamp(L9*.40+L30*.16,0.,.5);q=max(q,bk*.66);q=max(q*(1.-L),0.)+clamp(bo,0.,1.)*L;wh=L*clamp((L3-.28)*2.2,0.,1.)*fo*(1.-th*.5);}
 vec3 or=texture(O,v).rgb,ob=textureLod(O,v,1.6).rgb;vec3 c=vec3(ramp(0,q),ramp(1,q),ramp(2,q))*.94+or*.05*(1.-dk);c+=(or-ob)*.5*(1.-dk*.4);c=mix(c,vec3(1.),wh*.86);o=vec4(clamp(c,0.,1.)*al,al);}`;
  const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, V)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(P, n), tex = (i, im, mip) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); put(im, mip); gl.uniform1i(u('ABOT'[i]), i); };
  const put = (im, mip) => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  const load = s => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = base + s; });
  const [m1, m2, m3] = await Promise.all(['ice-maps.webp', 'ice-bend.webp', 'ice-colour.webp'].map(load)); tex(0, m1); tex(1, m2); tex(2, m3, 1);
  const T = document.createElement('canvas'); T.width = T.height = K; const x = T.getContext('2d', { willReadFrequently: true }); tex(3, T, 1);
  gl.uniform2f(u('S'), W, H); gl.uniform1f(u('z'), cfg.z); gl.uniform1f(u('bm'), cfg.bmax); gl.uniformMatrix3fv(u('M'), true, cfg.M.flat());
  const RP = { teal: [[.0, .10, .50, .95], [.03, .55, .92, 1], [.04, .52, .87, .99]], red: [[.05, .86, 1, 1], [.0, .10, .52, .95], [.01, .10, .48, .92]], blue: [[.0, .08, .45, .95], [.02, .34, .74, .98], [.06, .86, 1, 1]], gold: [[.05, .80, 1, 1], [.02, .44, .80, .98], [.0, .06, .36, .90]] };
  const k = K / 1000, font = (s, w) => `${w} ${s * k}px Geist`;
  const ink = (q, s, w) => { x.font = font(s, w); x.letterSpacing = '0px'; const m = x.measureText(q); return [-m.actualBoundingBoxLeft / k, m.actualBoundingBoxRight / k]; };
  // every line sits on one middle line, centred by what is drawn, not by its spacing
  const line = (q, s, w, y, col) => { const e = ink(q, s, w); x.fillStyle = col; x.textBaseline = 'alphabetic'; x.fillText(q, (C - (e[0] + e[1]) / 2) * k, (y + s * cfg.asc) * k); return [C - (e[1] - e[0]) / 2, C + (e[1] - e[0]) / 2]; };
  return { split: n => split(n, q => { x.font = font(100, 700); return x.measureText(q).width / k / 100; }), draw({ name, message, colour, on }) {
    if (lost.yes || gl.isContextLost()) return false;      // the page shows the still cube and may call iceCube() again
    const L = Array.isArray(name) ? name : this.split(name); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, K, K); x.globalCompositeOperation = 'lighter';
    let s = 280; const adv = (q, s, w) => { x.font = font(s, w); return x.measureText(q).width / k; }; while (Math.max(...L.map(q => adv(q, s, 700))) > 690) s -= 4; s = Math.min(s, 625 / (L.length * .96));
    let y = 480 - L.length * s * .96 / 2 - (message ? 40 : 0); for (const q of L) { line(q, s, 700, y, '#f00'); y += s * .96; }
    let X = [2, 2, 2, 2]; if (message) { let j = Math.min(98, s * .72); while (adv(message, j, 680) > 640) j -= 2; const wd = L.map(q => { const e = ink(q, s, 700); return e[1] - e[0]; }), mm = j => { const e = ink(message, j, 680); return e[1] - e[0]; }, m = mm(j), t = [...wd].reverse().sort((a, b) => Math.abs(a / m - 1) - Math.abs(b / m - 1))[0];
      if (t / m > .84 && t / m < 1.17) for (let i = 0; i < 6; i++) j *= t / mm(j); j = Math.min(j, s * .8); const e = line(message, j, 680, y + 44, '#0f0'); X = [e[0] / 1000, (y + 44 + j * .22) / 1000, e[1] / 1000, (y + 44 + j * 1.0) / 1000]; }
    gl.activeTexture(gl.TEXTURE3); put(T, 1); gl.uniform4f(u('X'), ...X); gl.uniform1f(u('on'), on ? 1 : -.45); gl.uniform1f(u('msg'), message ? 1 : 0);
    if (!on) gl.uniform1f(u('on'), -.45); gl.uniform4fv(u('G'), RP[colour].flat()); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return !gl.isContextLost(); } };
}

// Up to 3 lines, never breaking a word; the split that gives the biggest letters wins. One very long word simply gets smaller.
export function split(name, width) {
  const w = name.trim().replace(/-(?=\S)/g, '-\u200b').split(/[\s\u200b]+/).filter(Boolean); if (!w.length) return [''];
  const all = []; for (let a = 1; a <= w.length; a++) { if (a === w.length) all.push([w]); for (let b = a + 1; b <= w.length; b++) all.push(b === w.length ? [w.slice(0, a), w.slice(a)] : [w.slice(0, a), w.slice(a, b), w.slice(b)]); }
  return all.map(q => q.map(r => r.join(' ').replace(/- /g, '-'))).map(q => [Math.min(280, 690 / Math.max(...q.map(width)), 625 / (q.length * .96)), q]).sort((a, b) => b[0] - a[0] || a[1].length - b[1].length)[0][1];
}
