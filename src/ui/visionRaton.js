// Al andar, el ratón gira la vista: el cursor se esconde y queda atrapado en el juego.
// Con Escape se suelta. En pantallas táctiles, o si el navegador no deja atraparlo, se arrastra el dedo o el ratón.
const SALTO_MAXIMO = 200; // píxeles: a veces el navegador manda un movimiento enorme que no es real

export class VisionRaton {
  // `activo()` dice si ahora se anda. `alSoltar` se llama cuando el jugador recupera el cursor.
  constructor(lienzo, { activo, alSoltar }) {
    Object.assign(this, { lienzo, activo, alSoltar, x: 0, y: 0 });
    lienzo.addEventListener('pointermove', (e) => this.mover(e));
    // El navegador solo deja atrapar el cursor justo después de un clic o una tecla.
    lienzo.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') this.atrapar();
    });
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' && !e.repeat) this.atrapar();
    });
    document.addEventListener('pointerlockchange', () => this.cambiar());
  }

  get atrapado() {
    return document.pointerLockElement === this.lienzo;
  }

  async atrapar() {
    if (this.atrapado || !this.activo()) return;
    try {
      await this.lienzo.requestPointerLock?.();
    } catch {
      // Recién soltado, el navegador hace esperar un segundo: se vuelve a probar con el siguiente clic.
    }
  }

  soltar() {
    if (this.atrapado) document.exitPointerLock();
  }

  cambiar() {
    this.x = this.y = 0;
    // Si se ha cambiado de ventana no es que haya querido parar.
    if (!this.atrapado && this.activo() && document.hasFocus()) this.alSoltar();
    if (this.atrapado && !this.activo()) this.soltar();
  }

  mover({ movementX, movementY, buttons }) {
    if (!this.activo() || (!this.atrapado && !buttons)) return;
    if (Math.max(Math.abs(movementX), Math.abs(movementY)) > SALTO_MAXIMO) return;
    this.x += movementX;
    this.y += movementY;
  }

  // Lo que se ha movido desde la última vez, en píxeles.
  recoger() {
    const { x, y } = this;
    this.x = this.y = 0;
    return { x, y };
  }
}
