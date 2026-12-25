// Baja la resolución si el ordenador no llega a los FPS mínimos.
const SEGUNDOS_MEDIDA = 1;
const MEDIDAS_LENTAS = 3;

export class ControlRendimiento {
  constructor({ escalaMaxima, escalaMinima, fpsMinimo, esperaInicial = 0 }, escalaPantalla = 1) {
    this.escala = Math.min(escalaMaxima, escalaPantalla);
    this.escalaMinima = escalaMinima;
    this.fpsMinimo = fpsMinimo;
    this.espera = esperaInicial;
    this.fps = 60;
    this.medidasLentas = 0;
    this.tiempo = 0;
    this.fotogramas = 0;
  }

  // Devuelve true si la escala ha cambiado y hay que ajustar el tamaño.
  medir(segundos) {
    if (segundos > 1) return false; // pestaña oculta o carga: no cuenta
    if (this.espera > 0) {
      this.espera -= segundos;
      return false;
    }
    this.tiempo += segundos;
    this.fotogramas++;
    if (this.tiempo < SEGUNDOS_MEDIDA) return false;
    this.fps = this.fotogramas / this.tiempo;
    this.tiempo = this.fotogramas = 0;
    // Un tirón suelto no cuenta: hacen falta varias medidas lentas seguidas.
    this.medidasLentas = this.fps < this.fpsMinimo ? this.medidasLentas + 1 : 0;
    if (this.medidasLentas < MEDIDAS_LENTAS || this.escala <= this.escalaMinima) return false;
    this.medidasLentas = 0;
    this.escala = Math.max(this.escalaMinima, this.escala * this.paso());
    return true;
  }

  // Cuanto más lento va, más baja de golpe.
  paso() {
    return Math.min(0.9, Math.max(0.6, Math.sqrt(this.fps / this.fpsMinimo)));
  }
}

// ¿Dibuja el procesador en vez de la tarjeta gráfica?
export function esGraficaLenta(nombre) {
  return /swiftshader|llvmpipe|basic render|software/i.test(nombre);
}
