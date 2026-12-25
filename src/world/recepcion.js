// Puesto del jugador, dentro del bloque amarillo. Es inventado: no hay fotos.
import * as THREE from 'three';
import { RECEPCION, JUGADOR } from '../config.js';
import { paredConHuecos } from './local.js';

const FORRO = 0.05;
const HACIA_JUGADOR = Math.PI / 2;

function paredes(t) {
  const { x1, x2, z1, z2, cristal, puerta } = RECEPCION;
  const frente = [{ desde: cristal.z1, hasta: cristal.z2, abajo: cristal.y1, arriba: cristal.y2 }];
  const lado = [{ desde: puerta.x - puerta.ancho / 2, hasta: puerta.x + puerta.ancho / 2, arriba: puerta.alto }];
  const g = 0.12;
  paredConHuecos(t, 'paredAmarilla', { eje: 'z', fijo: x1, desde: z1, hasta: z2, huecos: frente });
  paredConHuecos(t, 'paredAmarilla', { eje: 'x', fijo: z1, desde: x1, hasta: x2, huecos: lado });
  paredConHuecos(t, 'paredAmarilla', { eje: 'x', fijo: z2 - g, desde: x1, hasta: x2, huecos: lado });
  // Forro interior oscuro
  paredConHuecos(t, 'paredGris', { eje: 'z', fijo: x1 + g, grosor: FORRO, desde: z1 + g, hasta: z2 - g, huecos: frente });
  paredConHuecos(t, 'paredGris', { eje: 'x', fijo: z1 + g, grosor: FORRO, desde: x1 + g, hasta: x2, huecos: lado });
  paredConHuecos(t, 'paredGris', { eje: 'x', fijo: z2 - g - FORRO, grosor: FORRO, desde: x1 + g, hasta: x2, huecos: lado });
  t.bloque('hormigon', [x1 + g, 3, z1 + g], [x2, 3.06, z2 - g]);
}

function cristalera(t) {
  const { x1, cristal: c } = RECEPCION;
  const x = x1 + 0.08;
  // Lo que se rompe en la última noche va en su propia zona (ver Ventana.js)
  t.zona('ventanal');
  t.bloque('cristal', [x - 0.01, c.y1, c.z1], [x + 0.01, c.y2, c.z2]);
  t.perfil('metalNegro', [x, c.y1, (c.z1 + c.z2) / 2], [x, c.y2, (c.z1 + c.z2) / 2], 0.06);
  t.zona('recepcion');
  for (const z of [c.z1, c.z2]) t.perfil('metalNegro', [x, c.y1, z], [x, c.y2, z], 0.06);
  for (const y of [c.y1, c.y2]) t.perfil('metalNegro', [x, y, c.z1], [x, y, c.z2], 0.06);
}

// Marco, cajón de la persiana y caja de los botones. Lo que se mueve está en puertas.js.
function puerta(t, mat, z, haciaDentro, letra) {
  const { puerta: p } = RECEPCION;
  const zMarco = z - haciaDentro * 0.08;
  const [izq, der] = [p.x - p.ancho / 2, p.x + p.ancho / 2];
  for (const x of [izq, der]) t.perfil('metalAmarillo', [x, 0, zMarco], [x, p.alto, zMarco], 0.1);
  t.perfil('metalAmarillo', [izq - 0.05, p.alto, zMarco], [der + 0.05, p.alto, zMarco], 0.1);
  t.caja('metalNegro', [p.ancho + 0.3, 0.3, 0.26], [p.x, p.alto + 0.22, z + haciaDentro * 0.16]);
  const zPared = z + haciaDentro * 0.05;
  const xBotones = izq - 0.26;
  t.caja('metalGris', [0.22, 0.36, 0.06], [xBotones, 1.35, zPared]);
  const giro = [0, haciaDentro > 0 ? 0 : Math.PI, 0];
  t.lamina(mat.rotulo([letra], { color: '#e3c62b', ancho: 512, alto: 128 }), 0.6, 0.15, [xBotones - 0.02, 1.7, zPared], giro);
}

function mostrador(t) {
  const { z1, z2 } = RECEPCION;
  t.bloque('paredOscura', [8.67, 0, z1 + 0.18], [9.15, 0.98, z2 - 0.18]);
  t.bloque('madera', [8.67, 0.98, z1 + 0.18], [9.25, 1.03, z2 - 0.18]);
  // Botes, toallas y folletos
  for (let i = 0; i < 5; i++) t.cilindro(i % 2 ? 'plastico' : 'metalAmarillo', 0.045, 0.2, [8.9, 1.13, 13.5 + i * 0.12], 'y', 14);
  for (let i = 0; i < 4; i++) t.cojin([0.3, 0.05, 0.4], [8.95, 1.06 + i * 0.05, 17.35], [0, i * 0.04, 0], 'papel');
  t.caja('papel', [0.2, 0.03, 0.15], [9, 1.045, 14.6], [0, 0.4, 0]);
}

