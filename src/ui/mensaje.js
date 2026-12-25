// Llamada del encargado: va mostrando sus frases y avisa para que se oigan.
// `alHablar(número)` devuelve los segundos que dura la grabación, o 0 si no hay.
const SEGUNDOS_POR_LETRA = 0.058;
const PAUSA = 0.7;
const PRIMERA_ESPERA = 1;

export class Mensaje {
  constructor({ alHablar, alCallar }) {
    Object.assign(this, { alHablar, alCallar, frases: [] });
    this.raiz = document.createElement('div');
    this.raiz.id = 'mensaje';
    this.raiz.innerHTML = '<strong>Mensaje del encargado</strong><p role="status"></p><button>Saltar mensaje</button>';
    this.raiz.hidden = true;
    this.texto = this.raiz.querySelector('p');
    this.raiz.querySelector('button').onclick = (e) => {
      e.currentTarget.blur();
      this.parar();
    };
    document.body.append(this.raiz);
  }

  empezar(frases) {
    this.parar();
    this.frases = [...frases];
    this.espera = PRIMERA_ESPERA;
    this.numero = 0;
  }

  parar() {
    this.frases = [];
    this.raiz.hidden = true;
    this.alCallar();
  }

  get hablando() {
    return !this.raiz.hidden;
  }

  actualizar(segundos) {
    if (!this.frases.length && !this.hablando) return;
    this.espera -= segundos;
    if (this.espera > 0) return;
    const frase = this.frases.shift();
    if (!frase) {
      this.parar();
      return;
    }
    this.raiz.hidden = false;
    this.texto.textContent = frase;
    const grabado = this.alHablar(this.numero++);
    this.espera = Math.max(grabado, frase.length * SEGUNDOS_POR_LETRA) + PAUSA;
  }
}
