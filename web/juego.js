/* La página del juego: la poza, di su nombre, los cuatro tiempos y la bajada. */
datos(d => $$('[data-total]').forEach(b => b.textContent = num(d.total) + '\u00a0%'));
const LISTO = { nombrada: false };

/* ---- La poza ---- */
(() => {
  const poza = $('#poza'), lienzo = $('#mar'), farol = $('#farol'), pasos = $$('.paso', poza), rotulo = $('.rotulo'); let brillo = -1;
  let E; try { E = new Escena(lienzo, QUIETO); } catch (e) { console.info('Sin WebGL 2: se queda la foto.', e.message); }
  const base = WEB + 'laminas/', carga = n => E.carga('p' + n, base), espera = ms => new Promise(r => setTimeout(r, ms));
  let etapa = 0, pedida = 0, apagado = false, vez = 0, veces = 0, caras = false;
  // dónde mira la lámina en pantalla ancha y en vertical
  const encuadra = () => { if (!E) return; const alta = innerWidth < innerHeight || innerWidth <= 900; E.alto = alta ? etapa === 3 ? .48 : .72 : 1;
    E.aFoco = alta ? [[.355, .5], [.36, .5], [.33, .5], [.34, .5]][etapa] : [.5, .5]; };
  const luz = si => { E.aLuz = si ? 1 : 0; E.prisa = si ? 4.5 : 13; };
  async function ve(n) {                                // siempre a oscuras: nadie la ve moverse
    if (!E || n === pedida) return; pedida = n; const yo = ++vez;
    if (QUIETO) { const l = await carga(n); if (yo !== vez) return; E.a = l; E.b = null; etapa = n; encuadra(); E.foco = [...E.aFoco]; if (n === 3) cara(); return; }
    luz(false); Sonido.toca('apaga', .5); const l = carga(n); await espera(330); Sonido.toca('cruje', .8);
    const x = await l; if (yo !== vez) return; E.a = x; E.b = null; etapa = n; encuadra(); E.foco = [...E.aFoco]; E.aZoom = 1.05; E.zoom = 1.09; E.gota = [[.20, .78, 9], [.27, .645, 0], [.21, .88, 0], [0, 0, 9]][n];
    await espera(520); if (yo !== vez) return; if (n === 3) cara(); if (!apagado) { luz(true); Sonido.toca('farol', .45); }
  }
  async function cara() { const b = await carga(4); if (etapa !== 3) return; E.b = b; E.sal = LISTO.nombrada ? 1 : 0; }

  if (E) {
    carga(0).then(l => { if (!E.a) { E.a = l; encuadra(); E.foco = [...E.aFoco]; } lienzo.classList.add('lista'); for (const n of [1, 2, 3, 4]) carga(n); }).catch(e => console.warn(e));
    dibuja(poza, dt => { E.pinta(dt); if (Math.abs(E.luz - brillo) > .004) rotulo.style.setProperty('--luz', (brillo = E.luz).toFixed(3)); cae(dt); });
    addEventListener('resize', encuadra);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { E.mx = e.clientX / innerWidth * 2 - 1; E.my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
    const alBajar = () => { const m = innerHeight * .55; let n = 0; for (const p of pasos) if (p.getBoundingClientRect().top < m) n = +p.dataset.etapa;
      const arriba = poza.getBoundingClientRect().top > -innerHeight * .3; if (!arriba) { veces = 0; if (apagado) enciende(); } ve(arriba ? Math.max(n, veces) : n); };
    addEventListener('scroll', alBajar, { passive: true }); alBajar();
    // apagar el farol en la portada: a oscuras se levanta, y se acerca
    const enciende = () => { apagado = false; farol.textContent = 'Apaga el farol'; luz(true); };
    farol.onclick = async () => {
      if (apagado) { enciende(); Sonido.toca('farol', .5); return; }
      apagado = true; farol.textContent = 'Enciéndelo'; luz(false); Sonido.toca('apaga', .5); veces = Math.min(2, veces + 1); await espera(420); if (apagado || veces !== pedida) ve(veces);
    };
  } else farol.hidden = true;

  /* La sal que cae cuando la nombran. */
  const granos = $('#granos'), g = granos.getContext('2d'); let sal = [], cayendo = 0;
  function cae(dt) {
    if (!cayendo && !sal.length) return; ajusta(granos, 1); const W = granos.width, H = granos.height; g.clearRect(0, 0, W, H);
    if (cayendo > 0) { cayendo -= dt; E.sal = entre(1 - cayendo / 4.2, 0, 1); const y = .16 + .62 * E.sal;
      for (let i = 0; i < 9; i++) { const [px, py] = E.sitio(.40 + Math.random() * .2, y + (Math.random() - .5) * .12); sal.push({ x: px * W, y: py * H, vx: (Math.random() - .35) * 40, vy: 10 + Math.random() * 50, r: .5 + Math.random() ** 3 * 3.2, v: 1.2 + Math.random() * 1.6 }); }
      if (cayendo <= 0) { cayendo = 0; E.sal = 1; } }
    sal = sal.filter(s => (s.v -= dt) > 0 && s.y < H);
    for (const s of sal) { s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.fillStyle = `rgba(226,206,176,${Math.min(.85, s.v)})`; g.fillRect(s.x, s.y, s.r, s.r * 1.3); }
  }

  /* Di su nombre: cuatro segundos, como en el juego. */
  const caja = $('#nombrar'), dicho = $('.dicho', caja), TARDA = 4000;
  $$('.nombre', caja).forEach(b => {
    let t0 = 0, n = 0, tecla = false; const pon = v => b.style.setProperty('--va', v.toFixed(3));
    const para = () => { if (!t0) return; cancelAnimationFrame(n); const poco = performance.now() - t0 < TARDA; t0 = 0; pon(0); if (poco && !b.disabled) dicho.textContent = 'Te has callado a medias. Hay que decirlo entero.'; };
    const sigue = () => { const v = (performance.now() - t0) / TARDA; pon(Math.min(1, v)); if (v >= 1) { t0 = 0; acaba(); } else n = requestAnimationFrame(sigue); };
    const empieza = () => { if (t0 || b.disabled || LISTO.nombrada) return; dicho.textContent = ''; t0 = performance.now(); sigue(); };
    const acaba = async () => {
      if ('si' in b.dataset) { LISTO.nombrada = true; Sonido.toca('nombre', .8); if (E) { if (!E.b) E.b = await carga(4); if (QUIETO) E.sal = 1; else cayendo = 4.2; }
        $('h2', caja).textContent = 'Manuela Rey'; caja.classList.add('libre'); dicho.textContent = 'Era costurera e iba a casarse. Ya no tiene que moverse. En el juego quedan otras 130, y cada una tiene sus pistas y su nombre.'; dispatchEvent(new Event('nombrada')); }
      else { b.disabled = true; pon(0); Sonido.toca('mal', .8); dicho.textContent = b.dataset.no + ' Ahora la luz solo la frena.';
        if (E && !QUIETO) { luz(false); E.aZoom = 1.2; await espera(900); luz(true); setTimeout(() => E.aZoom = 1.05, 5000); } }
    };
    b.addEventListener('pointerdown', e => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch {} empieza(); });
    for (const q of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(q, para);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tecla = true; if (!e.repeat) empieza(); } });
    b.addEventListener('keyup', e => { if (tecla && (e.key === ' ' || e.key === 'Enter')) { tecla = false; para(); } });
    b.addEventListener('click', e => { if ((e.detail === 0 && !tecla || QUIETO) && !t0 && !b.disabled && !LISTO.nombrada) acaba(); });   // lectores de pantalla
  });
})();

