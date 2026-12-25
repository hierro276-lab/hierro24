// Orden de las pantallas: aviso, menú, partida, pausa, notas y final.
import { NOCHES } from './config.js';
import { FINAL, NOTAS } from './textos.js';
import { textoHora } from './systems/reloj.js';
import { FlujoEquipo } from './FlujoEquipo.js';
import { Pantalla } from './ui/pantallas.js';
import { crearOpciones } from './ui/opciones.js';

export class Flujo {
  constructor(juego, guardado) {
    Object.assign(this, { juego, guardado });
    this.pantalla = new Pantalla();
    this.lugar = 'aviso';
    this.dos = new FlujoEquipo(this);
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !e.repeat) this.alPulsarEscape();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.lugar === 'juego' && !this.equipo.activo) this.pausa();
    });
  }

  get equipo() {
    return this.juego.equipo;
  }

  get jugando() {
    return this.lugar === 'juego';
  }

  ver(lugar, datos) {
    this.lugar = lugar;
    document.body.classList.add('en-menu');
    this.pantalla.mostrar({ clase: lugar, ...datos });
  }

  aviso() {
    this.ver('aviso', {
      titulo: 'ANTES DE ENTRAR',
      texto: ['Este juego tiene sustos, sonidos fuertes y destellos. Puedes suavizarlos en Opciones.', 'Se juega mejor con auriculares.'],
      botones: [{ texto: 'Entendido', accion: () => { this.juego.sonido.activar(); this.menu(); } }],
    });
  }

  menu() {
    const { noche, hayPartida } = this.guardado;
    this.equipo.salir();
    this.juego.prepararMenu();
    const botones = [
      { texto: 'Nueva partida', accion: () => this.jugar(1) },
      { texto: 'Jugar con un amigo', accion: () => this.dos.entrada() },
      { texto: 'Opciones', accion: () => this.opciones(() => this.menu()) },
    ];
    if (hayPartida) botones.unshift({ texto: `Continuar · Noche ${noche}`, accion: () => this.jugar(noche) });
    this.ver('menu', { titulo: 'HIERRO 24', texto: ['Turno de noche. Aguanta en recepción hasta las 06:00.', 'El Chipi sigue entrenando.'], botones });
  }

  // `repite`: ya la ha empezado antes, así que se salta la escena del principio.
  jugar(noche, repite = false) {
    this.pantalla.ocultar();
    document.body.classList.remove('en-menu');
    this.lugar = 'juego';
    if (this.equipo.manda) this.equipo.enviar({ que: 'empezar', noche, repite });
    this.juego.empezar(noche, repite);
  }

  // Jugando dos se para para los dos. `delOtro`: la ha pedido el compañero.
  pausa(delOtro = false) {
    if (!delOtro) this.equipo.enviar({ que: 'pausa' });
    this.juego.pausar(true);
    this.ver('pausa', {
      titulo: 'PAUSA',
      texto: [`Noche ${this.juego.estado.noche} · ${textoHora(this.juego.estado)}`, ...(delOtro ? ['Tu compañero ha parado la partida.'] : [])],
      botones: [
        { texto: 'Seguir', accion: () => this.seguir() },
        { texto: 'Opciones', accion: () => this.opciones(() => this.pausa()) },
        ...this.siManda({ texto: 'Repetir la noche', accion: () => this.jugar(this.juego.estado.noche, true) }),
        { texto: 'Salir al menú', accion: () => this.menu() },
      ],
    });
  }

  // Jugando dos, empezar y repetir noches solo lo decide quien creó la sala.
  siManda(boton) {
    return this.equipo.manda ? [boton] : [];
  }

  get espera() {
    return this.equipo.manda ? '' : 'Tu compañero decide cuándo seguir. Espera…';
  }

  seguir(delOtro = false) {
    if (!delOtro) this.equipo.enviar({ que: 'seguir' });
    this.pantalla.ocultar();
    document.body.classList.remove('en-menu');
    this.lugar = 'juego';
    this.juego.pausar(false);
    this.juego.vision.atrapar();
  }

  // `volver` es la pantalla desde la que se ha entrado.
  opciones(volver) {
    this.volver = volver;
    const contenido = crearOpciones(this.guardado.opciones, (nombre, valor) => {
      this.guardado.opciones[nombre] = valor;
      this.guardado.guardar();
      this.juego.aplicarOpciones();
    });
    this.juego.sonido.pausar(false); // para ajustar el volumen de oído
    const { lugar } = this;
    this.ver('opciones', { titulo: 'OPCIONES', contenido, clase: `opciones desde-${lugar}`, botones: [{ texto: 'Volver', accion: volver }] });
  }

  terminar(resultado) {
    if (resultado === 'superada') this.superada();
    else this.derrota();
  }

  derrota() {
    const { estado } = this.juego;
    this.ver('derrota', {
      titulo: 'ÚLTIMA SERIE',
      texto: [`El Chipi ${this.equipo.activo ? 'os' : 'te'} ha encontrado a las ${textoHora(estado)}.`],
      aviso: this.espera,
      conCalma: true,
      botones: [
        ...this.siManda({ texto: 'Intentarlo otra vez', accion: () => this.jugar(estado.noche, true) }),
        { texto: 'Salir al menú', accion: () => this.menu() },
      ],
    });
  }

  superada() {
    const { noche } = this.juego.estado;
    this.guardado.superar(noche);
    const siguiente = noche === NOCHES.length ? () => this.final() : () => this.nota(noche);
    this.ver('superada', { titulo: '06:00', texto: [`${this.equipo.activo ? 'Habéis' : 'Has'} aguantado la noche ${noche}.`], conCalma: true, botones: [{ texto: 'Seguir', accion: siguiente }] });
  }

  nota(noche) {
    this.ver('nota', {
      ...NOTAS[noche - 1],
      texto: [...NOTAS[noche - 1].texto, ...(this.espera ? [this.espera] : [])],
      botones: [
        ...this.siManda({ texto: `Empezar la noche ${noche + 1}`, accion: () => this.jugar(noche + 1) }),
        { texto: 'Salir al menú', accion: () => this.menu() },
      ],
    });
  }

  final() {
    this.ver('final', { ...FINAL, conCalma: true, botones: [{ texto: 'Volver al menú', accion: () => this.menu() }] });
  }

  // Al soltar el cursor con Escape se para, para poder ir a Opciones o seguir con un clic.
  cursorSuelto() {
    this.pausa();
    this.sueltoEn = performance.now();
  }

  alPulsarEscape() {
    if (performance.now() - (this.sueltoEn ?? -Infinity) < 300) return; // es la misma pulsación
    if (this.lugar === 'juego' && !this.juego.estado.ataque) this.pausa();
    else if (this.lugar === 'pausa') this.seguir();
    else if (this.lugar === 'opciones') this.volver();
    else if (this.lugar === 'sala') this.menu();
  }
}
