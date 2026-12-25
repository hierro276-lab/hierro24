// Modo ?debug=1: cámara libre, atajos para probar y datos de rendimiento.
import * as THREE from 'three';
import { CAMARAS, CAMPO_VISION_CAMARAS, DEBUG, MIEDO, SALA, ZONAS } from '../config.js';
import { gastoPorSegundo } from '../systems/bateria.js';
import { nivelMalo } from '../systems/dificultad.js';
import { enAsedio } from '../systems/asedio.js';
import { moverA } from '../systems/ia.js';
import { saltarHora, textoHora } from '../systems/reloj.js';

const AYUDA = `F cámara libre · T saltar hora · B batería al 5 % · L luz de trabajo · H ocultar esto
M mover a El Chipi a la zona siguiente · N noche siguiente · V avería de esta noche
X suceso raro · Z ruido que engaña
libre: WASD mover · R/C subir y bajar · Mayús rápido · arrastrar para mirar`;

export class Debug {
  constructor({ lienzo, render, rendimiento, grafica, estado, cambiarNoche, provocarSuceso, provocarRuido }) {
    // `estado` es una función: la partida cambia al volver a empezar.
    Object.assign(this, { render, rendimiento, grafica, estado, cambiarNoche, provocarSuceso, provocarRuido });
    this.libre = false;
    this.luzTrabajo = false;
    this.teclas = new Set();
    this.camara = new THREE.PerspectiveCamera(CAMPO_VISION_CAMARAS, 1, 0.05, 45);
    this.camara.rotation.order = 'YXZ';
    this.camara.position.set(...CAMARAS[2].posicion);
    this.camara.lookAt(...CAMARAS[2].mira);
    this.panel = document.createElement('pre');
    this.panel.id = 'debug';
    document.body.append(this.panel);
    addEventListener('keydown', (e) => this.alPulsar(e));
    addEventListener('keyup', (e) => this.teclas.delete(e.code));
    addEventListener('blur', () => this.teclas.clear());
    lienzo.addEventListener('pointermove', (e) => this.alArrastrar(e));
  }

  alPulsar(e) {
    if (e.ctrlKey || e.metaKey) return;
    this.teclas.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyF') this.libre = !this.libre;
    if (e.code === 'KeyH') this.panel.hidden = !this.panel.hidden;
    if (e.code === 'KeyL') this.luzTrabajo = !this.luzTrabajo;
    if (e.code === 'KeyT') saltarHora(this.estado());
    if (e.code === 'KeyM') this.moverMalo();
    if (e.code === 'KeyN') this.cambiarNoche();
    if (e.code === 'KeyX') this.provocarSuceso(this.siguiente('suceso', MIEDO.sucesos.tipos));
    if (e.code === 'KeyZ') this.provocarRuido(this.siguiente('ruido', Object.keys(MIEDO.origen)));
    if (e.code === 'KeyV') this.provocarAveria();
    if (e.code === 'KeyB') this.estado().bateria = Math.min(this.estado().bateria, 5);
  }

  // Recorre una lista: cada pulsación da el siguiente.
  siguiente(cual, lista) {
    this.turnos ??= {};
    this.turnos[cual] = ((this.turnos[cual] ?? -1) + 1) % lista.length;
    return lista[this.turnos[cual]];
  }

  // Noche 2: falla una cámara. Noche 3: adelanta el siguiente apagón.
  provocarAveria() {
    const { averias, segundos } = this.estado();
    if (averias.fallo) averias.fallo = 0;
    if (averias.apagones?.length) averias.apagones[0] = segundos;
  }

  moverMalo() {
    const estado = this.estado();
    if (estado.ataque || estado.resultado || enAsedio(estado)) return;
    const zonas = Object.keys(ZONAS);
    moverA(estado, zonas[(zonas.indexOf(estado.malo.zona) + 1) % zonas.length]);
  }

  // Punto rojo en el mapa del monitor.
  marcarMalo({ malo }) {
    const mapa = document.querySelector('#mapa');
    this.punto ??= mapa.appendChild(Object.assign(document.createElement('i'), { className: 'malo' }));
    const { x, z } = ZONAS[malo.zona].puestos[malo.puesto];
    this.punto.style.left = `${(x / SALA.ancho) * 100}%`;
    this.punto.style.top = `${(z / SALA.largo) * 100}%`;
  }

  textoMalo(estado) {
    const { zona, espera, intento, mirado } = estado.malo;
    const queHace = ZONAS[zona].lado ? `ataca o golpea en ${espera.toFixed(1)} s` : `intento en ${(intento ?? 0).toFixed(1)} s · mirado ${mirado.toFixed(1)} s`;
    return `El Chipi: ${ZONAS[zona].nombre} · nivel ${nivelMalo(estado).toFixed(1)} · ${queHace}`;
  }

  alArrastrar(e) {
    if (!this.libre || !e.buttons) return;
    this.camara.rotation.y -= e.movementX * 0.004;
    this.camara.rotation.x = THREE.MathUtils.clamp(this.camara.rotation.x - e.movementY * 0.004, -1.5, 1.5);
  }

  mover(segundos) {
    const eje = (mas, menos) => Number(this.teclas.has(mas)) - Number(this.teclas.has(menos));
    const rapido = this.teclas.has('ShiftLeft') || this.teclas.has('ShiftRight');
    const paso = segundos * (rapido ? DEBUG.velocidadRapida : DEBUG.velocidad);
    this.camara.translateX(eje('KeyD', 'KeyA') * paso);
    this.camara.translateZ(eje('KeyS', 'KeyW') * paso);
    this.camara.position.y += eje('KeyR', 'KeyC') * paso;
  }

  actualizar(segundos) {
    if (this.libre) this.mover(segundos);
    this.marcarMalo(this.estado());
    if (!this.panel.hidden) this.escribir();
  }

  escribir() {
    const { x, y, z } = this.camara.position;
    const { calls, triangles } = this.render.info.render;
    const estado = this.estado();
    this.panel.textContent = `${this.rendimiento.fps.toFixed(0)} FPS · escala ${this.rendimiento.escala.toFixed(2)} · ${calls} llamadas · ${(triangles / 1000).toFixed(0)}k triángulos
gráfica: ${this.grafica}
${textoHora(estado)} · batería ${estado.bateria.toFixed(1)} % · gasto ${gastoPorSegundo(estado).toFixed(2)} %/s · noche ${estado.noche}
${this.textoMalo(estado)}${this.libre ? `
cámara libre  x ${x.toFixed(1)}  y ${y.toFixed(1)}  z ${z.toFixed(1)}` : ''}
${AYUDA}`;
  }
}
