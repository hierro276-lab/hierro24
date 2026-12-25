// Paredes, techo, suelo, columnas, escaparate, bloque del WC y calle.
import { SALA, COLUMNAS, LADO_COLUMNA, BLOQUE_WC } from '../config.js';

const GROSOR = 0.12;
const FONDO = Math.PI; // giro para mirar hacia la calle

// Pared recta con huecos. `eje` es la dirección en la que se extiende.
export function paredConHuecos(t, material, { eje, fijo, grosor = GROSOR, desde, hasta, alto = SALA.alto, huecos = [] }) {
  const tramo = (a, b, y1, y2) => {
    if (eje === 'z') t.bloque(material, [fijo, y1, a], [fijo + grosor, y2, b]);
    else t.bloque(material, [a, y1, fijo], [b, y2, fijo + grosor]);
  };
  let cursor = desde;
  for (const h of huecos) {
    tramo(cursor, h.desde, 0, alto);
    tramo(h.desde, h.hasta, 0, h.abajo ?? 0);
    tramo(h.desde, h.hasta, h.arriba, alto);
    cursor = h.hasta;
  }
  tramo(cursor, hasta, 0, alto);
}

function sueloYTecho(t) {
  const { ancho, largo, alto } = SALA;
  t.bloque('goma', [0, -0.1, 0], [ancho, 0, largo]);
  t.bloque('hormigon', [0, alto, 0], [ancho, alto + 0.1, largo]);
  for (const z of [4.2, 8, 12.4, 18, 22]) t.bloque('hormigon', [0, 3.24, z - 0.16], [ancho, alto, z + 0.16]);
  // Losas del techo: tablas irregulares como las del local
  for (let z = 0.6, i = 0; z < largo; z += 1.15, i++) {
    for (let x = 0.5 + (i % 2) * 0.6; x < ancho - 0.8; x += 1.7) {
      t.caja('hormigon', [1.05, 0.03, 0.62], [x + 0.4, alto - 0.012, z], [0, ((i * 7 + x * 13) % 5 - 2) * 0.03, 0]);
    }
  }
}

function tuberias(t) {
  t.tubo('metalGris', [7.6, 3.2, 0], [7.6, 3.2, 25], 0.13, 14);
  t.tubo('metalGris', [7.25, 3.3, 0], [7.25, 3.3, 25], 0.05, 10);
  t.tubo('metalNegro', [0.5, 3.32, 0], [0.5, 3.32, 25], 0.045, 10);
  t.tubo('metalNegro', [0.62, 3.36, 0], [0.62, 3.36, 25], 0.03, 8);
  t.tubo('metalGris', [0, 3.1, 24.4], [12, 3.1, 24.4], 0.16, 14);
  t.tubo('metalGris', [0, 3.1, 24], [8.5, 3.1, 24], 0.1, 12);
  for (let z = 1; z < 25; z += 2.4) {
    t.aro('metalNegro', 0.14, 0.012, [7.6, 3.2, z]);
    t.tubo('metalNegro', [7.6, 3.33, z], [7.6, 3.5, z], 0.008);
  }
  // Bajantes de cable por el ladrillo
  for (const z of [2.6, 6.9, 13.9, 17.3]) t.tubo('metalGris', [0.03, 0.4, z], [0.03, 3.35, z], 0.014);
}

function paredesExteriores(t) {
  t.bloque('ladrillo', [-GROSOR, 0, 0], [0, 3.5, 25]);
  t.bloque('ladrillo', [0, 0, 25], [12, 3.5, 25 + GROSOR]);
  t.bloque('ladrillo', [12, 0, 0], [12 + GROSOR, 3.5, 25]);
  t.bloque('paredOscura', [0, 0, 24.985], [8.4, 0.12, 25]);
  t.bloque('paredOscura', [0, 0, 0], [0.015, 0.12, 25]);
  paredConHuecos(t, 'paredGris', {
    eje: 'x', fijo: -GROSOR, desde: 0, hasta: 12,
    huecos: [
      { desde: 3.1, hasta: 8.2, abajo: 0.12, arriba: 2.95 },
      { desde: 8.8, hasta: 10.4, arriba: 2.5 },
    ],
  });
}

function escaparate(t) {
  t.bloque('cristal', [3.1, 0.12, -0.07], [8.2, 2.95, -0.05]);
  for (const x of [3.12, 4.8, 6.5, 8.18]) t.perfil('metalNegro', [x, 0.12, -0.06], [x, 2.95, -0.06], 0.06);
  for (const y of [0.15, 2.3, 2.92]) t.perfil('metalNegro', [3.1, y, -0.06], [8.2, y, -0.06], 0.05);
}

