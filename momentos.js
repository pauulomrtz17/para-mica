"use strict";
// Fushimi Inari, la cámara analógica, la Navidad y la página final.

const rombo = (x, y, r, col) => { tri([x - r, y], [x, y + r], [x + r, y], col); tri([x - r, y], [x, y - r], [x + r, y], col); };
// true una sola vez por cada toque nuevo
const nuevoToque = (estado, toque) => {
  if (!toque || toque.edad > 0.5 || estado.visto === toque.n) return false;
  estado.visto = toque.n;
  return true;
};

/* ───────── Kioto: Fushimi Inari ───────── */
const petalosSakura = lista(90, () => ({ x: azar(-1, 1), y: azar(0, 1), v: azar(25, 70), f: azar(0, TAU), r: azar(4, 9) }));
const bosque = lista(46, () => ({ x: azar(-1, 1), h: azar(0.25, 0.8), w: azar(30, 80), c: azar(0.6, 1.3) }));
const paseo = { visto: 0, avance: 0, impulso: 0, antes: 0 };

function kioto(t, viento, W, H, toque) {
  const fugaY = 0.04 * H;
  for (const a of bosque) {
    const x = a.x * W, base = fugaY - 0.2 * H + Math.abs(a.x) * 0.05 * H, alto = a.h * H * 0.7, m = viento * 8 + 3 * Math.sin(t + a.x * 9);
    for (let k = 0; k < 3; k++) {
      const y = base + alto * k * 0.24;
      tri([x - a.w * (1 - k * 0.22), y], [x + a.w * (1 - k * 0.22), y], [x + m, y + alto * 0.5], mult([0.05, 0.13, 0.11], a.c));
    }
  }
  lote.dibujar(1, 0.5);
  // suelo y camino de piedra
  caja(-W, -H, 2 * W, H + fugaY, [0.07, 0.07, 0.09]);
  tri([-0.85 * W, -H], [0.85 * W, -H], [0, fugaY], [0.24, 0.21, 0.24]);
  lote.dibujar(1, 0.25);
  // un toque = avanzar más rápido por el camino
  if (nuevoToque(paseo, toque)) paseo.impulso = 2.2;
  const dt = limitar(t - paseo.antes, 0, 0.05);
  paseo.antes = t;
  paseo.impulso *= Math.exp(-dt * 1.2);
  paseo.avance += dt * (0.35 + paseo.impulso);

  const N = 14, medio = Math.min(W * 0.9, 0.55 * H);
  for (let i = N - 1; i >= 0; i--) {
    const z = i + 1 - (paseo.avance % 1);
    const e = 1.35 / (0.6 + z * 0.55), luz = limitar(1.15 - z / N, 0.25, 1);
    const w = medio * e, y0 = fugaY - 0.58 * H * e, y1 = fugaY + 0.42 * H * e, g = 0.11 * w;
    const rojo = mult([0.93, 0.24, 0.09], luz), sombra = mult([0.55, 0.10, 0.05], luz), negro = mult([0.10, 0.07, 0.09], luz);
    for (const s of [-1, 1]) {
      caja(s * w - g / 2, y0, g, y1 - y0, rojo);
      caja(s * w - g / 2 + (s < 0 ? g * 0.65 : 0), y0, g * 0.35, y1 - y0, sombra);
      caja(s * w - g * 0.68, y0, g * 1.36, g * 1.1, negro);
    }
    caja(-w * 1.14, y1 - g * 1.9, w * 2.28, g * 0.7, sombra);
    caja(-w * 1.2, y1, w * 2.4, g * 0.85, rojo);
    tri([-w * 1.34, y1 + g * 1.5], [-w * 1.2, y1 + g * 0.85], [w * 1.2, y1 + g * 0.85], negro);
    tri([-w * 1.34, y1 + g * 1.5], [w * 1.2, y1 + g * 0.85], [w * 1.34, y1 + g * 1.5], negro);
    caja(-g * 0.4, y1 - g * 1.2, g * 0.8, g * 1.2, negro);
    lote.dibujar(1, 1.0);
    // farolillos cada dos puertas
    if ((i + Math.floor(paseo.avance)) % 2 === 0) {
      for (const s of [-1, 1]) {
        const x = s * w * 0.72 + Math.sin(t * 1.7 + i) * 6 * e + viento * 14 * e, y = y1 - g * 3.4, r = g * 0.85;
        linea([[s * w * 0.72, y1 - g * 1.9], [x, y + r]], Math.max(1, g * 0.08), negro);
        ovalo(x, y, r * 0.75, r, mult([1, 0.62, 0.22], 0.55 + 0.45 * luz));
        caja(x - r * 0.45, y + r * 0.85, r * 0.9, r * 0.22, negro);
        caja(x - r * 0.45, y - r * 1.07, r * 0.9, r * 0.22, negro);
      }
      lote.dibujar(1, 0.75);
    }
  }
  for (const p of petalosSakura) {
    const y = H - ((p.y * 2 * H + t * p.v) % (2 * H));
    const x = ((p.x * W + Math.sin(t + p.f) * 30 + viento * 70 + 3 * W) % (2 * W)) - W;
    ovalo(x, y, p.r, p.r * (0.3 + 0.3 * Math.abs(Math.sin(t * 2 + p.f))), [0.98, 0.66, 0.78], p.f + t, 8);
  }
  lote.dibujar(1, 0.25);
}