function mesa(t, mat) {
  let imagen;
  t.bloque('madera', [9.75, 0.86, 14.45], [10.35, 0.9, 16.55]);
  for (const z of [14.5, 16.5]) for (const x of [9.8, 10.3]) t.perfil('metalNegro', [x, 0, z], [x, 0.86, z], 0.05);
  // Monitor antiguo de las cámaras
  t.en(9.98, 16.1, HACIA_JUGADOR + 0.45, () => {
    t.caja('plastico', [0.5, 0.4, 0.1], [0, 1.15, 0.1]);
    t.caja('plastico', [0.4, 0.32, 0.3], [0, 1.14, -0.08]);
    t.caja('plastico', [0.3, 0.05, 0.28], [0, 0.92, 0]);
    const pantalla = mat.rotulo(['HIERRO 24', 'TURNO DE NOCHE', '6 CÁMARAS'], {
      color: '#8fe0b4', fondo: '#0b2119', ancho: 512, alto: 384, fuente: 'Consolas, monospace', escala: 0.5, brillo: 0.9,
    });
    imagen = t.lamina(pantalla, 0.42, 0.31, [0, 1.155, 0.152]);
  });
  t.caja('plastico', [0.16, 0.025, 0.44], [10.2, 0.915, 15.45]);
  // Taza, radio, libreta y linterna
  t.cilindro('metalAmarillo', 0.04, 0.1, [10.12, 0.95, 14.98], 'y', 18);
  t.aro('metalAmarillo', 0.028, 0.007, [10.12, 0.95, 14.93], [0, HACIA_JUGADOR, 0]);
  t.caja('metalGris', [0.12, 0.17, 0.3], [9.88, 0.985, 14.72], [0, -0.25, 0]);
  t.tubo('cromo', [9.86, 1.07, 14.62], [9.82, 1.4, 14.5], 0.004, 5);
  t.caja('papel', [0.2, 0.015, 0.28], [10.16, 0.908, 15.98], [0, 0.2, 0]);
  return imagen;
}

function decoracion(t, mat) {
  const { z1, z2 } = RECEPCION;
  // Cuadro eléctrico y llaves junto a la puerta derecha
  t.caja('metalGris', [0.4, 0.55, 0.1], [9, 1.75, z1 + 0.22]);
  t.caja('pilotoVerde', [0.02, 0.02, 0.01], [9.12, 1.95, z1 + 0.275]);
  for (let i = 0; i < 6; i++) t.tubo('cromo', [11.25 + i * 0.09, 1.65, z1 + 0.19], [11.25 + i * 0.09, 1.55, z1 + 0.19], 0.008, 5);
  const horario = mat.rotulo(['HORARIO', 'L-V  06:00 - 00:00', 'S-D  09:00 - 22:00', 'NO ABRIR A NADIE'], { fondo: '#cfc7b0', color: '#22232a', ancho: 384, alto: 512, escala: 0.6 });
  t.lamina(horario, 0.42, 0.56, [8.98, 1.75, z2 - 0.178], [0, Math.PI, 0.03]);
  t.lamina(mat.rotulo(['ÚLTIMA', 'SERIE'], { fondo: '#a88f1a', color: '#17181c', ancho: 384, alto: 512 }), 0.4, 0.54, [11.4, 1.7, z2 - 0.178], [0, Math.PI, 0]);
}

function carteles(t, mat) {
  const { x1, z1, z2, cristal } = RECEPCION;
  const centro = (z1 + z2) / 2;
  const frase = mat.rotulo(['UNA MÁS. SIEMPRE UNA MÁS.'], { color: '#141414', ancho: 2048, alto: 256 });
  t.lamina(frase, 4.5, 0.56, [x1 - 0.004, (cristal.y2 + 3.4) / 2, centro], [0, -Math.PI / 2, 0]);
  const vertical = mat.rotulo(['HOY', 'NO SE', 'DESCANSA'], { color: '#141414', ancho: 512, alto: 512 });
  t.lamina(vertical, 1.15, 1.15, [9.2, 2.1, z2 + 0.004]);
}

function pasillo(t, mat) {
  const zPared = 11.5;
  for (let i = 0; i < 4; i++) {
    const x = 11.72 - i * 0.42;
    if (x < 10.95) t.caja('metalNegro', [0.4, 1.8, 0.02], [x, 0.95, zPared + 0.01]);
    else t.caja('paredAzul', [0.4, 1.8, 0.3], [x, 0.95, zPared + 0.15]);
    t.caja('cromo', [0.02, 0.1, 0.02], [x + 0.13, 1, zPared + (x < 10.95 ? 0.03 : 0.31)]);
  }
  t.cilindro('acolchadoRojo', 0.08, 0.5, [8.75, 0.95, zPared + 0.12], 'y');
  t.lamina(mat.rotulo(['SOLO PERSONAL'], { color: '#e3c62b', fondo: '#17181c', alto: 200 }), 0.8, 0.16, [10.4, 2.6, RECEPCION.z1 - 0.004], [0, Math.PI, 0]);
}

export function construirRecepcion(t, mat) {
  t.zona('recepcion');
  paredes(t);
  cristalera(t);
  puerta(t, mat, RECEPCION.z1 + 0.12, 1, 'PASILLO');
  puerta(t, mat, RECEPCION.z2 - 0.12, -1, 'PIERNA');
  mostrador(t);
  const pantalla = mesa(t, mat);
  decoracion(t, mat);
  carteles(t, mat);
  pasillo(t, mat);
  return pantalla;
}

export function crearCamaraJugador() {
  const camara = new THREE.PerspectiveCamera(JUGADOR.campoVision, 1, 0.05, 220);
  camara.rotation.order = 'YXZ';
  camara.position.set(JUGADOR.x, JUGADOR.y, JUGADOR.z);
  return camara;
}
