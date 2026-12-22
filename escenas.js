"use strict";
// Escenas que aparecen al deslizar: campo, playa de Montevideo y fondo del mar.
// W y H son la mitad del ancho y del alto visibles; (0,0) es el centro y la y crece hacia arriba.

const P2 = (x, y) => [x, y, 0];
const tri = (a, b, c, col) => { lote.v(P2(...a), col); lote.v(P2(...b), col); lote.v(P2(...c), col); };
const ovalo = (x, y, rx, ry, col, ang = 0, n = 18) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  const p = i => { const a = i / n * TAU, dx = Math.cos(a) * rx, dy = Math.sin(a) * ry; return [x + dx * c - dy * s, y + dx * s + dy * c]; };
  for (let i = 0; i < n; i++) tri([x, y], p(i), p(i + 1), col);
};
const caja = (x, y, w, h, col) => { tri([x, y], [x + w, y], [x, y + h], col); tri([x + w, y], [x + w, y + h], [x, y + h], col); };
const linea = (pts, ancho, col, punta = 1) => lote.cinta(pts.map(p => P2(...p)), u => ancho * (1 - (1 - punta) * u), () => col);
const mult = (c, k) => c.map(v => v * k);
// Relleno desde un perfil de alturas hasta abajo
const ladera = (W, abajo, alto, col, pasos = 60) => {
  for (let i = 0; i < pasos; i++) {
    const a = -W + 2 * W * i / pasos, b = -W + 2 * W * (i + 1) / pasos;
    tri([a, abajo], [b, abajo], [a, alto(a)], col); tri([b, abajo], [b, alto(b)], [a, alto(a)], col);
  }
};
const lista = (n, f) => Array.from({ length: n }, f);

function cangrejo(x, y, r, f, t) {
  const col = [0.95, 0.30, 0.17];
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const paso = Math.sin(t * 7 + j * 1.8 + s) * r * 0.18;
      linea([[x + s * r * 0.6, y - j * r * 0.12], [x + s * (r * 1.35 + j * r * 0.1), y + r * 0.2 - j * r * 0.28 + paso], [x + s * (r * 1.6 + j * r * 0.1), y - r * 0.55 - j * r * 0.22 + paso]], r * 0.17, mult(col, 0.75), 0.4);
    }
    const cy = y + r * 0.95 + Math.sin(t * 2 + f + s) * r * 0.18, cx = x + s * r * 1.45, abre = 0.25 + 0.2 * Math.sin(t * 3 + f);
    linea([[x + s * r * 0.7, y + r * 0.2], [x + s * r * 1.35, y + r * 0.4], [cx, cy]], r * 0.26, col);
    for (const m of [-1, 1]) ovalo(cx + m * r * 0.22, cy + r * 0.28, r * 0.19, r * 0.45, col, -m * abre);
    linea([[x + s * r * 0.25, y + r * 0.4], [x + s * r * 0.3, y + r * 0.9]], r * 0.1, col);
    ovalo(x + s * r * 0.3, y + r * 0.95, r * 0.15, r * 0.15, [0.03, 0.02, 0.04], 0, 8);
  }
  ovalo(x, y, r, r * 0.66, col);
  ovalo(x, y + r * 0.2, r * 0.6, r * 0.26, [1, 0.50, 0.28]);
}
const conchas = lista(AJUSTES.playa.conchas, () => ({ x: azar(-1, 1), y: azar(0, 1), r: azar(8, 17), a: azar(-0.8, 0.8), c: Math.floor(azar(0, 2.99)) }));
const cangrejosPlaya = lista(AJUSTES.playa.cangrejos, () => ({ x: azar(-0.85, 0.85), y: azar(0.08, 0.75), r: azar(13, 25), f: azar(0, TAU), hx: 0 }));