/* ───────── Apereá (cobayo silvestre del Río de la Plata) ───────── */
const motas = lista(70, () => ({ a: azar(0, TAU), r: Math.sqrt(azar(0, 0.85)), c: azar(0, 1) }));
function aperea(x, y, s, t, mira = 1, peluche = false) {
  const P = (dx, dy) => [x + mira * dx * s, y + dy * s];
  const O = (dx, dy, rx, ry, col, ang = 0) => ovalo(...P(dx, dy), rx * s, ry * s, col, mira * ang);
  const pelo = peluche ? [0.78, 0.55, 0.36] : [0.50, 0.37, 0.24], oscuro = mult(pelo, 0.6), claro = peluche ? [0.96, 0.84, 0.68] : [0.76, 0.64, 0.47];
  const respira = peluche ? 0 : Math.sin(t * 3) * 1.2;
  for (const dx of [-38, -14, 26, 44]) O(dx, -38, 11, 7, oscuro);
  O(-10, 0, 66, 41 + respira, pelo);
  O(-4, -16, 50, 22, claro);
  O(44, 14, 36, 31, pelo, 0.2);
  O(66, 5, 20, 17, mult(pelo, 1.08));
  O(32, 43, 10, 14, oscuro, 0.4);
  O(33, 43, 5, 8, [0.80, 0.52, 0.48], 0.4);
  const parpadeo = !peluche && Math.sin(t * 0.9) > 0.98;
  O(55, 22, 7, parpadeo ? 1.5 : 7.5, [0.04, 0.02, 0.02]);
  if (!parpadeo) O(57, 25, 2.2, 2.2, [1, 1, 1]);
  O(83, 6, 4.5, 4, [0.25, 0.13, 0.12]);
  linea([P(82, 2), P(77, -5), P(68, -5)], 2.2 * s, [0.22, 0.12, 0.1]);
  for (const k of [-1, 0, 1]) linea([P(72, 1 + k * 4), P(100, 3 + k * 11 + Math.sin(t * 7 + k) * (peluche ? 0 : 1.5))], 1.4 * s, [0.85, 0.80, 0.72]);
  if (peluche) {
    // costuras y lazo
    for (let k = 0; k < 9; k++) linea([P(-48 + k * 10, 4 - 0.12 * (k - 4) ** 2 + 12), P(-44 + k * 10, 3 - 0.12 * (k - 3) ** 2 + 12)], 2.5 * s, [0.45, 0.25, 0.2]);
    O(12, -8, 13, 9, [0.92, 0.18, 0.35], 0.5); O(32, -8, 13, 9, [0.92, 0.18, 0.35], -0.5); O(22, -9, 6, 6, [1, 0.45, 0.55]);
  } else {
    for (const m of motas) O(-10 + Math.cos(m.a) * m.r * 56, 6 + Math.sin(m.a) * m.r * 28, 4.5, 1.6, mult(m.c > 0.5 ? claro : oscuro, 0.9), 0.3);
  }
}

