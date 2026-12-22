// Todo lo que normalmente querrás cambiar está aquí. Guarda y recarga la página.
// El lienzo de diseño mide 760 x 1240: x hacia la derecha, y hacia ARRIBA, (0, 0) en el centro.
const AJUSTES = {
  firma: "diplomica.dev",

  // Aspecto de letras
  letras: true,               // false = flores suaves, sin caracteres
  tamanoLetra: 4,             // ancho de cada letra en píxeles (más grande = más "ASCII")
  // Palabras de cada escena: [color1, color2, color3, color4, fondo, luces]
  palabras: [
    ["lilylightsilk", "tuliplightsilk", "stem", "leaf", "mist", "light"],   // ramo
    ["flor", "vuelo", "campo", "cielo", "aire", "sol"],                     // campo
    ["montevideo", "playa", "rambla", "espuma", "rio", "sol"],              // playa
    ["pez", "pulpo", "alga", "agua", "mar", "luz"],                         // fondo del mar
    ["torii", "farol", "bosque", "sakura", "kioto", "luz"],                 // Fushimi Inari
    ["aperea", "camara", "campo", "foto", "recuerdo", "flash"],             // cámara
    ["navidad", "regalo", "pino", "nieve", "noche", "luz"],                 // Navidad
    ["mica", "gracias", "mica", "flor", "paramica", "luz"],                 // final
  ],
  detalle: 0.65,              // 0 = letras puras (bloques), 1 = bordes finos dentro de cada letra
  brillo: 1.12,
  resplandor: 0.75,

  // Movimiento (0 = quieto)
  velocidad: 1.0,
  aperturaPetalos: 1.0,       // cuánto se abren y cierran
  ondaPetalos: 1.0,           // ondulación de los bordes
  viento: 1.0,                // balanceo de tallos y flores

  // Hojas que caen por detrás
  hojas: { cantidad: 55, tamano: [9, 22], velocidad: [28, 70], colores: ["#5f8f6a", "#88a860", "#b0708a"] },

  hilos: 1.0,                 // hilos de seda (0 para quitarlos)
  destellos: 60,

  // Flores. tipo: "lirio" o "tulipan". inclinar: hacia ti (grados). girar: hacia los lados (grados).
  flores: [
    { tipo: "lirio",   x:   45, y:  345, tamano: 176, inclinar: 58, girar:  -8, giro: 0.35, color: "blanco" },
    { tipo: "tulipan", x: -222, y:  270, tamano: 156, inclinar: 20, girar:  20, giro: 0.20, color: "amarillo" },
    { tipo: "tulipan", x:  235, y:  120, tamano: 150, inclinar: 16, girar: -23, giro: 1.10, color: "rosa" },
    { tipo: "lirio",   x: -130, y:  -15, tamano: 166, inclinar: 62, girar:  22, giro: 1.00, color: "blanco" },
    { tipo: "tulipan", x:  112, y: -150, tamano: 164, inclinar: 24, girar:  -9, giro: 0.70, color: "amarillo" },
  ],

  // base = fondo del pétalo, medio = cuerpo, punta = extremo, borde = luz del contorno,
  // sombra = color de las zonas oscuras, calor = luz que sale del centro, motas = pecas (0 a 1)
  paletas: {
    blanco:   { base: "#c4d89c", medio: "#e4e6ea", punta: "#ffffff", borde: "#ffffff", sombra: "#34404a", calor: "#5a5a22", motas: 0.15 },
    rosa:     { base: "#c43068", medio: "#fa6c96", punta: "#ffb2c8", borde: "#ffd4e2", sombra: "#33081f", calor: "#4d2b1c", motas: 0 },
    amarillo: { base: "#e07808", medio: "#ffc61c", punta: "#ffe978", borde: "#fff6c4", sombra: "#4a2400", calor: "#4d2800", motas: 0 },
  },

  // Escenas que aparecen al deslizar
  campo:  { flores: 130, hierba: 900, mariposas: 7 },
  playa:  { cangrejos: 6, conchas: 46, gaviotas: 5 },
  mar:    { peces: 38, burbujas: 45, algas: 26 },
};
