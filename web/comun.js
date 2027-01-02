/* Lo que comparten las dos páginas: los datos de avance, la barra, la regleta de la marea y el sonido. */
const WEB = 'web/', DATOS = 'progreso.js';
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = x => Number(x).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const entre = (x, a, b) => Math.min(b, Math.max(a, x));
const $ = (q, de = document) => de.querySelector(q), $$ = (q, de = document) => [...de.querySelectorAll(q)];

/* Los datos llegan como guion y no con fetch para que la página funcione con doble clic. Se releen cada 20 segundos. */
function datos(pinta, falla) {
  let antes = '';
  const lee = () => { const s = document.createElement('script'); s.src = DATOS + '?t=' + Date.now();
    s.onload = () => { s.remove(); const d = window.PROGRESO, x = JSON.stringify(d); if (d && x !== antes) { antes = x; pinta(d); } };
    s.onerror = () => { s.remove(); if (!antes && falla) falla(); }; document.head.append(s); };
  lee(); setInterval(() => document.hidden || lee(), 20000);
}

/* Un sonido: nada suena hasta que se pulsa el botón. */
const Sonido = { si: false, hechos: {},
  de(n) { return this.hechos[n] ||= Object.assign(new Audio(WEB + 'sonido/' + n + '.mp3'), { preload: 'auto' }); },
  toca(n, v = .6) { if (!this.si) return; const a = this.de(n); a.volume = v; a.currentTime = 0; a.play().catch(() => {}); },
  fondo(n, v) { if (!this.si) return; const a = this.de(n); a.loop = true; a.volume = entre(v, 0, 1); if (a.paused) a.play().catch(() => {}); },
  calla(n) { const a = this.hechos[n]; if (a) a.pause(); } };

{
  const barra = $('#barra'); let y0 = scrollY;
  const mueve = () => { const y = scrollY, h = document.documentElement.scrollHeight - innerHeight; document.documentElement.style.setProperty('--bajado', h > 0 ? entre(y / h, 0, 1).toFixed(4) : 0);
    barra.classList.toggle('llena', y > innerHeight * .5); if (Math.abs(y - y0) > 6) { barra.classList.toggle('fuera', y > y0 && y > innerHeight * .5); y0 = y; } };
  addEventListener('scroll', mueve, { passive: true }); addEventListener('resize', mueve); mueve();
  const b = $('#sonido'); if (b) b.onclick = () => { Sonido.si = !Sonido.si; b.setAttribute('aria-pressed', Sonido.si); if (Sonido.si) Sonido.fondo('mar', .28); else Object.values(Sonido.hechos).forEach(a => a.pause()); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) Object.values(Sonido.hechos).forEach(a => a.pause()); else Sonido.fondo('mar', .28); });
}

/* Solo se dibuja lo que se está viendo. f recibe los segundos desde el fotograma anterior. */
function dibuja(el, f) {
  let ve = false, t0 = 0, n = 0; const paso = t => { n = 0; if (!ve || document.hidden) { t0 = 0; return; } f(Math.min(.05, t0 ? (t - t0) / 1000 : .016), t / 1000); t0 = t; n = requestAnimationFrame(paso); };
  const sigue = () => { if (ve && !n) n = requestAnimationFrame(paso); };
  new IntersectionObserver(e => { ve = e[e.length - 1].isIntersecting; sigue(); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', sigue);
}
function ajusta(lienzo, tope = 1.5) { const k = Math.min(devicePixelRatio || 1, tope), w = Math.round(lienzo.clientWidth * k), h = Math.round(lienzo.clientHeight * k); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } return k; }