/* ───────── Cámara analógica ───────── */
const revelado = { visto: 0, disparo: -9, fotos: 0 };
// Marco de la foto de fondo: se usa también para colocar tu imagen "aperea.jpg"
const marcoFoto = (W, H) => { const w = Math.min(1.7 * W, 0.78 * H); return { x: -w / 2, y: -0.14 * H, w, h: w * 0.74 }; };

function camara(t, viento, W, H, toque) {
  if (nuevoToque(revelado, toque)) { revelado.disparo = t; revelado.fotos++; }
  const m = marcoFoto(W, H);
  // la foto
  caja(m.x - 16, m.y - 46, m.w + 32, m.h + 62, [0.90, 0.87, 0.80]);
  lote.dibujar(1, 0.25);
  caja(m.x, m.y, m.w, m.h, [0.45, 0.62, 0.72]);
  caja(m.x, m.y, m.w, m.h * 0.42, [0.20, 0.36, 0.15]);
  ovalo(m.x + m.w * 0.8, m.y + m.h * 0.82, m.w * 0.07, m.w * 0.07, [1, 0.86, 0.5]);
  lote.dibujar(1, 0.5);
  for (let i = 0; i < 60; i++) {
    const x = m.x + 8 + (m.w - 16) * ((i * 0.618) % 1), y = m.y + 4 + (i % 5) * m.h * 0.025, s = Math.sin(t * 1.5 + i) * 4 + viento * 8;
    linea([[x, y], [x + s, y + m.h * 0.14]], 5, [0.27, 0.50, 0.18], 0.1);
  }
  lote.dibujar(1, 0.5);
  aperea(m.x + m.w * 0.47, m.y + m.h * 0.40, m.w / 235, t);
  lote.dibujar(1, 1.0);
  // cinta adhesiva
  for (const s of [-1, 1]) linea([[s * m.w * 0.53 - s * 30, m.y + m.h + 34], [s * m.w * 0.53 + s * 8, m.y + m.h - 8]], 24, [0.78, 0.68, 0.45]);
  lote.dibujar(1, 0.25);

  // la cámara
  const c = Math.min(W * 0.92, H * 0.42) / 200, cy = -0.52 * H + 5 * Math.sin(t * 1.2);
  const R = (x, y, w, h, col) => caja(x * c, cy + y * c, w * c, h * c, col);
  const C = (x, y, r, col) => ovalo(x * c, cy + y * c, r * c, r * c, col, 0, 40);
  for (const s of [-1, 1]) linea([[s * 148 * c, cy + 50 * c], [s * 205 * c, cy + 10 * c], [s * 230 * c, cy - 260 * c]], 14 * c, [0.35, 0.17, 0.10]);
  R(-150, -92, 300, 150, [0.20, 0.12, 0.10]);
  R(-150, 56, 300, 36, [0.74, 0.74, 0.78]);
  R(-150, -108, 300, 18, [0.62, 0.62, 0.68]);
  R(-58, 90, 96, 30, [0.62, 0.62, 0.68]);
  R(-44, 96, 34, 16, [0.12, 0.18, 0.28]);
  R(78, 92, 40, 16 - (t - revelado.disparo < 0.25 ? 10 : 0), [0.85, 0.2, 0.2]);
  R(-132, 92, 46, 14, [0.45, 0.45, 0.5]);
  R(88, 62, 46, 22, [0.95, 0.95, 0.86]);
  lote.dibujar(1, 0.75);
  C(0, -18, 78, [0.80, 0.80, 0.84]); C(0, -18, 68, [0.08, 0.07, 0.09]); C(0, -18, 54, [0.30, 0.30, 0.34]); C(0, -18, 46, [0.04, 0.05, 0.09]);
  C(0, -18, 30, [0.10, 0.18, 0.40]); C(0, -18, 15, [0.02, 0.03, 0.08]); C(-15, -2, 9, [0.70, 0.82, 1]); C(12, -34, 4, [0.9, 0.6, 1]);
  lote.dibujar(1, 1.0);
}