// Hoja de la puerta principal. Gira sobre su bisagra; `hacia` es el lado del que queda el tirador.
function hojaPuerta(t, nombre, bisagra, hacia) {
  const [a, b] = [bisagra, bisagra + hacia * 0.725].toSorted((m, n) => m - n);
  t.movil(nombre, [bisagra, 0, -0.06], () => {
    t.bloque('cristal', [a, 0.05, -0.07], [b, 2.43, -0.05]);
    for (const x of [a + 0.025, b - 0.025]) t.perfil('metalNegro', [x, 0.03, -0.06], [x, 2.43, -0.06], 0.05);
    for (const y of [0.05, 2.41]) t.perfil('metalNegro', [a, y, -0.06], [b, y, -0.06], 0.05);
    t.tubo('cromo', [bisagra + hacia * 0.63, 0.85, 0.05], [bisagra + hacia * 0.63, 1.45, 0.05], 0.014);
  });
}

function entrada(t) {
  for (const x of [8.83, 10.37]) t.perfil('metalNegro', [x, 0, -0.06], [x, 2.5, -0.06], 0.07);
  t.perfil('metalNegro', [8.8, 2.47, -0.06], [10.4, 2.47, -0.06], 0.07);
  t.maquina('entrada', { x: 0, z: 0, giro: 0 }, () => {
    hojaPuerta(t, 'hojaIzquierda', 8.87, 1);
    hojaPuerta(t, 'hojaDerecha', 10.33, -1);
  });
  // Torno de acceso
  t.caja('metalGris', [0.28, 1, 0.9], [8.75, 0.5, 2.6]);
  t.caja('cromo', [0.3, 0.03, 0.92], [8.75, 1.01, 2.6]);
  for (const giro of [0, 2.1, 4.2]) {
    t.tubo('cromo', [8.9, 0.85, 2.6], [9.45, 0.85 + Math.sin(giro) * 0.4, 2.6 + Math.cos(giro) * 0.4], 0.018);
  }
  t.caja('pilotoRojo', [0.05, 0.008, 0.05], [8.75, 1.03, 2.3]);
}

function nevera(t, mat) {
  t.en(11.6, 1.2, -Math.PI / 2, () => {
    t.caja('metalNegro', [0.8, 2, 0.66], [0, 1, 0]);
    t.caja('nevera', [0.64, 1.45, 0.01], [0, 1.02, 0.332]);
    for (let y = 0.45; y < 1.7; y += 0.3) {
      t.caja('metalGris', [0.64, 0.015, 0.05], [0, y, 0.36]);
      for (let x = -0.26; x <= 0.27; x += 0.105) t.cilindro('plastico', 0.034, 0.19, [x, y + 0.1, 0.365], 'y', 8);
    }
    t.lamina(mat.rotulo(['HIERRO 24'], { color: '#e3c62b', fondo: '#101116', alto: 200 }), 0.64, 0.13, [0, 1.87, 0.335]);
  });
}

function columnas(t) {
  const m = LADO_COLUMNA / 2;
  for (const { x, z } of COLUMNAS) t.bloque('hormigon', [x - m, 0, z - m], [x + m, 3.5, z + m]);
}

function bloqueWc(t, mat) {
  const { x1, x2, z1, z2, puerta } = BLOQUE_WC;
  const d = puerta.z - puerta.ancho / 2;
  const h = puerta.z + puerta.ancho / 2;
  paredConHuecos(t, 'paredAzul', { eje: 'z', fijo: x1, desde: z1, hasta: z2, huecos: [{ desde: d, hasta: h, arriba: puerta.alto }] });
  t.bloque('paredAzul', [x1, 0, z1], [x2, 3.5, z1 + GROSOR]);
  t.bloque('paredAzul', [x1, 0, z2 - GROSOR], [x2, 3.5, z2]);
  // Interior: un cuarto de baño pequeño y oscuro
  t.bloque('paredGris', [x1 + GROSOR, 0, 7.6], [x2, 3.5, 7.68]);
  t.bloque('paredGris', [10.6, 0, 7.68], [10.68, 3.5, z2 - GROSOR]);
  t.caja('puertaBlanca', [0.38, 0.14, 0.5], [10.38, 0.86, 9.1]);
  t.caja('espejo', [0.01, 0.7, 0.5], [10.59, 1.55, 9.1]);
  // Marco y puerta. La mueve PuertaWc.js
  for (const z of [d, h]) t.perfil('metalNegro', [x1 + 0.05, 0, z], [x1 + 0.05, puerta.alto, z], 0.08);
  t.perfil('metalNegro', [x1 + 0.05, puerta.alto, d], [x1 + 0.05, puerta.alto, h], 0.08);
  t.maquina('wc', { x: x1 + 0.1, z: d + 0.03, giro: 0 }, () => {
    t.movil('puerta', [0, 0, 0], () => {
      t.caja('paredOscura', [0.045, 2.05, 0.84], [0, 1.03, 0.42]);
      t.tubo('cromo', [-0.05, 1.02, 0.74], [-0.05, 1.02, 0.62], 0.012);
    });
  });
  const cara = [0, -Math.PI / 2, 0];
  t.lamina(mat.rotulo(['W', 'C'], { color: '#e3c62b', ancho: 256, alto: 512 }), 0.42, 0.84, [x1 - 0.004, 1.75, 9.83], cara);
  const lema = ['DESCANSAR', 'TAMBIÉN', 'ES ENTRENAR'];
  t.lamina(mat.rotulo(lema, { color: '#c9c9d6', alto: 512 }), 2.2, 1.1, [x1 - 0.004, 2, 6.3], cara);
}

