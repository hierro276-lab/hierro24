// Sala para dos a través de internet. Uno la crea y el otro entra con el código.
import { RED } from '../config.js';
import { crearCodigo } from './codigo.js';
import { abrirLinea } from './linea.js';

const pausa = (segundos) => new Promise((listo) => setTimeout(listo, segundos * 1000));

export class Sala {
  constructor({ alConectar, alRecibir, alPerder }) {
    Object.assign(this, { alConectar, alRecibir, alPerder });
    this.llave = crypto.randomUUID();
  }

  // Devuelve el código. Si por casualidad ya existe, prueba con otro.
  async crear() {
    this.anfitrion = true;
    for (let intento = 0; ; intento++) {
      this.codigo = crearCodigo();
      try {
        this.usar(await this.abrir(true));
        this.caducidad = setTimeout(() => this.perder('caducada'), RED.minutosEspera * 60_000);
        return this.codigo;
      } catch (error) {
        if (error.message !== 'ocupada' || intento > 4) throw error;
      }
    }
  }

  // Insiste un poco: el servidor puede tener varias copias y no todas conocen la sala.
  async unirse(codigo) {
    this.anfitrion = false;
    this.codigo = codigo;
    for (let intento = 1; !this.cerrada; intento++) {
      try {
        return this.usar(await this.abrir(false));
      } catch ({ message: motivo }) {
        if (motivo === 'sin-conexion') throw new Error(motivo);
        if (motivo !== 'no-existe' || intento === RED.intentosEntrar) return this.perder(motivo);
        await pausa(RED.segundosReintento);
      }
    }
  }

  abrir(crear) {
    const papel = this.anfitrion ? 'anfitrion' : 'invitado';
    return abrirLinea({ codigo: this.codigo, papel, llave: this.llave, crear }, (mensaje) => this.recibir(mensaje));
  }

  // Empieza a hablar por esta línea. La anterior se cierra un poco después, por si trae algo.
  usar(linea) {
    if (this.cerrada) return linea.close();
    const anterior = this.linea;
    setTimeout(() => anterior?.close(), 1000);
    this.linea = linea;
    linea.onclose = () => {
      if (this.linea !== linea) return;
      this.linea = null;
      this.cambiarLinea();
    };
    clearTimeout(this.relevo);
    this.relevo = setTimeout(() => this.cambiarLinea(), RED.segundosRelevo * 1000);
  }

  // Abre otra línea, porque se ha cortado o porque el servidor la va a cortar por tiempo.
  async cambiarLinea() {
    if (this.cambiando) return;
    this.cambiando = true;
    while (!this.cerrada) {
      try {
        this.usar(await this.abrir(this.anfitrion && !this.linea));
        break;
      } catch {
        await pausa(RED.segundosReintento);
      }
    }
    this.cambiando = false;
  }

  recibir(mensaje) {
    if (this.cerrada) return;
    if (mensaje.servidor === 'juntos') this.conectar();
    if (mensaje.servidor) return;
    this.ultimo = performance.now();
    if (mensaje.que === 'adios') this.perder('se-fue');
    else if (mensaje.que === 'sigues') this.enviar({ que: 'sigo' });
    else if (mensaje.que !== 'sigo') this.alRecibir(mensaje);
  }

  conectar() {
    if (this.conectada) return; // solo era un cambio de línea
    this.conectada = true;
    clearTimeout(this.caducidad);
    this.ultimo = performance.now();
    this.vigilante = setInterval(() => this.vigilar(), 1000);
    this.alConectar();
  }

  // Si el otro lleva un rato sin decir nada, se da por perdido.
  vigilar() {
    this.enviar({ que: 'sigues' });
    if (performance.now() - this.ultimo > RED.segundosSilencio * 1000) this.perder('se-fue');
  }

  enviar(mensaje) {
    if (this.linea?.readyState === WebSocket.OPEN) this.linea.send(JSON.stringify(mensaje));
  }

  perder(motivo) {
    if (this.cerrada) return;
    this.cerrar();
    this.alPerder(motivo);
  }

  cerrar() {
    if (this.cerrada) return;
    this.cerrada = true;
    if (this.conectada) this.enviar({ que: 'adios' });
    clearTimeout(this.caducidad);
    clearTimeout(this.relevo);
    clearInterval(this.vigilante);
    this.linea?.close(); // antes de cerrarse termina de mandar el adiós
  }
}