/* ───────── Navidad ───────── */
const nieve = lista(160, () => ({ x: azar(-1, 1), y: azar(0, 1), v: azar(18, 55), f: azar(0, TAU), r: azar(1.5, 4.5) }));
const caja1 = { visto: 0, abierta: -99, tapa: 0, antes: 0 };

function navidad(t, viento, W, H, toque) {
  const piso = -0.56 * H, k = Math.min(W / 380, H / 700);
  // ventana con noche
  const vx = -0.78 * W, vy = 0.08 * H, vw = 150 * k, vh = 190 * k;
  caja(vx - 10, vy - 10, vw + 20, vh + 20, [0.42, 0.24, 0.14]);
  caja(vx, vy, vw, vh, [0.04, 0.09, 0.22]);
  ovalo(vx + vw * 0.7, vy + vh * 0.75, 20 * k, 20 * k, [0.95, 0.93, 0.8]);
  caja(vx + vw / 2 - 4, vy, 8, vh, [0.42, 0.24, 0.14]);
  caja(vx, vy + vh / 2 - 4, vw, 8, [0.42, 0.24, 0.14]);
  caja(-W, -H, 2 * W, H + piso, [0.23, 0.11, 0.08]);
  ovalo(0, piso - 80 * k, 330 * k, 80 * k, [0.40, 0.07, 0.11]);
  lote.dibujar(1, 0.25);
  // árbol
  const ax = 0.38 * W, ab = piso + 6;
  caja(ax - 18 * k, ab - 6, 36 * k, 55 * k, [0.30, 0.17, 0.09]);
  for (let i = 0; i < 4; i++) {
    const y = ab + (40 + i * 88) * k, w = (170 - i * 30) * k;
    tri([ax - w, y], [ax + w, y], [ax + viento * i * 3, y + 145 * k], [0.05, 0.30 + i * 0.035, 0.17]);
  }
  lote.dibujar(1, 0.5);
  const luces = [[1, 0.25, 0.25], [1, 0.82, 0.25], [0.35, 0.7, 1], [1, 0.55, 0.85]];
  for (let i = 0; i < 34; i++) {
    const u = i / 34, y = ab + (60 + 340 * u) * k, x = ax + Math.sin(i * 2.4) * (140 - 120 * u) * k;
    ovalo(x, y, 6.5 * k, 6.5 * k, mult(luces[i % 4], 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7)), 0, 10);
  }
  const ey = ab + 460 * k;
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 1.571; tri([ax + Math.cos(a) * 30 * k, ey + Math.sin(a) * 30 * k], [ax + Math.cos(a + 1.5) * 9 * k, ey + Math.sin(a + 1.5) * 9 * k], [ax + Math.cos(a - 1.5) * 9 * k, ey + Math.sin(a - 1.5) * 9 * k], [1, 0.85, 0.3]); }
  ovalo(ax, ey, 10 * k, 10 * k, [1, 0.9, 0.45]);
  lote.dibujar(1, 1.0);

  // el regalo: toca para abrirlo
  if (nuevoToque(caja1, toque)) caja1.abierta = t;
  const abierta = t - caja1.abierta < 12;
  const dt = limitar(t - caja1.antes, 0, 0.05);
  caja1.antes = t;
  caja1.tapa += ((abierta ? 1 : 0) - caja1.tapa) * Math.min(1, dt * 5);
  const a = caja1.tapa, bx = -0.05 * W, by = piso - 55 * k, bw = 170 * k, bh = 110 * k;
  const salto = a * (bh + 8 * k + 6 * Math.sin(t * 3) * k);
  if (a > 0.03) {
    // el peluche asoma desde dentro
    aperea(bx, by + bh * 0.45 + salto * 0.72, 1.3 * k * (0.5 + 0.5 * a), t, -1, true);
    lote.dibujar(1, 0.75);
  }
  caja(bx - bw / 2, by, bw, bh, [0.80, 0.10, 0.17]);
  caja(bx - 13 * k, by, 26 * k, bh, [1, 0.83, 0.35]);
  const ty = by + bh + a * 195 * k, tx = bx - a * 45 * k, inc = a * 0.35;
  const lid = (x, y, w, h, col) => {
    const G = (px, py) => [tx + px * Math.cos(inc) - py * Math.sin(inc), ty + px * Math.sin(inc) + py * Math.cos(inc)];
    tri(G(x, y), G(x + w, y), G(x, y + h), col); tri(G(x + w, y), G(x + w, y + h), G(x, y + h), col);
  };
  lid(-bw * 0.56, -4 * k, bw * 1.12, 30 * k, [0.95, 0.18, 0.24]);
  lid(-13 * k, -4 * k, 26 * k, 30 * k, [1, 0.83, 0.35]);
  for (const s of [-1, 1]) ovalo(tx + s * 25 * k - inc * 30 * k, ty + 38 * k + s * inc * 20 * k, 28 * k, 14 * k, [1, 0.86, 0.4], s * 0.5 + inc);
  ovalo(tx - inc * 30 * k, ty + 33 * k, 11 * k, 11 * k, [1, 0.92, 0.55]);
  // regalos pequeños
  for (const [dx, w, h, col] of [[0.52, 70, 62, [0.15, 0.42, 0.75]], [0.72, 56, 46, [0.62, 0.30, 0.70]]]) {
    caja(dx * W - w * k / 2, by - 20 * k, w * k, h * k, col);
    caja(dx * W - 5 * k, by - 20 * k, 10 * k, h * k, [0.95, 0.95, 0.95]);
  }
  lote.dibujar(1, 0.75);
  // el apereá que abre el regalo, con gorro
  const px = -0.62 * W, py = by + 42 * k + (abierta ? Math.abs(Math.sin(t * 6)) * 12 * k : 0), s = 0.95 * k;
  aperea(px, py, s, t);
  tri([px + 24 * s, py + 40 * s], [px + 66 * s, py + 38 * s], [px + 24 * s, py + 90 * s], [0.90, 0.10, 0.14]);
  linea([[px + 22 * s, py + 40 * s], [px + 68 * s, py + 38 * s]], 11 * s, [0.97, 0.97, 1]);
  ovalo(px + 23 * s, py + 91 * s, 9 * s, 9 * s, [0.97, 0.97, 1]);
  lote.dibujar(1, 1.0);
  copos(t, viento, W, H);
}
function copos(t, viento, W, H) {
  for (const n of nieve) {
    const y = H - ((n.y * 2 * H + t * n.v) % (2 * H));
    const x = ((n.x * W + Math.sin(t * 0.8 + n.f) * 18 + viento * 60 + 3 * W) % (2 * W)) - W;
    rombo(x, y, n.r, [0.85, 0.90, 1]);
  }
  lote.dibujar(1, 0.25);
}

