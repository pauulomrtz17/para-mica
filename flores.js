"use strict";
// Motor de la animación. Los valores que se tocan a menudo están en ajustes.js.

const lienzo = document.getElementById("lienzo");
const gl = lienzo.getContext("webgl2", { antialias: false, preserveDrawingBuffer: false });
if (!gl) {
  document.body.innerHTML = '<p id="error">Tu navegador no admite WebGL 2.</p>';
  throw new Error("Sin WebGL 2");
}

const ANCHO = 760, ALTO = 1240, TAU = Math.PI * 2, GRADOS = Math.PI / 180;
const BASE_RAMO = [0, -700, 0];
const lerp = (a, b, t) => a + (b - a) * t;
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// Azar con semilla: el ramo sale igual en cada recarga.
let semilla = 23;
const azar = (a = 0, b = 1) => {
  semilla = (semilla + 0x6D2B79F5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return lerp(a, b, ((t ^ (t >>> 14)) >>> 0) / 4294967296);
};

/* ───────────────────────── Sombreadores ───────────────────────── */
function programa(vs, fs) {
  const p = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  return { p, u: n => (u[n] ??= gl.getUniformLocation(p, n)) };
}

const PANTALLA = `out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// Geometría: pétalos (modo 0), superficies planas (1), hilos de luz (2), destellos (3)
const geo = programa(`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 col;
layout(location=2) in vec4 dat;
uniform vec2 escala;
uniform float mover;
uniform vec3 encuadre;
out vec3 vCol; out vec4 vDat;
void main() {
  float persp = 1600.0 / (1600.0 - pos.z);
  gl_Position = vec4((pos.xy * persp * encuadre.x + encuadre.yz) * escala, -pos.z / 900.0, 1.0);
  gl_Position.y += mover;
  vCol = col; vDat = dat;
}`, `
in vec3 vCol; in vec4 vDat;
uniform int modo;
uniform float tipo;           // código que elige la palabra: lirio, tulipán, tallo
uniform vec3 cBase, cMedio, cPunta, cBorde, cSombra, cCalor;
uniform float moteado, fundido;
out vec4 salida;
float ruido(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main() {
  if (modo == 0) {
    float u = vDat.x, v = vDat.y, borde = vDat.z, luz = vDat.w;
    vec3 c = mix(cBase, cMedio, smoothstep(0.08, 0.55, u));
    c = mix(c, cPunta, smoothstep(0.5, 1.0, u) * 0.8);
    float venas = pow(abs(sin(3.14159 * (6.0 * v + 0.5 * sin(2.5 * u) * v))), 10.0);
    c *= 1.0 + 0.24 * venas * smoothstep(0.1, 0.5, u) * smoothstep(1.0, 0.75, u);
    float nervio = exp(-pow(v / 0.07, 2.0)) * (1.0 - u);
    c = mix(c, mix(cBase, cPunta, 0.6), nervio * 0.55);
    vec2 celda = vec2(u * 26.0, v * 9.0);
    float mota = step(0.78, ruido(floor(celda))) * smoothstep(0.42, 0.15, length(fract(celda) - 0.5));
    c = mix(c, cBase * 0.45, mota * moteado * smoothstep(0.55, 0.3, u) * smoothstep(0.08, 0.2, u));
    c = mix(cSombra, c, smoothstep(0.0, 0.8, luz)) * (0.34 + 0.68 * luz);
    c += cCalor * pow(1.0 - u, 2.5);
    c *= mix(0.56, 1.0, smoothstep(1.5, 17.0, borde));   // sombra junto al contorno
    float destello = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(2.3 * v + 7.0 * u), 2.0);
    float filo = exp(-pow(borde / 2.3, 2.0)) * destello * smoothstep(0.1, 0.4, u);
    salida = vec4(c + cBorde * filo * 0.85, tipo);
  } else if (modo == 1) {
    salida = vec4(vCol, tipo);
  } else if (modo == 2) {
    float a = 1.0 - vDat.y * vDat.y;
    salida = vec4(vCol * a * a, 0.0);
  } else {
    vec2 p = abs(vDat.xy);
    float e = exp(-pow(p.y / 0.07, 2.0) - pow(p.x / 0.5, 2.0))
            + exp(-pow(p.x / 0.07, 2.0) - pow(p.y / 0.5, 2.0))
            + 0.9 * exp(-dot(p, p) / 0.03);
    salida = vec4(vCol * e, 0.0);
  }
  salida.rgb *= fundido;
}`);

const niebla = programa(PANTALLA, `
in vec2 uv; out vec4 salida;
uniform vec2 escala; uniform float t;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) { return 0.55 * n(p) + 0.3 * n(p * 2.03) + 0.15 * n(p * 4.01); }
uniform float pos;
vec3 ramo(vec2 w, vec2 k) {
  vec2 d = (w - vec2(0, 110)) / vec2(330, 430);
  float aura = exp(-dot(d, d));
  vec2 q = w / 190.0;
  float a = fbm(q + vec2(0.0, -t * 0.09)), b = fbm(q * 1.4 + 2.2 * a + vec2(t * 0.05, -t * 0.12));
  float velo = pow(0.5 + 0.5 * cos(13.0 * b), 3.0);
  vec3 c = mix(vec3(0.34, 0.24, 0.44), vec3(0.50, 0.44, 0.52), a);
  return c * aura * (0.10 + 0.34 * velo) + vec3(0.07, 0.03, 0.06) * aura;
}
vec3 campo(vec2 w, vec2 k) {
  float y = k.y;
  vec3 c = mix(vec3(0.46, 0.22, 0.14), vec3(0.20, 0.10, 0.27), smoothstep(0.05, 0.38, y));
  c = mix(c, vec3(0.03, 0.04, 0.13), smoothstep(0.35, 1.0, y));
  float nube = smoothstep(0.55, 0.8, fbm(vec2(w.x / 170.0 - t * 0.06, w.y / 60.0)));
  c = mix(c, vec3(0.50, 0.27, 0.34), nube * 0.6 * smoothstep(0.1, 0.45, y));
  float sol = length(w - vec2(0.45 / escala.x, 0.25 / escala.y));
  return c + vec3(1.0, 0.72, 0.35) * (smoothstep(52.0, 46.0, sol) * 0.6 + exp(-sol / 110.0) * 0.28);
}
vec3 playa(vec2 w, vec2 k) {
  float y = k.y, hor = 0.06;
  vec2 sp = vec2(-0.12 / escala.x, 0.17 / escala.y);
  float sol = length(w - sp);
  if (y > hor) {
    vec3 c = mix(vec3(0.50, 0.23, 0.17), vec3(0.34, 0.13, 0.30), smoothstep(hor, 0.35, y));
    c = mix(c, vec3(0.04, 0.05, 0.17), smoothstep(0.3, 1.0, y));
    float nube = smoothstep(0.52, 0.78, fbm(vec2(w.x / 190.0 + t * 0.05, w.y / 45.0)));
    c = mix(c, vec3(0.55, 0.26, 0.28), nube * 0.55 * smoothstep(0.1, 0.5, y));
    return c + vec3(1.0, 0.66, 0.30) * (smoothstep(60.0, 54.0, sol) * 0.6 + exp(-sol / 120.0) * 0.25);
  }
  float hondo = (hor - y) * 2.0;
  vec3 c = mix(vec3(0.30, 0.17, 0.22), vec3(0.04, 0.14, 0.22), clamp(hondo, 0.0, 1.0));
  float ola = sin(w.y * 0.35 / (0.3 + hondo) + t * 2.2 + 4.0 * fbm(vec2(w.x / 80.0, w.y / 16.0 - t * 0.3)));
  c += smoothstep(0.55, 1.0, ola) * 0.09;
  float reflejo = exp(-abs(w.x - sp.x) / (30.0 + 120.0 * hondo));
  return c + vec3(1.0, 0.62, 0.30) * reflejo * smoothstep(0.1, 0.9, ola) * 0.55;
}
vec3 mar(vec2 w, vec2 k) {
  vec3 c = mix(vec3(0.005, 0.025, 0.08), vec3(0.02, 0.23, 0.33), smoothstep(-0.9, 1.0, k.y));
  float rayo = pow(n(vec2((w.x + w.y * 0.35) / 55.0, t * 0.35)), 3.0);
  c += vec3(0.20, 0.50, 0.55) * rayo * smoothstep(-0.5, 1.0, k.y) * 0.6;
  float red = pow(1.0 - abs(2.0 * fbm(w / 75.0 + vec2(t * 0.12, -t * 0.08)) - 1.0), 8.0);
  return c + vec3(0.10, 0.28, 0.32) * red * 0.5;
}
vec3 kioto(vec2 w, vec2 k) {
  vec3 c = mix(vec3(0.16, 0.07, 0.10), vec3(0.02, 0.03, 0.09), smoothstep(0.0, 0.8, k.y));
  return c + vec3(1.0, 0.60, 0.28) * exp(-length(w - vec2(0.0, 0.04 / escala.y)) / 120.0) * 0.45;
}
vec3 camara(vec2 w, vec2 k) {
  float tabla = 0.85 + 0.15 * n(vec2(w.x / 9.0, w.y / 260.0 + floor(w.x / 110.0) * 7.0));
  return vec3(0.16, 0.09, 0.07) * tabla * (1.1 - 0.45 * length(k)) * step(0.03, fract(w.x / 110.0));
}
vec3 navidad(vec2 w, vec2 k) {
  vec3 c = mix(vec3(0.15, 0.04, 0.07), vec3(0.04, 0.04, 0.10), smoothstep(-0.3, 1.0, k.y));
  vec2 d = (w - vec2(0.38 / escala.x, -0.1 / escala.y)) / 260.0;
  return c + vec3(0.30, 0.20, 0.08) * exp(-dot(d, d)) + 0.025 * step(0.5, fract(w.x / 46.0));
}
vec3 final_(vec2 w, vec2 k) {
  vec3 c = mix(vec3(0.03, 0.12, 0.19), vec3(0.30, 0.11, 0.18), smoothstep(-0.55, 0.05, k.y));
  c = mix(c, vec3(0.03, 0.03, 0.11), smoothstep(0.1, 0.9, k.y));
  float velo = pow(0.5 + 0.5 * cos(12.0 * fbm(w / 200.0 + vec2(t * 0.04, -t * 0.08))), 3.0);
  return c * (0.75 + 0.45 * velo);
}
void main() {
  vec3 total = vec3(0);
  for (int i = 0; i < 8; i++) {
    float d = float(i) - pos;
    float f = 1.0 - smoothstep(0.15, 0.85, abs(d));
    if (f <= 0.0) continue;
    vec2 k = uv * 2.0 - 1.0;
    k.y += d * 1.1;
    vec2 w = k / escala;
    total += f * (i == 0 ? ramo(w, k) : i == 1 ? campo(w, k) : i == 2 ? playa(w, k) : i == 3 ? mar(w, k)
      : i == 4 ? kioto(w, k) : i == 5 ? camara(w, k) : i == 6 ? navidad(w, k) : final_(w, k));
  }
  salida = vec4(total, 0.0);
}`);

const desenfoque = programa(PANTALLA, `
in vec2 uv; out vec4 salida;
uniform sampler2D img; uniform vec2 paso; uniform float umbral;
void main() {
  float pesos[5] = float[](0.227, 0.195, 0.122, 0.054, 0.016);
  vec3 s = vec3(0);
  for (int i = -4; i <= 4; i++) {
    vec3 c = texture(img, uv + paso * float(i)).rgb;
    float pico = max(c.r, max(c.g, c.b));
    if (umbral > 0.0) c *= clamp((pico - umbral) / (1.0 - umbral), 0.0, 1.0);
    s += c * pesos[abs(i)];
  }
  salida = vec4(s, 1.0);
}`);

const final = programa(PANTALLA, `
out vec4 salida;
uniform sampler2D escena, halo1, halo2, atlas;
uniform vec2 res, celda;
uniform float brillo, resplandor, detalle;
uniform bool letras;
uniform int largos[6], inicios[6];
uniform int numGlifos;
float lum(vec3 c) { return dot(c, vec3(0.30, 0.59, 0.11)); }
vec3 exponer(vec3 c) {
  c *= brillo;
  return mix(c, 1.0 - 0.25 * exp(-(c - 0.75) / 0.25), step(0.75, c));
}
void main() {
  vec2 p = gl_FragCoord.xy, uv = p / res;
  vec3 halo = (texture(halo1, uv).rgb * 0.6 + texture(halo2, uv).rgb * 0.8) * vec3(1.0, 0.66, 0.86) * resplandor;
  if (!letras) { salida = vec4(exponer(texture(escena, uv).rgb + halo * 0.8), 1.0); return; }

  vec2 id = floor(p / celda), dentro = floor(mod(p, celda)), o = id * celda;
  vec4 a = texture(escena, (o + celda * vec2(0.25, 0.25)) / res);
  vec4 b = texture(escena, (o + celda * vec2(0.75, 0.25)) / res);
  vec4 c = texture(escena, (o + celda * vec2(0.25, 0.75)) / res);
  vec4 d = texture(escena, (o + celda * vec2(0.75, 0.75)) / res);
  vec3 color = (a.rgb + b.rgb + c.rgb + d.rgb) * 0.25;
  float codigo = max(max(a.a, b.a), max(c.a, d.a));

  int tipo = 4;                                   // fondo
  if (codigo > 0.87) tipo = 0;
  else if (codigo > 0.62) tipo = 1;
  else if (codigo > 0.37) tipo = 2;
  else if (codigo > 0.12) tipo = 3;
  else if (lum(color) > 0.36) tipo = 5;           // luces
  int fila = int(res.y / celda.y) - int(id.y);
  int glifo = inicios[tipo] + (int(id.x) + 5 * fila) % max(largos[tipo], 1);

  // En los contornos se usa un trazo que sigue la dirección del borde
  vec2 g = vec2(lum(b.rgb) + lum(d.rgb) - lum(a.rgb) - lum(c.rgb),
                lum(c.rgb) + lum(d.rgb) - lum(a.rgb) - lum(b.rgb));
  if (length(g) > 0.22) {
    float ang = mod(atan(g.y, g.x) + 1.5708, 3.14159);
    int q = int(floor(ang / 0.7854 + 0.5)) % 4;   // - / | \\
    glifo = numGlifos - 4 + q;
  }
  float tinta = texture(atlas, vec2((float(glifo) * celda.x + dentro.x + 0.5) / (celda.x * float(numGlifos)),
                                    (celda.y - dentro.y - 0.5) / celda.y)).r;
  if (max(color.r, max(color.g, color.b)) < 0.05) tinta = 0.0;
  vec3 fino = mix(color, texture(escena, uv).rgb, detalle);
  vec3 frente = exponer(fino * 1.25), fondo = exponer(fino) * 0.62;
  salida = vec4(max(mix(fondo, frente, tinta), halo * 0.55) + halo * 0.22, 1.0);
}`);

/* ───────────────────────── Lotes de triángulos ───────────────────────── */
class Lote {
  constructor(vertices = 400000) {
    this.datos = new Float32Array(vertices * 10);
    this.n = 0;
    this.vao = gl.createVertexArray();
    this.buf = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    [[3, 0], [3, 3], [4, 6]].forEach(([tam, ini], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, tam, gl.FLOAT, false, 40, ini * 4);
    });
  }
  v(p, c, d0 = 0, d1 = 0, d2 = 0, d3 = 0) {
    const a = this.datos, i = this.n++ * 10;
    a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2];
    a[i + 3] = c[0]; a[i + 4] = c[1]; a[i + 5] = c[2];
    a[i + 6] = d0; a[i + 7] = d1; a[i + 8] = d2; a[i + 9] = d3;
  }
  // Cinta a lo largo de una línea de puntos; ancho y color pueden variar.
  cinta(puntos, ancho, color) {
    const m = puntos.length;
    let ant = null;
    for (let i = 0; i < m; i++) {
      const p = puntos[i], a = puntos[Math.max(0, i - 1)], b = puntos[Math.min(m - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const u = i / (m - 1), w = ancho(u) / 2, c = color(u);
      const act = [[p[0] - dy / l * w, p[1] + dx / l * w, p[2]], [p[0] + dy / l * w, p[1] - dx / l * w, p[2]], c];
      if (ant) {
        this.v(ant[0], ant[2], 0, -1); this.v(ant[1], ant[2], 0, 1); this.v(act[0], c, 0, -1);
        this.v(act[0], c, 0, -1); this.v(ant[1], ant[2], 0, 1); this.v(act[1], c, 0, 1);
      }
      ant = act;
    }
  }
  dibujar(modo, codigo = 0) {
    if (!this.n) return;
    gl.uniform1i(geo.u("modo"), modo);
    gl.uniform1f(geo.u("tipo"), codigo);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.datos.subarray(0, this.n * 10), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, this.n);
    this.n = 0;
  }
}
const lote = new Lote();

function bezier(a, b, c, d, pasos) {
  const r = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos, s = 1 - t;
    r.push([0, 1, 2].map(k => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]));
  }
  return r;
}

/* ───────────────────────── Flores ───────────────────────── */
const FILAS = 34, COLS = 22;
const LUZ = (() => { const v = [-0.45, 0.65, 0.6], l = Math.hypot(...v); return v.map(x => x / l); })();

const flores = AJUSTES.flores.map((f, i) => ({
  ...f,
  fase: azar(0, TAU),
  orden: i,
  petalos: Array.from({ length: 6 }, (_, k) => ({
    exterior: k % 2 === 0,
    angulo: f.giro + k * TAU / 6 + azar(-0.09, 0.09),
    largo: azar(0.93, 1.07),
    fase: azar(0, TAU),
  })),
  hilos: Array.from({ length: 7 }, () => ({
    ang: azar(0, TAU), radio: azar(0.55, 1.0), largo: azar(0.7, 1.5), curva: azar(1.6, 3.6) * (azar() < 0.5 ? -1 : 1),
    fase: azar(0, TAU), delante: azar() < 0.45, frio: azar() < 0.4,
  })),
}));

// Matriz de orientación de una flor en el instante t
function pose(f, t, viento) {
  const w = AJUSTES.viento;
  const vaiven = (Math.sin(t * 0.75 + f.fase) + 0.4 * Math.sin(t * 1.9 + f.fase * 2)) * w + viento * 3;
  const ix = f.inclinar * GRADOS + 0.05 * w * Math.sin(t * 0.6 + f.fase);
  const gz = f.girar * GRADOS - 0.035 * vaiven;
  const cx = Math.cos(ix), sx = Math.sin(ix), cz = Math.cos(gz), sz = Math.sin(gz);
  const centro = [f.x + 9 * vaiven, f.y + 3 * w * Math.sin(t * 1.1 + f.fase), f.orden * 6];
  // inclinar sobre X y después girar sobre Z
  const rotar = (x, y, z) => {
    const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    return [x * cz - y1 * sz, x * sz + y1 * cz, z1];
  };
  // el centro visual de la flor queda en (x, y)
  const eje = rotar(0, f.tamano * 0.42, 0);
  const origen = [centro[0] - eje[0], centro[1] - eje[1], centro[2] - eje[2]];
  return {
    centro, origen, rotar,
    punto(x, y, z) { const r = rotar(x, y, z); return [r[0] + origen[0], r[1] + origen[1], r[2] + origen[2]]; },
  };
}

// Puntos de un pétalo: u va de la base a la punta, v de un lado al otro
const malla = Array.from({ length: FILAS * COLS }, () => ({ p: [0, 0, 0], borde: 0, luz: 0 }));
function petalo(f, pet, t, P) {
  const lirio = f.tipo === "lirio";
  const L = f.tamano * pet.largo * (lirio ? (pet.exterior ? 1.22 : 1.14) : (pet.exterior ? 0.96 : 1.02));
  const abre = AJUSTES.aperturaPetalos * (Math.sin(t * 0.55 + f.fase) * (lirio ? 0.14 : 0.11)
    + Math.sin(t * 1.5 + pet.fase) * 0.035);
  const onda = AJUSTES.ondaPetalos;
  const paso = L / (FILAS - 1);
  let r = f.tamano * 0.07, h = 0;
  for (let i = 0; i < FILAS; i++) {
    const u = i / (FILAS - 1);
    // ángulo respecto al eje de la flor: 0 = hacia arriba, 90 = plano
    const fi = lirio
      ? lerp(24, pet.exterior ? 128 : 116, Math.pow(u, 1.7)) * GRADOS + abre * (0.4 + u) * 1.3
      : lerp(pet.exterior ? 86 : 74, pet.exterior ? -16 : -23, Math.pow(u, 0.62)) * GRADOS + abre * (0.2 + u * u * 1.6);
    if (i) { r += Math.sin(fi) * paso; h += Math.cos(fi) * paso; }
    let mitad;
    if (lirio) {
      mitad = L * (pet.exterior ? 0.165 : 0.235) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.9))), 0.85)
        + f.tamano * 0.035 * (1 - u);
    } else {
      const forma = u < 0.6
        ? 0.2 + 0.8 * Math.pow(Math.sin(Math.PI / 2 * u / 0.6), 0.8)
        : Math.pow(Math.max(0, 1 - Math.pow((u - 0.6) / 0.4, 2)), 0.72);
      mitad = L * 0.43 * forma;
    }
    for (let j = 0; j < COLS; j++) {
      const v = j / (COLS - 1) * 2 - 1;
      const rizo = onda * f.tamano * (lirio ? 0.042 : 0.02) * Math.pow(Math.abs(v), 3) * Math.sin(Math.PI * u)
        * Math.sin(13 * u - 2.2 * t + pet.fase + v);
      const temblor = onda * f.tamano * 0.022 * u * u * Math.sin(t * 2.1 + pet.fase + 3 * u);
      let x, y, z;
      if (lirio) {
        // lámina con nervio central hundido y bordes levantados
        const alza = mitad * 0.55 * v * v - mitad * 0.12 * Math.exp(-v * v / 0.03) + rizo + temblor;
        const nr = -Math.cos(fi), nh = Math.sin(fi);
        const rr = r + nr * alza, lado = v * mitad;
        const c = Math.cos(pet.angulo), s = Math.sin(pet.angulo);
        x = c * rr - s * lado; z = s * rr + c * lado; y = h + nh * alza;
      } else {
        // copa: el ancho del pétalo envuelve el eje
        const radio = r * (pet.exterior ? 1.07 : 0.95) + rizo + temblor - f.tamano * 0.025 * Math.exp(-v * v / 0.02) * u;
        const ang = pet.angulo + v * mitad / (r + f.tamano * 0.17);
        x = Math.cos(ang) * radio; z = Math.sin(ang) * radio;
        y = h - f.tamano * 0.05 * v * v * u;
      }
      const m = malla[i * COLS + j];
      m.p = P.punto(x, y, z);
      m.borde = Math.min((1 - Math.abs(v)) * mitad, (1 - u) * L);
    }
  }
  // iluminación a partir de la normal de la superficie
  for (let i = 0; i < FILAS; i++) for (let j = 0; j < COLS; j++) {
    const a = malla[Math.min(FILAS - 1, i + 1) * COLS + j].p, b = malla[Math.max(0, i - 1) * COLS + j].p;
    const c = malla[i * COLS + Math.min(COLS - 1, j + 1)].p, d = malla[i * COLS + Math.max(0, j - 1)].p;
    const ax = a[0] - b[0], ay = a[1] - b[1], az = a[2] - b[2], bx = c[0] - d[0], by = c[1] - d[1], bz = c[2] - d[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz) || 1;
    const s = (nz < 0 ? -1 : 1) / l;
    const u = i / (FILAS - 1);
    const difusa = limitar(0.48 + 0.62 * s * (nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]));
    malla[i * COLS + j].luz = difusa * (0.5 + 0.5 * suave(0, 0.55, u)) * (pet.exterior ? 0.9 : 1.04);
  }
  const vert = (i, j) => {
    const m = malla[i * COLS + j];
    lote.v(m.p, m.p, i / (FILAS - 1), j / (COLS - 1) * 2 - 1, m.borde, m.luz);
  };
  for (let i = 0; i < FILAS - 1; i++) for (let j = 0; j < COLS - 1; j++) {
    vert(i, j); vert(i + 1, j); vert(i, j + 1);
    vert(i, j + 1); vert(i + 1, j); vert(i + 1, j + 1);
  }
}

// Estambres y pistilo del lirio
function estambres(f, t, P) {
  const s = f.tamano;
  for (let k = 0; k < 7; k++) {
    const pistilo = k === 6;
    const a = f.giro + k * TAU / 6 + 0.5 + 0.06 * Math.sin(t * 1.3 + k);
    const d = pistilo ? 0.08 : 0.34, alto = pistilo ? 1.18 : 0.98 + 0.08 * Math.sin(k * 2.4);
    const pts = bezier([0, 0, 0], [0, s * 0.4, 0],
      [Math.cos(a) * s * d * 0.6, s * alto * 0.8, Math.sin(a) * s * d * 0.6],
      [Math.cos(a) * s * d, s * alto, Math.sin(a) * s * d], 16).map(p => P.punto(...p));
    lote.cinta(pts, () => pistilo ? 4 : 2.6, u => [lerp(0.55, 1, u), lerp(0.62, 0.86, u), lerp(0.3, 0.6, u)]);
    const fin = pts[pts.length - 1];
    const antera = [[fin[0] - 7, fin[1] - 2, fin[2] + 2], [fin[0], fin[1], fin[2] + 2], [fin[0] + 7, fin[1] + 2, fin[2] + 2]];
    lote.cinta(antera, u => 2 + 6 * Math.sin(Math.PI * u), () => pistilo ? [0.8, 0.9, 0.5] : [1.0, 0.56, 0.2]);
  }
}

/* ───────────────────────── Tallos, hojas e hilos ───────────────────────── */
const tallos = (t, poses) => {
  const hojaLarga = (base, punta, ancho, lado, fase) => {
    const mec = 12 * AJUSTES.viento * Math.sin(t * 0.8 + fase);
    const fin = [base[0] + punta[0] + mec, base[1] + punta[1], base[2] + 10];
    const eje = bezier(base, [base[0] + punta[0] * 0.15, base[1] + punta[1] * 0.55, base[2]],
      [base[0] + punta[0] * 0.55 + lado * 18, base[1] + punta[1] * 0.95, base[2]], fin, 28);
    const forma = u => ancho * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75) * 0.96 + 0.04), 0.85);
    lote.cinta(eje, forma, u => [0.08 + 0.10 * u, 0.17 + 0.20 * u, 0.13 + 0.10 * u]);
    lote.cinta(eje.map(p => [p[0], p[1], p[2] + 1]), u => 2.2 * (1 - u), () => [0.42, 0.55, 0.38]);
    for (const s of [-1, 1]) {
      const orilla = eje.map((p, i) => [p[0] + s * forma(i / 28) * 0.46, p[1], p[2] + 1]);
      lote.cinta(orilla, u => 1.8 * Math.sin(Math.PI * u), () => [0.30, 0.45, 0.36]);
    }
  };
  hojaLarga([-8, -560, -20], [-215, 330], 58, -1, 0.3);
  hojaLarga([10, -600, -20], [235, 300], 52, 1, 2.1);
  hojaLarga([0, -500, -30], [-95, 430], 38, -1, 4.0);
  hojaLarga([6, -640, -10], [130, 190], 34, 1, 5.2);
  poses.forEach((P, i) => {
    const fin = P.punto(0, 4, 0), dentro = P.punto(0, -110, 0);
    const eje = bezier([BASE_RAMO[0] + (i - 2) * 16, BASE_RAMO[1], -40],
      [(i - 2) * 9, -420, -50], [dentro[0], dentro[1] - 60, dentro[2] - 30], fin, 40);
    lote.cinta(eje, u => lerp(14, 8, u), u => [0.16 + 0.14 * u, 0.24 + 0.14 * u, 0.12 + 0.08 * u]);
    lote.cinta(eje.map(p => [p[0] - 2.5, p[1], p[2] + 2]), () => 2.4, () => [0.55, 0.55, 0.32]);
  });
};

function hilos(t, poses, delante) {
  if (!AJUSTES.hilos) return;
  flores.forEach((f, n) => {
    const c = poses[n].centro;
    for (const h of f.hilos) {
      if (h.delante !== delante) continue;
      let x = c[0] + Math.cos(h.ang) * f.tamano * h.radio * 0.95, y = c[1] + Math.sin(h.ang) * f.tamano * h.radio * 0.8;
      let rumbo = h.ang + Math.sign(h.curva) * 0.9 + 0.25 * Math.sin(t * 0.5 + h.fase);
      const base = [];
      for (let i = 0; i <= 36; i++) {
        const u = i / 36;
        rumbo += h.curva * (0.03 + 0.14 * u * u) + 0.07 * Math.sin(0.25 * i + h.fase - t * 1.1);
        x += Math.cos(rumbo) * f.tamano * h.largo / 36;
        y += Math.sin(rumbo) * f.tamano * h.largo / 36;
        base.push([x, y, 0]);
      }
      const tono = h.frio ? [0.80, 0.68, 0.84] : [0.95, 0.45, 0.66];
      for (let k = 0; k < 7; k++) {
        const sep = (k - 3) * 6.5;
        const hebra = base.map((p, i) => {
          const u = i / 36, d = sep * Math.sin(Math.PI * u * 0.9 + h.fase + k * 0.3 + t * 0.4);
          return [p[0] + d * 0.7, p[1] + d, 0];
        });
        lote.cinta(hebra, () => k === 2 ? 3.2 : 1.8, u => {
          const pulso = Math.pow(0.5 + 0.5 * Math.cos(TAU * (1.2 * u - t * 0.22) + h.fase + k), 3);
          const i = AJUSTES.hilos * Math.sin(Math.PI * u) * (k === 2 ? 0.8 : 0.42) * (0.45 + 1.4 * pulso);
          return tono.map(v => v * i);
        });
      }
    }
  });
}

/* ───────────────────────── Hojas que caen y destellos ───────────────────────── */
const nuevaHoja = () => {
  const H = AJUSTES.hojas;
  const prof = azar(0.35, 1);
  return {
    x: azar(-1, 1), y: azar(0, 1), prof,
    tam: lerp(H.tamano[0], H.tamano[1], azar()) * (0.6 + 0.4 * prof),
    vel: lerp(H.velocidad[0], H.velocidad[1], azar()) * (0.6 + 0.4 * prof),
    fase: azar(0, TAU), giro: azar(0.4, 1.4) * (azar() < 0.5 ? -1 : 1),
    color: hex(H.colores[Math.floor(azar(0, H.colores.length * 0.999))]),
  };
};
const hojas = Array.from({ length: AJUSTES.hojas.cantidad }, nuevaHoja);

function hojasCayendo(t, viento, medioAncho, medioAlto) {
  const altura = medioAlto * 2 + 100, anchura = medioAncho * 2 + 100;
  for (const h of hojas) {
    const caida = (h.y * altura + t * h.vel) % altura;
    const y = medioAlto + 50 - caida;
    let x = h.x * anchura / 2 + Math.sin(t * 0.9 + h.fase) * 34 + viento * 60 * h.prof;
    x = ((x + anchura / 2) % anchura + anchura) % anchura - anchura / 2;
    const ang = h.fase + t * h.giro + 0.6 * Math.sin(t * 1.7 + h.fase);
    const vuelta = 0.25 + 0.75 * Math.abs(Math.cos(t * 1.3 + h.fase * 2));
    const c = Math.cos(ang), s = Math.sin(ang), L = h.tam;
    const eje = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, a = (u - 0.5) * 2 * L, b = Math.sin(Math.PI * u) * L * 0.18;
      eje.push([x + c * a - s * b, y + s * a + c * b, -200]);
    }
    const luz = 0.35 + 0.55 * h.prof;
    lote.cinta(eje, u => L * 1.05 * vuelta * Math.pow(Math.sin(Math.PI * u), 0.8), u => h.color.map(v => v * luz * (0.7 + 0.45 * u)));
    lote.cinta(eje.map(p => [p[0], p[1], -199]), () => 1.3, () => h.color.map(v => Math.min(1, v * luz * 1.8)));
  }
}

const destellos = Array.from({ length: AJUSTES.destellos }, () => ({
  x: azar(-340, 340), y: azar(-240, 540), fase: azar(0, TAU), vel: azar(0.5, 1.8), tam: azar(8, 22),
}));
function brillar(t) {
  for (const d of destellos) {
    const l = Math.pow(0.5 + 0.5 * Math.sin(t * d.vel + d.fase), 9);
    if (l < 0.03) continue;
    const r = d.tam * (0.6 + 0.6 * l), c = [l * 1.3, l * 1.22, l * 1.27], y = d.y + 6 * Math.sin(t * 0.4 + d.fase);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) lote.v([d.x + a * r, y + b * r, 250], c, a, b);
  }
}

/* ───────────────────────── Texturas y tamaño ───────────────────────── */
function textura(w, h, filtro = gl.LINEAR) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, filtro);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  return t;
}
function destino(w, h, profundidad = false) {
  const fb = gl.createFramebuffer(), tex = textura(w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let rb = null;
  if (profundidad) {
    rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  }
  return { fb, tex, rb, w, h };
}
const borrarDestino = d => { gl.deleteFramebuffer(d.fb); gl.deleteTexture(d.tex); if (d.rb) gl.deleteRenderbuffer(d.rb); };

// Atlas de letras: las cinco palabras seguidas y los cuatro trazos de contorno
const PALABRAS = AJUSTES.palabras.flat().map(p => p || "*");
const INICIOS = PALABRAS.map((_, i) => PALABRAS.slice(0, i).join("").length);
const GLIFOS = PALABRAS.join("") + "-/|\\";
let atlas, celda, escena, medios, escala;

function redimensionar() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = lienzo.width = Math.round(lienzo.clientWidth * dpr);
  const h = lienzo.height = Math.round(lienzo.clientHeight * dpr);
  const ajuste = Math.min(w / ANCHO, h / ALTO);
  escala = [2 * ajuste / w, 2 * ajuste / h];

  // la letra encoge en pantallas pequeñas para no perder detalle
  const base = AJUSTES.tamanoLetra * dpr * limitar(ajuste / dpr / 0.8, 0.6, 1.5);
  const cw = Math.max(5, Math.round(base)), ch = Math.round(cw * 1.4);
  celda = [cw, ch];
  const c = document.createElement("canvas");
  c.width = cw * GLIFOS.length; c.height = ch;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, c.width, ch);
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `bold ${Math.round(cw * 1.6)}px Consolas, "DejaVu Sans Mono", "Courier New", monospace`;
  [...GLIFOS].forEach((g, i) => {
    x.save(); x.beginPath(); x.rect(i * cw, 0, cw, ch); x.clip();
    x.fillText(g, i * cw + cw / 2, ch / 2);
    x.restore();
  });
  if (atlas) gl.deleteTexture(atlas);
  atlas = textura(c.width, ch, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);

  if (escena) [escena, ...medios].forEach(borrarDestino);
  escena = destino(w, h, true);
  medios = [4, 4, 10, 10].map(d => destino(Math.max(1, w / d | 0), Math.max(1, h / d | 0)));
}

function pasada(prog, dst, texturas) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, dst ? dst.w : lienzo.width, dst ? dst.h : lienzo.height);
  gl.useProgram(prog.p);
  Object.entries(texturas).forEach(([nombre, tex], i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(prog.u(nombre), i);
  });
  gl.activeTexture(gl.TEXTURE0);
}
const triangulo = () => { gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); };

/* ───────────────────────── Fotograma ───────────────────────── */
function aditivo(activo) {
  if (activo) {
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); // suma luz sin tocar el código de letra
    gl.disable(gl.DEPTH_TEST);
  } else {
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }
}

// Ramo de la primera pantalla
function ramoEscena(t, viento, W, H) {
  const poses = flores.map(f => pose(f, t, viento));
  aditivo(false); gl.clear(gl.DEPTH_BUFFER_BIT);
  hojasCayendo(t, viento, W, H);
  lote.dibujar(1, 0.25);

  aditivo(true);
  hilos(t, poses, false);
  lote.dibujar(2);

  aditivo(false); gl.clear(gl.DEPTH_BUFFER_BIT);
  tallos(t, poses);
  lote.dibujar(1, 0.5);

  flores.forEach((f, n) => {
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const pal = AJUSTES.paletas[f.color] || AJUSTES.paletas.rosa;
    for (const k of ["base", "medio", "punta", "borde", "sombra", "calor"]) {
      gl.uniform3fv(geo.u("c" + k[0].toUpperCase() + k.slice(1)), hex(pal[k]));
    }
    gl.uniform1f(geo.u("moteado"), pal.motas);
    for (const pet of f.petalos) petalo(f, pet, t, poses[n]);
    const codigo = f.tipo === "lirio" ? 1.0 : 0.75;
    lote.dibujar(0, codigo);
    if (f.tipo === "lirio") { estambres(f, t, poses[n]); lote.dibujar(1, codigo); }
  });

  aditivo(true);
  hilos(t, poses, true);
  lote.dibujar(2);
  brillar(t);
  lote.dibujar(3);
}

// Chispas donde se toca la pantalla
let toque = null, numToque = 0;
function chispas() {
  if (!toque || toque.edad > 1.2) return;
  const l = 1 - toque.edad / 1.2;
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14, d = 20 + 110 * toque.edad * (i % 2 ? 1 : 0.65), r = 16 * l + 4, c = [l, l * 0.9, l * 0.95];
    const x = toque.x + Math.cos(a) * d, y = toque.y + Math.sin(a) * d - 60 * toque.edad * toque.edad;
    for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) lote.v([x + p * r, y + q * r, 0], c, p, q);
  }
}

function dibujar(t, viento, pos) {
  const W = 1 / escala[0], H = 1 / escala[1];
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  pasada(niebla, escena, {});
  gl.uniform2fv(niebla.u("escala"), escala);
  gl.uniform1f(niebla.u("t"), t);
  gl.uniform1f(niebla.u("pos"), pos);
  triangulo();

  gl.useProgram(geo.p);
  gl.uniform2fv(geo.u("escala"), escala);
  [ramoEscena, campo, playa, mar, kioto, camara, navidad, final_].forEach((pintar, i) => {
    const d = i - pos, f = 1 - suave(0.15, 0.85, Math.abs(d));
    if (f <= 0) return;
    gl.uniform1f(geo.u("mover"), -d * 1.1);
    gl.uniform1f(geo.u("fundido"), f);
    aditivo(false); gl.disable(gl.DEPTH_TEST);
    encuadre();
    // el toque pasa a coordenadas de la escena
    pintar(t, viento, W, H, toque && { ...toque, y: toque.y + d * 1.1 * H });
    if (i === 1) { aditivo(false); hojasCayendo(t, viento, W, H); lote.dibujar(1, 0.25); }
  });
  gl.uniform1f(geo.u("mover"), 0);
  gl.uniform1f(geo.u("fundido"), 1);
  encuadre();
  aditivo(false); gl.disable(gl.DEPTH_TEST); flash(t, pos, W, H);
  colocarFoto(pos, W, H);
  aditivo(true); chispas(); lote.dibujar(3);

  // resplandor
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  const [a, b, c, d] = medios;
  const borroso = (origen, dst, px, py, umbral) => {
    pasada(desenfoque, dst, { img: origen });
    gl.uniform2f(desenfoque.u("paso"), px, py);
    gl.uniform1f(desenfoque.u("umbral"), umbral);
    triangulo();
  };
  borroso(escena.tex, a, 1.5 / a.w, 0, 0.3);
  borroso(a.tex, b, 0, 1.5 / b.h, 0);
  borroso(b.tex, c, 1.8 / c.w, 0, 0);
  borroso(c.tex, d, 0, 1.8 / d.h, 0);

  pasada(final, null, { escena: escena.tex, halo1: b.tex, halo2: d.tex, atlas });
  gl.uniform2f(final.u("res"), lienzo.width, lienzo.height);
  gl.uniform2fv(final.u("celda"), celda);
  gl.uniform1f(final.u("brillo"), AJUSTES.brillo);
  gl.uniform1f(final.u("detalle"), AJUSTES.detalle);
  gl.uniform1f(final.u("resplandor"), AJUSTES.resplandor);
  gl.uniform1i(final.u("letras"), AJUSTES.letras ? 1 : 0);
  const primera = Math.round(pos) * 6;
  gl.uniform1iv(final.u("largos"), PALABRAS.slice(primera, primera + 6).map(p => p.length));
  gl.uniform1iv(final.u("inicios"), INICIOS.slice(primera, primera + 6));
  gl.uniform1i(final.u("numGlifos"), GLIFOS.length);
  triangulo();
}

/* ───────────────────────── Bucle e interacción ───────────────────────── */
let tiempo = 0, previo = null, pausa = false, pos = 0;
let viento = 0, raton = 0, dedo = 0, inclinacion = 0, rafaga = 0;
const tranquilo = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.3 : 1;
const cambiarLetras = () => AJUSTES.letras = !AJUSTES.letras;

// El lienzo solo se rehace si cambia de tamaño (la barra del móvil no cuenta)
let medida = "";
function revisarTamano() {
  const ahora = lienzo.clientWidth + "x" + lienzo.clientHeight;
  if (ahora !== medida) { medida = ahora; redimensionar(); }
}
addEventListener("resize", revisarTamano);

addEventListener("keydown", e => {
  if (e.code === "Space" && e.target === document.body) { pausa = !pausa; e.preventDefault(); }
  if (e.key.toLowerCase() === "l") cambiarLetras();
});

// Ratón = viento. Dedo en horizontal = viento.
let antesX = null;
addEventListener("pointermove", e => { if (e.pointerType === "mouse") raton = (e.clientX / innerWidth - 0.5) * 2; });
addEventListener("touchstart", e => antesX = e.touches[0].clientX, { passive: true });
addEventListener("touchmove", e => {
  const x = e.touches[0].clientX;
  dedo = limitar(dedo + (x - antesX) / 90, -2.5, 2.5);
  antesX = x;
}, { passive: true });

// Un toque = chispas. Dos toques seguidos = letras sí/no.
let ultimo = { t: 0, x: 0, y: 0 };
addEventListener("click", e => {
  if (e.target.closest("button")) return;
  const ahora = e.timeStamp;
  if (ahora - ultimo.t < 420 && Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y) < 40) {
    cambiarLetras();
    ultimo.t = 0;
  } else ultimo = { t: ahora, x: e.clientX, y: e.clientY };
  const r = lienzo.getBoundingClientRect();
  toque = {
    x: ((e.clientX - r.left) / r.width * 2 - 1) / escala[0],
    y: (1 - (e.clientY - r.top) / r.height * 2) / escala[1],
    edad: 0,
    n: ++numToque,
  };
});

// Inclinar el móvil = viento (necesita https; el iPhone además pide permiso)
const boton = document.getElementById("inclinar");
// (se oculta solo al pasar de la primera pantalla)
let escuchando = false;
function inclinar(e) {
  if (e.gamma === null) return;
  const angulo = screen.orientation?.angle ?? window.orientation ?? 0;
  const lado = angulo === 90 ? e.beta : angulo === 270 || angulo === -90 ? -e.beta : e.gamma;
  inclinacion = limitar(lado / 22, -2.5, 2.5);
}
function escuchar() {
  if (!escuchando) addEventListener("deviceorientation", inclinar);
  escuchando = true;
  boton.hidden = true;
}
if (window.DeviceOrientationEvent && matchMedia("(pointer: coarse)").matches && isSecureContext && window.self === window.top) {
  if (typeof DeviceOrientationEvent.requestPermission === "function") {
    boton.hidden = false;
    boton.addEventListener("click", () => DeviceOrientationEvent.requestPermission()
      .then(r => r === "granted" ? escuchar() : boton.textContent = "Permiso de movimiento denegado")
      .catch(() => boton.textContent = "Movimiento no disponible"));
  } else escuchar();
}

// Girar la pantalla = ráfaga fuerte
const girar = () => { rafaga = 3; };
if (screen.orientation) screen.orientation.addEventListener("change", girar);
else addEventListener("orientationchange", girar);

function bucle(ahora) {
  const dt = previo === null ? 0 : Math.min(0.05, (ahora - previo) / 1000);
  previo = ahora;
  revisarTamano();
  if (!pausa) tiempo += dt * AJUSTES.velocidad * tranquilo;
  if (toque) toque.edad += dt;
  dedo *= Math.exp(-dt * 1.3);
  rafaga *= Math.exp(-dt * 0.8);
  const meta = raton + dedo + inclinacion + rafaga * Math.sin(ahora / 230);
  viento += (meta - viento) * Math.min(1, dt * 3);
  boton.style.display = pos < 0.4 ? "" : "none";
  const destino = limitar(scrollY / innerHeight, 0, 7);
  pos += (destino - pos) * Math.min(1, dt * 9);
  dibujar(tiempo, viento, pos);
  requestAnimationFrame(bucle);
}

document.getElementById("firma").textContent = AJUSTES.firma;
revisarTamano();
// espera a que escenas.js esté cargado
addEventListener("DOMContentLoaded", () => requestAnimationFrame(bucle));