/* ───────── Campo ───────── */
const briznas = lista(AJUSTES.campo.hierba, () => ({ x: azar(-1, 1), d: azar(0, 1), h: azar(0.6, 1.4), f: azar(0, TAU) })).sort((a, b) => a.d - b.d);
const silvestres = lista(AJUSTES.campo.flores, () => ({ x: azar(-1, 1), d: Math.sqrt(azar(0, 1)), f: azar(0, TAU), t: azar(0, 1), c: Math.floor(azar(0, 4.99)) })).sort((a, b) => a.d - b.d);
const mariposas = lista(AJUSTES.campo.mariposas, () => ({ x: azar(-0.85, 0.85), y: azar(-0.35, 0.3), f: azar(0, TAU), v: azar(0.3, 0.8), c: Math.floor(azar(0, 2.99)) }));
const COLORES_FLOR = ["#f2f2fa", "#ffd238", "#ff6f9c", "#c080f0", "#ff8a50"].map(hex);

function campo(t, viento, W, H) {
  const horizonte = 0.02 * H;
  // montes lejanos
  ladera(W, -H, x => horizonte + 0.09 * H + 0.05 * H * Math.sin(x / 130 + 1) + 0.025 * H * Math.sin(x / 47), [0.20, 0.14, 0.28]);
  ladera(W, -H, x => horizonte + 0.03 * H + 0.04 * H * Math.sin(x / 90 + 4), [0.11, 0.17, 0.19]);
  lote.dibujar(1, 0.25);
  ladera(W, -H, x => horizonte - 0.04 * H + 0.025 * H * Math.sin(x / 170), [0.05, 0.13, 0.07]);
  lote.dibujar(1, 0.5);

  const soplo = x => Math.sin(t * 1.6 + x / 95) * 0.6 + Math.sin(t * 0.9 + x / 230) * 0.4 + viento * 1.6;
  const suelo = d => horizonte - 0.06 * H - d * (0.92 * H);
  for (const b of briznas) {
    const x = b.x * W, y = suelo(b.d), alto = (14 + 90 * b.d * b.d) * b.h, m = soplo(x + b.f * 9) * alto * 0.22;
    linea([[x, y], [x + m * 0.3, y + alto * 0.55], [x + m, y + alto]], 1.5 + 6 * b.d, [0.10 + 0.10 * b.d, 0.24 + 0.22 * b.d, 0.10 + 0.04 * b.h], 0.05);
  }
  lote.dibujar(1, 0.5);
  for (const pasada of [0, 1]) {
    for (const f of silvestres) {
      if ((f.c === 1 || f.c === 3 ? 1 : 0) !== pasada) continue;
      const x = f.x * W, y = suelo(f.d), r = 3 + 13 * f.d * f.d + 3 * f.t, m = soplo(x) * r * 0.9;
      const tx = x + m, ty = y + r * 4;
      linea([[x, y], [x + m * 0.35, y + r * 2.2], [tx, ty]], 1 + r * 0.14, [0.16, 0.34, 0.14]);
      const col = mult(COLORES_FLOR[f.c], 0.45 + 0.4 * f.d);
      for (let k = 0; k < 5; k++) {
        const a = f.f + k * TAU / 5 + 0.15 * Math.sin(t + f.f);
        ovalo(tx + Math.cos(a) * r * 0.65, ty + Math.sin(a) * r * 0.48, r * 0.68, r * 0.34, col, a, 8);
      }
      ovalo(tx, ty, r * 0.32, r * 0.28, [0.95, 0.62, 0.12], 0, 8);
    }
    lote.dibujar(1, pasada ? 0.75 : 1.0);
  }
  for (const m of mariposas) {
    const x = m.x * W + Math.sin(t * m.v + m.f) * 90 + viento * 50, y = m.y * H + Math.sin(t * m.v * 2.3 + m.f) * 40;
    const ala = 0.2 + 0.8 * Math.abs(Math.sin(t * 9 + m.f)), col = [[1, 0.7, 0.2], [0.5, 0.75, 1], [1, 0.55, 0.75]][m.c];
    for (const s of [-1, 1]) {
      ovalo(x + s * 9 * ala, y + 5, 11 * ala, 8, col, s * 0.5);
      ovalo(x + s * 6 * ala, y - 6, 7 * ala, 6, mult(col, 0.75), -s * 0.5);
    }
    linea([[x, y - 9], [x, y + 9]], 3, [0.25, 0.15, 0.1]);
  }
  lote.dibujar(1, 0.75);
}