/* ---- La noche en cuatro tiempos: el agua baja y descubre la foto siguiente; en el repunte, sube ---- */
(() => {
  const s = $('#noche'), capas = $$('.capa', s), textos = $$('.tiempos li', s), agua = $('.linea-agua', s), trazos = $$('path', agua), reloj = $('.reloj svg', s);
  let W = 0, H = 0, punto, hecho; const SUBE = [false, false, true, false], nivel = x => .5 - .5 * Math.cos(Math.PI * 2 * (x * .92 + .04));
  const mide = () => { W = s.clientWidth; H = $('.fijo', s).clientHeight; agua.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const w = reloj.clientWidth, h = reloj.clientHeight; let d = ''; for (let i = 0; i <= 80; i++) d += `${i ? 'L' : 'M'}${(i / 80 * w).toFixed(1)} ${(8 + nivel(i / 80) * (h - 16)).toFixed(1)}`;
    reloj.setAttribute('viewBox', `0 0 ${w} ${h}`); reloj.innerHTML = `<path d="${d}" fill="none" stroke="#8fa0b0" stroke-opacity=".45" stroke-width="1.5"/><path d="${d}" fill="none" stroke="#e8e4da" stroke-width="2" pathLength="1" stroke-dasharray="0 1"/><circle r="6" fill="#ffad5c"/>`;
    [, hecho, punto] = reloj.children; };
  let x = 0;
  const pinta = (dt, t) => {
    const r = s.getBoundingClientRect(), meta = entre(-r.top / (r.height - innerHeight), 0, 1); x = QUIETO ? meta : x + (meta - x) * Math.min(1, dt * 9);
    const w = reloj.clientWidth, h = reloj.clientHeight; punto.setAttribute('cx', x * w); punto.setAttribute('cy', 8 + nivel(x) * (h - 16)); hecho.setAttribute('stroke-dasharray', `${x} 1`);
    const q = x * 4; let cual = 0, linea = '';
    for (let i = 1; i < 4; i++) {
      const k = entre((q - i + .34) / .68, 0, 1), sube = SUBE[i]; if (k > .5) cual = i;
      if (k <= 0) { capas[i].style.visibility = 'hidden'; continue; } capas[i].style.visibility = ''; if (k >= 1) { capas[i].style.clipPath = ''; continue; }
      const y0 = (sube ? 1.06 - 1.12 * k : -.06 + 1.12 * k) * H, P = []; for (let j = 0; j <= 28; j++) { const a = j / 28; P.push([a * (W + 8) - 4, y0 + Math.sin(a * 9 + t * 1.3) * 9 + Math.sin(a * 23 - t * 2.1) * 4 + Math.sin(a * 3 + t * .5) * 14]); }
      capas[i].style.clipPath = `polygon(${P.map(p => p[0].toFixed(0) + 'px ' + p[1].toFixed(1) + 'px').join(',')},${W + 4}px ${sube ? H : 0}px,-4px ${sube ? H : 0}px)`; linea = 'M' + P.map(p => p[0].toFixed(0) + ' ' + p[1].toFixed(1)).join('L');
    }
    trazos.forEach(p => p.setAttribute('d', linea)); textos.forEach((l, i) => l.classList.toggle('ve', i === cual));
    if (cual !== pinta.antes) { if (cual === 2 && pinta.antes === 1) Sonido.toca('campana', .5); pinta.antes = cual; }
  };
  mide(); addEventListener('resize', mide); dibuja(s, pinta);
})();

