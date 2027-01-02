/* La prueba del farol. Playa y figuras salen de Arte/web/figuras.py, cada una de noche y a la luz del farol.
   Reglas del juego de verdad: alumbrada no se mueve; a oscuras, avanza y cambia de postura; en alto, el aceite dura 40 segundos;
   al tercer toque, se acabó. */
(() => {
const caja = $('#orilla'), c = $('canvas', caja), g = c.getContext('2d'), aviso = $('.aviso', caja), boton = $('button', aviso), dep = $('.deposito', caja), toques = $('.toques', caja);
const luz = document.createElement('canvas'), h = luz.getContext('2d'), mas = document.createElement('canvas'), q = mas.getContext('2d');
const F = 24 / 36, OJO = 1.45, CABECEO = .0274, ALTO = 2.19, PIES = .078;          // la cámara de las fotos
const IMG = {}; let listas = false;
const pide = () => {
  const n = ['playa', 'fig_o0', 'fig_o1', 'fig_o2', 'fig_o3', 'fig_o4', 'fig_m0', 'fig_m1', 'fig_m2'].flatMap(k => [k + '_noche', k + '_fuego']);
  Promise.all(n.map(k => { const i = new Image(); i.src = `${WEB}img/${k}.webp`; return i.decode().then(() => IMG[k] = i); })).then(() => listas = true, e => console.warn('figuras', e));
};
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); pide(); } }, { rootMargin: '900px' }).observe(caja);

let juega = false, t = 0, aceite = 1, alza = 0, aprieta = false, golpes = 0, fogonazo = 0, mirax = .5, miray = .5, aqui = .5, alli = .5, figuras = [], W = 1, H = 1, ancho = 1, x0 = 0, yh = 0;
const teclas = { izq: false, der: false, alza: false }, CUAL = { ArrowLeft: 'izq', ArrowRight: 'der', ' ': 'alza' };
const nace = (i, lejos) => ({ x: [-3.2, 3.6, .4, -7, 8][i % 5] * (.8 + Math.random() * .4), z: lejos || 15 + Math.random() * 9, quien: i % 3 === 2 ? 'm' : 'o', pose: 0, luz: 0, aguanta: 0, paso: Math.random(), v: .85 + Math.random() * .45 });
const empieza = () => {
  juega = true; t = 0; aceite = 1; golpes = 0; aprieta = false; figuras = [0, 1, 2, 3].map(i => nace(i));
  aviso.hidden = true; dep.hidden = false; toques.hidden = false; toques.textContent = ''; caja.classList.add('jugando'); caja.tabIndex = -1; caja.focus({ preventScroll: true }); Sonido.toca('farol', .5);
};
const acaba = (titulo, texto) => {
  juega = aprieta = false; for (const k in teclas) teclas[k] = false; Sonido.calla('cruje'); caja.classList.remove('jugando'); aviso.hidden = false;
  $('strong', aviso).textContent = titulo; $('span', aviso).textContent = texto; boton.textContent = 'Otra vez'; boton.focus({ preventScroll: true });
};
boton.onclick = () => listas && empieza();

const apunta = e => { const r = caja.getBoundingClientRect(); mirax = entre((e.clientX - r.left) / r.width, 0, 1); miray = entre((e.clientY - r.top) / r.height, .2, .8); };
caja.addEventListener('pointermove', apunta);
caja.addEventListener('pointerdown', e => { if (!juega || e.target.closest('button')) return; apunta(e); aprieta = true; try { caja.setPointerCapture(e.pointerId); } catch {} });
for (const k of ['pointerup', 'pointercancel']) caja.addEventListener(k, () => aprieta = false);
addEventListener('keydown', e => {
  if (!juega) return; const k = CUAL[e.key]; if (k) { e.preventDefault(); teclas[k] = true; }
  if (e.key === 'Escape') acaba('Lo has dejado.', 'El mar sigue bajando cada noche.');
});
addEventListener('keyup', e => { const k = CUAL[e.key]; if (k) teclas[k] = false; });
addEventListener('scroll', () => { if (!juega) return; const r = caja.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) acaba('Les has dado la espalda.', 'Es lo único que no se puede hacer.'); }, { passive: true });

const sitio = f => { const e = F * ancho / f.z; return { x: W / 2 + f.x * e, y: yh + F * ancho * (OJO / f.z + CABECEO), e }; };
const postura = f => f.quien === 'm' ? (f.z > 11 ? 0 : 1) : f.z < 2.6 ? 4 : f.z < 5 ? 3 : f.z < 9 ? 2 : Math.floor(f.paso) % 2;
function encuadra() {
  ajusta(c, 1.25); W = c.width; H = c.height; ancho = Math.max(W, H * 2.2); x0 = (W - ancho) / 2; yh = H - ancho / 4.4;
  if (luz.width !== W || luz.height !== H) { luz.width = W; luz.height = H; }
}

