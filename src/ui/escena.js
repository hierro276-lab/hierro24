// Lo que se ve encima de la escena: bandas de cine, un rótulo y el botón de saltar.
import { ESCENA, ESCENAS } from '../config.js';
import { VOCES, quienHabla } from '../guion.js';

// Cada jugador se ve a sí mismo como «Tú». Quien juega solo hace de los dos.
const nombreDe = (asiento, silla) => (!asiento || asiento === silla ? 'Tú' : 'Compañero');

export class RotuloEscena {
  constructor(alSaltar) {
    this.raiz = document.createElement('div');
    this.raiz.id = 'escena';
    this.raiz.hidden = true;
    this.raiz.innerHTML = `<p></p><i></i><blockquote aria-live="polite"><strong></strong> <span></span></blockquote><button>Saltar <kbd>Espacio</kbd></button>`;
    this.texto = this.raiz.querySelector('p');
    [this.dialogo, this.quien, this.frase] = ['blockquote', 'blockquote strong', 'blockquote span'].map((s) => this.raiz.querySelector(s));
    this.negro = this.raiz.querySelector('i');
    this.raiz.querySelector('button').onclick = alSaltar;
    document.body.append(this.raiz);
  }

  // `escena`: segundos que quedan. Entra y sale de negro; las de mitad de la noche entran sin él.
  // asiento: la silla de este jugador, o null si juega solo.
  actualizar({ escena, cualEscena }, asiento = null) {
    this.raiz.hidden = !escena;
    if (!escena) return;
    const { rotulo, segundos: dura } = ESCENAS[cualEscena];
    if (this.texto.textContent !== rotulo) this.texto.textContent = rotulo;
    this.escribirDialogo(cualEscena, dura - escena, asiento);
    const enMedio = cualEscena === 'boton' || cualEscena === 'rotura' || cualEscena === 'maletin';
    const entrada = enMedio ? 0 : 1 - (dura - escena) / ESCENA.fundido;
    const salida = 1 - escena / (['huida', 'maletin'].includes(cualEscena) ? ESCENA.fundido * 1.5 : ESCENA.corte);
    this.negro.style.opacity = Math.max(0, entrada, salida);
  }

  // Lo que se está diciendo, con el nombre de quien habla.
  escribirDialogo(cual, s, asiento) {
    const voz = quienHabla(cual, s, Boolean(asiento));
    this.dialogo.hidden = !voz;
    if (!voz || voz === this.voz) return;
    this.voz = voz;
    const { quien } = VOCES[voz];
    this.quien.textContent = { izquierda: nombreDe(asiento, 'izquierda'), derecha: nombreDe(asiento, 'derecha') }[quien] ?? quien;
    this.frase.textContent = VOCES[voz].texto;
  }
}
