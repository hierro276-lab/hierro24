// Pantalla de cámaras: datos de la imagen y mapa para elegir cámara.
import { BLOQUE_WC, CAMARAS, COLUMNAS, LADO_COLUMNA, RECEPCION, SALA } from '../config.js';
import { camaraCortada } from '../systems/camaras.js';
import { textoHora } from '../systems/reloj.js';

const rectangulo = ({ x1, x2, z1, z2 }, clase) => `<rect class="${clase}" x="${x1}" y="${z1}" width="${x2 - x1}" height="${z2 - z1}"/>`;

function dibujoMapa() {
  const columnas = COLUMNAS.map(({ x, z }) => `<rect class="columna" x="${x - LADO_COLUMNA / 2}" y="${z - LADO_COLUMNA / 2}" width="${LADO_COLUMNA}" height="${LADO_COLUMNA}"/>`);
  return `<svg viewBox="-0.2 -0.2 ${SALA.ancho + 0.4} ${SALA.largo + 0.4}" aria-hidden="true">
    ${rectangulo({ x1: 0, x2: SALA.ancho, z1: 0, z2: SALA.largo }, 'sala')}
    ${rectangulo(BLOQUE_WC, 'bloque')}
    ${rectangulo(RECEPCION, 'puesto')}
    ${columnas.join('')}
    <text x="10.25" y="16">TÚ</text>
  </svg>`;
}

function botonCamara({ nombre, posicion: [x, , z] }, i) {
  const izquierda = (x / SALA.ancho) * 100;
  const arriba = (z / SALA.largo) * 100;
  return `<button data-camara="${i + 1}" aria-label="Cámara ${i + 1}: ${nombre}" style="left:${izquierda}%;top:${arriba}%">${i + 1}</button>`;
}

export class Monitor {
  constructor({ camara, monitor }) {
    this.raiz = document.createElement('div');
    this.raiz.id = 'monitor';
    this.raiz.innerHTML = `
      <div id="datos-camara"><span class="grabando">REC</span><strong></strong><time></time></div>
      <p id="sin-senal">SIN SEÑAL</p>
      <div id="mapa">${dibujoMapa()}${CAMARAS.map(botonCamara).join('')}</div>
      <button id="cerrar-monitor">Cerrar cámaras <kbd>Espacio</kbd></button>`;
    document.body.append(this.raiz);
    this.nombre = this.raiz.querySelector('strong');
    this.hora = this.raiz.querySelector('time');
    this.botones = [...this.raiz.querySelectorAll('[data-camara]')];
    for (const boton of this.botones) boton.onclick = () => camara(Number(boton.dataset.camara));
    this.raiz.querySelector('#cerrar-monitor').onclick = monitor;
  }

  actualizar(estado) {
    const { abierto, camara } = estado.monitor;
    this.raiz.classList.toggle('abierto', abierto);
    if (!abierto) return;
    this.raiz.classList.toggle('cortada', camaraCortada(estado));
    this.botones.forEach((b, i) => b.classList.toggle('averiada', Boolean(camaraCortada(estado, i + 1))));
    const hora = textoHora(estado);
    if (this.hora.textContent !== hora) this.hora.textContent = hora;
    if (this.camara === camara) return;
    this.camara = camara;
    this.nombre.textContent = `CÁM ${camara} · ${CAMARAS[camara - 1].nombre}`;
    for (const b of this.botones) b.setAttribute('aria-pressed', Number(b.dataset.camara) === camara);
  }
}
