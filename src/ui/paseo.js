// Controles para salir andando: W A S D o flechas, y las flechas o el ratón (visionRaton.js) para girar.
// También un botón para pantallas táctiles.
const TECLAS = {
  KeyW: ['avance', 1], ArrowUp: ['avance', 1], KeyS: ['avance', -1], ArrowDown: ['avance', -1],
  KeyD: ['lado', 1], KeyA: ['lado', -1], ArrowRight: ['gira', 1], ArrowLeft: ['gira', -1],
};
const limitar = (n) => Math.min(1, Math.max(-1, n));

export class Paseo {
  // `activo()` dice si ahora se anda.
  constructor({ alRecoger, activo }) {
    this.activo = activo;
    this.pulsadas = new Set();
    this.raiz = document.createElement('div');
    this.raiz.id = 'paseo';
    this.raiz.hidden = true;
    this.raiz.innerHTML = `<p><i aria-hidden="true">➤</i> <span></span></p><small>Anda con <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> y mira con el ratón. <b></b></small>
      <button id="andar">Andar</button><button id="recoger">Recoger el maletín <kbd>E</kbd></button>`;
    const buscar = (selector) => this.raiz.querySelector(selector);
    [this.flecha, this.texto, this.recoger, this.boton, this.cursor] = ['i', 'span', '#recoger', '#andar', 'b'].map(buscar);
    this.recoger.onclick = alRecoger;
    this.boton.onpointerdown = () => this.pulsadas.add('KeyW');
    this.boton.onpointerup = this.boton.onpointerleave = this.boton.onpointercancel = () => this.pulsadas.delete('KeyW');
    this.boton.oncontextmenu = (e) => e.preventDefault();
    document.body.append(this.raiz);
    addEventListener('keydown', (e) => {
      if (!this.activo() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (TECLAS[e.code]) this.pulsadas.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
      if (e.code === 'KeyE' && !e.repeat) alRecoger();
    });
    addEventListener('keyup', (e) => this.pulsadas.delete(e.code));
    addEventListener('blur', () => this.soltar());
  }

  soltar() {
    this.pulsadas.clear();
  }

  get mandos() {
    const mandos = { avance: 0, lado: 0, gira: 0 };
    for (const tecla of this.pulsadas) {
      const [que, cuanto] = TECLAS[tecla];
      mandos[que] = limitar(mandos[que] + cuanto);
    }
    return mandos;
  }

  // rumbo: grados hasta el maletín, positivo a la izquierda.
  actualizar(visible, { metros = 0, rumbo = 0, cerca = false, atrapado = false } = {}) {
    this.raiz.hidden = !visible;
    if (!visible) return;
    const texto = cerca ? 'Alguien ha dejado un maletín en la puerta' : `Sal por la puerta principal · ${Math.ceil(metros)} m`;
    if (this.texto.textContent !== texto) this.texto.textContent = texto;
    const ayuda = atrapado ? 'Esc: soltar el cursor y opciones' : 'Haz clic para mirar con el ratón';
    if (this.cursor.textContent !== ayuda) this.cursor.textContent = ayuda;
    this.flecha.style.rotate = `${-90 - rumbo}deg`;
    this.flecha.hidden = cerca;
    this.recoger.hidden = !cerca;
  }
}
