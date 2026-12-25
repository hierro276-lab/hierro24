// Información y botones de la recepción.
import { aparatosEncendidos } from '../systems/bateria.js';
import { camarasOcupadas } from '../systems/equipo.js';
import { hayApagon } from '../systems/averias.js';
import { textoHora } from '../systems/reloj.js';

const LADOS = [['izquierda', 'A', 'Q'], ['derecha', 'D', 'E']];
const APARATOS = 5;

const HTML = `
  <div id="hora"><strong></strong><span></span></div>
  <div id="bateria">
    <div>Batería <strong></strong></div>
    <div id="gasto" role="img">${'<i></i>'.repeat(APARATOS + 1)}</div>
  </div>
  ${LADOS.map(([lado, puerta, luz]) => `
    <div class="mandos ${lado}">
      <button data-puerta="${lado}">Puerta <kbd>${puerta}</kbd></button>
      <button data-luz="${lado}">Luz <kbd>${luz}</kbd></button>
    </div>`).join('')}
  <button id="boton-rojo" data-luz="ventana" hidden>Foco del ventanal <kbd>R</kbd></button>
  <button id="abrir-monitor"><span>Cámaras</span> <kbd>Espacio</kbd></button>`;

function escribir(elemento, texto) {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}

export class Hud {
  constructor(acciones) {
    this.raiz = document.createElement('div');
    this.raiz.id = 'hud';
    this.raiz.innerHTML = HTML;
    document.body.append(this.raiz);
    const buscar = (selector) => this.raiz.querySelector(selector);
    this.hora = buscar('#hora strong');
    this.noche = buscar('#hora span');
    this.bateria = buscar('#bateria');
    this.porcentaje = buscar('#bateria strong');
    this.gasto = buscar('#gasto');
    this.monitor = buscar('#abrir-monitor');
    this.rojo = buscar('#boton-rojo');
    this.puertas = [...this.raiz.querySelectorAll('[data-puerta]')];
    this.luces = [...this.raiz.querySelectorAll('[data-luz]')];
    this.conectar(acciones);
  }

  conectar({ puerta, luz, monitor }) {
    for (const boton of this.puertas) boton.onclick = () => puerta(boton.dataset.puerta);
    for (const boton of this.luces) {
      const lado = boton.dataset.luz;
      boton.onpointerdown = (e) => {
        boton.setPointerCapture(e.pointerId);
        luz(lado, true);
      };
      boton.onpointerup = boton.onpointercancel = boton.onlostpointercapture = () => luz(lado, false);
      boton.oncontextmenu = (e) => e.preventDefault();
    }
    this.monitor.onclick = monitor;
  }

  // `visto` es la partida como la ve este jugador; `asiento`, su silla (null si juega solo).
  actualizar(estado, visto = estado, asiento = null) {
    escribir(this.hora, textoHora(estado));
    escribir(this.noche, `Noche ${estado.noche}`);
    escribir(this.porcentaje, `${Math.ceil(estado.bateria)} %`);
    this.bateria.classList.toggle('baja', estado.bateria <= 20);
    this.pintarGasto(estado);
    this.repartirMandos(estado, asiento);
    this.raiz.hidden = Boolean(estado.ataque || estado.escena || estado.escape);
    this.raiz.classList.toggle('con-monitor', visto.monitor.abierto);
    this.raiz.classList.toggle('sin-bateria', estado.sinBateria);
    this.raiz.classList.toggle('apagon', hayApagon(estado));
    this.raiz.classList.toggle('sin-camaras', estado.asedio.sinCamaras);
    this.rojo.hidden = !estado.asedio.boton;
    for (const b of this.puertas) b.setAttribute('aria-pressed', estado.puertas[b.dataset.puerta]);
    for (const b of this.luces) b.setAttribute('aria-pressed', estado.luces[b.dataset.luz]);
  }

  // Los mandos del compañero se ven, para saber qué tiene encendido, pero no se pueden usar.
  repartirMandos(estado, asiento) {
    for (const boton of this.raiz.querySelectorAll('.mandos button')) {
      const ajeno = Boolean(asiento) && (boton.dataset.puerta ?? boton.dataset.luz) !== asiento;
      if (boton.disabled !== ajeno) boton.disabled = ajeno;
      boton.parentElement.classList.toggle('ajenos', ajeno);
    }
    const ocupadas = camarasOcupadas(estado, asiento);
    this.monitor.disabled = ocupadas;
    escribir(this.monitor.firstElementChild, ocupadas ? 'Cámaras ocupadas' : 'Cámaras');
  }

  // La primera barra es el gasto fijo.
  pintarGasto(estado) {
    const nivel = estado.sinBateria ? 0 : aparatosEncendidos(estado) + 1;
    if (nivel === this.nivel) return;
    this.nivel = nivel;
    this.gasto.setAttribute('aria-label', `Gasto ${nivel} de ${APARATOS + 1}`);
    [...this.gasto.children].forEach((barra, i) => barra.classList.toggle('activa', i < nivel));
  }
}
