// Guarda en el navegador la noche alcanzada y las opciones.
import { NOCHES, OPCIONES } from '../config.js';

const CLAVE = 'hierro24';

const limitar = (n, minimo, maximo) => Math.min(maximo, Math.max(minimo, n));

// Si lo guardado está roto o es de otra versión, usa los valores normales.
function revisar(datos) {
  const noche = Number.isInteger(datos?.noche) ? limitar(datos.noche, 1, NOCHES.length) : 1;
  const opciones = {};
  for (const [nombre, normal] of Object.entries(OPCIONES)) {
    const valor = datos?.opciones?.[nombre];
    const vale = typeof valor === typeof normal && (typeof valor !== 'number' || Number.isFinite(valor));
    opciones[nombre] = vale ? valor : normal;
  }
  return { noche, terminado: datos?.terminado === true, opciones };
}

export class Guardado {
  // El almacén se pasa como función: en modo privado, solo mencionarlo puede dar error.
  constructor(almacen = () => localStorage) {
    this.almacen = almacen;
    Object.assign(this, revisar(this.leer()));
  }

  leer() {
    try {
      return JSON.parse(this.almacen().getItem(CLAVE));
    } catch {
      return null;
    }
  }

  guardar() {
    const { noche, terminado, opciones } = this;
    try {
      this.almacen().setItem(CLAVE, JSON.stringify({ noche, terminado, opciones }));
    } catch {
      // Sin almacén se puede jugar igual; solo se pierde el progreso al cerrar.
    }
  }

  // Nunca baja: repetir una noche antigua no quita lo conseguido.
  superar(noche) {
    if (noche === NOCHES.length) this.terminado = true;
    this.noche = Math.max(this.noche, Math.min(NOCHES.length, noche + 1));
    this.guardar();
  }

  get hayPartida() {
    return this.noche > 1 || this.terminado;
  }
}
