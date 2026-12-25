// «NOCHE 2 · 00:00», unos segundos al empezar. No para la partida.
export class Cartel {
  constructor() {
    this.raiz = document.createElement('div');
    this.raiz.id = 'cartel';
    this.raiz.hidden = true;
    this.raiz.onanimationend = () => { this.raiz.hidden = true; };
    document.body.append(this.raiz);
  }

  mostrar(noche) {
    this.raiz.innerHTML = `<strong>NOCHE ${noche}</strong><span>00:00</span>`;
    this.raiz.hidden = true;
    this.raiz.getBoundingClientRect(); // reinicia la animación
    this.raiz.hidden = false;
  }
}