function luzEmergencia(t, mat, posicion, giro) {
  const rotulo = mat.rotulo(['SALIDA'], { color: '#d8ffe6', fondo: '#0c7a3c', ancho: 512, alto: 192, brillo: 0.9 });
  t.lamina(rotulo, 0.42, 0.16, posicion, giro);
  t.lamina(mat.haloVerde, 1.3, 0.9, posicion.map((n, i) => n + (i === 1 ? 0 : 0.01 * (i === 0 ? Math.sin(giro[1]) : Math.cos(giro[1])))), giro);
}

function puertaBlanca(t, mat) {
  t.bloque('puertaBlanca', [0, 0, 14.5], [0.05, 2.1, 15.5]);
  for (const z of [14.47, 15.53]) t.perfil('metalGris', [0.03, 0, z], [0.03, 2.13, z], 0.07);
  t.perfil('metalGris', [0.03, 2.13, 14.45], [0.03, 2.13, 15.55], 0.07);
  t.tubo('cromo', [0.1, 1.02, 15.35], [0.1, 1.02, 14.7], 0.016);
  luzEmergencia(t, mat, [0.012, 2.4, 15], [0, Math.PI / 2, 0]);
}

// Las ventanas dan a un patio interior y no se ve nada a través.
function ventana(t, x, z, giro) {
  t.en(x, z, giro, () => {
    t.caja('ventana', [1.1, 1.15, 0.01], [0, 2.02, 0.02]);
    for (const dx of [-0.57, 0, 0.57]) t.caja('puertaBlanca', [0.07, 1.27, 0.07], [dx, 2.02, 0.03]);
    for (const y of [1.42, 2.62]) t.caja('puertaBlanca', [1.28, 0.08, 0.09], [0, y, 0.04]);
    t.caja('puertaBlanca', [1.14, 0.035, 0.05], [0, 2.3, 0.03]);
  });
}

function cuadro(t, mat, x, z, giro) {
  t.en(x, z, giro, () => {
    t.caja('metalNegro', [0.86, 1.06, 0.04], [0, 2.05, 0.02]);
    t.caja('papel', [0.78, 0.98, 0.01], [0, 2.05, 0.042]);
    t.caja('acolchadoRojo', [0.4, 0.6, 0.02], [0, 1.98, 0.05]);
    for (const s of [-1, 1]) t.caja('acolchadoRojo', [0.2, 0.17, 0.02], [s * 0.24, 2.18, 0.05], [0, 0, s * -0.6]);
    t.lamina(mat.rotulo(['HIERRO', '24'], { color: '#e9e4d0', ancho: 256, alto: 256 }), 0.34, 0.34, [0, 2.02, 0.064]);
  });
}

function calle(t, mat) {
  t.bloque('hormigon', [-6, -0.12, -9], [18, -0.02, -0.12]);
  t.lamina(mat.calle, 26, 9, [6, 3.6, -9]);
  t.tubo('metalNegro', [5.4, 0, -5], [5.4, 4.6, -5], 0.05);
  t.caja('farola', [0.5, 0.08, 0.2], [5.4, 4.6, -4.8]);
}

export function construirLocal(t, mat) {
  t.zona('local');
  sueloYTecho(t);
  tuberias(t);
  paredesExteriores(t);
  columnas(t);
  escaparate(t);
  entrada(t);
  nevera(t, mat);
  bloqueWc(t, mat);
  puertaBlanca(t, mat);
  luzEmergencia(t, mat, [9.6, 2.72, 0.012], [0, 0, 0]);
  for (const x of [2.1, 3.7, 5.3]) ventana(t, x, 25, FONDO);
  for (const z of [22.6, 24]) ventana(t, 0, z, Math.PI / 2);
  cuadro(t, mat, 10.9, 25, FONDO);
  cuadro(t, mat, 0, 20.9, Math.PI / 2);
  t.zona('calle');
  calle(t, mat);
  t.zona('local');
}

