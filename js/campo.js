// Ilustración de la portada: fincas dispersas que se juntan.
(() => {
  const lienzo = document.getElementById('campo');
  const boton = document.getElementById('mover');
  const x = lienzo.getContext('2d');
  const TINTA = '#12302A';
  const VERDES = ['#6DB544', '#58A33C', '#86C552', '#4B9438', '#9CCB5A', '#B7C95E'];
  const FILAS = [0, .06, .13, .21, .3, .4, .52, .66, .82, 1.02];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let w, h, esc, suelo, fondo, piezas = [], juntas = 1, cuadro = 0;

  const azar = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const mezcla = (a, b, k) => a + (b - a) * k;
  const suave = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

  // u: distancia al centro en píxeles; v: 0 en el horizonte, 1 abajo.
  function punto(u, v) {
    const px = w / 2 + u * (.6 + .55 * v), r = px / w * 2 - 1;
    const cima = h * suelo + 46 * r * r;
    return [px, cima + (h - cima) * Math.pow(v, 1.12)];
  }
  function camino([u0, v0, u1, v1]) {
    const p = new Path2D();
    for (let i = 0; i <= 4; i++) p.lineTo(...punto(mezcla(u0, u1, i / 4), v0));
    for (let i = 4; i >= 0; i--) p.lineTo(...punto(mezcla(u0, u1, i / 4), v1));
    p.closePath();
    return p;
  }
  function surcos(c, [u0, v0, u1, v1], color, n) {
    c.strokeStyle = color;
    c.lineWidth = 2 * esc;
    c.beginPath();
    for (let i = 1; i < n; i++) {
      const u = mezcla(u0, u1, i / n);
      c.moveTo(...punto(u, mezcla(v0, v1, .06)));
      c.lineTo(...punto(u, mezcla(v0, v1, .94)));
    }
    c.stroke();
  }

  function preparar(casa, arbol) {
    const caja = lienzo.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (caja.width < 200) return false; // Aún sin maquetar: lo reintenta el observador.
    w = caja.width; h = caja.height; esc = w < 700 ? .62 : 1; 
    // El horizonte queda siempre por debajo del formulario.
    const t = document.querySelector('.titular');
    const finTexto = t.getBoundingClientRect().bottom - parseFloat(getComputedStyle(t).paddingBottom) - caja.top;
    suelo = Math.max(.52, (finTexto + 62) / h);
    lienzo.width = w * d; lienzo.height = h * d;
    fondo = document.createElement('canvas');
    fondo.width = w * d; fondo.height = h * d;
    const c = fondo.getContext('2d');
    c.scale(d, d); x.setTransform(d, 0, 0, d, 0, 0);

    const cielo = c.createLinearGradient(0, 0, 0, h * .6);
    cielo.addColorStop(0, '#6FB4D3'); cielo.addColorStop(.6, '#A9D8E2'); cielo.addColorStop(1, '#FFE9B8');
    c.fillStyle = cielo; c.fillRect(0, 0, w, h);
    for (const [y, a, color, f] of [[suelo - .03, 26, '#6FA79A', 1.2], [suelo, 20, '#3F8468', 2.7]]) {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, h);
      for (let i = 0; i <= w + 10; i += 10) c.lineTo(i, h * y + a * Math.sin(i / 210 + f) + a * .5 * Math.sin(i / 90 + f * 2));
      c.lineTo(w, h); c.fill();
    }

    const r = azar(77), celdas = [], lim = w * .95;
    for (let b = 0; b < FILAS.length - 1; b++)
      for (let u = -lim; u < lim;) {
        const an = (34 + r() * 52) * esc;
        celdas.push({ r: [u, FILAS[b], u + an, FILAS[b + 1]], b, col: VERDES[r() * 6 | 0], s: r() < .45 });
        u += an;
      }
    c.lineJoin = 'round';
    for (const f of celdas) {
      c.fillStyle = f.col; c.fill(camino(f.r));
      if (f.s) surcos(c, f.r, '#1d5a2a55', 4);
    }
    for (const [color, g] of [[TINTA, 7], ['#CFE3A2', 2.6]])
      for (const f of celdas) { c.strokeStyle = color; c.lineWidth = (g * (.5 + f.r[3] * .6)) * (esc + .1); c.stroke(camino(f.r)); }
    const ra = azar(21);
    for (let i = 0; i < Math.max(8, w / 75); i++) {
      const v = ra() * .2, [px, py] = punto((ra() - .5) * w * 1.5, v), t = (30 + v * 110) * (esc + .15);
      c.drawImage(arbol, px - t / 2, py - t * 1.1, t, t * 1.15);
    }
    for (const [u, v, t] of [[.5, .05, 78], [.63, .1, 96], [.4, .12, 108]]) {
      const [px, py] = punto(u * w, v), k = t * (esc + .1);
      c.drawImage(casa, px - k / 2, py - k * .8, k, k * .82);
    }

    // Finca dispersa de origen y hueco de destino de cada pieza.
    const cols = w < 900 ? 5 : 7, filas = 3, an = 62 * esc;
    const u0 = w < 900 ? -cols * an / 2 + 78 * esc : -cols * an / 2;
    const cerca = celdas.filter(f => { const m = punto((f.r[0] + f.r[2]) / 2, f.r[3]); return m[0] > 30 && m[0] < w - 30 && f.b > 1 && f.b < 8; });
    const elegidas = [];
    for (let i = 0; i < 4000 && elegidas.length < cols * filas; i++) {
      const f = cerca[r() * cerca.length | 0];
      if (!elegidas.some(q => Math.abs(q.b - f.b) < (w < 900 ? 1 : 2) && q.r[0] < f.r[2] + 6 && q.r[2] > f.r[0] - 6)) elegidas.push(f);
    }
    piezas = elegidas.map((f, i) => {
      const a = i % cols, b = i / cols | 0;
      return { de: f.r, a: [u0 + a * an, .3 + b * .15, u0 + (a + 1) * an, .45 + b * .15], color: i === (cols * filas - 1) / 2 ? '#FF8A3C' : '#FFD21F' };
    });
    return true;
  }

  function pintar(k) {
    if (!fondo) return;
    x.drawImage(fondo, 0, 0, w, h);
    x.lineJoin = 'round';
    piezas.forEach((p, i) => {
      const t = suave(Math.min(1, Math.max(0, k * 1.7 - i / piezas.length * .7)));
      const q = p.de.map((n, j) => mezcla(n, p.a[j], t)), alto = Math.sin(t * Math.PI) * 60 * esc;
      const c = camino(q);
      if (alto > 1) { x.fillStyle = '#12302a55'; x.fill(c); }
      x.save(); x.translate(0, -alto);
      x.fillStyle = p.color; x.fill(c);
      surcos(x, q, p.color === '#FFD21F' ? '#D79E00' : '#CF5F16', 3);
      x.strokeStyle = TINTA; x.lineWidth = 5 * (esc + .1); x.stroke(c);
      x.restore();
    });
  }
  function animar(destino) {
    cancelAnimationFrame(cuadro);
    if (quieto.matches) { juntas = destino; pintar(juntas); return; }
    const inicio = performance.now(), desde = juntas;
    const paso = ahora => {
      const k = Math.min(1, Math.max(0, (ahora - inicio) / 2200));
      juntas = mezcla(desde, destino, k); pintar(juntas);
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
  }
  const imagen = src => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = src; });

  Promise.all([imagen('img/casa.webp'), imagen('img/arbol.webp')]).then(([casa, arbol]) => {
    let meta = 1;
    juntas = quieto.matches ? 1 : 0;
    if (preparar(casa, arbol)) pintar(juntas);
    if (!quieto.matches) setTimeout(() => { if (meta) animar(1); }, 900);
    boton.hidden = false;
    boton.onclick = () => { meta = 1 - meta; boton.textContent = meta ? 'Separar las fincas' : 'Juntar las fincas'; animar(meta); };
    new ResizeObserver(() => {
      const c = lienzo.getBoundingClientRect();
      if (Math.abs(c.width - w) > 1 || Math.abs(c.height - h) > 1) { if (preparar(casa, arbol)) pintar(juntas); }
    }).observe(lienzo);
  });
})();