/* ───────── Final: todo junto ───────── */
const corazones = lista(26, () => ({ x: azar(-1, 1), y: azar(0, 1), v: azar(20, 55), f: azar(0, TAU), r: azar(8, 20) }));
function corazon(x, y, r, col) {
  const p = i => { const a = i / 22 * TAU; return [x + r * Math.pow(Math.sin(a), 3), y + r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; };
  for (let i = 0; i < 22; i++) tri([x, y], p(i), p(i + 1), col);
}
const encuadre = (zoom = 1, x = 0, y = 0) => gl.uniform3f(geo.u("encuadre"), zoom, x, y);

function final_(t, viento, W, H) {
  // torii a lo lejos
  const tw = Math.min(W * 0.72, 330), base = -0.45 * H, alto = 0.66 * H, rojo = [0.55, 0.14, 0.07];
  for (const s of [-1, 1]) caja(s * tw - 11, base, 22, alto, rojo);
  caja(-tw * 1.14, base + alto * 0.82, tw * 2.28, 14, rojo);
  caja(-tw * 1.22, base + alto, tw * 2.44, 22, rojo);
  caja(-tw * 1.3, base + alto + 22, tw * 2.6, 12, [0.12, 0.08, 0.1]);
  lote.dibujar(1, 0.5);
  // el ramo, en el centro
  encuadre(0.62, 0, 0.02 * H);
  ramoEscena(t, viento, W, H);
  aditivo(false); gl.disable(gl.DEPTH_TEST);
  encuadre();
  // campo, mar y playa
  for (let i = 0; i < 7; i++) {
    const x = Math.sin(t * 0.4 + i * 2.1) * W * 0.8, y = (0.05 + 0.08 * i) * H + Math.sin(t * 1.4 + i) * 25, ala = 0.2 + 0.8 * Math.abs(Math.sin(t * 9 + i));
    for (const s of [-1, 1]) ovalo(x + s * 9 * ala, y, 11 * ala, 9, COLORES_FLOR[1 + i % 4], s * 0.5);
  }
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? 1 : -1, ancho = 2 * W + 120, x = ((((i * 0.37) * ancho + t * 45 * d) % ancho) + ancho) % ancho - W - 60, y = -(0.08 + 0.05 * i) * H, c = COLORES_PEZ[i % 5];
    tri([x - d * 10, y], [x - d * 28, y + 11], [x - d * 28, y - 11], mult(c, 0.7));
    ovalo(x, y, 18, 10, c);
  }
  lote.dibujar(1, 0.75);
  ladera(W, -H, x => -0.74 * H + 12 * Math.sin(x / 90 + t * 0.6), [0.24, 0.17, 0.13]);
  lote.dibujar(1, 0.25);
  for (let i = 0; i < 3; i++) cangrejo((i - 1) * 0.6 * W + Math.sin(t * 0.6 + i * 2) * 45, -0.79 * H - (i % 2) * 0.05 * H, 18, i * 2, t);
  lote.dibujar(1, 0.75);
  aperea(-0.58 * W, -0.65 * H, Math.min(W / 420, 1), t);
  aperea(0.58 * W, -0.65 * H, Math.min(W / 460, 0.9), t, -1, true);
  lote.dibujar(1, 1.0);
  for (const c of corazones) {
    const y = ((c.y * 2 * H + t * c.v) % (2 * H)) - H;
    corazon(c.x * W + Math.sin(t + c.f) * 22 + viento * 40, y, c.r, [0.98, 0.30, 0.52]);
  }
  lote.dibujar(1, 0.5);
  copos(t, viento, W, H);
}

// Flash de la cámara
function flash(t, pos, W, H) {
  const l = 0.55 * Math.max(0, 1 - (t - revelado.disparo) / 0.45) * Math.max(0, 1 - Math.abs(pos - 5) * 2);
  if (l <= 0) return;
  caja(-W, -H, 2 * W, 2 * H, [l, l, l * 0.95]);
  lote.dibujar(1, 0);
}

// Tu propia foto: si existe "aperea.jpg" junto a index.html, se pone encima del dibujo
const miFoto = document.getElementById("mifoto");
function colocarFoto(pos, W, H) {
  const d = pos - 5;
  const visible = miFoto.naturalWidth > 0 && Math.abs(d) < 0.3;
  miFoto.style.opacity = visible ? 1 - Math.abs(d) / 0.3 : 0;
  if (!visible) return;
  const m = marcoFoto(W, H), px = lienzo.clientWidth / (2 * W), py = lienzo.clientHeight / (2 * H);
  Object.assign(miFoto.style, {
    left: (W + m.x) * px + "px", top: (H - (m.y + m.h) - d * 1.1 * H) * py + "px",
    width: m.w * px + "px", height: m.h * py + "px",
  });
}