/* ───────── Playa de Montevideo (Río de la Plata) ───────── */
const edificios = lista(34, (_, i) => ({ i, a: azar(0.3, 1), w: azar(0.6, 1), c: azar(0.7, 1.2), v: lista(24, () => azar()) }));
const granos = lista(500, () => ({ x: azar(-1, 1), y: azar(0, 1), r: azar(1, 3), c: azar(0.7, 1.2) }));
const gaviotas = lista(AJUSTES.playa.gaviotas, () => ({ x: azar(-1, 1), y: azar(0.25, 0.62), v: azar(18, 40), f: azar(0, TAU), t: azar(8, 16) }));

function playa(t, viento, W, H, toque) {
  const hor = 0.06 * H, orilla = -0.30 * H;
  // Cerro de Montevideo con su fortaleza y faro
  const cx = -0.62 * W, cerro = x => hor + 0.12 * H * Math.exp(-(((x - cx) / (0.28 * W)) ** 2));
  ladera(W, hor - 4, x => (x < 0 ? cerro(x) : hor - 4), [0.10, 0.07, 0.17]);
  const cima = cerro(cx);
  caja(cx - 30, cima - 6, 60, 18, [0.24, 0.17, 0.28]);
  caja(cx - 7, cima + 12, 14, 30, [0.55, 0.48, 0.55]);
  caja(cx - 10, cima + 42, 20, 5, [0.3, 0.2, 0.3]);
  lote.dibujar(1, 0.5);
  // rambla: edificios de la costa
  const ini = 0.05 * W, ancho = (W - ini) / edificios.length;
  for (const e of edificios) {
    const x = ini + e.i * ancho, crece = 0.35 + 0.65 * e.i / edificios.length;
    const h = (20 + 0.17 * H * e.a) * crece, w = ancho * (0.6 + 0.5 * e.w), y = hor - 2;
    caja(x, y, w, h, mult([0.17, 0.12, 0.25], e.c));
    lote.dibujar(1, 1.0);
    for (let k = 0; k < 24; k++) {
      const col = k % 3, fila = Math.floor(k / 3), yy = y + 8 + fila * 13;
      if (yy < y + h - 6 && e.v[k] > 0.55) caja(x + 3 + col * (w - 6) / 3, yy, Math.max(2, w / 6), 5, mult([0.95, 0.72, 0.35], 0.7 + 0.2 * Math.sin(t * 0.7 + k + e.i)));
    }
    lote.dibujar(1, 1.0);
  }
  // velero
  const vx = ((t * 9 + W) % (2.4 * W)) - 1.2 * W, vy = hor - 0.09 * H + 3 * Math.sin(t * 2);
  tri([vx - 34, vy], [vx + 34, vy], [vx + 18, vy - 12], [0.75, 0.7, 0.75]);
  tri([vx - 2, vy + 4], [vx - 2, vy + 66], [vx + 30, vy + 6], [0.95, 0.9, 0.92]);
  tri([vx - 6, vy + 6], [vx - 6, vy + 48], [vx - 28, vy + 6], [0.85, 0.55, 0.55]);
  lote.dibujar(1, 0.75);
  // arena y espuma
  const borde = x => orilla + 14 * Math.sin(x / 120 + t * 0.8) + 26 * Math.sin(t * 0.55) + viento * 8 * Math.sin(x / 60 + t * 3) + x * 0.05;
  ladera(W, -H, borde, [0.34, 0.23, 0.17]);
  for (const g of granos) ovalo(g.x * W, orilla - 40 - g.y * (H + orilla - 40), g.r, g.r * 0.7, mult([0.55, 0.40, 0.27], g.c), 0, 6);
  lote.dibujar(1, 0.75);
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= 50; i++) { const x = -W + 2 * W * i / 50; pts.push([x, borde(x) + k * (22 + 8 * Math.sin(t * 1.1 + k)) + 5 * Math.sin(x / 33 + t * 2 + k)]); }
    linea(pts, 6 - k * 1.6, mult([0.85, 0.82, 0.88], 0.85 - k * 0.22));
  }
  lote.dibujar(1, 0.25);
  // caracolas y cangrejos que huyen del dedo
  const enArena = y => orilla - 55 - y * (H + orilla - 90);
  for (const c of conchas) {
    const x = c.x * W, y = enArena(c.y), col = [[0.95, 0.72, 0.70], [0.92, 0.86, 0.72], [0.80, 0.62, 0.90]][c.c];
    for (let k = 0; k < 7; k++) {
      const a = c.a + 0.5 + k * 0.36;
      linea([[x, y], [x + Math.cos(a) * c.r * 1.3, y + Math.sin(a) * c.r]], c.r * 0.36, mult(col, k % 2 ? 0.95 : 0.7), 1);
    }
  }
  lote.dibujar(1, 0.5);
  for (const c of cangrejosPlaya) {
    let x = c.x * W + Math.sin(t * 0.6 + c.f) * 60 + c.hx;
    const y = enArena(c.y);
    if (toque && toque.edad < 1 && Math.hypot(x - toque.x, y - toque.y) < 170) c.hx += Math.sign(x - toque.x || 1) * 6;
    c.hx *= 0.985;
    cangrejo(x, y, c.r, c.f, t);
  }
  lote.dibujar(1, 0.75);
  // palmera y sombrilla
  const px = -0.72 * W, py = -0.72 * H, mec = 8 * Math.sin(t * 1.2) + viento * 30;
  linea([[px, py], [px + 18, py + 0.2 * H], [px + 12 + mec * 0.4, py + 0.42 * H]], 20, [0.32, 0.19, 0.12], 0.55);
  const copa = [px + 12 + mec * 0.4, py + 0.42 * H];
  lote.dibujar(1, 0.5);
  for (let k = 0; k < 7; k++) {
    const a = -0.35 + k * 0.62, l = 0.19 * H, c = Math.cos(a), s = Math.sin(a);
    const hoja = lista(11, (_, i) => { const u = i / 10; return P2(copa[0] + c * l * u + mec * u, copa[1] + s * l * u * 0.8 - l * 0.55 * u * u); });
    lote.cinta(hoja, u => 3 + 34 * Math.sin(Math.PI * u) * (0.75 + 0.25 * Math.abs(Math.sin(u * 26))), () => [0.09, 0.30 + 0.02 * k, 0.17]);
  }
  lote.dibujar(1, 0.5);
  const sx = 0.5 * W, sy = -0.66 * H;
  linea([[sx, sy - 70], [sx + 10, sy + 50]], 6, [0.7, 0.65, 0.6]);
  for (let k = 0; k < 8; k++) {
    const a = Math.PI * k / 8, b = Math.PI * (k + 1) / 8;
    tri([sx + 10, sy + 80], [sx + 10 + Math.cos(a) * 95, sy + 45 + Math.sin(a) * 8], [sx + 10 + Math.cos(b) * 95, sy + 45 + Math.sin(b) * 8], k % 2 ? [0.9, 0.9, 0.95] : [0.25, 0.55, 0.85]);
  }
  lote.dibujar(1, 1.0);
  for (const g of gaviotas) {
    const x = ((g.x * W + t * g.v + 3 * W) % (2 * W)) - W, y = g.y * H + 12 * Math.sin(t + g.f), a = g.t * 0.6 * Math.sin(t * 5 + g.f);
    linea([[x - g.t * 1.5, y + a], [x - g.t * 0.6, y + g.t * 0.5 + a * 0.4], [x, y], [x + g.t * 0.6, y + g.t * 0.5 + a * 0.4], [x + g.t * 1.5, y + a]], 3, [0.92, 0.88, 0.92]);
  }
  lote.dibujar(1, 0.25);
}

