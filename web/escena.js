/* La poza, con luz de verdad. Cada lámina trae la noche y el farol por separado (Arte/web/laminas.py):
   aquí se suman, así que el farol se puede apagar. Sin dependencias; WebGL 2. */
(() => {
const VERT = `#version 300 es
in vec2 a; out vec2 p; void main(){ p = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform sampler2D nA, fA, zA, nB, fB, zB;
uniform vec2 res, foco, mira;
uniform float alto, zoom, t, luz, luna, mezcla, sal, doble, vivo;
uniform vec3 gota;                                     // dónde cae y cuánto hace
float azar(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }
float nube(vec2 q){ return ruido(q) * .55 + ruido(q * 2.1 + 7.) * .3 + ruido(q * 4.3 + 3.) * .15; }
vec3 lineal(vec3 x){ return x * x * x * 6.; }
vec3 curva(vec3 x){ x *= .72; return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec2 encuadre(){
  float A = res.x / (res.y * alto), I = 16. / 9.;
  vec2 s = (A > I ? vec2(1., I / A) : vec2(A / I, 1.)) / zoom;
  return clamp(foco, s * .5, 1. - s * .5) + (vec2(p.x, p.y / alto) - .5) * s;
}
vec3 lamina(sampler2D N, sampler2D F, sampler2D Z, vec2 uv, float L){
  vec2 q = uv;
  for (int i = 0; i < 4; i++) q = uv + mira * (texture(Z, q).r - .32);
  vec2 z = texture(Z, q).rg;
  if (z.g > .02) {                                     // el agua de la poza
    float h = (q.y - .6) * 2.6, k = .35 + h;
    vec2 m = vec2(q.x * 9., q.y * 62. / k);
    vec2 e = vec2(ruido(m + vec2(t * .25, t * .8)) + .5 * ruido(m * 2.3 + vec2(-t * .4, t * 1.1)) - .75, ruido(m * 1.3 + vec2(5., t * .6)) - .5) * vec2(.0052, .0024) * k;
    vec2 d = (q - gota.xy) * vec2(1., 3.1); float r = length(d), v = gota.z;
    e += normalize(d + 1e-4) * sin((r - v * .11) * 230.) * .0034 * exp(-v * 1.3) * smoothstep(.05, .0, abs(r - v * .11));
    q += e * z.g * texture(Z, q + e).g * vivo;
  }
  vec3 c = lineal(texture(N, q).rgb) * luna + lineal(texture(F, q).rgb) * L;
  float lejos = smoothstep(.62, .12, z.r), banda = smoothstep(.02, .3, q.y) * smoothstep(.72, .42, q.y);
  float b = smoothstep(.35, .85, nube(vec2(q.x * 3.2 - t * .035, q.y * 8. + t * .012)));
  return c + lejos * banda * b * (vec3(.016, .023, .034) * luna + vec3(.030, .014, .005) * L * exp(-pow(distance(q, vec2(.5, .55)) * 3.4, 2.)));
}
void main(){
  vec2 uv = encuadre();
  float L = luz * (1. + vivo * (.11 * (ruido(vec2(t * 7., 1.)) - .5) + .05 * (ruido(vec2(t * 19., 4.)) - .5)));
  vec3 c = lamina(nA, fA, zA, uv, L);
  if (doble > .5) {
    vec3 d = lamina(nB, fB, zB, uv, L);
    float u = nube(uv * vec2(34., 20.)) * .5 + smoothstep(.1, .95, uv.y) * .5, k = smoothstep(u - .05, u + .05, sal * 1.15 - .05);
    float borde = k * (1. - k) * 4. * smoothstep(.004, .05, length(c - d));
    c = mix(c, d, max(mezcla, k)) + borde * vec3(.20, .17, .13) * (L + .25);
  }
  vec2 v = vec2(p.x - .5, (p.y - .5) * res.y / res.x) / max(.57, .57 * res.y / res.x);
  c *= 1. - .34 * pow(clamp(length(v), 0., 1.), 2.4);
  float m = max(c.r, max(c.g, c.b)), f = pow(clamp((m - .9) / 5., 0., 1.), .7) * .55;
  c = c * (1. - f) + max(dot(c, vec3(.2126, .7152, .0722)), m * .8) * f * vec3(1., .86, .62);
  c = pow(curva(c), vec3(1. / 2.2));
  c = mix(c, vec3(.024, .031, .047), smoothstep(.66, 1., p.y / alto) * step(alto, .99));
  c += (azar(gl_FragCoord.xy + fract(t * vivo) * 61.) - .5) * .022;
  o = vec4(c, 1.);
}`;

class Escena {
  constructor(lienzo, quieto) {
    this.c = lienzo; this.quieto = quieto;
    const g = this.g = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!g) throw new Error('sin WebGL 2');
    const pon = (tipo, src) => { const s = g.createShader(tipo); g.shaderSource(s, src); g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
    const P = g.createProgram(); g.attachShader(P, pon(g.VERTEX_SHADER, VERT)); g.attachShader(P, pon(g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P)); g.useProgram(P);
    this.u = new Proxy({}, { get: (d, k) => k in d ? d[k] : d[k] = g.getUniformLocation(P, k) });
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), g.STATIC_DRAW);
    const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    ['nA', 'fA', 'zA', 'nB', 'fB', 'zB'].forEach((n, i) => g.uniform1i(this.u[n], i));
    Object.assign(this, { laminas: {}, a: null, b: null, luz: 0, aLuz: 1, prisa: 3, luna: 1, mezcla: 0, sal: 0, mx: 0, my: 0, rx: 0, ry: 0,
      foco: [.5, .5], aFoco: [.5, .5], zoom: 1.05, aZoom: 1.05, alto: 1, gota: [.26, .66, 9], t: 0 });
  }
  /* Las láminas son guiones sueltos: se piden cuando van a hacer falta. */
  carga(n, base) {
    return this.laminas[n] ||= new Promise((bien, mal) => {
      const s = document.createElement('script'); s.src = `${base}${n}.js`;
      s.onerror = () => mal(new Error('falta ' + n)); s.onload = () => { s.remove(); const d = window.LAMINAS[n]; delete window.LAMINAS[n];
        Promise.all([d.noche, d.fuego, d.z].map(src => { const i = new Image(); i.src = src; return i.decode().then(() => this.textura(i)); })).then(bien, mal); };
      document.head.append(s);
    });
  }
  textura(img) {
    const g = this.g, x = g.createTexture(); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, x);
    g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, img);
    for (const [k, v] of [['MIN_FILTER', g.LINEAR], ['MAG_FILTER', g.LINEAR], ['WRAP_S', g.CLAMP_TO_EDGE], ['WRAP_T', g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, g['TEXTURE_' + k], v);
    return x;
  }
  mide() {
    const k = Math.min(devicePixelRatio || 1, 1.5), w = this.c.clientWidth, h = this.c.clientHeight, e = Math.min(k, 1920 / w);
    const W = Math.round(w * e), H = Math.round(h * e); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
  }
  /* De un punto de la lámina (0 a 1) a un punto del lienzo (0 a 1). */
  sitio(x, y) {
    const A = this.c.width / (this.c.height * this.alto), I = 16 / 9, s = (A > I ? [1, I / A] : [A / I, 1]).map(v => v / this.zoom);
    const c = this.foco.map((f, i) => Math.min(1 - s[i] / 2, Math.max(s[i] / 2, f)));
    return [(x - c[0]) / s[0] + .5, ((y - c[1]) / s[1] + .5) * this.alto];
  }
  pinta(dt) {
    const g = this.g, u = this.u, ve = (a, b, v) => a + (b - a) * (1 - Math.exp(-dt * v)); if (!this.a) return;
    this.t += dt; this.gota[2] += dt; this.luz = ve(this.luz, this.aLuz, this.prisa); this.luna = ve(this.luna, 1.25 - .25 * this.aLuz, 1.2);
    this.rx = ve(this.rx, this.mx, 3); this.ry = ve(this.ry, this.my, 3); this.zoom = ve(this.zoom, this.aZoom, 1.6);
    this.foco = this.foco.map((f, i) => ve(f, this.aFoco[i], 2.2));
    this.mide(); g.viewport(0, 0, this.c.width, this.c.height);
    [...this.a, ...(this.b || this.a)].forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); });
    g.uniform2f(u.res, this.c.width, this.c.height); g.uniform2f(u.foco, ...this.foco); g.uniform2f(u.mira, this.rx * .020, this.ry * .011);
    for (const k of ['alto', 'zoom', 't', 'luz', 'luna', 'mezcla', 'sal']) g.uniform1f(u[k], this[k]);
    g.uniform1f(u.doble, this.b ? 1 : 0); g.uniform1f(u.vivo, this.quieto ? 0 : 1); g.uniform3f(u.gota, ...this.gota);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
window.Escena = Escena;
})();
