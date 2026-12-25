// Por dónde se puede andar. Se saca de las piezas del gimnasio, así que sirve aunque cambien las máquinas.
import { ESCAPE, SALA } from '../config.js';

const CASILLA = 0.1;
const ALTURAS = [0.25, 1.5]; // lo que quede entre estas alturas estorba
const COLUMNAS = Math.ceil(SALA.ancho / CASILLA);
const FILAS = Math.ceil(SALA.largo / CASILLA);

export class Suelo {
  constructor() {
    this.ocupado = new Uint8Array(COLUMNAS * FILAS);
  }

  // Marca un triángulo recorriéndolo por dentro a pasos más pequeños que una casilla.
  marcar(a, b, c) {
    const [abajo, arriba] = ALTURAS;
    if (Math.max(a[1], b[1], c[1]) < abajo || Math.min(a[1], b[1], c[1]) > arriba) return;
    const lado = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const pasos = Math.max(1, Math.ceil(Math.max(lado(a, b), lado(b, c), lado(c, a)) / (CASILLA * 0.7)));
    for (let i = 0; i <= pasos; i++) {
      for (let j = 0; j <= pasos - i; j++) {
        const [u, v] = [i / pasos, j / pasos];
        const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v;
        if (y < abajo || y > arriba) continue;
        this.ocupar(a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v);
      }
    }
  }

  ocupar(x, z) {
    const [columna, fila] = [Math.floor(x / CASILLA), Math.floor(z / CASILLA)];
    if (columna >= 0 && columna < COLUMNAS && fila >= 0 && fila < FILAS) this.ocupado[fila * COLUMNAS + columna] = 1;
  }

  // ¿Cabe una persona de pie en ese punto? No deja salir a la calle.
  libre(x, z) {
    const { radio } = ESCAPE;
    if (x < radio || x > SALA.ancho - radio || z < ESCAPE.tope || z > SALA.largo - radio) return false;
    const casillas = Math.ceil(radio / CASILLA);
    const [columna, fila] = [Math.floor(x / CASILLA), Math.floor(z / CASILLA)];
    for (let f = -casillas; f <= casillas; f++) {
      for (let c = -casillas; c <= casillas; c++) {
        const centro = [(columna + c + 0.5) * CASILLA - x, (fila + f + 0.5) * CASILLA - z];
        if (Math.hypot(...centro) < radio && this.ocupado[(fila + f) * COLUMNAS + columna + c]) return false;
      }
    }
    return true;
  }
}