function mueve(dt) {
  t += dt; mirax = entre(mirax + dt * .75 * (teclas.der - teclas.izq), 0, 1);
  const alto = (aprieta || teclas.alza) && aceite > 0; alza += ((alto ? 1 : 0) - alza) * Math.min(1, dt * 9); aceite = Math.max(0, aceite - dt * (alto ? 1 / 40 : 1 / 300));
  let cerca = 99, andan = 0;
  for (const f of figuras) {
    const s = sitio(f), dx = Math.abs(s.x - aqui * W), haz = alza > .5 && dx < ancho * .07 + s.e * .1; f.luz = haz || f.z < 3.1;
    if (haz) f.aguanta = 0;
    else if (f.luz) { f.aguanta += dt; if (f.aguanta > 1.6) f.z -= dt * .9; }          // encima y con el farol bajo: aguanta un momento
    else { f.z -= dt * f.v * (1 + t / 90); f.paso += dt * 1.1; f.x -= f.x * dt * (f.z < 9 ? .16 : .05); f.pose = postura(f); andan++; cerca = Math.min(cerca, f.z); }
    if (f.z < 1.25) {
      golpes++; fogonazo = 1; Sonido.toca('mal', .7); Object.assign(f, nace(Math.floor(Math.random() * 5), 20 + Math.random() * 6));
      toques.textContent = golpes === 1 ? 'Te ha tocado. Se lleva tu calor.' : 'Otra vez. A la tercera, se acabó.';
    }
  }
  if (andan) Sonido.fondo('cruje', entre(1.15 - cerca / 14, .05, .9)); else Sonido.calla('cruje');
  if (t > 30 && figuras.length < 5) figuras.push(nace(4, 24));
  dep.style.setProperty('--aceite', aceite); dep.lastElementChild.textContent = aceite > 0 ? 'Aceite' : 'Sin aceite: queda la mecha';
  if (golpes > 2) acaba('Despiertas en la playa.', 'Tres toques, y has perdido lo que no habías puesto a salvo.');
  else if (t > 60) { Sonido.toca('campana', .6); acaba('Suenan las campanas.', `El agua vuelve. Has aguantado el minuto ${golpes ? golpes === 1 ? 'con un toque' : 'con dos toques' : 'sin que te toquen'}. Ahora, corre.`); }
}

function pon(l, capa) {
  const s = ancho / 2.2; l.globalAlpha = 1; l.drawImage(IMG['playa_' + capa], x0, yh - s / 2, ancho, s);
  for (const f of [...figuras].sort((a, b) => b.z - a.z)) {
    const p = sitio(f), a = ALTO * p.e, w = a * .56; l.globalAlpha = capa === 'noche' ? entre(1.25 - f.z / 26, .28, 1) : entre(1.3 - f.z / 60, .5, 1);
    l.drawImage(IMG[`fig_${f.quien}${f.pose}_${capa}`], p.x - w / 2, p.y - a * (1 - PIES), w, a);
  }
  l.globalAlpha = 1;
}
function mancha(x, y, rx, ry, f) {
  q.save(); q.translate(x, y); q.scale(1, ry / rx); const r = q.createRadialGradient(0, 0, 0, 0, 0, rx);
  r.addColorStop(0, `rgba(0,0,0,${f})`); r.addColorStop(.55, `rgba(0,0,0,${f * .72})`); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(-rx, -rx, rx * 2, rx * 2); q.restore();
}
function pinta(dt, reloj) {
  encuadra(); if (!listas) { g.fillStyle = '#06080c'; g.fillRect(0, 0, W, H); return; }
  if (!figuras.length) figuras = [[-2.1, 7.5, 2], [2.9, 11, 1], [-5.5, 16, 0]].map(([x, z, pose]) => ({ ...nace(0), x, z, pose }));
  if (juega) mueve(dt); else { mirax = .5 + Math.sin(reloj * .35) * .22 * (QUIETO ? 0 : 1); miray = .5; alza += (.9 - alza) * dt * 2; }
  aqui += (mirax - aqui) * Math.min(1, dt * 10); alli += (miray - alli) * Math.min(1, dt * 8); fogonazo = Math.max(0, fogonazo - dt * 1.4);
  g.globalCompositeOperation = 'source-over'; pon(g, 'noche');
  // lo que alcanza el farol: la misma foto, pero alumbrada, recortada con dos manchas
  const v = QUIETO ? 1 : .94 + .06 * Math.sin(reloj * 11) * Math.sin(reloj * 7.3), viva = juega && aceite <= 0 ? .35 : 1, w = mas.width = Math.ceil(W / 4), a = mas.height = Math.ceil(H / 4), e = ancho / 4;
  q.globalCompositeOperation = 'lighter'; mancha(w * (.5 + (aqui - .5) * .25), a * 1.02, e * .42 * viva, a * .62 * viva, (1 - alza * .4) * v);
  if (alza > .02) mancha(w * aqui, a * (alli * .5 + .29), e * .15, a * .74, alza * v);
  h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, W, H); pon(h, 'fuego'); h.globalCompositeOperation = 'destination-in'; h.drawImage(mas, 0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.drawImage(luz, 0, 0); if (alza > .02) { const s = W * .2, x = W * aqui, r = g.createRadialGradient(x, yh, 0, x, yh, s); r.addColorStop(0, `rgba(255,150,70,${.16 * alza * v})`); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(x - s, yh - s, s * 2, s * 2); } g.globalCompositeOperation = 'source-over';
  if (fogonazo) { g.fillStyle = `rgba(6,8,12,${fogonazo * .92})`; g.fillRect(0, 0, W, H); }
  const d = g.createLinearGradient(0, H * .78, 0, H); d.addColorStop(0, '#06080c00'); d.addColorStop(1, '#06080cd0'); g.fillStyle = d; g.fillRect(0, H * .78, W, H * .22);
}
dibuja(caja, pinta);
})();
