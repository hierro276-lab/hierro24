// Partida entre dos. El anfitrión lleva la partida de verdad y manda copias;
// el invitado las enseña y le pide al anfitrión lo que quiere hacer.
import { RED } from '../config.js';
import { otroAsiento } from '../systems/equipo.js';
import { Sala } from './Sala.js';

export class Equipo {
  constructor(alRecibir) {
    this.alRecibir = alRecibir;
    this.salir();
  }

  // Sala nueva. `asiento` se sabe desde el principio: el anfitrión, la izquierda.
  preparar({ alConectar, alPerder }) {
    this.salir();
    this.sala = new Sala({
      alConectar: () => {
        this.asiento = this.sala.anfitrion ? 'izquierda' : 'derecha';
        alConectar();
      },
      alRecibir: (mensaje) => this.recibir(mensaje),
      alPerder: (motivo) => {
        this.salir();
        alPerder(motivo);
      },
    });
    return this.sala;
  }

  salir() {
    this.sala?.cerrar();
    Object.assign(this, { sala: null, asiento: null, mirada: { giro: 0, inclinacion: 0 }, relojEstado: 0, relojMirada: 0, huella: '' });
  }

  get activo() {
    return this.asiento !== null;
  }

  // Quien juega solo también manda en su partida.
  get manda() {
    return !this.activo || this.sala.anfitrion;
  }

  get companero() {
    return this.activo ? otroAsiento(this.asiento) : null;
  }

  recibir(mensaje) {
    if (mensaje.que === 'mirar') this.mirada = { giro: Number(mensaje.giro) || 0, inclinacion: Number(mensaje.inclinacion) || 0, x: Number(mensaje.x) || 0, z: Number(mensaje.z) || 0 };
    else this.alRecibir(mensaje);
  }

  enviar(mensaje) {
    if (this.activo) this.sala.enviar(mensaje);
  }

  // Unas cuantas copias por segundo, y al momento si pasa algo.
  mandarEstado({ sucesos: _, ...estado }, sucesos, segundos) {
    if (!this.activo || !this.manda) return;
    this.relojEstado += segundos;
    const huella = JSON.stringify([estado.puertas, estado.luces, estado.monitor.abierto, estado.monitor.camara, estado.resultado]);
    if (!sucesos.length && huella === this.huella && this.relojEstado < 1 / RED.copiasPorSegundo) return;
    this.relojEstado = 0;
    this.huella = huella;
    this.enviar({ que: 'estado', estado, sucesos });
  }

  // x y z solo hacen falta cuando salen andando.
  mandarMirada({ giro, inclinacion, x = 0, z = 0 }, segundos) {
    if (!this.activo) return;
    this.relojMirada += segundos;
    if (this.relojMirada < 1 / RED.miradasPorSegundo) return;
    this.relojMirada = 0;
    this.enviar({ que: 'mirar', giro: Math.round(giro), inclinacion: Math.round(inclinacion), x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) });
  }
}
