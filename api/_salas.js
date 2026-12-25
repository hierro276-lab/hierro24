// Salas de dos: guarda quién está en cada una y pasa los mensajes de uno a otro.
// No sabe nada de internet: recibe «líneas» con `send` y `close`, y así se puede probar.
const PAPELES = ['anfitrion', 'invitado'];
const MAX_SALAS = 200;
const MS_SALA_VACIA = 60_000;

const avisar = (linea, servidor) => linea?.send(JSON.stringify({ servidor }));

export class Salas {
  constructor(ahora = Date.now) {
    this.ahora = ahora;
    this.salas = new Map();
  }

  // `llave` es un secreto de cada jugador: con ella puede volver a su sitio si cambia de línea.
  // Devuelve null si ha entrado, o el motivo por el que no puede.
  entrar(linea, { codigo, papel, llave, crear }) {
    if (!/^[A-Z2-9]{5}$/.test(codigo) || !PAPELES.includes(papel) || !llave) return 'no-vale';
    this.limpiar();
    const sala = this.salas.get(codigo) ?? (crear && papel === 'anfitrion' ? this.nueva(codigo) : null);
    if (!sala) return 'no-existe';
    const sitio = sala[papel];
    if (sitio.llave && sitio.llave !== llave) return papel === 'anfitrion' ? 'ocupada' : 'llena';
    if (papel === 'invitado' && !sala.anfitrion.linea) return 'no-existe';
    Object.assign(sitio, { llave, linea });
    avisar(linea, 'dentro');
    if (sala.anfitrion.linea && sala.invitado.linea) PAPELES.forEach((p) => avisar(sala[p].linea, 'juntos'));
    return null;
  }

  nueva(codigo) {
    if (this.salas.size >= MAX_SALAS) return null;
    const sala = { anfitrion: {}, invitado: {}, vaciaDesde: null };
    this.salas.set(codigo, sala);
    return sala;
  }

  pasar(texto, { codigo, papel }) {
    const otro = papel === 'anfitrion' ? 'invitado' : 'anfitrion';
    this.salas.get(codigo)?.[otro].linea?.send(texto);
  }

  // Si ya había cambiado a otra línea, cerrar la vieja no le saca de la sala.
  salir(linea, { codigo, papel }) {
    const sala = this.salas.get(codigo);
    if (sala?.[papel].linea !== linea) return;
    sala[papel].linea = null;
    if (!sala.anfitrion.linea && !sala.invitado.linea) sala.vaciaDesde = this.ahora();
  }

  limpiar() {
    for (const [codigo, { anfitrion, invitado, vaciaDesde }] of this.salas) {
      const vacia = !anfitrion.linea && !invitado.linea;
      if (vacia && this.ahora() - vaciaDesde > MS_SALA_VACIA) this.salas.delete(codigo);
    }
  }
}