/* ───────── Fondo del mar ───────── */
const peces = lista(AJUSTES.mar.peces, () => ({ x: azar(0, 1), y: azar(-0.45, 0.62), v: azar(30, 85) * (azar() < 0.5 ? -1 : 1), t: azar(9, 24), f: azar(0, TAU), c: Math.floor(azar(0, 4.99)), hx: 0, hy: 0 }));
const algas = lista(AJUSTES.mar.algas, () => ({ x: azar(-1, 1), h: azar(0.1, 0.34), f: azar(0, TAU), c: azar(0, 1) }));
const burbujas = lista(AJUSTES.mar.burbujas, () => ({ x: azar(-1, 1), y: azar(0, 1), r: azar(2, 7), v: azar(30, 80), f: azar(0, TAU) }));
const COLORES_PEZ = ["#ff8a3c", "#ffd23c", "#4cc8ff", "#ff5c8a", "#9affc8"].map(hex);

function mar(t, viento, W, H, toque) {
  const fondo = x => -0.68 * H + 0.035 * H * Math.sin(x / 110 + 2) + 0.02 * H * Math.sin(x / 43);
  ladera(W, -H, x => fondo(x) + 0.07 * H + 0.03 * H * Math.sin(x / 70), [0.06, 0.13, 0.22]);
  lote.dibujar(1, 0.25);
  for (const a of algas) {
    const x = a.x * W, pts = lista(16, (_, i) => { const u = i / 15; return [x + Math.sin(t * 1.3 + a.f + u * 4) * 22 * u + viento * 50 * u * u, fondo(x) - 20 + u * a.h * H]; });
    linea(pts, 13, [0.05 + 0.1 * a.c, 0.34 + 0.18 * a.c, 0.22], 0.1);
  }
  ladera(W, -H, fondo, [0.27, 0.20, 0.19]);
  lote.dibujar(1, 0.5);
  // peces; huyen de donde tocas
  for (const p of peces) {
    const dir = Math.sign(p.v), ancho = 2 * W + 120;
    let x = (((p.x * ancho + t * p.v) % ancho) + ancho) % ancho - W - 60, y = p.y * H + 14 * Math.sin(t * 1.2 + p.f);
    if (toque && toque.edad < 1.5) {
      const dx = x + p.hx - toque.x, dy = y + p.hy - toque.y, d = Math.hypot(dx, dy) || 1;
      if (d < 180) { p.hx += dx / d * 7; p.hy += dy / d * 7; }
    }
    p.hx *= 0.97; p.hy *= 0.97; x += p.hx; y += p.hy;
    const L = p.t, cola = Math.sin(t * 9 + p.f) * L * 0.35, col = mult(COLORES_PEZ[p.c], 0.8);
    tri([x - dir * L * 0.8, y], [x - dir * L * 1.9, y + L * 0.65 + cola], [x - dir * L * 1.9, y - L * 0.65 + cola], mult(col, 0.7));
    ovalo(x, y, L * 1.15, L * 0.6, col);
    tri([x - L * 0.3, y + L * 0.5], [x - dir * L * 0.6, y + L], [x + L * 0.4, y + L * 0.45], mult(col, 0.65));
    linea([[x, y - L * 0.45], [x, y + L * 0.45]], L * 0.22, [0.9, 0.92, 0.95]);
    ovalo(x + dir * L * 0.65, y + L * 0.12, L * 0.17, L * 0.17, [0.02, 0.02, 0.05], 0, 8);
  }
  lote.dibujar(1, 1.0);
  // pulpo (molusco)
  const ox = -0.55 * W, oy = fondo(ox) + 80 + 8 * Math.sin(t);
  for (let k = 0; k < 8; k++) {
    const s = k - 3.5;
    const pts = lista(18, (_, i) => { const u = i / 17; return [ox + s * 9 + s * 30 * u + Math.sin(t * 2 + k + u * 6) * 18 * u, oy - 15 - 95 * Math.sin(u * 2.2) + 20 * Math.sin(t * 1.5 + k) * u * u]; });
    linea(pts, 17, [0.62, 0.20, 0.52], 0.15);
  }
  ovalo(ox, oy + 22, 45, 55, [0.75, 0.28, 0.60]);
  for (const s of [-1, 1]) { ovalo(ox + s * 16, oy + 8, 9, 10, [0.95, 0.95, 1]); ovalo(ox + s * 16, oy + 7, 4, 6, [0.03, 0.02, 0.05]); }
  lote.dibujar(1, 0.75);
  // cangrejos
  [[-0.1, 1, 0], [0.55, 0.75, 2.4], [0.12, 0.55, 4.1]].forEach(([bx, k, f], n) => {
    const x = bx * W + Math.sin(t * 0.5 + f) * 70;
    cangrejo(x, fondo(x) - 25 - 45 * n, 34 * k, f, t);
  });
  // caracol, almeja con perla y estrellas de mar
  const sx = ((t * 4 + W) % (2 * W)) - W, sy = fondo(sx) - 0.13 * H;
  ovalo(sx + 14, sy - 14, 38, 11, [0.55, 0.65, 0.45]);
  linea([[sx + 40, sy - 8], [sx + 52, sy + 18]], 4, [0.65, 0.72, 0.5]);
  const espiral = lista(70, (_, i) => { const a = i * 0.24, r = 30 * (1 - i / 75); return [sx + Math.cos(a) * r, sy + 8 + Math.sin(a) * r]; });
  ovalo(sx, sy + 8, 31, 31, [0.62, 0.36, 0.18]);
  linea(espiral, 6, [1, 0.75, 0.45], 0.3);
  const ax = 0.6 * W, ay = fondo(ax) - 0.17 * H, ab = 14 + 14 * Math.max(0, Math.sin(t * 0.9));
  for (let k = 0; k < 9; k++) ovalo(ax + Math.cos(Math.PI * (k + 0.5) / 9) * 24, ay + ab + Math.sin(Math.PI * (k + 0.5) / 9) * 20, 8, 25, k % 2 ? [0.80, 0.55, 0.72] : [0.66, 0.42, 0.62], (k - 4) * -0.3);
  for (let k = 0; k < 9; k++) ovalo(ax + (k - 4) * 9, ay - 8, 8, 17, k % 2 ? [0.72, 0.48, 0.66] : [0.56, 0.36, 0.55]);
  ovalo(ax, ay + 7, 12, 12, [0.97, 0.94, 1]);
  for (const [ex, ey, r, c] of [[-0.75, 0.16, 30, [1, 0.55, 0.15]], [0.3, 0.22, 24, [0.95, 0.3, 0.45]]]) {
    const x = ex * W, y = fondo(x) - ey * H;
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + 1.57 + 0.05 * Math.sin(t + k); tri([x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 1.5) * r * 0.32, y + Math.sin(a + 1.5) * r * 0.32], [x + Math.cos(a - 1.5) * r * 0.32, y + Math.sin(a - 1.5) * r * 0.32], c); }
    ovalo(x, y, r * 0.33, r * 0.33, c);
  }
  lote.dibujar(1, 0.75);
  // burbujas
  for (const b of burbujas) {
    const y = ((b.y * 2 * H + t * b.v) % (2 * H)) - H, x = b.x * W + Math.sin(t * 2 + b.f) * 8;
    linea(lista(13, (_, i) => [x + Math.cos(i / 12 * TAU) * b.r, y + Math.sin(i / 12 * TAU) * b.r]), 1.6, [0.5, 0.75, 0.9]);
  }
  lote.dibujar(1, 0.25);
}