/* ---- Cuatro maneras: el ratón las alumbra; en el móvil, se encienden al pasar ---- */
if (!matchMedia('(hover:hover)').matches) { const ojo = new IntersectionObserver(e => e.forEach(x => x.target.classList.toggle('ve', x.isIntersecting)), { rootMargin: '-30% 0px -25%' }); $$('.tipos li').forEach(l => ojo.observe(l)); }

/* ---- Lo que olvidas ---- */
(() => { const s = $('#olvido'), m = $$('mark', s); const mira = () => { const r = s.getBoundingClientRect(), x = -r.top / (r.height - innerHeight); m.forEach((q, i) => q.classList.toggle('ido', x > .2 + i * .24)); }; addEventListener('scroll', mira, { passive: true }); mira(); })();

/* ---- Hacia abajo ---- */
(() => {
  const zonas = $$('.zona'), n = $('.sonda span'); let v = 0;
  dibuja($('#hondo'), dt => { const m = innerHeight * .5; let meta = 0; for (const z of zonas) { const r = z.getBoundingClientRect(), x = entre((m - r.top) / r.height, 0, 1); if (x > 0) meta = +z.dataset.de + (z.dataset.a - z.dataset.de) * x; }
    v = QUIETO ? meta : v + (meta - v) * Math.min(1, dt * 7); const s = String(Math.round(v)); if (n.textContent !== s) n.textContent = s; });
  // A Foxa: negro, y las 131 luces se encienden del fondo hacia quien mira. Si se ha dicho el nombre, una lo lleva puesto.
  const foxa = $('#foxa'), c = $('canvas', foxa), g = c.getContext('2d'), ELLA = [.3745, .50]; let hay = 0;
  dibuja(foxa, dt => {
    const k = ajusta(c), W = c.width, H = c.height, r = foxa.getBoundingClientRect(), meta = entre(((innerHeight - r.top) / r.height - .42) * 2.1, 0, 1); hay = QUIETO ? 1 : hay + (meta - hay) * Math.min(1, dt * 2.2); g.clearRect(0, 0, W, H);
    const e = Math.max(W / 16, H / 9), x0 = (W - e * 16) / 2, y0 = (H - e * 9) / 2, y = v => entre((y0 + e * 9 * v) / H, 0, 1);      // la foto, recortada como la recorta el navegador
    if (hay < .995) { const v = .30 + hay * 1.1, d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, `rgba(6,8,12,${entre(1.2 - hay * 4, 0, 1)})`); d.addColorStop(y(v - .28), `rgba(6,8,12,${entre(1.2 - hay * 4, 0, 1)})`); d.addColorStop(y(v), '#06080c'); d.addColorStop(1, '#06080c'); g.fillStyle = d; g.fillRect(0, 0, W, H); }
    if (LISTO.nombrada && hay > .8) { const q = (hay - .8) * 5, x = x0 + e * 16 * ELLA[0], yy = y0 + e * 9 * ELLA[1], s = `${Math.round(22 * k)}px "Faculty Glyphic",serif`; g.globalAlpha = Math.min(1, q); g.font = s; g.textAlign = 'center'; g.shadowColor = '#06080c'; g.shadowBlur = 10 * k; g.fillStyle = '#ffad5c'; for (let i = 0; i < 3; i++) g.fillText('Manuela Rey', x, yy - 20 * k); g.shadowBlur = 0; g.fillRect(x - .5 * k, yy - 12 * k, k, 10 * k); g.globalAlpha = 1; }
  });
  addEventListener('nombrada', () => $('#cuantas').textContent = 'Más de 160 metros. Una ya tiene nombre. Imagen hecha en Blender');
})();

/* ---- El agua que vuelve, al final ---- */
(() => { const c = $('.va .agua'), g = c.getContext('2d'), s = $('.va'); let n = 0; dibuja(s, (dt, t) => { const k = ajusta(c, 1), W = c.width, H = c.height, r = s.getBoundingClientRect(); n += (entre((innerHeight - r.top) / r.height, 0, 1) - n) * Math.min(1, dt * 1.6); if (QUIETO) { t = 2; n = 1; } g.clearRect(0, 0, W, H);
  [[.30, '60,96,116', 1], [.46, '44,74,92', 1.35], [.64, '30,54,70', 1.8]].forEach(([y, col, v], i) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, H * (1 - (1 - y) * n) + Math.sin(x * .006 * v + t * (.7 + i * .2) + i * 2) * 9 * k + Math.sin(x * .017 + t * 1.1 * v) * 4 * k); g.lineTo(W, H); const d = g.createLinearGradient(0, H * y, 0, H); d.addColorStop(0, `rgba(${col},.55)`); d.addColorStop(.12, `rgba(${col},.22)`); d.addColorStop(1, `rgba(${col},0)`); g.fillStyle = d; g.fill(); }); }); })();
