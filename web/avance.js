/* La página de avance. Todo sale de progreso.js, que escribe Herramientas/progreso.py. */
const limpia = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), pc = x => num(x) + '\u00a0%';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const cuando = s => { const [, , m, d, h] = s.match(/^(\d+)-(\d+)-(\d+) (.+)$/); return `${+d} ${MES[m - 1]}, ${h}`; };
const DICE = { hecho: 'hecho', marcha: 'en marcha', falta: 'falta' };
let hecho = 0, todos = false;

function pinta(d) {
  const g = d.fases[d.siguiente], v = '?v=' + encodeURIComponent(d.actualizado), id = i => document.getElementById(i);
  hecho = d.total; $$('[data-total]').forEach(b => b.textContent = pc(d.total)); id('tot').textContent = num(d.total);
  id('left').innerHTML = `Lo que asoma es lo que está hecho. El otro <b>${pc(100 - d.total)}</b> sigue debajo del agua. Contando el juego entero, hasta que se pueda comprar.<span>Actualizado: ${cuando(d.actualizado)}</span>`;
  id('now').innerHTML = d.marcha.map(x => `<li><h3>${limpia(x.que)}</h3><p>${limpia(x.detalle)}</p></li>`).join('') || '<li>Nada en marcha ahora mismo.</li>';
  id('you').innerHTML = d.tuyo.map(x => `<li>${limpia(x)}</li>`).join(''); $('.you').hidden = !d.tuyo.length;
  id('gate').textContent = `La puerta siguiente: ${g.nombre}`; id('gatep').textContent = `Se abre cuando esto se cumpla: ${g.puerta.charAt(0).toLowerCase() + g.puerta.slice(1)}.`; id('gaten').innerHTML = `${num(g.hecho)}<small>%</small>`;
  id('chk').innerHTML = g.puntos.map(p => `<li class="${p.estado}"><i aria-hidden="true"></i>${limpia(p.texto)}<span>${DICE[p.estado]}</span></li>`).join('');
  const foto = i => `<figure><button type="button" aria-label="Ampliar: ${limpia(i.titulo)}"><img src="${WEB}img/${limpia(i.archivo)}${v}" loading="lazy" alt="${limpia(i.alt)}"></button><figcaption><b>${limpia(i.titulo)}</b>${limpia(i.texto)}</figcaption></figure>`;
  id('cap').innerHTML = d.capturas.map(foto).join(''); id('met').innerHTML = d.metas.map(foto).join('');
  id('pz').innerHTML = d.piezas.map(p => { const n = Math.min(p.hechas, p.total); return `<div><h3>${limpia(p.nombre)}</h3><b>${num(n)}<small> de ${num(p.total)}</small></b><span class="rayas" aria-hidden="true" style="--n:${p.total}">${Array.from({ length: p.total }, (_, i) => `<i${i < n ? ' class="si"' : ''} style="--i:${i}"></i>`).join('')}</span><p>${limpia(p.nota)}</p></div>`; }).join('');
  id('franja').innerHTML = d.fases.map((f, i) => `<span style="flex:${f.peso}"><i style="width:${f.hecho}%"></i><b>${i}</b></span>`).join('');
  id('ph').innerHTML = d.fases.map((f, i) => { const l = (k, t) => { const x = f.puntos.filter(p => p.estado === k).map(p => limpia(p.texto)); return x.length ? `<div><dt>${t}</dt><dd>${x.join('. ')}</dd></div>` : ''; };
    return `<li><details${i === d.siguiente ? ' open' : ''}><summary><span>${i}</span><h3>${limpia(f.nombre)}</h3><p>${limpia(f.que)}</p><b class="${f.hecho ? '' : 'cero'}">${pc(f.hecho)}</b></summary><dl>${l('hecho', 'Hecho')}${l('marcha', 'En marcha')}${l('falta', 'Falta')}<div><dt>Puerta</dt><dd>${limpia(f.puerta)}</dd></div><div><dt>Peso</dt><dd>${pc(f.peso)} del total</dd></div></dl></details></li>`; }).join('');
  sonidos(d.sonidos); diario(d.avances); $('#m').hidden = false; ojos();
}

function diario(a) {
  const mas = $('#mas'); $('#log').innerHTML = (todos ? a : a.slice(0, 6)).map(x => `<li><time datetime="${limpia(x.cuando.replace(' ', 'T'))}">${cuando(x.cuando)}</time><div><h3>${limpia(x.titulo)}</h3><p>${limpia(x.texto)}</p></div>${x.total ? `<b>${pc(x.total)}</b>` : ''}</li>`).join('');
  mas.hidden = todos || a.length <= 6; mas.textContent = `Ver los ${a.length} avances`; mas.onclick = () => { const y = $('#log').children.length; todos = true; diario(a); const l = $('#log').children[y]; l.tabIndex = -1; l.focus({ preventScroll: true }); };
}

