// Pantallas del modo para dos: crear sala, entrar con código, esperar y perder la conexión.
import { NOCHES } from './config.js';
import { LARGO_CODIGO, leerCodigo } from './red/codigo.js';

const PERDIDA = {
  'no-existe': 'No hay ninguna sala abierta con ese código. Pide a tu compañero que lo revise o que cree otra.',
  llena: 'En esa sala ya hay dos personas. Crea otra.',
  caducada: 'No ha entrado nadie y la sala ha caducado. Crea otra.',
  'se-fue': 'Se ha perdido la conexión con tu compañero.',
};

const PUESTOS = {
  izquierda: 'Tu silla es la izquierda: llevas la puerta (A) y la luz (Q) de ese lado.',
  derecha: 'Tu silla es la derecha: llevas la puerta (D) y la luz (E) de ese lado.',
};

function crearFormulario(alEntrar) {
  const formulario = document.createElement('form');
  formulario.id = 'entrar-sala';
  formulario.innerHTML = `
    <label>Código de la sala <input name="codigo" maxlength="${LARGO_CODIGO + 2}" autocomplete="off" spellcheck="false" autocapitalize="characters"></label>
    <button>Entrar</button><p class="aviso" role="status"></p>`;
  formulario.onsubmit = (e) => {
    e.preventDefault();
    const codigo = leerCodigo(formulario.elements.codigo.value);
    if (codigo) alEntrar(codigo);
    else formulario.querySelector('p').textContent = `El código tiene ${LARGO_CODIGO} letras o números.`;
  };
  return formulario;
}

function ensenarCodigo(codigo) {
  const caja = document.createElement('p');
  caja.id = 'codigo-sala';
  caja.textContent = codigo;
  return caja;
}

export class FlujoEquipo {
  constructor(flujo) {
    this.flujo = flujo;
    this.equipo = flujo.juego.equipo;
  }

  ver(datos) {
    const volver = { texto: 'Salir al menú', accion: () => this.flujo.menu() };
    this.flujo.ver('sala', { clase: 'menu', ...datos, botones: [...(datos.botones ?? []), volver] });
  }

  entrada() {
    this.ver({
      titulo: 'DOS SILLAS',
      texto: ['Cada uno vigila una puerta. Las cámaras, por turnos. La batería, a medias.'],
      contenido: crearFormulario((codigo) => this.unirse(codigo)),
      botones: [{ texto: 'Crear sala', accion: () => this.crear() }],
    });
  }

  nuevaSala() {
    return this.equipo.preparar({ alConectar: () => this.conectados(), alPerder: (motivo) => this.perdida(motivo) });
  }

  // Si se ha vuelto al menú mientras conectaba, ya no hay que hacer caso.
  async intentar(sala, conectar) {
    try {
      return await conectar();
    } catch (error) {
      console.warn('No se ha podido abrir la sala:', error);
      if (!sala.cerrada) this.sinInternet();
      return null;
    }
  }

  async crear() {
    this.ver({ titulo: 'CREANDO SALA', texto: ['Un momento…'] });
    const sala = this.nuevaSala();
    const codigo = await this.intentar(sala, () => sala.crear());
    if (!codigo || sala.cerrada) return;
    this.ver({
      titulo: 'TU SALA',
      texto: ['Dile este código a tu compañero:'],
      contenido: ensenarCodigo(codigo),
      aviso: 'Esperando a que entre…',
      botones: [{ texto: 'Copiar código', accion: (e) => this.copiar(codigo, e.currentTarget) }],
    });
  }

  async copiar(codigo, boton) {
    try {
      await navigator.clipboard.writeText(codigo);
      boton.textContent = 'Copiado';
    } catch {
      boton.textContent = 'Cópialo a mano';
    }
  }

  unirse(codigo) {
    this.ver({ titulo: 'ENTRANDO', texto: [`Buscando la sala ${codigo}…`] });
    const sala = this.nuevaSala();
    this.intentar(sala, () => sala.unirse(codigo));
  }

  conectados() {
    const { manda, asiento } = this.equipo;
    const { noche } = this.flujo.guardado;
    const noches = NOCHES.map((_, i) => i + 1).filter((n) => n <= noche).reverse();
    this.ver({
      titulo: 'YA ESTÁIS',
      texto: [PUESTOS[asiento]],
      aviso: manda ? '' : 'Tu compañero elige la noche. Espera…',
      botones: manda ? noches.map((n) => ({ texto: `Empezar la noche ${n}`, accion: () => this.flujo.jugar(n) })) : [],
    });
  }

  sinInternet() {
    this.equipo.salir();
    this.ver({ titulo: 'SIN CONEXIÓN', texto: ['No se ha podido abrir la sala. Revisa tu conexión a internet y prueba otra vez.'], botones: [{ texto: 'Volver a intentarlo', accion: () => this.entrada() }] });
  }

  perdida(motivo) {
    this.flujo.juego.prepararMenu();
    this.ver({ titulo: 'SIN COMPAÑERO', texto: [PERDIDA[motivo] ?? PERDIDA['se-fue']], botones: [{ texto: 'Volver a intentarlo', accion: () => this.entrada() }] });
  }

  // Avisos del otro ordenador que cambian de pantalla.
  recibir({ que, noche, repite }) {
    const { flujo } = this;
    if (que === 'empezar' && !this.equipo.manda && NOCHES[noche - 1]) flujo.jugar(noche, Boolean(repite));
    if (que === 'pausa' && flujo.lugar === 'juego') flujo.pausa(true);
    if (que === 'seguir' && ['pausa', 'opciones'].includes(flujo.lugar)) flujo.seguir(true);
  }
}
