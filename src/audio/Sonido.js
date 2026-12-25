// Sonido del juego: une el ambiente, la música, la voz, los efectos y el susto.
import { ASEDIO, MUSICA, RETUMBE } from '../config.js';
import { Ambiente, crearSala } from './ambiente.js';
import { prepararChapa } from './chapa.js';
import { Cuerpo } from './cuerpo.js';
import { EFECTOS } from './efectos.js';
import { Espacio } from './espacio.js';
import { tocarMusica, tocarSilbato } from './musica.js';
import { crearTope } from './tope.js';
import { Voz } from './voz.js';
import { cargarAudio, reproducir } from './grabaciones.js';
import { VOCES } from '../guion.js';
import { Susto } from './susto.js';

const CORTE = 0.03; // segundos de bajada, para que no suene un chasquido

export class Sonido {
  constructor(opciones) {
    this.opciones = opciones;
    this.pausado = false;
  }

  // El navegador solo deja sonar después de que el jugador pulse algo.
  activar() {
    if (!this.ctx) this.preparar();
    this.revisarPausa();
  }

  preparar() {
    this.ctx = new AudioContext();
    this.general = this.ctx.createGain();
    this.tope = crearTope(this.ctx);
    this.general.connect(this.tope.entrada);
    this.tope.salida.connect(this.ctx.destination);
    this.sala = crearSala(this.ctx);
    this.sala.connect(this.general);
    // Deja subir mucho los efectos sin que el sonido se rompa.
    this.limitador = new DynamicsCompressorNode(this.ctx, { threshold: -6, ratio: 14, attack: 0.002, release: 0.12 });
    this.limitador.connect(this.general);
    this.abrirEfectos();
    prepararChapa(this.ctx);
    const alFondo = new Espacio(this.ctx, this.general, this.sala).punto({ lado: -0.15, distancia: 6 });
    this.ambiente = new Ambiente(this.ctx, this.general, new Cuerpo(this.ctx, this.general, alFondo));
    this.ambiente.ponerCinta().catch((error) => console.error('No se ha podido crear la música:', error));
    this.voz = new Voz(this.ctx, this.general);
    this.gritos = new Susto(this.ctx, this.general);
    this.dialogos = {};
    for (const voz of Object.keys(VOCES)) cargarAudio(this.ctx, `voz/dialogos/${voz}.wav`).then((buffer) => { this.dialogos[voz] = buffer; });
    this.ajustar();
    document.addEventListener('visibilitychange', () => this.revisarPausa());
  }

  ajustar() {
    if (!this.ctx) return;
    this.general.gain.value = this.opciones.volumen;
    this.ambiente.canalMusica.gain.value = this.opciones.musica * MUSICA.fuerza;
  }

  pausar(pausado) {
    this.pausado = pausado;
    this.revisarPausa();
  }

  revisarPausa() {
    if (!this.ctx) return;
    if (this.pausado || document.hidden) this.ctx.suspend();
    else this.ctx.resume();
  }

  // `mezcla` sale de systems/mezcla.js.
  actualizar(mezcla, hayCorriente) {
    this.ambiente?.actualizar(mezcla, hayCorriente);
  }

  // Canal de los efectos. Se cambia entero para callarlos todos a la vez.
  abrirEfectos() {
    this.canalEfectos?.disconnect();
    this.canalEfectos = this.ctx.createGain();
    this.canalEfectos.gain.value = this.fuerte ? ASEDIO.volumen : 1;
    this.canalEfectos.connect(this.limitador);
    this.espacio = new Espacio(this.ctx, this.canalEfectos, this.sala);
  }

  // En el asedio todo suena más fuerte, porque solo queda el oído.
  subirEfectos(fuerte) {
    this.fuerte = fuerte;
    if (this.ctx) this.canalEfectos.gain.setTargetAtTime(fuerte ? ASEDIO.volumen : 1, this.ctx.currentTime, 0.3);
  }

  callarEfectos() {
    if (this.ctx) this.abrirEfectos();
  }

  // Jugando dos, la partida sigue con la pestaña oculta. Lo que pase entonces no se oye al volver.
  get sordo() {
    return !this.ctx || document.hidden;
  }

  // `desde` es { lado, distancia }. Sin él, suena en la mesa.
  efecto(nombre, desde = {}) {
    if (this.sordo) return;
    const punto = this.espacio.punto({ retumbe: RETUMBE[nombre], ...desde });
    EFECTOS[nombre](this.ctx, punto, this.ctx.currentTime + 0.01);
    if (nombre === 'golpe' || nombre === 'embestida') this.gritos.gritarTrasPuerta(punto);
    if (nombre === 'pasosLejos') this.pisadas = punto;
  }

  // Los pasos lejanos se paran justo cuando dejas de mirar.
  pararPisadas() {
    this.pisadas?.disconnect();
    this.pisadas = null;
  }

  hablar(numero) {
    return this.sordo ? 0 : this.voz.decir(numero);
  }

  // Voz de un personaje en una escena, con un poco del eco del gimnasio.
  decir(voz) {
    if (this.sordo || !this.dialogos[voz]) return;
    this.callarDialogo();
    this.hablante = reproducir(this.ctx, this.dialogos[voz], this.espacio.punto({ distancia: 0.6, retumbe: RETUMBE.dialogo }));
  }

  callarDialogo() {
    this.hablante?.stop();
    this.hablante = null;
  }

  callarVoz() {
    this.voz?.callar();
  }

  susto() {
    if (!this.sordo) this.gritos.sonar();
  }

  // Grito grabado (rugido o alarido) desde un sitio, cada vez con otro tono.
  gritar(cual, desde, velocidad, volumen = 1) {
    if (!this.sordo) this.gritos.gritar(cual, this.espacio.punto({ retumbe: RETUMBE.grito, ...desde }), velocidad, volumen);
  }

  callarSusto() {
    this.gritos?.callar();
  }

  silbato() {
    if (!this.sordo) tocarSilbato(this.ctx, this.general, this.ctx.currentTime);
  }

  // Va por su propio canal, para poder cortarla de golpe.
  musica(segundos) {
    if (this.sordo || segundos <= 0) return;
    this.callar();
    this.canalMusica = this.ctx.createGain();
    this.canalMusica.connect(this.general);
    tocarMusica(this.ctx, this.canalMusica, this.ctx.currentTime + 0.05, segundos);
  }

  callar() {
    if (!this.canalMusica) return;
    const canal = this.canalMusica;
    this.canalMusica = null;
    canal.gain.setTargetAtTime(0, this.ctx.currentTime, CORTE / 3);
    setTimeout(() => canal.disconnect(), 200);
  }
}