/* Los sonidos, con su onda dibujada: se pulsa para oír y se arrastra para saltar. */
let suena = null;
function sonidos(lista) {
  const caja = $('#oir'), firma = JSON.stringify(lista); if (caja.dataset.f === firma) return; caja.dataset.f = firma; if (suena) suena.pause();
  caja.innerHTML = lista.map(s => { const o = (window.ONDAS || {})[s.archivo] || { s: 0, o: Array(90).fill(.3) }; return `<li><button class="toca" type="button" aria-label="Oír: ${limpia(s.titulo)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></button><div><h3>${limpia(s.titulo)}</h3><p>${limpia(s.texto)}</p></div><input type="range" min="0" max="1000" value="0" aria-label="Por dónde va: ${limpia(s.titulo)}"><svg class="ondita" viewBox="0 0 ${o.o.length * 4} 60" preserveAspectRatio="none" aria-hidden="true">${[0, 1].map(k => `<g${k ? ' class="va"' : ''}>${o.o.map((x, i) => `<rect x="${i * 4}" y="${(30 - 28 * x).toFixed(1)}" width="2" height="${(56 * x + 1).toFixed(1)}"/>`).join('')}</g>`).join('')}</svg></li>`; }).join('');
  $$('li', caja).forEach((l, i) => {
    const a = new Audio(); a.preload = 'none'; a.src = WEB + 'sonido/' + lista[i].archivo; const b = $('button', l), r = $('input', l), dibujo = $('.toca path', l); let n = 0;
    const pon = () => { const v = a.duration ? a.currentTime / a.duration : 0; l.style.setProperty('--v', v); if (document.activeElement !== r || !a.paused) r.value = v * 1000; if (!a.paused) n = requestAnimationFrame(pon); };
    const cara = () => { dibujo.setAttribute('d', a.paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'); b.setAttribute('aria-label', (a.paused ? 'Oír: ' : 'Parar: ') + lista[i].titulo); };
    b.onclick = () => { if (!a.paused) { a.pause(); return; } if (suena && suena !== a) suena.pause(); suena = a; a.play().catch(() => {}); };
    a.onplay = () => { cara(); cancelAnimationFrame(n); pon(); }; a.onpause = cara; a.onended = () => { a.currentTime = 0; cara(); pon(); };
    r.oninput = () => { const ir = () => { a.currentTime = r.value / 1000 * a.duration; pon(); }; if (a.duration) ir(); else { a.addEventListener('loadedmetadata', ir, { once: true }); a.load(); } };
  });
}

/* Las rayas se encienden de una en una cuando se ven. */
const ojo = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { x.target.classList.add('ve'); ojo.unobserve(x.target); } }), { rootMargin: '0px 0px -12%' });
const ojos = () => $$('.rayas,.franja').forEach(r => ojo.observe(r));

/* El nivel del agua: lo que queda por hacer. */
(() => {
  const s = $('#nivel'), debajo = $('.debajo', s), svg = $('.linea-agua', s), trazos = $$('path', svg), regla = $('.regla', s); let y = 0;
  regla.innerHTML = Array.from({ length: 21 }, (_, i) => `<i style="top:${i * 5}%"${i % 2 ? '' : ' class="d"'}>${i % 2 ? '' : i * 5}</i>`).join('') + '<b></b>';
  dibuja(s, (dt, t) => { const W = s.clientWidth, H = s.clientHeight; y = QUIETO ? hecho : y + (hecho - y) * Math.min(1, dt * 1.4); if (QUIETO) t = 1; const P = [];
    for (let j = 0; j <= 30; j++) { const a = j / 30; P.push((a * (W + 8) - 4).toFixed(0) + ' ' + (y / 100 * H + Math.sin(a * 8 + t * 1.1) * 5 + Math.sin(a * 21 - t * 1.9) * 2.5 + Math.sin(a * 3 + t * .5) * 6).toFixed(1)); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); trazos.forEach(p => p.setAttribute('d', 'M' + P.join('L'))); debajo.style.clipPath = `polygon(${P.map(p => p.replace(' ', 'px ') + 'px').join(',')},${W + 4}px ${H}px,-4px ${H}px)`; regla.lastChild.style.top = y + '%'; });
})();

/* Ampliar una imagen. */
(() => { const v = $('#visor'), i = $('img', v), p = $('p', v); let de = null;
  document.addEventListener('click', e => { const b = e.target.closest('.carrete button'); if (!b) return; de = b; const m = $('img', b); i.src = m.src; i.alt = m.alt; p.textContent = $('figcaption', b.parentNode).innerText.replace('\n', '. '); v.showModal(); });
  v.addEventListener('click', e => { if (e.target !== i) v.close(); }); v.addEventListener('close', () => de && de.focus({ preventScroll: true })); })();

datos(pinta, () => $('#left').textContent = 'No encuentro los datos. Esta página tiene que estar en la carpeta del proyecto.');
