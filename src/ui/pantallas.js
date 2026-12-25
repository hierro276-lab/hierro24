// Pantalla que tapa el juego: menús, notas y finales. Muestra lo que le pidan.
const ESPERA_FOCO = 700;

function crear(etiqueta, texto, clase = '') {
  return Object.assign(document.createElement(etiqueta), { textContent: texto, className: clase });
}

export class Pantalla {
  constructor() {
    this.raiz = crear('div', '');
    this.raiz.id = 'pantalla';
    this.raiz.hidden = true;
    this.raiz.addEventListener('keydown', (e) => this.moverFoco(e));
    document.body.append(this.raiz);
  }

  // botones: [{ texto, accion }]. contenido: un elemento propio, como las opciones.
  // `conCalma` evita que una tecla pulsada jugando active el botón sin querer.
  mostrar({ titulo, texto = [], aviso = '', botones = [], contenido = null, clase = '', conCalma = false }) {
    clearTimeout(this.espera);
    this.raiz.className = clase;
    const caja = crear('div', '', 'caja');
    caja.append(crear('h1', titulo), ...texto.map((t) => crear('p', t)));
    if (aviso) caja.append(crear('p', aviso, 'aviso'));
    if (contenido) caja.append(contenido);
    const fila = crear('div', '', 'botones');
    this.botones = botones.map(({ texto: t, accion }) => Object.assign(crear('button', t), { onclick: accion }));
    fila.append(...this.botones);
    caja.append(fila);
    this.raiz.replaceChildren(caja);
    this.raiz.hidden = false;
    document.activeElement?.blur();
    this.espera = setTimeout(() => this.botones[0]?.focus(), conCalma ? ESPERA_FOCO : 0);
  }

  // Flechas arriba y abajo para recorrer el menú sin ratón.
  moverFoco(e) {
    const paso = { ArrowDown: 1, ArrowUp: -1 }[e.code];
    if (!paso) return;
    e.preventDefault();
    const elementos = [...this.raiz.querySelectorAll('input, button')];
    const siguiente = elementos.indexOf(document.activeElement) + paso;
    elementos[(siguiente + elementos.length) % elementos.length].focus();
  }

  ocultar() {
    clearTimeout(this.espera);
    this.raiz.hidden = true;
    document.activeElement?.blur();
  }

  get visible() {
    return !this.raiz.hidden;
  }
}
